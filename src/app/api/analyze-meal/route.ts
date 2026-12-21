import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  analyzeMealWithGemini,
  getGeminiModelName,
  isGeminiConfigured,
} from "@/lib/gemini";
import { pickDemoMeal } from "@/lib/demo-meals";
import {
  checkRateLimit,
  getClientIp,
  isSameOriginRequest,
  isValidAccessCode,
} from "@/lib/security";
import type { AnalyzeMealApiResponse } from "@/types/nutrition";

const requestSchema = z.object({
  imageBase64: z.string().min(16).max(8_000_000).optional(),
  mimeType: z
    .enum(["image/jpeg", "image/png", "image/webp"])
    .optional()
    .default("image/jpeg"),
  notes: z.string().max(400).optional(),
  fitnessGoal: z.enum(["bulk", "cut", "endurance", "maintain"]).optional(),
  forceDemo: z.boolean().optional(),
});

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET() {
  return NextResponse.json(
    {
      liveAiConfigured: isGeminiConfigured(),
      model: getGeminiModelName(),
      requiresAccessCode: Boolean(process.env.APP_ACCESS_CODE?.trim()),
    },
    { headers: NO_STORE_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json(
      { error: "Cross-origin requests are not allowed." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid image or meal request payload." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const { imageBase64, mimeType, notes, fitnessGoal, forceDemo } = parsed.data;

  // Use Demo Mode when explicitly requested or when GEMINI_API_KEY is missing
  if (forceDemo || !isGeminiConfigured() || !imageBase64) {
    // Brief artificial delay for natural scanning feedback in Demo Mode
    await new Promise((resolve) => setTimeout(resolve, 900));
    const demoResult = pickDemoMeal(notes);
    const payload: AnalyzeMealApiResponse = {
      mode: "demo",
      model: "demo-simulator",
      result: demoResult,
      warning: !isGeminiConfigured()
        ? "Running in Demo Mode. Add GEMINI_API_KEY in .env.local to analyze real meal photos with Gemini 3.5 Flash-Lite."
        : undefined,
    };
    return NextResponse.json(payload, { headers: NO_STORE_HEADERS });
  }

  // Optional passcode gate for protecting live AI quota when deployed publicly
  if (!isValidAccessCode(req)) {
    return NextResponse.json(
      { error: "Invalid or missing access code." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  // Per-IP sliding-window rate limit for live AI calls
  const maxPerHour = Number(process.env.RATE_LIMIT_PER_HOUR) || 20;
  const ip = getClientIp(req);
  const limit = checkRateLimit(`analyze:${ip}`, maxPerHour);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Scan limit reached (${maxPerHour}/hour). Please try again in ${Math.ceil(
          limit.retryAfterSeconds / 60
        )} min or use Demo Mode.`,
      },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(limit.retryAfterSeconds),
        },
      }
    );
  }

  try {
    const { result, model } = await analyzeMealWithGemini({
      base64Image: imageBase64,
      mimeType,
      notes,
      fitnessGoal,
    });
    const payload: AnalyzeMealApiResponse = {
      mode: "ai",
      model,
      result,
    };
    return NextResponse.json(payload, {
      headers: {
        ...NO_STORE_HEADERS,
        "X-RateLimit-Remaining": String(limit.remaining),
      },
    });
  } catch (err) {
    console.error("[/api/analyze-meal] Gemini analysis failed:", err);
    const message =
      err instanceof Error ? err.message : "Vision analysis failed unexpectedly.";

    return NextResponse.json(
      {
        error: `Live AI analysis failed (${message}). You can retry or switch to Demo Mode.`,
      },
      { status: 502, headers: NO_STORE_HEADERS }
    );
  }
}
