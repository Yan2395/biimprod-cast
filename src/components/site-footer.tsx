import { ProjectIdentity } from '@/features/casting/project-identity';
import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return <footer className="mt-10 border-t border-border py-6"><div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-4 px-4 text-sm"><ProjectIdentity/><nav className="flex gap-5 text-primary"><Link to="/about">О проекте</Link><Link to="/intake">Анкета актёра</Link></nav></div></footer>;
}