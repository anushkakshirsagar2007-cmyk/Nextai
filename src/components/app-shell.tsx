import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useAuth, useIsAdmin } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LogOut, Sparkles, LayoutDashboard, MessageSquare, Building2, Heart, GitCompareArrows, History, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { ReactNode } from "react";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/chat", label: "AI Counselor", icon: MessageSquare },
  { to: "/colleges", label: "Colleges", icon: Building2 },
  { to: "/compare", label: "Compare", icon: GitCompareArrows },
  { to: "/favorites", label: "Favorites", icon: Heart },
  { to: "/history", label: "History", icon: History },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const isAdmin = useIsAdmin(user?.id);
  const navigate = useNavigate();
  const location = useLocation();

  async function signOut() {
    await supabase.auth.signOut();
    toast.success("Signed out");
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen flex">
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-border bg-sidebar">
        <div className="p-5 border-b border-sidebar-border">
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="size-9 rounded-lg bg-primary/15 grid place-items-center ring-1 ring-primary/30">
              <Sparkles className="size-5 text-primary" />
            </div>
            <div>
              <div className="font-semibold tracking-tight">NextCollege</div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">AI Counselor</div>
            </div>
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {nav.map((n) => {
            const active = location.pathname.startsWith(n.to);
            const Icon = n.icon;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon className="size-4" />
                {n.label}
              </Link>
            );
          })}
          {isAdmin && (
            <Link
              to="/admin"
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                location.pathname.startsWith("/admin")
                  ? "bg-primary/15 text-primary"
                  : "text-primary/80 hover:bg-primary/10",
              )}
            >
              <Shield className="size-4" />
              Admin
            </Link>
          )}
        </nav>
        <div className="p-3 border-t border-sidebar-border">
          <div className="flex items-center gap-3 rounded-lg p-2">
            <div className="size-9 rounded-full bg-primary/20 grid place-items-center text-primary font-medium">
              {user?.email?.[0]?.toUpperCase() ?? "?"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm truncate">{user?.email}</div>
              <div className="text-[10px] text-muted-foreground">{isAdmin ? "Admin" : "Student"}</div>
            </div>
            <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out">
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="md:hidden flex items-center justify-between px-4 h-14 border-b border-border">
          <Link to="/dashboard" className="flex items-center gap-2">
            <Sparkles className="size-5 text-primary" />
            <span className="font-semibold">NextCollege</span>
          </Link>
          <Button variant="ghost" size="icon" onClick={signOut}><LogOut className="size-4" /></Button>
        </header>
        <main className="p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
