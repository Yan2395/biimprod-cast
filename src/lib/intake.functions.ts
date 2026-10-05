import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const SPREADSHEET_ID = "1g0DebxP2AOE8Qu8T16WpON95U2voMk_0D7rNVTcptiw";
const GATEWAY = "https://connector-gateway.lovable.dev/google_sheets/v4";

const cell = z.union([z.string().max(5000), z.number(), z.boolean(), z.null()]);
const input = z.object({ keys: z.array(z.string().max(60)).min(1).max(80), values: z.array(cell).min(1).max(80) });

export const submitIntake = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => input.parse(d))
  .handler(async ({ data }) => {
    const lov = process.env["LOVABLE_API_KEY"]; const key = process.env["GOOGLE_SHEETS_API_KEY"];
    if (!lov || !key) throw new Error("Отправка в таблицу не настроена.");
    const headers = { Authorization: `Bearer ${lov}`, "X-Connection-Api-Key": key, "Content-Type": "application/json" };
    const head = await fetch(`${GATEWAY}/spreadsheets/${SPREADSHEET_ID}/values/Intake!A1:A1`, { headers });
    if (!head.ok) throw new Error(`Таблица недоступна [${head.status}]: ${await head.text()}`);
    const hasHeader = Boolean(((await head.json()) as { values?: unknown[][] }).values?.length);
    const rows = hasHeader ? [data.values] : [data.keys, data.values];
    const res = await fetch(`${GATEWAY}/spreadsheets/${SPREADSHEET_ID}/values/Intake!A1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { method: "POST", headers, body: JSON.stringify({ values: rows }) });
    if (!res.ok) throw new Error(`Не удалось сохранить анкету [${res.status}]: ${await res.text()}`);
    return { ok: true };
  });

export const INTAKE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit`;
