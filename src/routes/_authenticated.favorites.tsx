import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Heart } from "lucide-react";

export const Route = createFileRoute("/_authenticated/favorites")({
  head: () => ({ meta: [{ title: "Favorites — NextCollege AI" }] }),
  component: FavoritesPage,
});

type Row = { id: string; college_id: string; colleges: { id: string; name: string; short_name: string | null; city: string; state: string; type: string } };

function FavoritesPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  useEffect(() => {
    if (!user) return;
    supabase.from("favorites").select("id,college_id,colleges(id,name,short_name,city,state,type)").eq("user_id", user.id).then(({ data }) => setRows((data ?? []) as unknown as Row[]));
  }, [user]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold flex items-center gap-2"><Heart className="size-6 text-rose-400" /> Favorites</h1>
        <p className="text-sm text-muted-foreground">Colleges you bookmarked.</p>
      </div>
      {rows.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">Nothing yet — bookmark colleges from Results or Browse.</Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.map((r) => (
            <Card key={r.id} className="p-5">
              <h3 className="font-semibold">{r.colleges.short_name ?? r.colleges.name}</h3>
              <p className="text-xs text-muted-foreground">{r.colleges.city}, {r.colleges.state} · {r.colleges.type}</p>
            </Card>
          ))}
        </div>
      )}
      <div className="text-xs text-muted-foreground"><Link to="/colleges" className="hover:text-foreground">← Browse all colleges</Link></div>
    </div>
  );
}
