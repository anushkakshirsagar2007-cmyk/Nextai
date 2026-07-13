import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({ meta: [{ title: "Report history — NextCollege AI" }] }),
  component: HistoryPage,
});

type R = { id: string; report_code: string; exam: string; score: number; score_type: string; category: string; created_at: string };

function HistoryPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<R[]>([]);
  useEffect(() => {
    if (!user) return;
    supabase.from("reports").select("id,report_code,exam,score,score_type,category,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).then(({ data }) => setRows((data ?? []) as R[]));
  }, [user]);

  async function remove(id: string) {
    await supabase.from("report_items").delete().eq("report_id", id);
    const { error } = await supabase.from("reports").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setRows(rows.filter((r) => r.id !== id));
    toast.success("Report deleted");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Report history</h1>
        <p className="text-sm text-muted-foreground">Every AI session you've run.</p>
      </div>
      {rows.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">No reports yet.</Card>
      ) : (
        <div className="grid gap-3">
          {rows.map((r) => (
            <Card key={r.id} className="p-4 flex items-center justify-between">
              <div>
                <div className="font-medium">{r.exam.replace("_", " ")} · {r.score} {r.score_type}</div>
                <div className="text-xs text-muted-foreground">{r.report_code} · {r.category} · {new Date(r.created_at).toLocaleString()}</div>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="icon" onClick={() => remove(r.id)}><Trash2 className="size-4" /></Button>
                <Link to="/results/$reportId" params={{ reportId: r.id }}><Button variant="outline">Open <ArrowRight className="size-4 ml-1" /></Button></Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
