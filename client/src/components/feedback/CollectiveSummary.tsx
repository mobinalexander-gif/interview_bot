import { useState } from "react";
import { useCollectiveFeedback, useFeedbackHistory } from "@/hooks/use-feedback";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, BarChart3, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CollectiveSummary() {
  const { data: history } = useFeedbackHistory();
  const collectiveMutation = useCollectiveFeedback();
  const [summary, setSummary] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const hasHistory = history && history.length > 0;

  const handleGenerate = () => {
    collectiveMutation.mutate(10, {
      onSuccess: (data) => {
        setSummary(data.feedback);
      },
    });
  };

  const handleCopy = () => {
    if (!summary) return;
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!hasHistory) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="size-5 text-primary" />
          <h2 className="text-2xl font-display font-bold text-foreground">
            Collective Summary
          </h2>
        </div>
        <Button
          data-testid="button-generate-summary"
          onClick={handleGenerate}
          disabled={collectiveMutation.isPending}
        >
          {collectiveMutation.isPending ? (
            <>
              <Loader2 className="animate-spin size-4" />
              <span>Generating...</span>
            </>
          ) : (
            <>
              <BarChart3 className="size-4" />
              <span>Generate Summary</span>
            </>
          )}
        </Button>
      </div>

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
