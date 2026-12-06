import { t as tr, useLocale } from '@/features/localization/locale';
import { useState } from 'react';
import { UserRound } from 'lucide-react';

export function ActorPhoto({ src, name, className = '' }: { src: string; name: string; className?: string }) {
  useLocale();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return <div className={`overflow-hidden bg-muted ${className}`}>
    {src && failedSrc !== src ? <img src={src} alt={`${tr("Портрет: ")}${name}`} loading="lazy" onError={() => setFailedSrc(src)} className="h-full w-full object-cover" /> : <div className="grid h-full min-h-20 w-full place-items-center"><UserRound className="size-10 text-muted-foreground" /><span className="sr-only">{tr("Нет фото:")}{name}</span></div>}
  </div>;
}