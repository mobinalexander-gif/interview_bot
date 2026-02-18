import { Header } from "@/components/layout/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { Copy, Check, Zap, MousePointer, ThumbsUp, ThumbsDown, FileText } from "lucide-react";
import screenshotPath from "@assets/image_1771417520524.png";

export default function Tools() {
  const [copied, setCopied] = useState(false);
  const [bookmarkletCode, setBookmarkletCode] = useState("");

  useEffect(() => {
    const base = window.location.origin;
    setBookmarkletCode(
      `javascript:void((function(){var s=document.createElement('script');s.src='${base}/api/bookmarklet.js?t='+Date.now();document.body.appendChild(s)})())`
    );
  }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(bookmarkletCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans">
      <Header />

      <main className="container mx-auto px-4 py-12 md:py-20">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground mb-4">
              Interview Page <span className="text-gradient">Assistant</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              Add AI-powered feedback directly to your interview page. No copy-pasting needed.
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
                  <p className="font-medium text-foreground">Install the bookmarklet</p>
                  <p className="text-sm text-muted-foreground">Drag the button below to your browser's bookmarks bar, or copy the code and create a bookmark manually.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">2</div>
                <div>
                  <p className="font-medium text-foreground">Go to your interview page</p>
                  <p className="text-sm text-muted-foreground">Open the interview page where you see questions with feedback textareas.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">3</div>
                <div>
                  <p className="font-medium text-foreground">Click the bookmarklet</p>
                  <p className="text-sm text-muted-foreground">ReviewAI controls will appear next to each question's feedback area.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">4</div>
                <div>
                  <p className="font-medium text-foreground flex items-center gap-2">
                    Select sentiment and generate
                    <ThumbsUp className="size-4 text-green-500" />
                    <ThumbsDown className="size-4 text-red-500" />
                  </p>
                  <p className="text-sm text-muted-foreground">Click thumbs up or thumbs down, then hit "AI Fill" to auto-fill the feedback.</p>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6 md:p-8 mb-8">
            <h2 className="text-xl font-display font-bold text-foreground mb-4 flex items-center gap-2">
              <MousePointer className="size-5 text-primary" />
              Install Bookmarklet
            </h2>

            <p className="text-sm text-muted-foreground mb-4">
              Drag this button to your bookmarks bar:
            </p>

            {bookmarkletCode && (
              <div className="mb-6">
                <a
                  data-testid="link-bookmarklet"
                  href={bookmarkletCode}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-lg cursor-grab"
                  onClick={(e) => e.preventDefault()}
                  draggable
                >
                  <Zap className="size-4" />
                  ReviewAI Assistant
                </a>
                <p className="text-xs text-muted-foreground mt-2">
                  Drag this to your bookmarks bar. If dragging doesn't work, right-click and "Bookmark This Link".
                </p>
              </div>
            )}

            <div className="border-t border-border pt-4">
              <p className="text-sm text-muted-foreground mb-2">
                Or copy the bookmarklet code manually:
              </p>
              <div className="flex items-center gap-2">
                <code
                  data-testid="text-bookmarklet-code"
                  className="flex-1 text-xs bg-muted p-3 rounded-lg overflow-x-auto whitespace-nowrap text-foreground/80 font-mono"
                >
                  {bookmarkletCode}
                </code>
                <Button
                  data-testid="button-copy-bookmarklet"
                  variant="outline"
                  size="icon"
                  onClick={handleCopy}
                >
                  {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                </Button>
              </div>
            </div>
          </Card>

          <Card className="p-6 md:p-8">
            <h2 className="text-xl font-display font-bold text-foreground mb-4 flex items-center gap-2">
              <FileText className="size-5 text-primary" />
              What It Looks Like
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              The bookmarklet detects questions on your interview page and adds thumbs up/down buttons with an "AI Fill" button next to each feedback area.
            </p>
            <div className="rounded-xl overflow-hidden border border-border">
              <img
                src={screenshotPath}
                alt="Interview page example showing questions with feedback areas"
                className="w-full"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Example interview page. The ReviewAI controls will appear above each feedback textarea.
            </p>
          </Card>
        </div>
      </main>

      <footer className="py-8 text-center text-sm text-muted-foreground bg-white dark:bg-black/20 border-t border-border mt-auto">
        <p>&copy; 2024 ReviewAI. Built for professional interviewers.</p>
      </footer>
    </div>
  );
}
