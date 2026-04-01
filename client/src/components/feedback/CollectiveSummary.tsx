import { useState } from "react";
import { useCollectiveFeedback, useFeedbackHistory } from "@/hooks/use-feedback";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, BarChart3, Copy, Check, ThumbsUp, ThumbsDown } from "lucide-react";
import { Button } from "@/components/ui/button";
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

export function CollectiveSummary() {
  const { data: history } = useFeedbackHistory();
  const collectiveMutation = useCollectiveFeedback();
  const [summary, setSummary] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sentiment, setSentiment] = useState<"positive" | "negative" | null>(null);

  const hasHistory = history && history.length > 0;

  const handleGenerate = () => {
    if (!sentiment) return;
    collectiveMutation.mutate(
      { sentiment },
      {
        onSuccess: (data) => {
          setSummary(data.feedback);
        },
      }
    );
  };

  const handleCopy = async () => {
    if (!summary) return;
    await copyToClipboard(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!hasHistory) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-2">
        <BarChart3 className="size-5 text-primary" />
        <h2 className="text-2xl font-display font-bold text-foreground">
          Collective Summary
        </h2>
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground mb-3">
          Candidate Response Sentiment
        </label>
        <div className="grid grid-cols-2 gap-4 max-w-md">
          <button
            data-testid="button-summary-positive"
            type="button"
            onClick={() => setSentiment("positive")}
            className={clsx(
              "relative group flex flex-col items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all duration-200",
              sentiment === "positive"
                ? "border-green-500 bg-green-50/50 dark:bg-green-900/20"
                : "border-border hover:border-green-200 bg-background/50 hover:bg-green-50/30"
            )}
          >
            <div className={clsx(
              "p-3 rounded-full transition-colors",
              sentiment === "positive" ? "bg-green-100 text-green-600" : "bg-muted text-muted-foreground group-hover:bg-green-100 group-hover:text-green-600"
            )}>
              <ThumbsUp className="size-6" />
            </div>
            <span className={clsx("font-medium", sentiment === "positive" ? "text-green-700" : "text-muted-foreground")}>
              Positive
            </span>
            {sentiment === "positive" && (
              <motion.div layoutId="summary-check" className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-500" />
            )}
          </button>

          <button
            data-testid="button-summary-negative"
            type="button"
            onClick={() => setSentiment("negative")}
            className={clsx(
              "relative group flex flex-col items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all duration-200",
              sentiment === "negative"
                ? "border-red-500 bg-red-50/50 dark:bg-red-900/20"
                : "border-border hover:border-red-200 bg-background/50 hover:bg-red-50/30"
            )}
          >
            <div className={clsx(
              "p-3 rounded-full transition-colors",
              sentiment === "negative" ? "bg-red-100 text-red-600" : "bg-muted text-muted-foreground group-hover:bg-red-100 group-hover:text-red-600"
            )}>
              <ThumbsDown className="size-6" />
            </div>
            <span className={clsx("font-medium", sentiment === "negative" ? "text-red-700" : "text-muted-foreground")}>
              Negative
            </span>
            {sentiment === "negative" && (
              <motion.div layoutId="summary-check" className="absolute top-3 right-3 w-2 h-2 rounded-full bg-red-500" />
            )}
          </button>
        </div>
      </div>

      <Button
        data-testid="button-generate-summary"
        onClick={handleGenerate}
        disabled={!sentiment || collectiveMutation.isPending}
        className="w-full max-w-md"
        size="lg"
      >
        {collectiveMutation.isPending ? (
          <>
            <Loader2 className="animate-spin size-4" />
            <span>Generating Summary...</span>
          </>
        ) : (
          <>
            <BarChart3 className="size-4" />
            <span>Generate Summary</span>
          </>
        )}
      </Button>

      <AnimatePresence mode="wait">
        {summary && (
          <motion.div
            data-testid="card-collective-summary"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-card rounded-2xl p-6 md:p-8 border-l-4 border-l-accent relative group"
          >
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                data-testid="button-copy-summary"
                variant="outline"
                size="icon"
                onClick={handleCopy}
                title="Copy to clipboard"
              >
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              </Button>
            </div>

            <p
              data-testid="text-collective-summary"
              className="text-lg leading-relaxed text-foreground/90 whitespace-pre-wrap"
            >
              {summary}
            </p>

            <div className="mt-6 pt-4 border-t border-border flex justify-end">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                AI Generated • Interview Summary
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
