import { useState } from "react";
import { useGenerateFeedback } from "@/hooks/use-feedback";
import { motion } from "framer-motion";
import { Loader2, ThumbsUp, ThumbsDown, Sparkles } from "lucide-react";
import { clsx } from "clsx";

interface FeedbackFormProps {
  onSuccess: (feedback: string) => void;
}

export function FeedbackForm({ onSuccess }: FeedbackFormProps) {
  const [question, setQuestion] = useState("");
  const [sentiment, setSentiment] = useState<"positive" | "negative" | null>(null);
  const generateMutation = useGenerateFeedback();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question || !sentiment) return;

    generateMutation.mutate(
      { question, sentiment },
      {
        onSuccess: (data) => {
          onSuccess(data.feedback);
        },
      }
    );
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-2xl p-6 md:p-8"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Interview Question
          </label>
          <textarea
            data-testid="input-question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., Tell me about a time you faced a significant challenge at work..."
            className="w-full h-32 px-4 py-3 rounded-xl border border-input bg-background/50 placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-3">
            Candidate Response Sentiment
          </label>
          <div className="grid grid-cols-2 gap-4">
            <button
              data-testid="button-positive"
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
                <motion.div layoutId="check" className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-500" />
              )}
            </button>

            <button
              data-testid="button-negative"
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
                <motion.div layoutId="check" className="absolute top-3 right-3 w-2 h-2 rounded-full bg-red-500" />
              )}
            </button>
          </div>
        </div>

        <button
          data-testid="button-submit-feedback"
          type="submit"
          disabled={!question || !sentiment || generateMutation.isPending}
          className="w-full relative overflow-hidden group px-6 py-4 rounded-xl bg-primary text-primary-foreground font-semibold text-lg shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none transition-all duration-300"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-primary via-blue-500 to-primary opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="relative flex items-center justify-center gap-2">
            {generateMutation.isPending ? (
              <>
                <Loader2 className="animate-spin size-5" />
                <span>Generating Feedback...</span>
              </>
            ) : (
              <>
                <Sparkles className="size-5" />
                <span>Enhance Feedback</span>
              </>
            )}
          </div>
        </button>
      </form>
    </motion.div>
  );
}
