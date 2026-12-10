import * as Dialog from '@radix-ui/react-dialog';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { t, useLocale } from '@/features/localization/locale';

export function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useLocale();
  return <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-overlay backdrop-blur-sm" />
      <Dialog.Content aria-describedby={undefined} className={`fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[92dvh] w-full overflow-auto rounded-t-3xl border border-border bg-popover shadow-2xl sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[calc(100%-2.5rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl ${wide ? 'max-w-6xl' : 'max-w-xl'}`}>
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-popover/95 px-5 py-4 backdrop-blur-xl">
          <Dialog.Title className="min-w-0 font-display text-base font-semibold">{t(title)}</Dialog.Title>
          <Dialog.Close asChild><Button variant="ghost" aria-label={t('Закрыть')} title={t('Закрыть')} className="icon-button shrink-0"><X className="size-4" /></Button></Dialog.Close>
        </header>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}