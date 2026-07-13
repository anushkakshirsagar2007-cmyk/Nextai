import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Target, GraduationCap, FileDown, MessageSquare, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NextCollege — Maharashtra college guidance for MHT CET, JEE & DSE" },
      { name: "description", content: "Get Dream, Moderate & Safe college picks for Pune, Mumbai, Nashik, Nagpur, Sambhaji Nagar and broader Maharashtra. Download personalised PDF reports and explore college data." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/70 border-b border-border/60">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 h-16">
          <Link to="/" className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-primary/15 grid place-items-center ring-1 ring-primary/30">
              <GraduationCap className="size-4 text-primary" />
            </div>
            <span className="font-semibold tracking-tight">NextCollege</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#how" className="hover:text-foreground">How it works</a>
            <a href="#exams" className="hover:text-foreground">Exams</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/auth"><Button variant="ghost" size="sm">Sign in</Button></Link>
            <Link to="/auth"><Button size="sm">Get started</Button></Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 opacity-70" style={{
          background:
            "radial-gradient(60% 60% at 20% 10%, oklch(0.35 0.15 264 / 0.35), transparent), radial-gradient(50% 50% at 90% 20%, oklch(0.4 0.18 300 / 0.25), transparent)",
        }} />
        <div className="max-w-6xl mx-auto px-6 py-24 md:py-32 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/50 px-3 py-1 text-xs text-muted-foreground mb-6">
            <Sparkles className="size-3 text-primary" /> AI-powered college guidance for India
          </div>
          <h1 className="text-4xl md:text-6xl font-semibold tracking-tight leading-[1.05] max-w-3xl mx-auto">
            Find the <span className="text-primary">right college</span>, backed by data and AI.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
            Enter your MHT CET, JEE Main or DSE score. NextCollege AI classifies colleges into Dream, Moderate and Safe using real cutoffs — with a personalised report you can download.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link to="/auth"><Button size="lg" className="gap-2">Start free <ArrowRight className="size-4" /></Button></Link>
            <a href="#features"><Button size="lg" variant="outline">See how it works</Button></a>
          </div>
          <div className="mt-14 grid grid-cols-3 max-w-2xl mx-auto gap-6 text-sm text-muted-foreground">
            <div><div className="text-2xl font-semibold text-foreground">18+</div>colleges seeded</div>
            <div><div className="text-2xl font-semibold text-foreground">3</div>exam tracks</div>
            <div><div className="text-2xl font-semibold text-foreground">AI</div>counselor chat</div>
          </div>
        </div>
      </section>

      <section id="features" className="max-w-6xl mx-auto px-6 py-20 grid md:grid-cols-3 gap-6">
        {[
          { icon: Target, title: "Dream · Moderate · Safe", body: "Every recommendation is categorised by realistic admission probability from past cutoffs." },
          { icon: MessageSquare, title: "Counselor chat", body: "Ask follow-ups about any recommendation. The assistant knows your profile." },
          { icon: FileDown, title: "Downloadable report", body: "Professional PDF with logo, disclaimers, and a unique report ID. Plus CSV export." },
          { icon: GraduationCap, title: "Made for Indian exams", body: "MHT CET, JEE Main (NIT/IIIT) and DSE Diploma with category-aware quotas." },
          { icon: ShieldCheck, title: "Private & secure", body: "Your reports are protected with row-level security. Only you can see them." },
          { icon: Sparkles, title: "Beautiful & fast", body: "A modern, ChatGPT-style experience — dark by default, smooth by design." },
        ].map((f) => (
          <div key={f.title} className="rounded-2xl border border-border bg-card/40 p-6 hover:bg-card/70 transition-colors">
            <div className="size-10 rounded-lg bg-primary/15 grid place-items-center ring-1 ring-primary/30 mb-4">
              <f.icon className="size-5 text-primary" />
            </div>
            <div className="font-medium">{f.title}</div>
            <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
          </div>
        ))}
      </section>

      <section id="how" className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-semibold tracking-tight text-center">Three steps to your shortlist</h2>
        <div className="mt-10 grid md:grid-cols-3 gap-6">
          {[
            ["1", "Tell us about you", "Exam, score/rank, category, preferred branches and cities."],
            ["2", "AI analyses cutoffs", "We match against thousands of category-wise cutoff rows."],
            ["3", "Get your report", "Beautiful cards, PDF, CSV, and a chat you can ask anything."],
          ].map(([n, t, b]) => (
            <div key={n} className="rounded-2xl border border-border p-6">
              <div className="text-primary text-sm font-semibold">Step {n}</div>
              <div className="mt-2 font-medium">{t}</div>
              <div className="mt-1 text-sm text-muted-foreground">{b}</div>
            </div>
          ))}
        </div>
        <div className="text-center mt-12">
          <Link to="/auth"><Button size="lg">Create your free account</Button></Link>
        </div>
      </section>

      <footer className="border-t border-border/60 py-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} NextCollege · Recommendations are indicative — always verify with official counselling portals.
      </footer>
    </div>
  );
}
