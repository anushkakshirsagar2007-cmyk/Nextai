import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageSquare, Sparkles, FileText, ArrowRight, GraduationCap, Building2, Heart } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — NextCollege AI" }] }),
  component: Dashboard,
});

type ReportRow = { id: string; report_code: string; exam: string; score: number; created_at: string };

function Dashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState<ReportRow[] | null>(null);
  const [counts, setCounts] = useState({ colleges: 0, favorites: 0 });

  useEffect(() => {
    if (!user) return;
    supabase.from("reports").select("id,report_code,exam,score,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5).then(({ data }) => setReports(data ?? []));
    supabase.from("colleges").select("id", { count: "exact", head: true }).then(({ count }) => setCounts((s) => ({ ...s, colleges: count ?? 0 })));
    supabase.from("favorites").select("id", { count: "exact", head: true }).eq("user_id", user.id).then(({ count }) => setCounts((s) => ({ ...s, favorites: count ?? 0 })));
  }, [user]);

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-border p-8 relative overflow-hidden"
        style={{ background: "radial-gradient(60% 80% at 15% 20%, oklch(0.35 0.15 264 / 0.4), transparent), radial-gradient(50% 70% at 90% 30%, oklch(0.4 0.18 300 / 0.3), transparent)" }}>
        <div className="flex items-start gap-3">
          <div className="size-10 rounded-lg bg-primary/15 grid place-items-center ring-1 ring-primary/30">
            <Sparkles className="size-5 text-primary" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">Welcome back</div>
            <h1 className="text-2xl md:text-3xl font-semibold mt-1">Let's find your next college.</h1>
            <p className="text-muted-foreground mt-2 max-w-lg">Start a new AI counseling session or continue from a previous report.</p>
            <div className="flex flex-wrap gap-3 mt-5">
              <Link to="/chat"><Button className="gap-2"><MessageSquare className="size-4" /> New AI session</Button></Link>
              <Link to="/colleges"><Button variant="outline">Browse colleges</Button></Link>
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <StatCard icon={Building2} label="Colleges in database" value={counts.colleges} />
        <StatCard icon={FileText} label="Your reports" value={reports?.length ?? 0} />
        <StatCard icon={Heart} label="Favorites" value={counts.favorites} />
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Recent reports</h2>
          <Link to="/history" className="text-xs text-muted-foreground hover:text-foreground">View all →</Link>
        </div>
        {reports === null ? (
          <div className="grid gap-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
        ) : reports.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">
            <GraduationCap className="size-8 mx-auto text-primary/70" />
            <p className="mt-3">No reports yet. Start your first AI session.</p>
            <Link to="/chat"><Button className="mt-4">Get started</Button></Link>
          </Card>
        ) : (
          <div className="grid gap-3">
            {reports.map((r) => (
              <Link key={r.id} to="/results/$reportId" params={{ reportId: r.id }}
                className="flex items-center justify-between rounded-xl border border-border bg-card/40 hover:bg-card/70 p-4 transition">
                <div>
                  <div className="font-medium">{r.exam.replace("_", " ")} · {r.score}</div>
                  <div className="text-xs text-muted-foreground">{r.report_code} · {new Date(r.created_at).toLocaleString()}</div>
                </div>
                <ArrowRight className="size-4 text-muted-foreground" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: typeof Building2; label: string; value: number | string }) {
  return (
    <Card className="p-5 flex items-center gap-4">
      <div className="size-10 rounded-lg bg-primary/15 grid place-items-center ring-1 ring-primary/30">
        <Icon className="size-5 text-primary" />
      </div>
      <div>
        <div className="text-2xl font-semibold">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </Card>
  );
}
