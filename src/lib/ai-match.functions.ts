import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const actorSchema = z.object({
  id: z.string().max(200),
  fullName: z.string().max(200),
  gender: z.string().max(20),
  age: z.number(),
  height: z.number(),
  location: z.string().max(200),
  experience: z.string().max(2000),
  notes: z.string().max(2000),
  rating: z.number(),
  extra: z.string().max(2000),
});

const inputSchema = z.object({
  language: z.enum(["en","ru","kk"]).default("ru"),
  roleDescription: z.string().trim().min(10).max(4000),
  actors: z.array(actorSchema).min(1).max(150),
});

export interface AiMatch {
  actorId: string;
  score: number;
  reasons: string[];
  concerns: string[];
}

export type AiMatchResult = { matches: AiMatch[]; summary: string; error?: undefined } | { matches: []; summary: ""; error: string };

const outputSchema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "matches"],
  properties: {
    summary: { type: "string" },
    matches: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["actorId", "score", "reasons", "concerns"],
        properties: {
          actorId: { type: "string" },
          score: { type: "integer" },
          reasons: { type: "array", items: { type: "string" } },
          concerns: { type: "array", items: { type: "string" } },
        },
      },
    },
  },
};

export const matchActorsToRole = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }): Promise<AiMatchResult> => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { matches: [], summary: "", error: "AI-подбор не настроен." };

    const system =
      "Ты — опытный кастинг-директор. Оцени, насколько каждый актёр подходит под описание роли, опираясь ТОЛЬКО на данные профиля. " +
      "Верни до 8 лучших кандидатов, отсортированных по убыванию score (0–100). Для каждого дай 2–4 коротких причины совпадения и 0–3 момента, которые стоит проверить на пробах. " +
      "Не выдумывай факты. summary — 1–2 предложения об общей картине. actorId копируй точно из входных данных." + ` Write summary, reasons and concerns only in ${{en:"English",ru:"Russian",kk:"Kazakh"}[data.language]}.`;
    const user = `ОПИСАНИЕ РОЛИ:\n${data.roleDescription}\n\nАКТЁРЫ (JSON):\n${JSON.stringify(data.actors)}`;

    let response: Response;
    try {
      response = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "fetch" },
        body: JSON.stringify({
          model: "openai/gpt-6-astra",
          input: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          stream: true,
          store: false,
          reasoning: { effort: "low", summary: "auto" },
          include: ["reasoning.encrypted_content"],
          text: { format: { type: "json_schema", name: "casting_matches", strict: true, schema: outputSchema } },
        }),
      });
    } catch (error) {
      console.error("AI gateway network error", error);
      return { matches: [], summary: "", error: "Не удалось связаться с AI-сервисом. Попробуйте позже." };
    }

    if (!response.ok || !response.body) {
      const body = await response.text().catch(() => "");
      console.error("AI gateway error", response.status, body);
      const msg =
        response.status === 429 ? "Слишком много запросов. Подождите немного и попробуйте снова." :
        response.status === 402 ? "Закончились AI-кредиты. Пополните баланс в настройках рабочего пространства." :
        response.status === 403 ? "Доступ к AI-модели запрещён для этого рабочего пространства." :
        "AI-сервис временно недоступен.";
      return { matches: [], summary: "", error: msg };
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let text = "";
    let finalText = "";
    let refused = false;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split("\n\n");
      buffer = frames.pop() ?? "";
      for (const frame of frames) {
        for (const line of frame.split("\n")) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const event = JSON.parse(payload) as { type?: string; delta?: string; text?: string };
            if (event.type === "response.output_text.delta" && event.delta) text += event.delta;
            else if (event.type === "response.output_text.done" && event.text) finalText = event.text;
            else if (event.type === "response.refusal.delta" || event.type === "response.refusal.done") refused = true;
          } catch { /* partial frame */ }
        }
      }
    }
    if (refused) return { matches: [], summary: "", error: "Модель отказалась выполнять этот запрос." };

    try {
      const parsed = JSON.parse(finalText || text) as { summary: string; matches: AiMatch[] };
      const ids = new Set(data.actors.map((a) => a.id));
      const matches = parsed.matches
        .filter((m) => ids.has(m.actorId))
        .map((m) => ({ ...m, score: Math.max(0, Math.min(100, Math.round(m.score))) }))
        .sort((a, b) => b.score - a.score);
      return { matches, summary: parsed.summary };
    } catch (error) {
      console.error("AI parse error", error, text.slice(0, 500));
      return { matches: [], summary: "", error: "Не удалось разобрать ответ модели." };
    }
  });
