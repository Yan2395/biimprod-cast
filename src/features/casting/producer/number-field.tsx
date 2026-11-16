import { useState } from "react";
import { z } from "zod";

const amountSchema = z.number().finite().nonnegative().max(Number.MAX_SAFE_INTEGER);

export function parseProducerNumber(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".");
  if (!/^\d*(?:\.\d*)?$/.test(normalized)) return null;
  const result = amountSchema.safeParse(Number(normalized));
  return result.success ? result.data : null;
}

export function ProducerNumberField({ label, value, onChange }: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <label className="min-w-0">
      <span className="field-label">{label}</span>
      <input
        type="text"
        inputMode="decimal"
        className="field"
        value={draft ?? String(value)}
        onFocus={() => setDraft(String(value))}
        onChange={(event) => {
          const raw = event.target.value;
          const number = parseProducerNumber(raw);
          if (number === null) return;
          setDraft(raw);
          onChange(number);
        }}
        onBlur={() => setDraft(null)}
      />
    </label>
  );
}