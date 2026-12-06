import { t as tr, useLocale } from '@/features/localization/locale';
import { ProjectIdentity } from '@/features/casting/project-identity';
import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  useLocale();
  return <footer className="mt-10 border-t border-border py-6"><div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-4 px-4 text-sm"><ProjectIdentity/><nav className="flex gap-5 text-primary"><Link to="/about">{tr("О проекте")}</Link><Link to="/intake">{tr("Анкета актёра")}</Link></nav></div></footer>;
}