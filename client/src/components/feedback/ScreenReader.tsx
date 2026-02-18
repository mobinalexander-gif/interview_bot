import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useGenerateFeedback } from "@/hooks/use-feedback";
import {
  Monitor,
  Camera,
  Loader2,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  Copy,
  Check,
  RotateCcw,
  X,
} from "lucide-react";
import { clsx } from "clsx";

interface DetectedQuestion {
  text: string;
  sentiment: "positive" | "negative" | null;
  feedback: string | null;
  isGenerating: boolean;
  copied: boolean;
}

export function ScreenReader() {
  const [isCapturing, setIsCapturing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [questions, setQuestions] = useState<DetectedQuestion[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const { toast } = useToast();
  const generateMutation = useGenerateFeedback();

  const startCapture = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: "browser" } as any,
        audio: false,
      });
      streamRef.current = stream;
      setIsCapturing(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      stream.getVideoTracks()[0].addEventListener("ended", () => {
        setIsCapturing(false);
        streamRef.current = null;
      });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Screen Share Failed",
        description: "Could not start screen sharing. Please allow access when prompted.",
      });
    }
  }, [toast]);

  const captureFrame = useCallback(async () => {
    if (!streamRef.current) return;

    setIsAnalyzing(true);
    try {
      let dataUrl: string;

      if ("ImageCapture" in window) {
        const track = streamRef.current.getVideoTracks()[0];
        const imageCapture = new (window as any).ImageCapture(track);
        const bitmap = await imageCapture.grabFrame();
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(bitmap, 0, 0);
        dataUrl = canvas.toDataURL("image/png");
      } else {
        const video = document.createElement("video");
        video.srcObject = streamRef.current;
        video.muted = true;
        await video.play();
        await new Promise((r) => setTimeout(r, 200));
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(video, 0, 0);
        dataUrl = canvas.toDataURL("image/png");
        video.pause();
        video.srcObject = null;
      }
      setScreenshotPreview(dataUrl);

      const response = await fetch("/api/analyze-screenshot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl }),
      });

      if (!response.ok) throw new Error("Analysis failed");

      const result = await response.json();
      if (result.questions && result.questions.length > 0) {
        setQuestions(
          result.questions.map((q: string) => ({
            text: q,
            sentiment: null,
            feedback: null,
            isGenerating: false,
            copied: false,
          }))
        );
        toast({
          title: "Questions Detected",
          description: `Found ${result.questions.length} interview question(s).`,
        });
      } else {
        toast({
          variant: "destructive",
          title: "No Questions Found",
          description: "Could not detect interview questions. Try capturing a different area.",
        });
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: "Could not analyze the screenshot. Please try again.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  }, [toast]);

  const stopCapture = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsCapturing(false);
  }, []);

  const setSentiment = (index: number, sentiment: "positive" | "negative") => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, sentiment } : q))
    );
  };

  const generateFeedback = async (index: number) => {
    const q = questions[index];
    if (!q.sentiment) return;

    setQuestions((prev) =>
      prev.map((item, i) => (i === index ? { ...item, isGenerating: true } : item))
    );

    try {
      const result = await generateMutation.mutateAsync({
        question: q.text,
        sentiment: q.sentiment,
      });

      setQuestions((prev) =>
        prev.map((item, i) =>
          i === index
            ? { ...item, feedback: result.feedback, isGenerating: false }
            : item
        )
      );
    } catch {
      setQuestions((prev) =>
        prev.map((item, i) => (i === index ? { ...item, isGenerating: false } : item))
      );
    }
  };

  const copyFeedback = (index: number) => {
    const q = questions[index];
    if (!q.feedback) return;
    navigator.clipboard.writeText(q.feedback);
    setQuestions((prev) =>
      prev.map((item, i) => (i === index ? { ...item, copied: true } : item))
    );
    setTimeout(() => {
      setQuestions((prev) =>
        prev.map((item, i) => (i === index ? { ...item, copied: false } : item))
      );
    }, 2000);
  };

  const reset = () => {
    stopCapture();
    setScreenshotPreview(null);
    setQuestions([]);
  };

  return (
    <div className="space-y-6">
      <Card className="p-6 md:p-8">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-6">
          <h2 className="text-xl font-display font-bold text-foreground flex items-center gap-2">
            <Monitor className="size-5 text-primary" />
            Screen Reader
          </h2>
          {(screenshotPreview || questions.length > 0) && (
            <Button
              data-testid="button-reset-capture"
              variant="outline"
              size="sm"
              onClick={reset}
            >
              <RotateCcw className="size-4 mr-1" />
              Start Over
            </Button>
          )}
        </div>

        {!isCapturing && !screenshotPreview && (
          <div className="text-center py-8">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <Monitor className="size-8 text-primary" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">
              Share Your Interview Page
            </h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
              Share the tab with your interview page, then capture a screenshot.
              AI will read the questions and let you generate feedback for each one.
            </p>
            <Button
              data-testid="button-start-capture"
              onClick={startCapture}
              className="gap-2"
            >
              <Monitor className="size-4" />
              Share Screen
            </Button>
          </div>
        )}

        {isCapturing && !screenshotPreview && (
          <div className="space-y-4">
            <div className="relative rounded-xl overflow-hidden border border-border bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-h-[400px] object-contain"
              />
              <div className="absolute top-3 right-3 flex items-center gap-2">
                <span className="flex items-center gap-1.5 text-xs font-medium bg-green-500/90 text-white px-2.5 py-1 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  Live
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-sm text-muted-foreground">
                Navigate to the section with questions, then capture.
              </p>
              <div className="flex items-center gap-2">
                <Button
                  data-testid="button-stop-capture"
                  variant="outline"
                  onClick={stopCapture}
                >
                  <X className="size-4 mr-1" />
                  Stop
                </Button>
                <Button
                  data-testid="button-capture-screenshot"
                  onClick={captureFrame}
                  disabled={isAnalyzing}
                  className="gap-2"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Camera className="size-4" />
                      Capture & Analyze
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

        {screenshotPreview && (
          <div className="space-y-4">
            <div className="rounded-xl overflow-hidden border border-border">
              <img
                data-testid="img-screenshot-preview"
                src={screenshotPreview}
                alt="Captured screenshot"
                className="w-full max-h-[300px] object-contain bg-muted"
              />
            </div>
            {isCapturing && (
              <div className="flex justify-end">
                <Button
                  data-testid="button-recapture"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setScreenshotPreview(null);
                    setQuestions([]);
                  }}
                >
                  <Camera className="size-4 mr-1" />
                  Recapture
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      <AnimatePresence>
        {questions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-4"
          >
            <h3 className="text-lg font-display font-bold text-foreground">
              Detected Questions ({questions.length})
            </h3>

            {questions.map((q, index) => (
              <Card key={index} className="p-5">
                <div className="space-y-4">
                  <p
                    data-testid={`text-question-${index}`}
                    className="font-medium text-foreground text-sm leading-relaxed"
                  >
                    {q.text}
                  </p>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      data-testid={`button-positive-${index}`}
                      type="button"
                      onClick={() => setSentiment(index, "positive")}
                      className={clsx(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all text-sm font-medium",
                        q.sentiment === "positive"
                          ? "border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400"
                          : "border-border text-muted-foreground"
                      )}
                    >
                      <ThumbsUp className="size-3.5" />
                      Positive
                    </button>
                    <button
                      data-testid={`button-negative-${index}`}
                      type="button"
                      onClick={() => setSentiment(index, "negative")}
                      className={clsx(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all text-sm font-medium",
                        q.sentiment === "negative"
                          ? "border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400"
                          : "border-border text-muted-foreground"
                      )}
                    >
                      <ThumbsDown className="size-3.5" />
                      Negative
                    </button>

                    {q.sentiment && !q.feedback && (
                      <Button
                        data-testid={`button-generate-${index}`}
                        size="sm"
                        disabled={q.isGenerating}
                        onClick={() => generateFeedback(index)}
                        className="gap-1.5 ml-auto"
                      >
                        {q.isGenerating ? (
                          <>
                            <Loader2 className="size-3.5 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Sparkles className="size-3.5" />
                            Generate
                          </>
                        )}
                      </Button>
                    )}
                  </div>

                  {q.feedback && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="border-t border-border pt-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p
                          data-testid={`text-feedback-${index}`}
                          className="text-sm text-muted-foreground leading-relaxed flex-1"
                        >
                          {q.feedback}
                        </p>
                        <Button
                          data-testid={`button-copy-${index}`}
                          variant="outline"
                          size="icon"
                          onClick={() => copyFeedback(index)}
                        >
                          {q.copied ? (
                            <Check className="size-4 text-green-500" />
                          ) : (
                            <Copy className="size-4" />
                          )}
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </div>
              </Card>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
