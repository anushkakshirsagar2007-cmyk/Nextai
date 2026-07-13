import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { intakeSchema, examOptions, categoryOptions, genderOptions, toCsvList, generateReportCode } from "@/lib/intake";
import { generateRecommendations } from "@/lib/recommend.functions";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({ meta: [{ title: "AI Counselor — NextCollege AI" }] }),
  component: ChatIntake,
});

function ChatIntake() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const runReco = useServerFn(generateRecommendations);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    exam: "MHT_CET",
    scoreType: "percentile",
    score: "",
    category: "OPEN",
    gender: "ALL",
    domicile: "Maharashtra",
    homeUniversity: "",
    preferredBranches: "",
    preferredCities: "",
    budgetMax: "",
  });

  function update<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const parsed = intakeSchema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    setSubmitting(true);
    try {
      const preferredBranches = toCsvList(parsed.data.preferredBranches);
      const preferredCities = toCsvList(parsed.data.preferredCities);
      const reportCode = generateReportCode();
      const { data: report, error } = await supabase
        .from("reports")
        .insert({
          user_id: user.id,
          report_code: reportCode,
          exam: parsed.data.exam,
          score: parsed.data.score,
          score_type: parsed.data.scoreType,
          category: parsed.data.category,
          gender: parsed.data.gender,
          domicile: parsed.data.domicile ?? null,
          home_university: parsed.data.homeUniversity ?? null,
          preferred_branches: preferredBranches,
          preferred_cities: preferredCities,
          budget_max: parsed.data.budgetMax ?? null,
          inputs: parsed.data,
        })
        .select("id")
        .single();
      if (error) throw error;

      const res = await runReco({
        data: {
          reportId: report.id,
          exam: parsed.data.exam,
          score: parsed.data.score,
          scoreType: parsed.data.scoreType,
          category: parsed.data.category,
          gender: parsed.data.gender,
          domicile: parsed.data.domicile,
          homeUniversity: parsed.data.homeUniversity,
          preferredBranches,
          preferredCities,
          budgetMax: parsed.data.budgetMax,
        },
      });
      toast.success(`Found ${res.count} matches`);
      navigate({ to: "/results/$reportId", params: { reportId: report.id } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="size-10 rounded-lg bg-primary/15 grid place-items-center ring-1 ring-primary/30">
          <Sparkles className="size-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold">Tell me about you</h1>
          <p className="text-sm text-muted-foreground">The more you share, the better your shortlist.</p>
        </div>
      </div>

      <Card className="p-6">
        <form onSubmit={submit} className="grid md:grid-cols-2 gap-5">
          <Field label="Exam">
            <Select value={form.exam} onValueChange={(v) => update("exam", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {examOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Score type">
            <Select value={form.scoreType} onValueChange={(v) => update("scoreType", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="percentile">Percentile</SelectItem>
                <SelectItem value="percentage">Percentage</SelectItem>
                <SelectItem value="rank">Rank (JEE / NEET)</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Your score / rank">
            <Input inputMode="decimal" value={form.score} onChange={(e) => update("score", e.target.value)} placeholder="e.g. 96.5 or 25000" required />
          </Field>
          <Field label="Category">
            <Select value={form.category} onValueChange={(v) => update("category", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{categoryOptions.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Gender">
            <Select value={form.gender} onValueChange={(v) => update("gender", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{genderOptions.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Domicile state">
            <Input value={form.domicile} onChange={(e) => update("domicile", e.target.value)} placeholder="Maharashtra" />
          </Field>
          <Field label="Home university (optional)">
            <Input value={form.homeUniversity} onChange={(e) => update("homeUniversity", e.target.value)} placeholder="Mumbai University" />
          </Field>
          <Field label="Budget per year (₹, optional)">
            <Input inputMode="numeric" value={form.budgetMax} onChange={(e) => update("budgetMax", e.target.value)} placeholder="200000" />
          </Field>
          <Field label="Preferred branches (comma separated)" full>
            <Input value={form.preferredBranches} onChange={(e) => update("preferredBranches", e.target.value)} placeholder="Computer, IT, Electronics" />
          </Field>
          <Field label="Preferred cities (comma separated)" full>
            <Input value={form.preferredCities} onChange={(e) => update("preferredCities", e.target.value)} placeholder="Pune, Mumbai" />
          </Field>
          <div className="md:col-span-2 flex justify-end pt-2">
            <Button type="submit" size="lg" disabled={submitting} className="gap-2">
              {submitting ? <><Loader2 className="size-4 animate-spin" /> Analysing…</> : <>Get my recommendations</>}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <Label className="mb-1.5 block">{label}</Label>
      {children}
    </div>
  );
}
