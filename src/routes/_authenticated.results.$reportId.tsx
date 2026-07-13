import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useServerFn } from "@tanstack/react-start";
import { chatFollowUp } from "@/lib/chat.functions";
import { renderReportPdf, exportCsv, type ReportPdfData } from "@/lib/report-pdf";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Download, FileText, ExternalLink, Trophy, Target, Shield, Heart, Send, Loader2, Sparkles, GitCompareArrows } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/results/$reportId")({
  head: () => ({ meta: [{ title: "Your recommendations — NextCollege AI" }] }),
  component: Results,
});

type Item = {
  id: string;
  branch: string;
  category: "DREAM" | "MODERATE" | "SAFE";
  probability: number;
  cutoff_reference: number | null;
  reasoning: string | null;
  rank_position: number | null;
  college: {
    id: string;
    name: string;
    short_name: string | null;
    city: string;
    state: string;
    type: string;
    fees_per_year: number | null;
    avg_package_lpa: number | null;
    highest_package_lpa: number | null;
    ranking_nirf: number | null;
    website: string | null;
    highlights: string[] | null;
  };
};
type Report = {
  id: string; report_code: string; exam: string; score: number; score_type: string; category: string;
  gender: string | null; domicile: string | null; home_university: string | null; preferred_branches: string[] | null;
  preferred_cities: string[] | null; budget_max: number | null; ai_summary: string | null; created_at: string;
};

function Results() {
  const { reportId } = Route.useParams();
  const { user } = useAuth();
  const [report, setReport] = useState<Report | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<"ALL" | "DREAM" | "MODERATE" | "SAFE">("ALL");
  const [sort, setSort] = useState<"probability" | "cutoff" | "package">("probability");
  const [query, setQuery] = useState("");
  const [compare, setCompare] = useState<Set<string>>(new Set());

  useEffect(() => {
    supabase.from("reports").select("*").eq("id", reportId).maybeSingle().then(({ data }) => setReport(data as Report | null));
    supabase.from("report_items").select("id,branch,category,probability,cutoff_reference,reasoning,rank_position,college:colleges(id,name,short_name,city,state,type,fees_per_year,avg_package_lpa,highest_package_lpa,ranking_nirf,website,highlights)").eq("report_id", reportId).order("rank_position").then(({ data }) => setItems((data ?? []) as unknown as Item[]));
    if (user) supabase.from("favorites").select("college_id").eq("user_id", user.id).then(({ data }) => setFavorites(new Set((data ?? []).map((r) => r.college_id))));
  }, [reportId, user]);

  async function toggleFav(collegeId: string) {
    if (!user) return;
    if (favorites.has(collegeId)) {
      await supabase.from("favorites").delete().eq("user_id", user.id).eq("college_id", collegeId);
      const s = new Set(favorites); s.delete(collegeId); setFavorites(s);
    } else {
      await supabase.from("favorites").insert({ user_id: user.id, college_id: collegeId });
      setFavorites(new Set(favorites).add(collegeId));
    }
  }
  function toggleCompare(id: string) {
    const s = new Set(compare);
    if (s.has(id)) s.delete(id); else if (s.size < 4) s.add(id); else return toast.info("Max 4 in comparison");
    setCompare(s);
  }

  const filtered = (items ?? [])
    .filter((i) => filter === "ALL" || i.category === filter)
    .filter((i) => !query || i.college.name.toLowerCase().includes(query.toLowerCase()) || i.branch.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => {
      if (sort === "probability") return b.probability - a.probability;
      if (sort === "cutoff") return (b.cutoff_reference ?? 0) - (a.cutoff_reference ?? 0);
      return (b.college.avg_package_lpa ?? 0) - (a.college.avg_package_lpa ?? 0);
    });

  function buildPdfData(): ReportPdfData | null {
    if (!report || !items) return null;
    return {
      reportCode: report.report_code,
      createdAt: report.created_at,
      student: {
        exam: report.exam, score: report.score, scoreType: report.score_type, category: report.category,
        gender: report.gender, domicile: report.domicile, homeUniversity: report.home_university,
        preferredBranches: report.preferred_branches, preferredCities: report.preferred_cities, budgetMax: report.budget_max,
      },
      aiSummary: report.ai_summary,
      items: items.map((i) => ({
        rank: i.rank_position ?? 0,
        category: i.category,
        college: i.college.short_name ?? i.college.name,
        city: i.college.city,
        branch: i.branch,
        probability: i.probability,
        cutoffRef: i.cutoff_reference,
        feesPerYear: i.college.fees_per_year,
        avgPackage: i.college.avg_package_lpa,
        website: i.college.website,
        reasoning: i.reasoning,
      })),
    };
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground">Report {report?.report_code}</div>
          <h1 className="text-2xl md:text-3xl font-semibold mt-1">Your recommendations</h1>
          {report && <p className="text-sm text-muted-foreground mt-1">{report.exam.replace("_", " ")} · {report.score} {report.score_type} · {report.category}</p>}
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => { const d = buildPdfData(); if (d) renderReportPdf(d, "preview"); }}><FileText className="size-4 mr-2" /> Preview PDF</Button>
          <Button onClick={() => { const d = buildPdfData(); if (d) renderReportPdf(d, "download"); }}><Download className="size-4 mr-2" /> Download PDF</Button>
          <Button variant="outline" onClick={() => { const d = buildPdfData(); if (d) exportCsv(d.items, d.reportCode); }}>CSV</Button>
        </div>
      </div>

      {report?.ai_summary && (
        <Card className="p-5 border-primary/30">
          <div className="flex items-start gap-3">
            <div className="size-9 rounded-lg bg-primary/15 grid place-items-center ring-1 ring-primary/30">
              <Sparkles className="size-4 text-primary" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">AI Counselor Summary</div>
              <p className="mt-1 text-sm leading-relaxed whitespace-pre-line">{report.ai_summary}</p>
            </div>
          </div>
        </Card>
      )}

      <Tabs defaultValue="results">
        <TabsList>
          <TabsTrigger value="results">Recommendations</TabsTrigger>
          <TabsTrigger value="chat">Ask AI</TabsTrigger>
          {compare.size >= 2 && <TabsTrigger value="compare">Compare ({compare.size})</TabsTrigger>}
        </TabsList>

        <TabsContent value="results" className="space-y-4">
          <div className="flex flex-wrap gap-3 items-center">
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search college or branch…" className="max-w-xs" />
            <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All categories</SelectItem>
                <SelectItem value="DREAM">Dream</SelectItem>
                <SelectItem value="MODERATE">Moderate</SelectItem>
                <SelectItem value="SAFE">Safe</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
              <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="probability">Sort by chance</SelectItem>
                <SelectItem value="cutoff">Sort by cutoff</SelectItem>
                <SelectItem value="package">Sort by avg package</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {items === null ? (
            <div className="grid md:grid-cols-2 gap-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-56 w-full" />)}</div>
          ) : filtered.length === 0 ? (
            <Card className="p-10 text-center text-muted-foreground">No matches — try relaxing filters or preferences.</Card>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {filtered.map((it) => (
                <CollegeCard key={it.id} item={it}
                  fav={favorites.has(it.college.id)}
                  onFav={() => toggleFav(it.college.id)}
                  inCompare={compare.has(it.id)}
                  onCompare={() => toggleCompare(it.id)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="chat">
          <FollowUpChat reportId={reportId} />
        </TabsContent>

        {compare.size >= 2 && (
          <TabsContent value="compare">
            <CompareTable items={(items ?? []).filter((i) => compare.has(i.id))} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function CollegeCard({ item, fav, onFav, inCompare, onCompare }: { item: Item; fav: boolean; onFav: () => void; inCompare: boolean; onCompare: () => void }) {
  const tone = item.category === "DREAM"
    ? { icon: Trophy, cls: "text-amber-400 bg-amber-400/10 ring-amber-400/30", label: "Dream" }
    : item.category === "MODERATE"
      ? { icon: Target, cls: "text-sky-400 bg-sky-400/10 ring-sky-400/30", label: "Moderate" }
      : { icon: Shield, cls: "text-emerald-400 bg-emerald-400/10 ring-emerald-400/30", label: "Safe" };
  const Icon = tone.icon;
  return (
    <Card className="p-5 flex flex-col gap-3 hover:border-primary/40 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className={`gap-1 ring-1 ${tone.cls}`}><Icon className="size-3" /> {tone.label}</Badge>
            {item.college.ranking_nirf && <Badge variant="outline">NIRF #{item.college.ranking_nirf}</Badge>}
          </div>
          <h3 className="mt-2 font-semibold text-base leading-tight">{item.college.short_name ?? item.college.name}</h3>
          <p className="text-xs text-muted-foreground">{item.college.city}, {item.college.state} · {item.college.type}</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold text-primary">{item.probability}%</div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">chance</div>
        </div>
      </div>
      <div className="text-sm"><span className="text-muted-foreground">Branch:</span> <span className="font-medium">{item.branch}</span></div>
      <div className="grid grid-cols-3 gap-2 text-xs">
        <Mini label="Cutoff" value={item.cutoff_reference ?? "—"} />
        <Mini label="Fees/yr" value={item.college.fees_per_year ? `₹${(item.college.fees_per_year / 1000).toFixed(0)}k` : "—"} />
        <Mini label="Avg pkg" value={item.college.avg_package_lpa ? `${item.college.avg_package_lpa} LPA` : "—"} />
      </div>
      {item.reasoning && <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">{item.reasoning}</p>}
      <div className="flex items-center justify-between mt-1">
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={onFav} aria-label="Favorite" className={fav ? "text-rose-400" : ""}><Heart className={`size-4 ${fav ? "fill-current" : ""}`} /></Button>
          <Button variant={inCompare ? "default" : "ghost"} size="icon" onClick={onCompare} aria-label="Compare"><GitCompareArrows className="size-4" /></Button>
        </div>
        {item.college.website && <a href={item.college.website} target="_blank" rel="noreferrer" className="text-xs text-primary inline-flex items-center gap-1 hover:underline">Official site <ExternalLink className="size-3" /></a>}
      </div>
    </Card>
  );
}

function Mini({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md bg-muted/50 p-2">
      <div className="text-[10px] uppercase text-muted-foreground">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}

function CompareTable({ items }: { items: Item[] }) {
  const rows: [string, (i: Item) => React.ReactNode][] = [
    ["Category", (i) => i.category],
    ["Branch", (i) => i.branch],
    ["Chance", (i) => `${i.probability}%`],
    ["Cutoff", (i) => i.cutoff_reference ?? "—"],
    ["City", (i) => `${i.college.city}, ${i.college.state}`],
    ["Type", (i) => i.college.type],
    ["NIRF", (i) => i.college.ranking_nirf ?? "—"],
    ["Fees/yr", (i) => i.college.fees_per_year ? `₹${i.college.fees_per_year}` : "—"],
    ["Avg package", (i) => i.college.avg_package_lpa ? `${i.college.avg_package_lpa} LPA` : "—"],
    ["Highest pkg", (i) => i.college.highest_package_lpa ? `${i.college.highest_package_lpa} LPA` : "—"],
  ];
  return (
    <Card className="p-0 overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr>
            <th className="p-3 text-left"></th>
            {items.map((i) => <th key={i.id} className="p-3 text-left font-medium">{i.college.short_name ?? i.college.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, get]) => (
            <tr key={label} className="border-t border-border">
              <td className="p-3 text-xs uppercase text-muted-foreground">{label}</td>
              {items.map((i) => <td key={i.id} className="p-3">{get(i)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function FollowUpChat({ reportId }: { reportId: string }) {
  const ask = useServerFn(chatFollowUp);
  const [msgs, setMsgs] = useState<{ role: "user" | "assistant"; content: string }[]>([
    { role: "assistant", content: "Hi! I'm your AI counselor. Ask me anything about your report — for example, 'Which of my dream colleges has the best placements?'" },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || busy) return;
    const question = input.trim();
    const next = [...msgs, { role: "user" as const, content: question }];
    setMsgs(next); setInput(""); setBusy(true);
    try {
      const { reply } = await ask({ data: { reportId, message: question, history: msgs.slice(-8) } });
      setMsgs([...next, { role: "assistant", content: reply || "(no reply)" }]);
    } catch (err) {
      setMsgs([...next, { role: "assistant", content: `Error: ${err instanceof Error ? err.message : "unknown"}` }]);
    } finally { setBusy(false); }
  }

  return (
    <Card className="p-0 flex flex-col h-[60vh]">
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
            <div className={m.role === "user" ? "max-w-[80%] rounded-2xl bg-primary text-primary-foreground px-4 py-2 text-sm" : "max-w-[85%] text-sm leading-relaxed"}>
              {m.content}
            </div>
          </div>
        ))}
        {busy && <div className="text-xs text-muted-foreground flex items-center gap-2"><Loader2 className="size-3 animate-spin" /> Thinking…</div>}
      </div>
      <form onSubmit={send} className="p-3 border-t border-border flex gap-2">
        <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a follow-up…" />
        <Button type="submit" disabled={busy}><Send className="size-4" /></Button>
      </form>
    </Card>
  );
}
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _link = Link;
