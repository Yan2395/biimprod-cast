import { t as tr, useLocale } from '@/features/localization/locale';
import { Button } from '@/components/ui/button';
import { Bookmark, HeartHandshake, LayoutGrid, Menu, Users, type LucideIcon } from "lucide-react";

export type NavSection = "base" | "roles" | "chemistry" | "shortlist" | "more";

const items: { id: NavSection; label: string; icon: LucideIcon }[] = [
  { id: "base", label: "База", icon: LayoutGrid },
  { id: "roles", label: "Роли", icon: Users },
  { id: "chemistry", label: "Химия", icon: HeartHandshake },
  { id: "shortlist", label: "Шорт-лист", icon: Bookmark },
  { id: "more", label: "Ещё", icon: Menu },
];

export function BottomNav({ active, badge, onSelect }: { active: NavSection; badge: number; onSelect: (s: NavSection) => void }) {
  useLocale();
  return (
    <nav aria-label={tr("Основные разделы")} className="fixed inset-x-0 bottom-0 z-40 px-3 md:hidden" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
      <div className="mx-auto grid max-w-md grid-cols-5 gap-1 rounded-3xl border border-border bg-background/80 p-1.5 shadow-2xl backdrop-blur-xl">
        {items.map(({ id, label, icon: Icon }) => {
          const on = active === id;
          return (
            <Button variant="ghost" key={id} onClick={() => onSelect(id)} aria-current={on ? "page" : undefined}
              className={`relative flex h-auto min-h-16 min-w-0 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-medium transition ${on ? "bg-primary/15 text-primary shadow-glow" : "text-muted-foreground hover:text-foreground"}`}>
              <span className="relative">
                <Icon className="size-5" />
                {id === "shortlist" && badge > 0 && <span className="absolute -right-2.5 -top-1.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] leading-4 text-primary-foreground">{badge}</span>}
              </span>
              <span className="w-full whitespace-normal text-center text-[9px] leading-3">{tr(label)}</span>
            </Button>
          );
        })}
      </div>
    </nav>
  );
}
