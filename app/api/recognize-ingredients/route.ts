import { NextResponse } from "next/server";

export const runtime = "nodejs";

const recognitionSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ingredients: {
      type: "array",
      items: { type: "string" }
    }
  },
  required: ["ingredients"]
};

function extractOutputText(payload: unknown) {
  const response = payload as { output_text?: string; output?: unknown[] };
  if (response.output_text) return response.output_text;

  return (
    response.output
      ?.flatMap((item) => {
        const content = (item as { content?: unknown[] }).content ?? [];
        return content.map((chunk) => (chunk as { text?: string }).text).filter(Boolean);
      })
      .join("\n") ?? ""
  );
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is missing. Add it to .env.local to recognize ingredients." },
      { status: 500 }
    );
  }

  const form = await request.formData();
  const image = form.get("image");
  if (!(image instanceof File)) {
    return NextResponse.json({ error: "Upload an image first." }, { status: 400 });
  }

  const bytes = Buffer.from(await image.arrayBuffer());
  const dataUrl = `data:${image.type || "image/jpeg"};base64,${bytes.toString("base64")}`;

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
          role: "user",
          content: [
            {
              type: "input_text",
              text: "Identify likely edible ingredients visible in this image. Return only common ingredient names; omit packages, utensils, brands, and duplicates."
            },
            {
              type: "input_image",
              image_url: dataUrl
            }
          ]
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "recognized_ingredients",
          strict: true,
          schema: recognitionSchema
        }
      }
    })
  });

  const payload = await response.json();
  if (!response.ok) {
    return NextResponse.json(
      { error: payload.error?.message ?? "Ingredient recognition failed." },
      { status: response.status }
    );
  }

  try {
    return NextResponse.json(JSON.parse(extractOutputText(payload)));
  } catch {
    return NextResponse.json({ error: "The recognition response was not valid JSON." }, { status: 502 });
  }
}
