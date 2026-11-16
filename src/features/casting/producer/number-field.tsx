import { NumericInput } from "@/components/numeric-input";
export { parseNumericInput as parseProducerNumber } from "@/components/numeric-input";

export function ProducerNumberField({ label, value, onChange }: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="min-w-0">
      <span className="field-label">{label}</span>
      <NumericInput value={value} onChange={onChange} />
    </label>
  );
}