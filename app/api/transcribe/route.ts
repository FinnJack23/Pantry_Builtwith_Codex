import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is missing. Add it to .env.local to transcribe voice input." },
      { status: 500 }
    );
  }

  const form = await request.formData();
  const audio = form.get("audio");
  if (!(audio instanceof File)) {
    return NextResponse.json({ error: "Record some audio first." }, { status: 400 });
  }

  const outbound = new FormData();
  outbound.append("file", audio, audio.name || "ingredients.webm");
  outbound.append("model", process.env.OPENAI_TRANSCRIBE_MODEL ?? "gpt-4o-mini-transcribe");

  const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`
    },
    body: outbound
  });

  const payload = await response.json();
  if (!response.ok) {
    return NextResponse.json(
      { error: payload.error?.message ?? "Transcription failed." },
      { status: response.status }
    );
  }

  return NextResponse.json({ text: payload.text ?? "" });
}
