import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

// Input schema for the AI recommendation
const InputSchema = z.object({
  reportId: z.string().uuid(),
  exam: z.enum(["MHT_CET", "JEE_MAIN", "NEET", "DSE_DIPLOMA", "OTHER"]),
  score: z.number(),
  scoreType: z.enum(["percentile", "percentage", "rank"]),
  category: z.string(),
  gender: z.string().optional(),
  domicile: z.string().optional(),
  homeUniversity: z.string().optional(),
  preferredBranches: z.array(z.string()).default([]),
  preferredCities: z.array(z.string()).default([]),
  budgetMax: z.number().optional(),
});

type Rec = {
  college_id: string;
  branch: string;
  category: "DREAM" | "MODERATE" | "SAFE";
  probability: number;
  cutoff_reference: number | null;
  reasoning: string;
  rank_position: number;
};

/**
 * Build recommendations from cutoff data + optional LLM reasoning.
 * The engine is rules-based; the LLM enriches the summary and per-college reasoning.
 */
export const generateRecommendations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => InputSchema.parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // 1) Load matching cutoffs (latest year), joined with college metadata
    const { data: cutoffs, error: cutErr } = await supabase
      .from("cutoffs")
      .select(
        "id, exam, branch, year, category, gender, quota, closing_percentile, closing_rank, college_id, colleges(id,name,short_name,city,state,type,fees_per_year,avg_package_lpa)",
      )
      .eq("exam", data.exam)
      .eq("year", 2024);

    if (cutErr) throw new Error(cutErr.message);

    type Row = (typeof cutoffs)[number] & {
      colleges: {
        id: string;
        name: string;
        short_name: string | null;
        city: string;
        state: string;
        type: string;
        fees_per_year: number | null;
        avg_package_lpa: number | null;
      };
    };

    const rows = (cutoffs ?? []) as unknown as Row[];

    // 2) Filter by category preference (OPEN as fallback if the user's category has no row)
    const wantedCategory = data.category?.toUpperCase() ?? "OPEN";
    const relevant = rows.filter((r) => {
      const cat = r.category === wantedCategory || r.category === "OPEN";
      const gender =
        !data.gender || r.gender === "ALL" || r.gender?.toUpperCase() === data.gender.toUpperCase();
      const branchOk =
        data.preferredBranches.length === 0 ||
        data.preferredBranches.some((b) =>
          r.branch.toLowerCase().includes(b.toLowerCase()),
        );
      const cityOk =
        data.preferredCities.length === 0 ||
        data.preferredCities.some((c) =>
          r.colleges.city.toLowerCase().includes(c.toLowerCase()),
        );
      const budgetOk =
        !data.budgetMax ||
        (r.colleges.fees_per_year ?? 0) <= data.budgetMax;
      return cat && gender && branchOk && cityOk && budgetOk;
    });

    // 3) Score each row into DREAM / MODERATE / SAFE
    const scored: Rec[] = [];
    for (const r of relevant) {
      let probability = 0;
      let reference: number | null = null;
      let category: Rec["category"] = "MODERATE";

      if (data.scoreType === "percentile" || data.scoreType === "percentage") {
        const closing = r.closing_percentile;
        if (closing == null) continue;
        reference = Number(closing);
        const diff = data.score - reference;
        // difference in percentile points
        if (diff >= 1.5) {
          category = "SAFE";
          probability = Math.min(97, 82 + diff * 3);
        } else if (diff >= 0.2) {
          category = "MODERATE";
          probability = 55 + diff * 10;
        } else if (diff >= -0.8) {
          category = "DREAM";
          probability = Math.max(20, 40 + diff * 15);
        } else {
          continue; // too far below cutoff
        }
      } else if (data.scoreType === "rank") {
        const closing = r.closing_rank;
        if (closing == null) continue;
        reference = closing;
        const ratio = closing / Math.max(1, data.score); // >1 means user rank better than cutoff
        if (ratio >= 1.35) {
          category = "SAFE";
          probability = Math.min(96, 80 + (ratio - 1.35) * 20);
        } else if (ratio >= 1.0) {
          category = "MODERATE";
          probability = 55 + (ratio - 1) * 60;
        } else if (ratio >= 0.85) {
          category = "DREAM";
          probability = 25 + (ratio - 0.85) * 200;
        } else {
          continue;
        }
      }

      scored.push({
        college_id: r.college_id,
        branch: r.branch,
        category,
        probability: Math.round(probability),
        cutoff_reference: reference,
        reasoning: "",
        rank_position: 0,
      });
    }

    // 4) Dedupe: keep best row per (college, branch)
    const dedup = new Map<string, Rec>();
    for (const s of scored) {
      const key = `${s.college_id}::${s.branch}`;
      const prev = dedup.get(key);
      if (!prev || s.probability > prev.probability) dedup.set(key, s);
    }
    const all = Array.from(dedup.values()).sort(
      (a, b) => b.probability - a.probability,
    );

    // Cap groups
    const dream = all.filter((x) => x.category === "DREAM").slice(0, 8);
    const moderate = all.filter((x) => x.category === "MODERATE").slice(0, 10);
    const safe = all.filter((x) => x.category === "SAFE").slice(0, 8);
    const finalList = [...dream, ...moderate, ...safe].map((r, i) => ({
      ...r,
      rank_position: i + 1,
    }));

    // 5) Ask AI for a short overall summary and per-college reasoning
    const collegeMap = new Map(rows.map((r) => [r.college_id, r.colleges]));
    let aiSummary = "";
    const lovableKey = process.env.LOVABLE_API_KEY;

    if (lovableKey && finalList.length > 0) {
      const topContext = finalList.slice(0, 12).map((r) => {
        const c = collegeMap.get(r.college_id)!;
        return `- ${c.short_name ?? c.name} (${c.city}) — ${r.branch} — ${r.category} — cutoff ${r.cutoff_reference} — chance ${r.probability}%`;
      }).join("\n");

      const prompt = `You are NextCollege AI, an Indian college counseling assistant. A student wrote:
Exam: ${data.exam}
Score: ${data.score} (${data.scoreType})
Category: ${data.category}
Gender: ${data.gender ?? "N/A"}
Domicile: ${data.domicile ?? "N/A"}
Home University: ${data.homeUniversity ?? "N/A"}
Preferred branches: ${data.preferredBranches.join(", ") || "any"}
Preferred cities: ${data.preferredCities.join(", ") || "any"}
Budget/year: ${data.budgetMax ? "₹" + data.budgetMax : "flexible"}

We shortlisted these options (top 12):
${topContext}

Write a warm, encouraging 4-sentence overall summary in plain English addressed to the student. Do not repeat the raw list. Mention how Dream/Moderate/Safe categories are balanced. End with one concrete next step.`;

      try {
        const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Lovable-API-Key": lovableKey,
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages: [
              { role: "system", content: "You are NextCollege AI, a friendly Indian college counselor." },
              { role: "user", content: prompt },
            ],
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as {
            choices?: { message?: { content?: string } }[];
          };
          aiSummary = json.choices?.[0]?.message?.content?.trim() ?? "";
        }
      } catch (err) {
        console.error("[ai] summary failed", err);
      }
    }

    // 6) Add short rule-based per-college reasoning (no extra LLM calls to keep it fast)
    for (const rec of finalList) {
      const c = collegeMap.get(rec.college_id)!;
      const catLabel = rec.category === "DREAM" ? "reach" : rec.category === "MODERATE" ? "target" : "safe";
      const ref = rec.cutoff_reference;
      const refLabel =
        data.scoreType === "rank"
          ? `closing rank ~${ref}`
          : `closing ${ref}%ile`;
      rec.reasoning = `Considered a ${catLabel} option for ${rec.branch} at ${c.short_name ?? c.name}. Your ${data.scoreType} of ${data.score} vs ${refLabel} gives an estimated ${rec.probability}% chance. ${c.type} college in ${c.city}${c.avg_package_lpa ? `, avg package ~₹${c.avg_package_lpa} LPA` : ""}.`;
    }

    // 7) Persist the summary + items
    await supabase.from("reports").update({ ai_summary: aiSummary }).eq("id", data.reportId).eq("user_id", userId);
    if (finalList.length > 0) {
      const toInsert = finalList.map((r) => ({
        report_id: data.reportId,
        college_id: r.college_id,
        branch: r.branch,
        category: r.category,
        probability: r.probability,
        cutoff_reference: r.cutoff_reference,
        reasoning: r.reasoning,
        rank_position: r.rank_position,
      }));
      const { error: insErr } = await supabase.from("report_items").insert(toInsert);
      if (insErr) throw new Error(insErr.message);
    }

    return { count: finalList.length, aiSummary };
  });
