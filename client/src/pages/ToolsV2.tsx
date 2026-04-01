import { Header } from "@/components/layout/Header";
import { Card } from "@/components/ui/card";
import { ScreenReaderV2 } from "@/components/feedback/ScreenReaderV2";
import { Monitor, Circle, Star, Copy, Zap, Keyboard } from "lucide-react";

export default function ToolsV2() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans">
      <Header />

      <main className="container mx-auto px-4 py-12 md:py-20">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-4">
            <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary mb-4">
              New Version · Beta
            </span>
            <h1
              data-testid="text-page-title"
              className="text-3xl md:text-4xl font-display font-bold text-foreground mb-4"
            >
              Screen <span className="text-gradient">Reader</span> V2
            </h1>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              Star ratings, keyboard shortcuts, and a floating window mode — stay on the interview page the whole time.
            </p>
          </div>

          <Card className="p-6 md:p-8 mb-8">
            <h2 className="text-xl font-display font-bold text-foreground mb-4 flex items-center gap-2">
              <Zap className="size-5 text-primary" />
              How It Works
            </h2>
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">1</div>
                <div>
                  <p className="font-medium text-foreground flex items-center gap-2">
                    Open as floating window
                    <Monitor className="size-4 text-muted-foreground" />
                  </p>
                  <p className="text-sm text-muted-foreground">Click "Open as Floating Window" and position it over your interview page using your OS window snap.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">2</div>
                <div>
                  <p className="font-medium text-foreground flex items-center gap-2">
                    Share screen & record
                    <Circle className="size-4 text-muted-foreground" />
                  </p>
                  <p className="text-sm text-muted-foreground">Share the interview tab and record for 10 seconds while scrolling. AI captures all questions across every frame.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">3</div>
                <div>
                  <p className="font-medium text-foreground flex items-center gap-2">
                    Rate with stars
                    <Star className="size-4 text-yellow-500 fill-yellow-400" />
                  </p>
                  <p className="text-sm text-muted-foreground">
                    1–2 stars = constructive feedback &nbsp;·&nbsp; 3 stars = balanced &nbsp;·&nbsp; 4–5 stars = excellent.
                    Feedback auto-generates on click.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">4</div>
                <div>
                  <p className="font-medium text-foreground flex items-center gap-2">
                    Paste with keyboard shortcuts
                    <Keyboard className="size-4 text-muted-foreground" />
                    <Copy className="size-4 text-muted-foreground" />
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Double-tap <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-xs">aa</kbd> to copy Q1, <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-xs">bb</kbd> for Q2, <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-xs">cc</kbd> for Q3… up to <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-xs">zz</kbd> for Q26. Paste straight into the interview page.
                  </p>
                </div>
              </div>
            </div>
          </Card>

          <ScreenReaderV2 />
        </div>
      </main>

      <footer className="py-8 text-center text-sm text-muted-foreground bg-white dark:bg-black/20 border-t border-border mt-auto">
        <p>&copy; 2024 ReviewAI. Built for professional interviewers.</p>
      </footer>
    </div>
  );
}
