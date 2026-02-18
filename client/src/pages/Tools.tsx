import { Header } from "@/components/layout/Header";
import { Card } from "@/components/ui/card";
import { ScreenReader } from "@/components/feedback/ScreenReader";
import { Monitor, Circle, ThumbsUp, ThumbsDown, Copy, Zap } from "lucide-react";

export default function Tools() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans">
      <Header />

      <main className="container mx-auto px-4 py-12 md:py-20">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h1
              data-testid="text-page-title"
              className="text-3xl md:text-4xl font-display font-bold text-foreground mb-4"
            >
              Screen <span className="text-gradient">Reader</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              Share your interview page, and AI will read the questions for you.
              No scripts or extensions needed.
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
                    Share your screen
                    <Monitor className="size-4 text-muted-foreground" />
                  </p>
                  <p className="text-sm text-muted-foreground">Click "Share Screen" and select the tab with your interview page.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">2</div>
                <div>
                  <p className="font-medium text-foreground flex items-center gap-2">
                    Record & scroll
                    <Circle className="size-4 text-muted-foreground" />
                  </p>
                  <p className="text-sm text-muted-foreground">Hit "Record (5s)" and scroll through all the questions. Frames are captured every second so nothing is missed.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">3</div>
                <div>
                  <p className="font-medium text-foreground flex items-center gap-2">
                    Rate and generate
                    <ThumbsUp className="size-4 text-green-500" />
                    <ThumbsDown className="size-4 text-red-500" />
                  </p>
                  <p className="text-sm text-muted-foreground">Select thumbs up or down for each question, then generate AI feedback.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">4</div>
                <div>
                  <p className="font-medium text-foreground flex items-center gap-2">
                    Copy & paste
                    <Copy className="size-4 text-muted-foreground" />
                  </p>
                  <p className="text-sm text-muted-foreground">Copy the generated feedback and paste it into your interview page.</p>
                </div>
              </div>
            </div>
          </Card>

          <ScreenReader />
        </div>
      </main>

      <footer className="py-8 text-center text-sm text-muted-foreground bg-white dark:bg-black/20 border-t border-border mt-auto">
        <p>&copy; 2024 ReviewAI. Built for professional interviewers.</p>
      </footer>
    </div>
  );
}
