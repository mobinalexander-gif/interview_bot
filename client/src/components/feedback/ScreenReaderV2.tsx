import { useState, useRef, useCallback, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { ScreenReaderPip } from "./ScreenReaderPip";
import {
  Monitor,
  Loader2,
  Sparkles,
  Copy,
  Check,
  RotateCcw,
  X,
  Circle,
  FileText,
  ExternalLink,
  Star,
} from "lucide-react";
import { clsx } from "clsx";

interface DetectedQuestion {
  text: string;
  starRating: number | null;
  sentiment: "positive" | "negative" | "average" | null;
  feedback: string | null;
  isGenerating: boolean;
  copied: boolean;
}

const RECORD_DURATION = 10;
const CAPTURE_INTERVAL = 1000;

function starToSentiment(stars: number): "positive" | "negative" | "average" {
  if (stars <= 2) return "negative";
  if (stars === 3) return "average";
  return "positive";
}

function shortcutLabel(index: number): string {
  if (index >= 26) return "";
  const letter = String.fromCharCode(97 + index);
  return `${letter}${letter}`;
}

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

export function ScreenReaderV2() {
  const [isCapturing, setIsCapturing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [frameCount, setFrameCount] = useState(0);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [questions, setQuestions] = useState<DetectedQuestion[]>([]);
  const [collectiveFeedback, setCollectiveFeedback] = useState<string | null>(null);
  const [isGeneratingCollective, setIsGeneratingCollective] = useState(false);
  const [collectiveCopied, setCollectiveCopied] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recordingRef = useRef(false);
  const captureIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const questionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const collectiveRef = useRef<HTMLDivElement | null>(null);

  const { toast } = useToast();

  const clearRecordingTimers = useCallback(() => {
    if (captureIntervalRef.current) { clearInterval(captureIntervalRef.current); captureIntervalRef.current = null; }
    if (countdownIntervalRef.current) { clearInterval(countdownIntervalRef.current); countdownIntervalRef.current = null; }
    if (recordTimeoutRef.current) { clearTimeout(recordTimeoutRef.current); recordTimeoutRef.current = null; }
    recordingRef.current = false;
  }, []);

  const grabSingleFrame = useCallback(async (): Promise<string | null> => {
    if (!streamRef.current) return null;
    try {
      if ("ImageCapture" in window) {
        const track = streamRef.current.getVideoTracks()[0];
        const imageCapture = new (window as any).ImageCapture(track);
        const bitmap = await imageCapture.grabFrame();
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(bitmap, 0, 0);
        return canvas.toDataURL("image/png");
      } else {
        const video = document.createElement("video");
        video.srcObject = streamRef.current;
        video.muted = true;
        await video.play();
        await new Promise((r) => setTimeout(r, 150));
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(video, 0, 0);
        const dataUrl = canvas.toDataURL("image/png");
        video.pause();
        video.srcObject = null;
        return dataUrl;
      }
    } catch { return null; }
  }, []);

  const startCapture = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: "browser" } as any,
        audio: false,
      });
      streamRef.current = stream;
      setIsCapturing(true);
      if (videoRef.current) videoRef.current.srcObject = stream;
      stream.getVideoTracks()[0].addEventListener("ended", () => {
        clearRecordingTimers();
        setIsCapturing(false);
        setIsRecording(false);
        streamRef.current = null;
      });
    } catch {
      toast({ variant: "destructive", title: "Screen Share Failed", description: "Could not start screen sharing. Please allow access when prompted." });
    }
  }, [toast, clearRecordingTimers]);

  const startRecording = useCallback(async () => {
    if (!streamRef.current) return;
    setIsRecording(true);
    setCountdown(RECORD_DURATION);
    setFrameCount(0);
    recordingRef.current = true;
    const frames: string[] = [];

    const firstFrame = await grabSingleFrame();
    if (firstFrame) { frames.push(firstFrame); setFrameCount(1); setScreenshotPreview(firstFrame); }

    captureIntervalRef.current = setInterval(async () => {
      if (!recordingRef.current) return;
      const frame = await grabSingleFrame();
      if (frame) { frames.push(frame); setFrameCount((p) => p + 1); setScreenshotPreview(frame); }
    }, CAPTURE_INTERVAL);

    countdownIntervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) { if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current); countdownIntervalRef.current = null; return 0; }
        return prev - 1;
      });
    }, 1000);

    recordTimeoutRef.current = setTimeout(async () => {
      clearRecordingTimers();
      setIsRecording(false);
      if (frames.length === 0) {
        toast({ variant: "destructive", title: "No Frames Captured", description: "Could not capture any screen frames." });
        return;
      }
      setIsAnalyzing(true);
      try {
        const response = await fetch("/api/analyze-screenshots", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ images: frames }),
        });
        if (!response.ok) throw new Error("Analysis failed");
        const result = await response.json();
        if (result.questions && result.questions.length > 0) {
          setQuestions(result.questions.map((q: string) => ({
            text: q, starRating: null, sentiment: null, feedback: null, isGenerating: false, copied: false,
          })));
          toast({ title: "Questions Detected", description: `Found ${result.questions.length} question(s) across ${frames.length} frames.` });
        } else {
          toast({ variant: "destructive", title: "No Questions Found", description: "Could not detect interview questions. Try recording again while scrolling." });
        }
      } catch {
        toast({ variant: "destructive", title: "Analysis Failed", description: "Could not analyze the screenshots. Please try again." });
      } finally {
        setIsAnalyzing(false);
      }
    }, RECORD_DURATION * 1000);
  }, [grabSingleFrame, toast, clearRecordingTimers]);

  const stopCapture = useCallback(() => {
    clearRecordingTimers();
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    setIsCapturing(false);
    setIsRecording(false);
  }, [clearRecordingTimers]);

  const setStarRating = async (index: number, stars: number) => {
    const questionText = questions[index]?.text;
    if (!questionText) return;
    const sentiment = starToSentiment(stars);

    setQuestions((prev) =>
      prev.map((q, i) => i === index ? { ...q, starRating: stars, sentiment, isGenerating: true, feedback: null } : q)
    );

    try {
      const res = await fetch("/api/generate-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: questionText, sentiment }),
      });
      if (!res.ok) throw new Error("Failed");
      const result = await res.json();
      setQuestions((prev) =>
        prev.map((item, i) => i === index ? { ...item, feedback: result.feedback, isGenerating: false } : item)
      );
      setTimeout(() => {
        questionRefs.current[index]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 100);
    } catch {
      setQuestions((prev) =>
        prev.map((item, i) => i === index ? { ...item, isGenerating: false } : item)
      );
    }
  };

  const copyFeedback = useCallback(async (index: number) => {
    const q = questions[index];
    if (!q?.feedback) return;
    await copyToClipboard(q.feedback);
    setQuestions((prev) => prev.map((item, i) => i === index ? { ...item, copied: true } : item));
    setTimeout(() => {
      setQuestions((prev) => prev.map((item, i) => i === index ? { ...item, copied: false } : item));
    }, 2000);
  }, [questions]);

  const lastKeyRef = useRef<{ key: string; time: number } | null>(null);
  const questionsRef = useRef(questions);
  questionsRef.current = questions;
  const copyFeedbackRef = useRef(copyFeedback);
  copyFeedbackRef.current = copyFeedback;
  const toastRef = useRef(toast);
  toastRef.current = toast;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const key = e.key.toLowerCase();
      if (key < "a" || key > "z") return;
      const now = Date.now();
      if (lastKeyRef.current && lastKeyRef.current.key === key && now - lastKeyRef.current.time < 500) {
        const index = key.charCodeAt(0) - 97;
        const qs = questionsRef.current;
        if (index >= 0 && index < qs.length && qs[index]?.feedback) {
          e.preventDefault();
          copyFeedbackRef.current(index);
          toastRef.current({ title: `Q${index + 1} Copied`, description: `Copied via "${key}${key}"` });
        }
        lastKeyRef.current = null;
      } else {
        lastKeyRef.current = { key, time: now };
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const generateCollective = async () => {
    const ratedQuestions = questions.filter(q => q.sentiment !== null);
    if (ratedQuestions.length === 0) return;
    setIsGeneratingCollective(true);
    try {
      const response = await fetch("/api/session-collective-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questions: ratedQuestions.map(q => ({ question: q.text, sentiment: q.sentiment })),
        }),
      });
      if (!response.ok) throw new Error("Failed to generate");
      const result = await response.json();
      setCollectiveFeedback(result.feedback);
      setTimeout(() => collectiveRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    } catch {
      toast({ variant: "destructive", title: "Generation Failed", description: "Could not generate the collective summary. Please try again." });
    } finally {
      setIsGeneratingCollective(false);
    }
  };

  const copyCollective = () => {
    if (!collectiveFeedback) return;
    navigator.clipboard.writeText(collectiveFeedback);
    setCollectiveCopied(true);
    setTimeout(() => setCollectiveCopied(false), 2000);
  };

  const reset = () => {
    stopCapture();
    setScreenshotPreview(null);
    setQuestions([]);
    setCollectiveFeedback(null);
    setIsGeneratingCollective(false);
    setCollectiveCopied(false);
    setCountdown(0);
    setFrameCount(0);
  };

  const popOut = useCallback(async () => {
    const hasPip = "documentPictureInPicture" in window;

    if (!hasPip) {
      window.open(window.location.href, "reviewai_float", "width=460,height=740,resizable=yes,scrollbars=yes");
      toast({ title: "Tip", description: "Use Chrome 116+ for an always-on-top floating window." });
      return;
    }

    try {
      const pip = await (window as any).documentPictureInPicture.requestWindow({
        width: 440,
        height: 700,
      });

      document.querySelectorAll("style").forEach((el) => {
        pip.document.head.appendChild(el.cloneNode(true));
      });
      document.querySelectorAll('link[rel="stylesheet"]').forEach((el) => {
        pip.document.head.appendChild(el.cloneNode(true));
      });

      pip.document.documentElement.className = document.documentElement.className;
      pip.document.documentElement.classList.add("dark");

      const glassStyle = pip.document.createElement("style");
      glassStyle.textContent = `
        html, body { margin: 0; padding: 0; background: transparent !important; }
        body { background: rgba(15, 23, 42, 0.92) !important; color: #f1f5f9 !important; }
      `;
      pip.document.head.appendChild(glassStyle);

      const container = pip.document.createElement("div");
      container.style.cssText = "padding: 12px; height: 100vh; overflow-y: auto; overflow-x: hidden;";
      pip.document.body.appendChild(container);

      const root = createRoot(container);
      root.render(
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <Toaster />
            <ScreenReaderPip />
          </TooltipProvider>
        </QueryClientProvider>
      );

      pip.addEventListener("pagehide", () => root.unmount());

      toast({ title: "Floating Window Open", description: "This window stays on top of all other windows." });
    } catch (err) {
      window.open(window.location.href, "reviewai_float", "width=460,height=740,resizable=yes,scrollbars=yes");
    }
  }, [toast]);

  const ratedCount = questions.filter(q => q.sentiment !== null).length;
  const anyQuestionGenerating = questions.some(q => q.isGenerating);

  return (
    <div className="space-y-6">
      <Card className="p-6 md:p-8">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-6">
          <h2 className="text-xl font-display font-bold text-foreground flex items-center gap-2">
            <Monitor className="size-5 text-primary" />
            Screen Reader
          </h2>
          <div className="flex items-center gap-2">
            <Button
              data-testid="button-pop-out"
              variant="outline"
              size="sm"
              onClick={popOut}
              title="Open in floating window"
            >
              <ExternalLink className="size-4 mr-1" />
              Float
            </Button>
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
        </div>

        {!isCapturing && !screenshotPreview && (
          <div className="text-center py-8">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <Monitor className="size-8 text-primary" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">Share Your Interview Page</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
              Share the tab with your interview page, then record for 10 seconds while scrolling.
              AI will read all questions from every captured frame.
            </p>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <Button data-testid="button-start-capture" onClick={startCapture} className="gap-2">
                <Monitor className="size-4" />
                Share Screen
              </Button>
              <Button data-testid="button-pop-out-start" variant="outline" onClick={popOut} className="gap-2">
                <ExternalLink className="size-4" />
                Open as Floating Window
              </Button>
            </div>
          </div>
        )}

        {isCapturing && !screenshotPreview && !isRecording && (
          <div className="space-y-4">
            <div className="relative rounded-xl overflow-hidden border border-border bg-black">
              <video ref={videoRef} autoPlay playsInline muted className="w-full max-h-[400px] object-contain" />
              <div className="absolute top-3 right-3">
                <span className="flex items-center gap-1.5 text-xs font-medium bg-green-500/90 text-white px-2.5 py-1 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  Live
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-sm text-muted-foreground">
                Navigate to the questions, then hit Record. Scroll through them during the 10-second recording.
              </p>
              <div className="flex items-center gap-2">
                <Button data-testid="button-stop-capture" variant="outline" onClick={stopCapture}>
                  <X className="size-4 mr-1" />Stop
                </Button>
                <Button data-testid="button-start-recording" onClick={startRecording} className="gap-2">
                  <Circle className="size-4 fill-current" />Record (10s)
                </Button>
              </div>
            </div>
          </div>
        )}

        {isRecording && (
          <div className="space-y-4">
            <div className="relative rounded-xl overflow-hidden border-2 border-red-500 bg-black">
              <video ref={videoRef} autoPlay playsInline muted className="w-full max-h-[400px] object-contain" />
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium bg-red-500 text-white px-2.5 py-1 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />Recording
                </span>
                <span data-testid="text-countdown" className="text-sm font-bold bg-black/70 text-white px-3 py-1 rounded-full">
                  {countdown}s left
                </span>
              </div>
              <div className="absolute bottom-3 left-3">
                <span data-testid="text-frame-count" className="text-xs bg-black/70 text-white px-2.5 py-1 rounded-full">
                  {frameCount} frame{frameCount !== 1 ? "s" : ""} captured
                </span>
              </div>
            </div>
            <p className="text-sm text-center text-muted-foreground font-medium">
              Scroll through the interview questions now — capturing frames every second
            </p>
          </div>
        )}

        {!isRecording && screenshotPreview && !isAnalyzing && questions.length === 0 && (
          <div className="space-y-4">
            <div className="rounded-xl overflow-hidden border border-border">
              <img data-testid="img-screenshot-preview" src={screenshotPreview} alt="Last captured frame" className="w-full max-h-[300px] object-contain bg-muted" />
            </div>
            <p className="text-sm text-center text-muted-foreground">
              No questions were detected. Try recording again while scrolling through the questions.
            </p>
          </div>
        )}

        {isAnalyzing && (
          <div className="space-y-4">
            {screenshotPreview && (
              <div className="rounded-xl overflow-hidden border border-border">
                <img data-testid="img-screenshot-preview" src={screenshotPreview} alt="Last captured frame" className="w-full max-h-[300px] object-contain bg-muted" />
              </div>
            )}
            <div className="text-center py-4">
              <Loader2 className="size-8 animate-spin text-primary mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground">Analyzing {frameCount} frame{frameCount !== 1 ? "s" : ""}...</p>
              <p className="text-xs text-muted-foreground mt-1">AI is reading questions from each captured frame</p>
            </div>
          </div>
        )}
      </Card>

      <AnimatePresence>
        {questions.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-display font-bold text-foreground">
                Detected Questions ({questions.length})
              </h3>
              <p className="text-xs text-muted-foreground">
                Double-tap a letter to copy — <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-xs">aa</kbd>=Q1, <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-xs">bb</kbd>=Q2 …
              </p>
            </div>

            {questions.map((q, index) => (
              <Card
                key={index}
                ref={(el) => { questionRefs.current[index] = el; }}
                className="p-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-2">
                    <span className="text-xs font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded mt-0.5 shrink-0">
                      Q{index + 1}
                    </span>
                    <p data-testid={`text-question-${index}`} className="font-medium text-foreground text-sm leading-relaxed">
                      {q.text}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">Rate this answer:</p>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          data-testid={`button-star-${index}-${star}`}
                          type="button"
                          onClick={() => setStarRating(index, star)}
                          disabled={q.isGenerating}
                          className={clsx(
                            "transition-all duration-150 rounded p-0.5",
                            q.isGenerating ? "opacity-40 cursor-not-allowed" : "hover:scale-110 cursor-pointer"
                          )}
                          title={star === 1 ? "Poor" : star === 2 ? "Below Average" : star === 3 ? "Average" : star === 4 ? "Good" : "Excellent"}
                        >
                          <Star
                            className={clsx(
                              "size-6",
                              q.starRating !== null && star <= q.starRating
                                ? q.starRating <= 2
                                  ? "fill-red-400 text-red-400"
                                  : q.starRating === 3
                                  ? "fill-yellow-400 text-yellow-400"
                                  : "fill-green-500 text-green-500"
                                : "text-muted-foreground/40"
                            )}
                          />
                        </button>
                      ))}
                      {q.starRating !== null && (
                        <span className={clsx(
                          "ml-2 text-xs font-medium",
                          q.starRating <= 2 ? "text-red-500" : q.starRating === 3 ? "text-yellow-600" : "text-green-600"
                        )}>
                          {q.starRating <= 2 ? "Needs Improvement" : q.starRating === 3 ? "Average" : "Strong"}
                        </span>
                      )}
                      {q.isGenerating && (
                        <span className="flex items-center gap-1.5 text-sm text-muted-foreground ml-auto">
                          <Loader2 className="size-3.5 animate-spin" />
                          Generating...
                        </span>
                      )}
                    </div>
                  </div>

                  {q.feedback && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="border-t border-border pt-4">
                      <div className="flex items-start justify-between gap-3">
                        <p data-testid={`text-feedback-${index}`} className="text-sm text-muted-foreground leading-relaxed flex-1">
                          {q.feedback}
                        </p>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <Button
                            data-testid={`button-copy-${index}`}
                            variant="outline"
                            size="icon"
                            onClick={() => copyFeedback(index)}
                            title={`Copy (${shortcutLabel(index)})`}
                          >
                            {q.copied ? <Check className="size-4 text-green-500" /> : <Copy className="size-4" />}
                          </Button>
                          {index < 26 && (
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {shortcutLabel(index)}
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
              </Card>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {questions.length > 0 && (
        <Card className="p-6 md:p-8" ref={collectiveRef}>
          <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
            <h3 className="text-lg font-display font-bold text-foreground flex items-center gap-2">
              <FileText className="size-5 text-primary" />
              Session Summary
            </h3>
            {!collectiveFeedback && (
              <Button
                data-testid="button-generate-collective"
                onClick={generateCollective}
                disabled={isGeneratingCollective || ratedCount === 0 || anyQuestionGenerating}
                className="gap-2"
              >
                {isGeneratingCollective ? (
                  <><Loader2 className="size-4 animate-spin" />Generating Summary...</>
                ) : (
                  <><Sparkles className="size-4" />Generate Collective Feedback</>
                )}
              </Button>
            )}
          </div>

          {!collectiveFeedback && !isGeneratingCollective && (
            <p className="text-sm text-muted-foreground">
              {ratedCount === 0
                ? `Rate at least one question above to unlock the summary (${ratedCount}/${questions.length} rated).`
                : `Generate a consolidated interview summary from ${ratedCount} rated question${ratedCount !== 1 ? "s" : ""} (${ratedCount}/${questions.length} rated).`}
            </p>
          )}

          {isGeneratingCollective && (
            <div className="text-center py-6">
              <Loader2 className="size-8 animate-spin text-primary mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                Generating collective feedback from {ratedCount} rated question{ratedCount !== 1 ? "s" : ""}...
              </p>
            </div>
          )}

          {collectiveFeedback && (
            <div className="space-y-4">
              <div className="bg-muted/50 rounded-xl p-5">
                <p data-testid="text-collective-feedback" className="text-sm text-foreground leading-relaxed whitespace-pre-line">
                  {collectiveFeedback}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Button data-testid="button-copy-collective" variant="outline" onClick={copyCollective} className="gap-2">
                  {collectiveCopied ? <><Check className="size-4 text-green-500" />Copied!</> : <><Copy className="size-4" />Copy Summary</>}
                </Button>
                <Button
                  data-testid="button-regenerate-collective"
                  variant="ghost"
                  onClick={() => { setCollectiveFeedback(null); generateCollective(); }}
                  disabled={isGeneratingCollective}
                  className="gap-2"
                >
                  <Sparkles className="size-4" />Regenerate
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
