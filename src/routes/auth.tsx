import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in — NextCollege" }, { name: "description", content: "Sign in or create your NextCollege account." }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard" });
    });
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (tab === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/dashboard`, data: { full_name: fullName } },
        });
        if (error) throw error;
        toast.success("Welcome to NextCollege!");
        navigate({ to: "/dashboard" });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/dashboard" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Auth failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      <div className="hidden md:flex relative overflow-hidden items-center justify-center p-12"
        style={{ background: "radial-gradient(60% 60% at 30% 30%, oklch(0.35 0.18 264 / 0.55), transparent), radial-gradient(60% 60% at 80% 70%, oklch(0.4 0.2 300 / 0.45), transparent), oklch(0.15 0.03 265)" }}>
        <div className="max-w-md text-white/90 relative">
          <div className="flex items-center gap-2 mb-8">
            <div className="size-9 rounded-lg bg-white/10 grid place-items-center backdrop-blur">
              <Sparkles className="size-5" />
            </div>
            <span className="font-semibold text-lg">NextCollege AI</span>
          </div>
          <h2 className="text-3xl font-semibold leading-tight">Your AI-powered college counselor</h2>
          <p className="mt-4 text-white/70">Dream, Moderate and Safe recommendations tailored to your exam score, category and preferences.</p>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md p-6">
          <Link to="/" className="text-xs text-muted-foreground hover:text-foreground">← Back to home</Link>
          <h1 className="mt-4 text-2xl font-semibold">Welcome</h1>
          <p className="text-sm text-muted-foreground">Sign in to get personalised college recommendations.</p>

          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="mt-6">
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Create account</TabsTrigger>
            </TabsList>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <TabsContent value="signup" className="space-y-4 mt-0">
                <div>
                  <Label htmlFor="fullName">Full name</Label>
                  <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Aarav Sharma" required={tab === "signup"} />
                </div>
              </TabsContent>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" required minLength={6} />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Please wait…" : tab === "signin" ? "Sign in" : "Create account"}
              </Button>
            </form>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}
