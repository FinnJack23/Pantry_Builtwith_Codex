import { NextResponse } from "next/server";

export const runtime = "nodejs";

type RecipeRequest = {
  ingredients?: string[];
  dietaryPreference?: string;
  pantryIngredientIds?: string[];
  notes?: string;
};

const recipeSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    recipeName: { type: "string" },
    ingredients: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          quantity: { type: "string" }
        },
        required: ["name", "quantity"]
      }
    },
    steps: {
      type: "array",
      items: { type: "string" },
      minItems: 3
    },
    estimatedCookTime: { type: "string" },
    macros: {
      type: "object",
      additionalProperties: false,
      properties: {
        calories: { type: "string" },
        protein: { type: "string" },
        carbs: { type: "string" },
        fat: { type: "string" },
        label: { type: "string" }
      },
      required: ["calories", "protein", "carbs", "fat", "label"]
    },
    tips: {
      type: "array",
      items: { type: "string" }
    }
  },
  required: [
    "recipeName",
    "ingredients",
    "steps",
    "estimatedCookTime",
    "macros",
    "tips"
  ]
};

function extractOutputText(payload: unknown) {
  const response = payload as { output_text?: string; output?: unknown[] };
  if (response.output_text) return response.output_text;

  const text = response.output
    ?.flatMap((item) => {
      const content = (item as { content?: unknown[] }).content ?? [];
      return content.map((chunk) => (chunk as { text?: string }).text).filter(Boolean);
    })
    .join("\n");

  return text ?? "";
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is missing. Add it to .env.local to generate recipes." },
      { status: 500 }
    );
  }

  const body = (await request.json()) as RecipeRequest;
  const ingredients = [...new Set((body.ingredients ?? []).map((item) => item.trim()).filter(Boolean))];

  if (ingredients.length === 0) {
    return NextResponse.json({ error: "Add at least one ingredient first." }, { status: 400 });
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_RECIPE_MODEL ?? "gpt-4o-mini",
      input: [
        {
          role: "system",
          content:
            "You are a practical home-cooking assistant. Create one appealing recipe from available ingredients. Respect dietary preferences, avoid inventing specialty ingredients unless they are typically available in home kitchens."
        },
        {
          role: "user",
          content: JSON.stringify({
            ingredients,
            dietaryPreference: body.dietaryPreference || "No preference",
            notes: body.notes || ""
          })
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "pantry_recipe",
          strict: true,
          schema: recipeSchema
        }
      }
    })
  });

  const payload = await response.json();
  if (!response.ok) {
    return NextResponse.json(
      { error: payload.error?.message ?? "Recipe generation failed." },
      { status: response.status }
    );
  }

  try {
    return NextResponse.json(JSON.parse(extractOutputText(payload)));
  } catch {
    return NextResponse.json({ error: "The recipe response was not valid JSON." }, { status: 502 });
  }
}
