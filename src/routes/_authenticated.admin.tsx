import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Shield, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin — NextCollege AI" }] }),
  component: AdminPage,
});

function AdminPage() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [colleges, setColleges] = useState<number>(0);
  const [cutoffs, setCutoffs] = useState<number>(0);
  const [reports, setReports] = useState<number>(0);

  useEffect(() => {
    if (!user) return;
    supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle().then(({ data }) => setIsAdmin(!!data));
    supabase.from("colleges").select("id", { count: "exact", head: true }).then(({ count }) => setColleges(count ?? 0));
    supabase.from("cutoffs").select("id", { count: "exact", head: true }).then(({ count }) => setCutoffs(count ?? 0));
    supabase.from("reports").select("id", { count: "exact", head: true }).then(({ count }) => setReports(count ?? 0));
  }, [user]);

  if (isAdmin === false) {
    return (
      <Card className="p-8 text-center max-w-md mx-auto">
        <AlertTriangle className="size-8 text-amber-400 mx-auto" />
        <h2 className="mt-3 font-semibold">Admin access required</h2>
        <p className="text-sm text-muted-foreground mt-1">Your account doesn't have admin permissions. Ask a project admin to grant you the <code>admin</code> role in the <code>user_roles</code> table.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-lg bg-primary/15 grid place-items-center ring-1 ring-primary/30"><Shield className="size-5 text-primary" /></div>
        <div>
          <h1 className="text-2xl font-semibold">Admin dashboard</h1>
          <p className="text-sm text-muted-foreground">Manage data and monitor usage.</p>
        </div>
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        {[["Colleges", colleges], ["Cutoff rows", cutoffs], ["Reports", reports]].map(([l, v]) => (
          <Card key={l as string} className="p-5"><div className="text-3xl font-semibold">{v as number}</div><div className="text-xs text-muted-foreground uppercase tracking-wide">{l}</div></Card>
        ))}
      </div>
      <Tabs defaultValue="colleges">
        <TabsList><TabsTrigger value="colleges">Colleges</TabsTrigger><TabsTrigger value="reports">Recent reports</TabsTrigger></TabsList>
        <TabsContent value="colleges"><CollegeAdminList /></TabsContent>
        <TabsContent value="reports"><ReportsAdminList /></TabsContent>
      </Tabs>
    </div>
  );
}

function CollegeAdminList() {
  const [rows, setRows] = useState<{ id: string; name: string; city: string; type: string; ranking_nirf: number | null }[]>([]);
  useEffect(() => { supabase.from("colleges").select("id,name,city,type,ranking_nirf").order("name").then(({ data }) => setRows(data ?? [])); }, []);
  return (
    <Card className="p-0 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted/50"><tr><th className="text-left p-3">Name</th><th className="text-left p-3">City</th><th className="text-left p-3">Type</th><th className="text-left p-3">NIRF</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id} className="border-t border-border"><td className="p-3">{r.name}</td><td className="p-3">{r.city}</td><td className="p-3">{r.type}</td><td className="p-3">{r.ranking_nirf ?? "—"}</td></tr>)}</tbody>
      </table>
    </Card>
  );
}
function ReportsAdminList() {
  const [rows, setRows] = useState<{ id: string; report_code: string; exam: string; score: number; created_at: string }[]>([]);
  useEffect(() => { supabase.from("reports").select("id,report_code,exam,score,created_at").order("created_at", { ascending: false }).limit(50).then(({ data }) => setRows(data ?? [])); }, []);
  return (
    <Card className="p-0 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted/50"><tr><th className="text-left p-3">Code</th><th className="text-left p-3">Exam</th><th className="text-left p-3">Score</th><th className="text-left p-3">Created</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id} className="border-t border-border"><td className="p-3">{r.report_code}</td><td className="p-3">{r.exam}</td><td className="p-3">{r.score}</td><td className="p-3">{new Date(r.created_at).toLocaleString()}</td></tr>)}</tbody>
      </table>
    </Card>
  );
}
