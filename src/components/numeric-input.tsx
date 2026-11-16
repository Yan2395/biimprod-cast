import { useState, type InputHTMLAttributes } from "react";
import { z } from "zod";

const amountSchema = z.number().finite().nonnegative().max(Number.MAX_SAFE_INTEGER);

export function parseNumericInput(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".");
  if (!/^\d*(?:\.\d*)?$/.test(normalized)) return null;
  const result = amountSchema.safeParse(Number(normalized));
  return result.success ? result.data : null;
}

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type" | "min" | "max"> & {
  value: number | undefined;
  onChange: (value: number) => void;
  max?: number;
};

export function NumericInput({ value, onChange, max, className = "field", ...props }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const display = value === undefined ? "" : String(value);
  return <input {...props} type="text" inputMode="decimal" className={className}
    value={draft ?? display}
    onFocus={(event) => { setDraft(display); props.onFocus?.(event); }}
    onChange={(event) => {
      const raw = event.target.value;
      const number = parseNumericInput(raw);
      if (number === null || (max !== undefined && number > max)) return;
      setDraft(raw);
      onChange(number);
    }}
    onBlur={(event) => { setDraft(null); props.onBlur?.(event); }}
  />;
}