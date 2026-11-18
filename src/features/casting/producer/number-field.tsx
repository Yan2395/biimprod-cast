import { NumericInput } from "@/components/numeric-input";
export { parseNumericInput as parseProducerNumber } from "@/components/numeric-input";

export function ProducerNumberField({ label, value, onChange, max }: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  max?: number;
}) {
  return (
    <label className="min-w-0">
      <span className="field-label">{label}</span>
      <NumericInput value={value} onChange={onChange} {...(max === undefined ? {} : { max })} className="field rounded-lg tabular-nums" />
    </label>
  );
}