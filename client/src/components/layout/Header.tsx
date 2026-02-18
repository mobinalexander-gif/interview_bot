import { Link } from "wouter";
import { Sparkles } from "lucide-react";

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Sparkles className="size-5 text-primary" />
          </div>
          <span className="font-display font-bold text-xl tracking-tight">
            ReviewAI
          </span>
        </div>
        
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
          <Link href="/" className="hover:text-primary transition-colors">Generator</Link>
          <Link href="/tools" className="hover:text-primary transition-colors" data-testid="link-tools">Screen Reader</Link>
          <a href="#history" className="hover:text-primary transition-colors">History</a>
        </nav>

        <div className="flex items-center gap-4">
          <button className="text-sm font-medium text-primary hover:text-primary/80 transition-colors">
            Sign In
          </button>
          <button className="hidden sm:block px-4 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 transition-all">
            Get Started
          </button>
        </div>
      </div>
    </header>
  );
}
