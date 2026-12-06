import { fieldLabel, readableRecord } from '@/features/intake/record-labels';
import { createServerFn } from "@tanstack/react-start";
import { intakeInput } from "@/features/intake/validation";
import { toRecord, RECORD_KEYS } from "@/features/intake/schema";

const SPREADSHEET_ID = "1g0DebxP2AOE8Qu8T16WpON95U2voMk_0D7rNVTcptiw";
const GATEWAY = "https://connector-gateway.lovable.dev/google_sheets/v4";

export const submitIntake = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => intakeInput.parse(d))
  .handler(async ({ data }) => {
    const lov = process.env["LOVABLE_API_KEY"]; const key = process.env["GOOGLE_SHEETS_API_KEY"];
    if (!lov || !key) return { ok: false as const, error: "Отправка в таблицу не настроена." };
    const record = toRecord(data);
    const readable = readableRecord(record);
    const columns = RECORD_KEYS.map(k => fieldLabel(k));
    const values = columns.map(k => readable[k] ?? null);
    const headers = { Authorization: `Bearer ${lov}`, "X-Connection-Api-Key": key, "Content-Type": "application/json" };
    const head = await fetch(`${GATEWAY}/spreadsheets/${SPREADSHEET_ID}/values/Intake!A1:BV1`, { headers });
    if (!head.ok) { console.error(`Sheets [${head.status}]: ${await head.text()}`); return { ok: false as const, error: `Google Таблица недоступна (${head.status}). Анкета сохранена в черновике.` }; }
    const existing = ((await head.json()) as { values?: unknown[][] }).values?.[0] ?? [];
    const hasHeader = existing.length > 0;
    if (hasHeader && existing.some((value, index) => value !== RECORD_KEYS[index] && value !== columns[index])) {
      return { ok: false as const, error: "Колонки таблицы изменились. Анкета сохранена в черновике; проверьте заголовки таблицы." };
    }
    if (hasHeader && (existing.length < RECORD_KEYS.length || existing.some((value,index) => value !== columns[index]))) {
      const headerUpdate = await fetch(`${GATEWAY}/spreadsheets/${SPREADSHEET_ID}/values/Intake!A1?valueInputOption=RAW`, { method: "PUT", headers, body: JSON.stringify({ values: [columns] }) });
      if (!headerUpdate.ok) return { ok: false as const, error: "Не удалось добавить колонку фотографии. Анкета сохранена в черновике." };
    }
    const rows = hasHeader ? [values] : [columns, values];
    const res = await fetch(`${GATEWAY}/spreadsheets/${SPREADSHEET_ID}/values/Intake!A:BV:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { method: "POST", headers, body: JSON.stringify({ values: rows }) });
    if (!res.ok) { console.error(`Sheets [${res.status}]: ${await res.text()}`); return { ok: false as const, error: `Google Таблица отклонила отправку (${res.status}). Анкета сохранена в черновике.` }; }
    return { ok: true as const, record };
  });

export const INTAKE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit`;
