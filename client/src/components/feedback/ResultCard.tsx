import { motion, AnimatePresence } from "framer-motion";
import { Copy, Check, MessageSquareQuote, Sparkles } from "lucide-react";
import { useState } from "react";
import { clsx } from "clsx";

async function copyToClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const el = document.createElement("textarea");
    el.value = text;
    el.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none;";
    document.body.appendChild(el);
    el.focus();
    el.select();
    try { document.execCommand("copy"); } catch {}
    document.body.removeChild(el);
  }
}

interface ResultCardProps {
  feedback: string | null;
}

export function ResultCard({ feedback }: ResultCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!feedback) return;
    await copyToClipboard(feedback);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence mode="wait">
      {feedback && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="h-full"
        >
          <div data-testid="card-result" className="h-full glass-card rounded-2xl p-8 border-l-4 border-l-primary relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={handleCopy}
                className="p-2 rounded-lg bg-background/80 hover:bg-background text-muted-foreground hover:text-primary transition-colors shadow-sm border border-border/50"
                title="Copy to clipboard"
              >
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              </button>
            </div>
            
            <div className="flex items-start gap-4 mb-4">
              <div className="p-3 rounded-xl bg-primary/10 text-primary shrink-0">
                <MessageSquareQuote className="size-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold font-display text-foreground">Generated Feedback</h3>
                <p className="text-sm text-muted-foreground">Ready to use in your evaluation report</p>
              </div>
            </div>

            <div className="prose prose-stone dark:prose-invert max-w-none">
              <p data-testid="text-feedback-result" className="text-lg leading-relaxed text-foreground/90 whitespace-pre-wrap">
                {feedback}
              </p>
            </div>
            
            <div className="mt-6 pt-6 border-t border-border flex justify-end">
               <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                 AI Generated • Professional Tone
               </span>
            </div>
          </div>
        </motion.div>
      )}
      
      {!feedback && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 rounded-2xl border-2 border-dashed border-border/60 bg-background/30"
        >
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Sparkles className="size-8 text-muted-foreground/50" />
          </div>
          <h3 className="text-lg font-semibold text-muted-foreground">No feedback yet</h3>
          <p className="text-sm text-muted-foreground/70 max-w-xs mt-2">
            Enter an interview question and select a sentiment to generate professional feedback instantly.
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
