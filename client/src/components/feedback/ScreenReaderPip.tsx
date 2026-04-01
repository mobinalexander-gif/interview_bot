import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Monitor, Loader2, Sparkles, Copy, Check, RotateCcw,
  X, Circle, FileText, Star,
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

export function ScreenReaderPip() {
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
        canvas.width = bitmap.width; canvas.height = bitmap.height;
        canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
        return canvas.toDataURL("image/png");
      } else {
        const video = document.createElement("video");
        video.srcObject = streamRef.current; video.muted = true;
        await video.play();
        await new Promise((r) => setTimeout(r, 150));
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        canvas.getContext("2d")!.drawImage(video, 0, 0);
        const dataUrl = canvas.toDataURL("image/png");
        video.pause(); video.srcObject = null;
        return dataUrl;
      }
    } catch { return null; }
  }, []);

  const startCapture = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: "browser" } as any, audio: false });
      streamRef.current = stream;
      setIsCapturing(true);
      if (videoRef.current) videoRef.current.srcObject = stream;
      stream.getVideoTracks()[0].addEventListener("ended", () => {
        clearRecordingTimers(); setIsCapturing(false); setIsRecording(false); streamRef.current = null;
      });
    } catch {
      toast({ variant: "destructive", title: "Screen Share Failed", description: "Please allow screen access when prompted." });
    }
  }, [toast, clearRecordingTimers]);

  const startRecording = useCallback(async () => {
    if (!streamRef.current) return;
    setIsRecording(true); setCountdown(RECORD_DURATION); setFrameCount(0);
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
      clearRecordingTimers(); setIsRecording(false);
      if (frames.length === 0) { toast({ variant: "destructive", title: "No Frames Captured", description: "No frames were captured." }); return; }
      setIsAnalyzing(true);
      try {
        const response = await fetch("/api/analyze-screenshots", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ images: frames }),
        });
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (result.questions?.length > 0) {
          setQuestions(result.questions.map((q: string) => ({ text: q, starRating: null, sentiment: null, feedback: null, isGenerating: false, copied: false })));
          toast({ title: "Questions Detected", description: `Found ${result.questions.length} question(s).` });
        } else {
          toast({ variant: "destructive", title: "No Questions Found", description: "Try recording again while scrolling." });
        }
      } catch {
        toast({ variant: "destructive", title: "Analysis Failed", description: "Please try again." });
      } finally { setIsAnalyzing(false); }
    }, RECORD_DURATION * 1000);
  }, [grabSingleFrame, toast, clearRecordingTimers]);

  const stopCapture = useCallback(() => {
    clearRecordingTimers();
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    setIsCapturing(false); setIsRecording(false);
  }, [clearRecordingTimers]);

  const setStarRating = async (index: number, stars: number) => {
    const questionText = questions[index]?.text;
    if (!questionText) return;
    const sentiment = starToSentiment(stars);
    setQuestions((prev) => prev.map((q, i) => i === index ? { ...q, starRating: stars, sentiment, isGenerating: true, feedback: null } : q));
    try {
      const res = await fetch("/api/generate-feedback", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: questionText, sentiment }),
      });
      if (!res.ok) throw new Error();
      const result = await res.json();
      setQuestions((prev) => prev.map((item, i) => i === index ? { ...item, feedback: result.feedback, isGenerating: false } : item));
      setTimeout(() => questionRefs.current[index]?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 100);
    } catch {
      setQuestions((prev) => prev.map((item, i) => i === index ? { ...item, isGenerating: false } : item));
    }
  };

  const copyFeedback = useCallback(async (index: number) => {
    const q = questions[index];
    if (!q?.feedback) return;
    await copyToClipboard(q.feedback);
    setQuestions((prev) => prev.map((item, i) => i === index ? { ...item, copied: true } : item));
    setTimeout(() => setQuestions((prev) => prev.map((item, i) => i === index ? { ...item, copied: false } : item)), 2000);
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
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: ratedQuestions.map(q => ({ question: q.text, sentiment: q.sentiment })) }),
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      setCollectiveFeedback(result.feedback);
      setTimeout(() => collectiveRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    } catch {
      toast({ variant: "destructive", title: "Generation Failed", description: "Could not generate the collective summary." });
    } finally { setIsGeneratingCollective(false); }
  };

  const copyCollective = () => {
    if (!collectiveFeedback) return;
    navigator.clipboard.writeText(collectiveFeedback);
    setCollectiveCopied(true);
    setTimeout(() => setCollectiveCopied(false), 2000);
  };

  const reset = () => {
    stopCapture(); setScreenshotPreview(null); setQuestions([]); setCollectiveFeedback(null);
    setIsGeneratingCollective(false); setCollectiveCopied(false); setCountdown(0); setFrameCount(0);
  };

  const ratedCount = questions.filter(q => q.sentiment !== null).length;
  const anyQuestionGenerating = questions.some(q => q.isGenerating);

  return (
    <div className="space-y-4 text-foreground">
      <Card className="p-4">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-display font-bold text-foreground flex items-center gap-2">
            <Monitor className="size-4 text-primary" />
            ReviewAI
          </h2>
          {(screenshotPreview || questions.length > 0) && (
            <Button variant="outline" size="sm" onClick={reset} className="h-7 text-xs px-2">
              <RotateCcw className="size-3 mr-1" />Reset
            </Button>
          )}
        </div>

        {!isCapturing && !screenshotPreview && (
          <div className="text-center py-4">
            <p className="text-xs text-muted-foreground mb-3">Share your interview tab to begin</p>
            <Button size="sm" onClick={startCapture} className="gap-1.5 text-xs h-8">
              <Monitor className="size-3.5" />Share Screen
            </Button>
          </div>
        )}

        {isCapturing && !screenshotPreview && !isRecording && (
          <div className="space-y-3">
            <div className="relative rounded-lg overflow-hidden border border-border bg-black aspect-video">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-contain" />
              <span className="absolute top-2 right-2 flex items-center gap-1 text-[10px] font-medium bg-green-500/90 text-white px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />Live
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={stopCapture} className="h-7 text-xs px-2">
                <X className="size-3 mr-1" />Stop
              </Button>
              <Button size="sm" onClick={startRecording} className="gap-1.5 h-7 text-xs px-3">
                <Circle className="size-3 fill-current" />Record (10s)
              </Button>
            </div>
          </div>
        )}

        {isRecording && (
          <div className="space-y-3">
            <div className="relative rounded-lg overflow-hidden border-2 border-red-500 bg-black aspect-video">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-contain" />
              <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                <span className="flex items-center gap-1 text-[10px] font-medium bg-red-500 text-white px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />REC
                </span>
                <span className="text-xs font-bold bg-black/70 text-white px-2 py-0.5 rounded-full">{countdown}s</span>
              </div>
              <span className="absolute bottom-2 left-2 text-[10px] bg-black/70 text-white px-2 py-0.5 rounded-full">
                {frameCount} frames
              </span>
            </div>
            <p className="text-xs text-center text-muted-foreground">Scroll through questions now</p>
          </div>
        )}

        {isAnalyzing && (
          <div className="text-center py-4">
            <Loader2 className="size-6 animate-spin text-primary mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Analyzing {frameCount} frames...</p>
          </div>
        )}
      </Card>

      <AnimatePresence>
        {questions.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-foreground">{questions.length} Questions</p>
              <span className="text-[10px] text-muted-foreground font-mono">Double-tap: aa=Q1, bb=Q2…</span>
            </div>

            {questions.map((q, index) => (
              <Card key={index} className="p-3" ref={(el) => { questionRefs.current[index] = el; }}>
                <div className="space-y-2">
                  <div className="flex items-start gap-1.5">
                    <span className="text-[10px] font-bold text-muted-foreground bg-muted px-1.5 py-0.5 rounded shrink-0 mt-0.5">Q{index + 1}</span>
                    <p className="text-xs text-foreground leading-relaxed">{q.text}</p>
                  </div>

                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setStarRating(index, star)}
                        disabled={q.isGenerating}
                        className={clsx("transition-all rounded p-0.5", q.isGenerating ? "opacity-40 cursor-not-allowed" : "hover:scale-110")}
                      >
                        <Star className={clsx("size-5",
                          q.starRating !== null && star <= q.starRating
                            ? q.starRating <= 2 ? "fill-red-400 text-red-400"
                            : q.starRating === 3 ? "fill-yellow-400 text-yellow-400"
                            : "fill-green-500 text-green-500"
                            : "text-muted-foreground/30"
                        )} />
                      </button>
                    ))}
                    {q.isGenerating && <Loader2 className="size-3 animate-spin text-muted-foreground ml-1" />}
                    {q.starRating !== null && !q.isGenerating && (
                      <span className={clsx("text-[10px] font-medium ml-1",
                        q.starRating <= 2 ? "text-red-500" : q.starRating === 3 ? "text-yellow-600" : "text-green-600"
                      )}>
                        {q.starRating <= 2 ? "Poor" : q.starRating === 3 ? "Avg" : "Strong"}
                      </span>
                    )}
                  </div>

                  {q.feedback && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-t border-border pt-2">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[11px] text-muted-foreground leading-relaxed flex-1">{q.feedback}</p>
                        <div className="flex flex-col items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => copyFeedback(index)}
                            className="p-1.5 rounded border border-border hover:bg-muted transition-colors"
                            title={shortcutLabel(index)}
                          >
                            {q.copied ? <Check className="size-3 text-green-500" /> : <Copy className="size-3" />}
                          </button>
                          {index < 10 && <span className="text-[9px] text-muted-foreground font-mono">{shortcutLabel(index)}</span>}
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
        <Card className="p-4" ref={collectiveRef}>
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <FileText className="size-4 text-primary" />Session Summary
            </h3>
            {!collectiveFeedback && (
              <Button
                size="sm"
                onClick={generateCollective}
                disabled={isGeneratingCollective || ratedCount === 0 || anyQuestionGenerating}
                className="h-7 text-xs px-2 gap-1"
              >
                {isGeneratingCollective ? <><Loader2 className="size-3 animate-spin" />Wait...</> : <><Sparkles className="size-3" />Generate</>}
              </Button>
            )}
          </div>

          {!collectiveFeedback && !isGeneratingCollective && (
            <p className="text-[11px] text-muted-foreground">
              {ratedCount === 0 ? "Rate questions to unlock." : `${ratedCount}/${questions.length} rated — ready to generate.`}
            </p>
          )}

          {isGeneratingCollective && (
            <div className="flex items-center gap-2 py-2">
              <Loader2 className="size-4 animate-spin text-primary" />
              <p className="text-xs text-muted-foreground">Generating...</p>
            </div>
          )}

          {collectiveFeedback && (
            <div className="space-y-3">
              <div className="bg-muted/50 rounded-lg p-3">
                <p className="text-[11px] text-foreground leading-relaxed whitespace-pre-line">{collectiveFeedback}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={copyCollective} className="h-7 text-xs px-2 gap-1">
                  {collectiveCopied ? <><Check className="size-3 text-green-500" />Copied!</> : <><Copy className="size-3" />Copy</>}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => { setCollectiveFeedback(null); generateCollective(); }} disabled={isGeneratingCollective} className="h-7 text-xs px-2 gap-1">
                  <Sparkles className="size-3" />Redo
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
