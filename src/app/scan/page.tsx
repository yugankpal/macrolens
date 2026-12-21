"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Camera,
  ImagePlus,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Upload,
} from "lucide-react";
import { useNutrition } from "@/components/NutritionProvider";
import { compressImageDataUrl, compressImageFile } from "@/lib/image";
import { getSuggestedMealType } from "@/lib/goals";
import { savePendingDraft } from "@/lib/storage";
import type { AnalyzeMealApiResponse, MealItem } from "@/types/nutrition";

const QUICK_HINTS = [
  "Paneer bhurji + 2 roti",
  "Chicken tikka rice bowl",
  "Whey oats + banana",
  "Dal tadka + jeera rice + curd",
  "3 boiled eggs + avocado toast",
  "Cooked in 1 tbsp ghee",
  "Oil-free / air-fried",
];

export default function ScanMealPage() {
  const router = useRouter();
  const { profile, selectedDateKey, liveAiConfigured, requiresAccessCode } =
    useNutrition();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<"camera" | "upload">("camera");
  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [compressedBase64, setCompressedBase64] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("macrolens_access_code");
      if (saved) setAccessCode(saved);
    } catch {
      // ignore
    }
  }, []);

  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async (facing: "environment" | "user") => {
    stopCamera();
    setCameraError(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraError(
        "Live camera is unavailable in this browser/device. Use Upload Photo instead."
      );
      setMode("upload");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        "Camera permission denied or no camera detected. You can upload a photo directly below."
      );
      setMode("upload");
    }
  }, [stopCamera]);

  useEffect(() => {
    if (mode === "camera" && !previewDataUrl) {
      void startCamera(facingMode);
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [mode, facingMode, previewDataUrl, startCamera, stopCamera]);

  const handleCapturePhoto = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const rawDataUrl = canvas.toDataURL("image/jpeg", 0.9);
    stopCamera();

    try {
      const compressed = await compressImageDataUrl(rawDataUrl);
      setPreviewDataUrl(compressed.dataUrl);
      setCompressedBase64(compressed.base64);
      setError(null);
    } catch {
      setError("Failed to capture photo. Please try again.");
    }
  };

  const handleFileSelected = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please select a JPEG, PNG, or WebP image file.");
      return;
    }
    try {
      const compressed = await compressImageFile(file);
      setPreviewDataUrl(compressed.dataUrl);
      setCompressedBase64(compressed.base64);
      setError(null);
    } catch {
      setError("Could not read this image. Try another photo.");
    }
  };

  const handleAnalyze = async (forceDemo = false) => {
    setAnalyzing(true);
    setError(null);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (accessCode.trim()) {
        headers["x-access-code"] = accessCode.trim();
        try {
          window.localStorage.setItem(
            "macrolens_access_code",
            accessCode.trim()
          );
        } catch {
          // ignore
        }
      }

      const res = await fetch("/api/analyze-meal", {
        method: "POST",
        headers,
        body: JSON.stringify({
          imageBase64: compressedBase64 ?? undefined,
          mimeType: "image/jpeg",
          notes: notes.trim() || undefined,
          fitnessGoal: profile.fitnessGoal,
          forceDemo,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Analysis failed.");
      }

      const payload = data as AnalyzeMealApiResponse;
      const items: MealItem[] = payload.result.items.map((item, idx) => ({
        id: `item-${Date.now()}-${idx}`,
        name: item.name,
        portionLabel: item.portionLabel,
        baseGrams: item.estimatedGrams,
        multiplier: 1,
        calories: item.calories,
        proteinG: item.proteinG,
        carbsG: item.carbsG,
        fatG: item.fatG,
        fiberG: item.fiberG,
        sugarG: item.sugarG,
        sodiumMg: item.sodiumMg,
        potassiumMg: item.potassiumMg,
        ironMg: item.ironMg,
        calciumMg: item.calciumMg,
        vitaminDMcg: item.vitaminDMcg,
        confidence: item.confidence,
      }));

      savePendingDraft({
        id: `draft-${Date.now()}`,
        imageDataUrl: previewDataUrl ?? undefined,
        imageMimeType: "image/jpeg",
        notes: notes.trim(),
        mealType: payload.result.suggestedMealType ?? getSuggestedMealType(),
        dateKey: selectedDateKey,
        title: payload.result.title,
        items,
        qualityScore: Math.min(10, Math.max(1, Math.round(payload.result.qualityScore))),
        fitnessNote: payload.result.fitnessNote,
        source: payload.mode === "ai" ? "ai" : "demo",
        modelUsed: payload.model,
        warning: payload.warning,
      });

      router.push("/review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not analyze meal.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Snap or Upload Meal</h1>
          <p className="text-sm text-[var(--text-muted)]">
            {liveAiConfigured
              ? "Live Gemini 3.5 Flash-Lite vision analysis enabled."
              : "Demo Mode active — full scan workflow works now. Add GEMINI_API_KEY in .env.local for live photo recognition."}
          </p>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      {!previewDataUrl && (
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]">
          <button
            type="button"
            onClick={() => setMode("camera")}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
              mode === "camera"
                ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <Camera className="w-4 h-4" />
            Live Camera
          </button>
          <button
            type="button"
            onClick={() => setMode("upload")}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
              mode === "upload"
                ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <ImagePlus className="w-4 h-4" />
            Upload Photo
          </button>
        </div>
      )}

      {cameraError && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-300 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Main Capture / Preview Stage */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] overflow-hidden">
        {previewDataUrl ? (
          <div className="relative">
            <img
              src={previewDataUrl}
              alt="Meal preview"
              className="w-full max-h-[420px] object-cover"
            />
            <button
              type="button"
              onClick={() => {
                setPreviewDataUrl(null);
                setCompressedBase64(null);
                setError(null);
              }}
              className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-xl bg-black/70 text-white backdrop-blur px-3 py-1.5 text-xs font-semibold hover:bg-black/85 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retake / Replace
            </button>
          </div>
        ) : mode === "camera" ? (
          <div className="relative bg-black aspect-[4/3] flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white/80 gap-2 p-4 text-center">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-xs">Starting camera viewfinder...</span>
              </div>
            )}

            {/* Framing Guide */}
            <div className="pointer-events-none absolute inset-6 rounded-2xl border border-white/25" />

            {/* Camera Controls */}
            <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() =>
                  setFacingMode((prev) =>
                    prev === "environment" ? "user" : "environment"
                  )
                }
                aria-label="Flip camera"
                className="w-11 h-11 rounded-full bg-black/60 text-white border border-white/20 flex items-center justify-center hover:bg-black/80 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleCapturePhoto}
                disabled={!cameraActive}
                aria-label="Take meal photo"
                className="w-16 h-16 rounded-full bg-[var(--accent)] border-4 border-white shadow-xl flex items-center justify-center text-[var(--accent-ink)] active:scale-95 transition-transform disabled:opacity-40"
              >
                <Camera className="w-6 h-6" strokeWidth={2.5} />
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Choose from gallery"
                className="w-11 h-11 rounded-full bg-black/60 text-white border border-white/20 flex items-center justify-center hover:bg-black/80 transition-colors"
              >
                <Upload className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFileSelected(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer p-10 md:p-14 text-center flex flex-col items-center justify-center gap-3 border-2 border-dashed m-4 rounded-2xl transition-colors ${
              dragActive
                ? "border-[var(--accent)] bg-[var(--accent)]/10"
                : "border-[var(--border)] hover:border-[var(--accent)]/60 bg-[var(--bg-soft)]/35"
            }`}
          >
            <div className="w-14 h-14 rounded-2xl bg-[var(--bg-soft)] border border-[var(--border)] flex items-center justify-center text-[var(--accent)]">
              <ImagePlus className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-base">
                Click to upload or drag &amp; drop a meal photo
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Supports JPEG, PNG, WebP · Auto-compressed locally for fast scanning
              </p>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFileSelected(file);
            e.target.value = "";
          }}
        />
      </div>

      {/* Optional Meal Note & Hidden Calorie Context */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="meal-notes"
            className="text-sm font-semibold"
          >
            Optional context note{" "}
            <span className="text-[var(--text-muted)] font-normal">
              (boosts accuracy!)
            </span>
          </label>
        </div>

        <textarea
          id="meal-notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g., Paneer bhurji cooked in 1 tbsp ghee, 2 multigrain rotis, extra scoop of whey..."
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3.5 py-2.5 text-sm placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
        />

        <div className="flex flex-wrap gap-1.5">
          {QUICK_HINTS.map((hint) => (
            <button
              key={hint}
              type="button"
              onClick={() =>
                setNotes((prev) => (prev.trim() ? `${prev.trim()}, ${hint}` : hint))
              }
              className="text-[11px] font-medium px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--bg-soft)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--accent)]/50 transition-colors"
            >
              + {hint}
            </button>
          ))}
        </div>
      </div>

      {requiresAccessCode && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 space-y-2">
          <label
            htmlFor="access-code"
            className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] block"
          >
            Live AI Access Code
          </label>
          <input
            id="access-code"
            type="password"
            value={accessCode}
            onChange={(e) => setAccessCode(e.target.value)}
            placeholder="Enter access code to unlock live Gemini scans"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
          />
          <p className="text-[11px] text-[var(--text-muted)]">
            Saved only in this browser so you only have to enter it once.
          </p>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-300 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => handleAnalyze(true)}
              className="underline font-semibold"
            >
              Continue with Demo Mode instead
            </button>
          </div>
        </div>
      )}

      {/* Primary Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={() => handleAnalyze(false)}
          disabled={analyzing || (!previewDataUrl && liveAiConfigured === true)}
          className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-[var(--accent-ink)] font-bold py-3.5 px-6 text-sm transition-colors disabled:opacity-45"
        >
          {analyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Analyzing Macros &amp; Nutrients...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>
                {previewDataUrl
                  ? liveAiConfigured
                    ? "Analyze Meal with Gemini"
                    : "Analyze Meal (Demo Mode)"
                  : "Try Instant Demo Scan"}
              </span>
            </>
          )}
        </button>

        {previewDataUrl && liveAiConfigured && (
          <button
            type="button"
            disabled={analyzing}
            onClick={() => handleAnalyze(true)}
            className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-soft)] px-4 py-3.5 text-sm font-semibold text-[var(--text-muted)] transition-colors"
          >
            Demo Scan
          </button>
        )}
      </div>
    </div>
  );
}
