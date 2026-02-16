import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { FeedbackForm } from "@/components/feedback/FeedbackForm";
import { ResultCard } from "@/components/feedback/ResultCard";
import { HistoryList } from "@/components/feedback/HistoryList";
import { CollectiveSummary } from "@/components/feedback/CollectiveSummary";

export default function Home() {
  const [currentFeedback, setCurrentFeedback] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans">
      <Header />
      
      <main className="container mx-auto px-4 py-12 md:py-20">
        <div className="max-w-4xl mx-auto text-center mb-16">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground mb-6 leading-tight">
            Craft Perfect Interview <br className="hidden md:block" />
            <span className="text-gradient">Feedback Instantly</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Transform quick impressions into professional, constructive, and actionable interview evaluations with the power of AI.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 mb-20 items-stretch">
          <div className="lg:h-full">
            <FeedbackForm onSuccess={setCurrentFeedback} />
          </div>
          <div className="lg:h-full">
            <ResultCard feedback={currentFeedback} />
          </div>
        </div>

        <div className="border-t border-border pt-16">
          <HistoryList />
        </div>

        <div className="border-t border-border pt-16 mt-8">
          <CollectiveSummary />
        </div>
      </main>
      
      <footer className="py-8 text-center text-sm text-muted-foreground bg-white dark:bg-black/20 border-t border-border mt-auto">
        <p>© 2024 ReviewAI. Built for professional interviewers.</p>
      </footer>
    </div>
  );
}
