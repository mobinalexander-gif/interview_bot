import { useFeedbackHistory } from "@/hooks/use-feedback";
import { formatDistanceToNow } from "date-fns";
import { Loader2, Clock, ThumbsUp, ThumbsDown } from "lucide-react";
import { motion } from "framer-motion";
import { clsx } from "clsx";

export function HistoryList() {
  const { data: history, isLoading } = useFeedbackHistory();

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="animate-spin text-primary size-8" />
      </div>
    );
  }

  if (!history?.length) {
    return null;
  }

  return (
    <div id="history" className="space-y-6">
      <div className="flex items-center gap-2 mb-6">
        <Clock className="size-5 text-primary" />
        <h2 className="text-2xl font-display font-bold text-foreground">Recent History</h2>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {history.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="group bg-card hover:bg-card/80 border border-border hover:border-primary/20 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col h-full"
          >
            <div className="flex items-start justify-between mb-3">
              <span className={clsx(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wide",
                item.sentiment === "positive" 
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" 
                  : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
              )}>
                {item.sentiment === "positive" ? <ThumbsUp className="size-3" /> : <ThumbsDown className="size-3" />}
                {item.sentiment}
              </span>
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
              </span>
            </div>
            
            <div className="space-y-3 flex-1">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Question</p>
                <p className="text-sm font-medium text-foreground line-clamp-2" title={item.question}>
                  {item.question}
                </p>
              </div>
              
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Feedback</p>
                <p className="text-sm text-foreground/80 leading-relaxed line-clamp-4 group-hover:line-clamp-none transition-all duration-300">
                  {item.feedback}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
