import { useRef, useState } from 'react';
import { ImagePlus, LoaderCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Lang } from './schema';
import { label } from './fields';
import { isPhotoValue, preparePhoto } from './photo';

export function PhotoField({ value, onChange, lang = 'ru', onBusyChange, title: customTitle }: { value: string; onChange: (value: string) => void; lang?: Lang; onBusyChange?: (busy: boolean) => void; title?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [failed, setFailed] = useState(false);
  const title = customTitle ?? label(['Актёр фотосы', 'Фотография актёра', 'Actor photo'], lang);
  const pick = async (file: File) => {
    setBusy(true); onBusyChange?.(true); setError('');
    try { onChange(await preparePhoto(file)); setFailed(false); }
    catch { setError(label(['JPG, PNG немесе WebP таңдаңыз, 10 МБ дейін.', 'Выберите JPG, PNG или WebP до 10 МБ.', 'Choose a JPG, PNG or WebP up to 10 MB.'], lang)); }
    finally { setBusy(false); onBusyChange?.(false); if (input.current) input.current.value = ''; }
  };
  return <section className="space-y-3" aria-label={title}>
    <span className="field-label">{title}</span>
    <div className="grid grid-cols-[96px_minmax(0,1fr)] items-start gap-4">
      <div className="grid aspect-[4/5] place-items-center overflow-hidden rounded-md bg-muted">
        {value && !failed ? <img key={value} src={value} alt={title} onError={() => setFailed(true)} className="h-full w-full object-contain" /> : <ImagePlus className="size-7 text-muted-foreground" />}
      </div>
      <div className="min-w-0 space-y-3">
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={title} tabIndex={-1} onChange={event => { const file = event.target.files?.[0]; if (file) void pick(file); }} />
        <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()} className="h-auto min-h-9 whitespace-normal">{busy ? <LoaderCircle className="animate-spin" /> : <ImagePlus />}{label(['Фото таңдау', 'Выбрать фото', 'Choose photo'], lang)}</Button>{value && <Button type="button" variant="ghost" size="icon" disabled={busy} title={label(['Жою', 'Удалить фото', 'Remove photo'], lang)} aria-label={label(['Жою', 'Удалить фото', 'Remove photo'], lang)} onClick={() => { onChange(''); setFailed(false); }}><Trash2 /></Button>}</div>
        <label className="block"><span className="field-label">{label(['Немесе фото сілтемесі', 'Или ссылка на фото', 'Or photo URL'], lang)}</span><input type="url" value={value.startsWith('https:') ? value : ''} disabled={busy} placeholder="https://…" className="field" onChange={event => { onChange(event.target.value); setFailed(false); }} onBlur={() => { if (!isPhotoValue(value)) setError(label(['HTTPS сілтемесін тексеріңіз', 'Проверьте HTTPS-ссылку на фото', 'Check the HTTPS photo URL'], lang)); else setError(''); }} /></label>
      </div>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </section>;
}
