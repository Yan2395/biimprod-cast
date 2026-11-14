import { Link } from "@tanstack/react-router";
import { SITE_NAME, SITE_SUBTITLE } from "@/lib/site";
export function SiteFooter() {
  return <footer className="mt-10 border-t border-border py-6"><div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-4 px-4 text-sm"><div><strong>{SITE_NAME}</strong><p className="mt-1 text-xs text-muted-foreground">{SITE_SUBTITLE}</p></div><nav className="flex gap-5 text-primary"><Link to="/about">О проекте</Link><Link to="/intake">Анкета актёра</Link></nav></div></footer>;
}