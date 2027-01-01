import type { IntakeForm, Lang } from './schema';
import { choose } from '@/features/localization/locale';
import { label, type Field } from './fields';
import { PhotoField } from './photo-field';

type FieldValue = string | boolean | string[];

export function IntakeFieldControl({ field, value, lang, invalid = false, onChange, onBusyChange }: {
  field: Field;
  value: IntakeForm[keyof IntakeForm];
  lang: Lang;
  invalid?: boolean;
  onChange: (value: FieldValue) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const title = label(field.labels, lang);
  const options = field.options ?? [];
  if (field.type === 'checkbox') {
    return <label className="flex items-center gap-3 text-sm sm:col-span-2"><input type="checkbox" className="size-5 accent-primary" checked={Boolean(value)} onChange={event => onChange(event.target.checked)} />{title}</label>;
  }
  if (field.type === 'checkbox-group') {
    const selected = Array.isArray(value) ? value : [];
    return <fieldset className="sm:col-span-2"><legend className="field-label">{title}</legend><div className="grid gap-2 sm:grid-cols-2">{options.map(option => <label key={option.value} className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-primary" checked={selected.includes(option.value)} onChange={event => onChange(event.target.checked ? [...selected, option.value] : selected.filter(item => item !== option.value))} />{label(option.labels, lang)}</label>)}</div></fieldset>;
  }
  if (field.type === 'photo') {
    return <div className="sm:col-span-2"><PhotoField title={title} value={String(value)} lang={lang} onChange={onChange} onBusyChange={onBusyChange} /></div>;
  }
  if (field.type === 'select') {
    return <label className="block"><span className="field-label">{title}</span><select className={`field ${invalid ? 'border-destructive' : ''}`} value={String(value)} onChange={event => onChange(event.target.value)}><option value="">{choose('Select', 'Выберите', 'Таңдаңыз', lang)}</option>{options.map(option => <option key={option.value} value={option.value}>{label(option.labels, lang)}</option>)}</select></label>;
  }
  return <label className={field.type === 'textarea' ? 'sm:col-span-2' : ''}><span className="field-label">{title}</span>{field.type === 'textarea' ? <textarea className="field min-h-24" maxLength={5000} value={String(value)} onChange={event => onChange(event.target.value)} /> : <input type={field.type} className={`field ${invalid ? 'border-destructive' : ''}`} aria-invalid={invalid} maxLength={5000} min={field.type === 'number' ? 0 : undefined} value={String(value)} onChange={event => onChange(event.target.value)} />}</label>;
}
