import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

/**
 * Follow-up chat with the AI counselor. Streams a plain text answer.
 * Context includes the report's inputs + top recommendations so answers are grounded.
 */
export const chatFollowUp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z
      .object({
        reportId: z.string().uuid().optional(),
        history: z
          .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() }))
          .default([]),
        message: z.string().min(1),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    let contextBlock = "";

    if (data.reportId) {
      const { data: report } = await supabase
        .from("reports")
        .select("id,exam,score,score_type,category,gender,domicile,preferred_branches,preferred_cities,budget_max,ai_summary")
        .eq("id", data.reportId)
        .eq("user_id", userId)
        .maybeSingle();
      const { data: items } = await supabase
        .from("report_items")
        .select("branch,category,probability,cutoff_reference,colleges(name,short_name,city)")
        .eq("report_id", data.reportId)
        .order("rank_position");
      if (report) {
        contextBlock = `Student report:
Exam: ${report.exam}, Score: ${report.score} (${report.score_type}), Category: ${report.category}
Preferred branches: ${(report.preferred_branches ?? []).join(", ") || "any"}
Preferred cities: ${(report.preferred_cities ?? []).join(", ") || "any"}
Recommendations:
${(items ?? [])
  .slice(0, 12)
  .map(
    (i) =>
      `- ${(i.colleges as { short_name?: string | null; name?: string } | null)?.short_name ?? (i.colleges as { name?: string } | null)?.name} — ${i.branch} — ${i.category} — ${i.probability}% chance`,
  )
  .join("\n")}
`;
      }
    }

    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("AI not configured");

    const messages = [
      {
        role: "system",
        content: `You are NextCollege AI, a friendly Indian college counselor. Be specific, kind, and practical. Reference numbers from the report when relevant. Keep replies under 6 sentences unless the user asks for a deep dive.\n${contextBlock}`,
      },
      ...data.history,
      { role: "user", content: data.message },
    ];

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Lovable-API-Key": key },
      body: JSON.stringify({ model: "google/gemini-2.5-flash", messages }),
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`AI error ${res.status}: ${txt.slice(0, 200)}`);
    }
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return { reply: json.choices?.[0]?.message?.content?.trim() ?? "" };
  });
