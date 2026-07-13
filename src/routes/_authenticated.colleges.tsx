import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart, ExternalLink, MapPin } from "lucide-react";

export const Route = createFileRoute("/_authenticated/colleges")({
  head: () => ({ meta: [{ title: "Browse colleges — NextCollege AI" }] }),
  component: CollegesPage,
});

type College = {
  id: string; name: string; short_name: string | null; city: string; state: string; type: string;
  fees_per_year: number | null; avg_package_lpa: number | null; ranking_nirf: number | null;
  website: string | null; highlights: string[] | null; description: string | null;
};

function CollegesPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<College[] | null>(null);
  const [q, setQ] = useState("");
  const [favs, setFavs] = useState<Set<string>>(new Set());

  useEffect(() => {
    supabase.from("colleges").select("*").order("ranking_nirf", { ascending: true, nullsFirst: false }).then(({ data }) => setRows((data ?? []) as College[]));
    if (user) supabase.from("favorites").select("college_id").eq("user_id", user.id).then(({ data }) => setFavs(new Set((data ?? []).map((r) => r.college_id))));
  }, [user]);

  async function toggle(id: string) {
    if (!user) return;
    if (favs.has(id)) {
      await supabase.from("favorites").delete().eq("user_id", user.id).eq("college_id", id);
      const s = new Set(favs); s.delete(id); setFavs(s);
    } else {
      await supabase.from("favorites").insert({ user_id: user.id, college_id: id });
      setFavs(new Set(favs).add(id));
    }
  }

  const filtered = (rows ?? []).filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase()) || r.city.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Browse colleges</h1>
        <p className="text-sm text-muted-foreground">Explore the full database and bookmark favorites.</p>
      </div>
      <Input placeholder="Search by name or city…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-md" />
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((c) => (
          <Card key={c.id} className="p-5 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex gap-2 items-center">
                  {c.ranking_nirf && <Badge variant="outline">NIRF #{c.ranking_nirf}</Badge>}
                  <Badge variant="secondary">{c.type}</Badge>
                </div>
                <h3 className="mt-2 font-semibold">{c.short_name ?? c.name}</h3>
                <p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="size-3" />{c.city}, {c.state}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => toggle(c.id)} className={favs.has(c.id) ? "text-rose-400" : ""}>
                <Heart className={`size-4 ${favs.has(c.id) ? "fill-current" : ""}`} />
              </Button>
            </div>
            {c.description && <p className="text-xs text-muted-foreground line-clamp-3">{c.description}</p>}
            <div className="flex gap-2 text-xs text-muted-foreground">
              {c.fees_per_year && <span>₹{c.fees_per_year}/yr</span>}
              {c.avg_package_lpa && <span>· {c.avg_package_lpa} LPA avg</span>}
            </div>
            {c.website && <a href={c.website} target="_blank" rel="noreferrer" className="text-xs text-primary inline-flex items-center gap-1 hover:underline">Website <ExternalLink className="size-3" /></a>}
          </Card>
        ))}
      </div>
    </div>
  );
}
