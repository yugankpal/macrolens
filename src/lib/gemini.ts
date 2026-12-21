import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  analyzeMealResultSchema,
  type AnalyzeMealResult,
  type FitnessGoal,
} from "@/types/nutrition";
import { FITNESS_GOALS } from "@/lib/goals";

const MEAL_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Concise, natural title for the full meal plate or bowl.",
    },
    detectedCuisine: {
      type: Type.STRING,
      description:
        "Short cuisine label, e.g., Indian Home-Cooked, South Indian, Global Fitness, Mediterranean.",
    },
    suggestedMealType: {
      type: Type.STRING,
      enum: ["breakfast", "lunch", "dinner", "pre_workout", "post_workout", "snack"],
    },
    qualityScore: {
      type: Type.NUMBER,
      description: "Fitness nutrition quality score from 1 to 10.",
    },
    fitnessNote: {
      type: Type.STRING,
      description:
        "One short, practical coaching note tailored to the user's fitness goal (protein, carbs, fiber, electrolytes, hidden oil/ghee).",
    },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          portionLabel: {
            type: Type.STRING,
            description: "Human-friendly serving label, e.g., '2 medium rotis (80 g)' or '1 katori (150 g)'.",
          },
          estimatedGrams: { type: Type.NUMBER },
          calories: { type: Type.NUMBER },
          proteinG: { type: Type.NUMBER },
          carbsG: { type: Type.NUMBER },
          fatG: { type: Type.NUMBER },
          fiberG: { type: Type.NUMBER },
          sugarG: { type: Type.NUMBER },
          sodiumMg: { type: Type.NUMBER },
          potassiumMg: { type: Type.NUMBER },
          ironMg: { type: Type.NUMBER },
          calciumMg: { type: Type.NUMBER },
          vitaminDMcg: { type: Type.NUMBER },
          confidence: {
            type: Type.STRING,
            enum: ["high", "medium", "low"],
          },
        },
        required: [
          "name",
          "portionLabel",
          "estimatedGrams",
          "calories",
          "proteinG",
          "carbsG",
          "fatG",
          "fiberG",
          "sugarG",
          "sodiumMg",
          "potassiumMg",
          "ironMg",
          "calciumMg",
          "vitaminDMcg",
          "confidence",
        ],
      },
    },
  },
  required: ["title", "items", "qualityScore", "fitnessNote"],
};

export function getGeminiModelName(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export async function analyzeMealWithGemini(params: {
  base64Image: string;
  mimeType: string;
  notes?: string;
  fitnessGoal?: FitnessGoal;
}): Promise<{ result: AnalyzeMealResult; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const model = getGeminiModelName();
  const goalLabel = params.fitnessGoal
    ? FITNESS_GOALS[params.fitnessGoal].label
    : "General Fitness";

  const userNoteSection = params.notes?.trim()
    ? `User context note (trust this carefully for hidden oil, ghee, portion counts, or ingredients): "${params.notes.trim()}"`
    : "No extra user context note was provided.";

  const prompt = [
    "You are MacroLens, an expert sports nutritionist and visual food analyzer.",
    "Analyze the food in this photo and return an accurate item-by-item nutrition breakdown.",
    "Be especially accurate for BOTH global fitness foods (eggs, oats, chicken breast, salmon, whey, salads, bowls, avocado toast) AND Indian home-cooked/gym meals (roti/chapati, paratha, dal tadka, paneer bhurji/tikka, rajma, chole, poha, upma, idli, dosa, sambar, curd/dahi, rice/biryani, ghee/oil tadka).",
    "Rules:",
    "1. Break mixed plates/thalis/bowls into separate distinct food items so the user can edit individual portions.",
    "2. Use practical serving labels (e.g., '2 rotis (80 g)', '1 katori (160 g)', '1 scoop (30 g)').",
    "3. Account realistically for typical home-cooked oil/ghee in gravies or tadka unless the user states oil-free/air-fried.",
    "4. Set confidence to 'high' for clearly visible discrete foods (eggs, banana, toast), 'medium' for cooked curries/bowls/rice, and 'low' when hidden fats or obscured items make weight uncertain.",
    "5. Estimate realistic micronutrients: fiberG, sugarG, sodiumMg, potassiumMg, ironMg, calciumMg, vitaminDMcg.",
    `6. Tailor fitnessNote to the user's goal: ${goalLabel}.`,
    userNoteSection,
  ].join("\n");

  const ai = new GoogleGenAI({ apiKey });
  const fallbackCandidates = [
    model,
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
  ].filter((name, idx, arr) => arr.indexOf(name) === idx);

  let responseText: string | undefined;
  let usedModel = model;
  let lastError: unknown;

  for (const candidate of fallbackCandidates) {
    try {
      const response = await ai.models.generateContent({
        model: candidate,
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: params.mimeType,
                  data: params.base64Image,
                },
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: MEAL_RESPONSE_SCHEMA,
          temperature: 0.2,
        },
      });
      const text = response.text?.trim();
      if (!text) {
        throw new Error(`Model ${candidate} returned an empty response.`);
      }
      responseText = text;
      usedModel = candidate;
      break;
    } catch (err) {
      lastError = err;
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? Number((err as { status?: number }).status)
          : undefined;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable =
        status === 404 ||
        status === 429 ||
        status === 500 ||
        status === 503 ||
        msg.includes("503") ||
        msg.includes("429") ||
        msg.includes("404") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("NOT_FOUND");
      if (!isRetryable) {
        throw err;
      }
    }
  }

  if (!responseText) {
    throw lastError instanceof Error
      ? lastError
      : new Error("All configured Gemini models failed.");
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(responseText);
  } catch {
    throw new Error("Gemini returned invalid JSON.");
  }

  const validated = analyzeMealResultSchema.parse(parsedJson);
  return { result: validated, model: usedModel };
}
