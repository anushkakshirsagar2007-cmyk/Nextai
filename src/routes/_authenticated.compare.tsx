import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GitCompareArrows, X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/compare")({
  head: () => ({ meta: [{ title: "Compare colleges — NextCollege AI" }] }),
  component: ComparePage,
});

type College = { id: string; name: string; short_name: string | null; city: string; state: string; type: string; fees_per_year: number | null; avg_package_lpa: number | null; highest_package_lpa: number | null; ranking_nirf: number | null };

function ComparePage() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<College[]>([]);
  const [selected, setSelected] = useState<College[]>([]);

  useEffect(() => {
    if (q.length < 2) { setResults([]); return; }
    supabase.from("colleges").select("id,name,short_name,city,state,type,fees_per_year,avg_package_lpa,highest_package_lpa,ranking_nirf").ilike("name", `%${q}%`).limit(8).then(({ data }) => setResults((data ?? []) as College[]));
  }, [q]);

  function add(c: College) {
    if (selected.length >= 4 || selected.some((s) => s.id === c.id)) return;
    setSelected([...selected, c]); setQ("");
  }
  function remove(id: string) { setSelected(selected.filter((s) => s.id !== id)); }

  const rows: [string, keyof College | ((c: College) => React.ReactNode)][] = [
    ["City", (c) => `${c.city}, ${c.state}`],
    ["Type", "type"],
    ["NIRF Rank", (c) => c.ranking_nirf ?? "—"],
    ["Fees/year", (c) => c.fees_per_year ? `₹${c.fees_per_year}` : "—"],
    ["Avg package", (c) => c.avg_package_lpa ? `${c.avg_package_lpa} LPA` : "—"],
    ["Highest pkg", (c) => c.highest_package_lpa ? `${c.highest_package_lpa} LPA` : "—"],
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold flex items-center gap-2"><GitCompareArrows className="size-6 text-primary" /> Compare colleges</h1>
        <p className="text-sm text-muted-foreground">Add up to 4 colleges to compare side by side.</p>
      </div>
      <div className="relative max-w-md">
        <Input placeholder="Search a college…" value={q} onChange={(e) => setQ(e.target.value)} />
        {results.length > 0 && (
          <Card className="absolute z-10 mt-1 w-full p-1">
            {results.map((r) => (
              <button key={r.id} type="button" onClick={() => add(r)} className="w-full text-left px-3 py-2 hover:bg-muted rounded-md text-sm">
                {r.short_name ?? r.name} <span className="text-xs text-muted-foreground">· {r.city}</span>
              </button>
            ))}
          </Card>
        )}
      </div>
      {selected.length === 0 ? (
        <Card className="p-10 text-center text-muted-foreground">Add colleges to start comparing.</Card>
      ) : (
        <Card className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-3"></th>
                {selected.map((c) => (
                  <th key={c.id} className="p-3 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-medium">{c.short_name ?? c.name}</div>
                        <Badge variant="outline" className="mt-1">{c.type}</Badge>
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => remove(c.id)}><X className="size-4" /></Button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, key]) => (
                <tr key={label} className="border-t border-border">
                  <td className="p-3 text-xs uppercase text-muted-foreground">{label}</td>
                  {selected.map((c) => (
                    <td key={c.id} className="p-3">{typeof key === "function" ? key(c) : (c[key] ?? "—") as React.ReactNode}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
