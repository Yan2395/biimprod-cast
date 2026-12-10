import { createFileRoute } from "@tanstack/react-router";
import { CastingDashboard } from "@/components/casting-dashboard";
import { choose, t } from "@/features/localization/locale";
import { SITE_NAME, SITE_DESCRIPTION, siteHead } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => siteHead(`${SITE_NAME} — ${choose('Pre-production system', 'Система пре-продакшна', 'Пре-продакшн жүйесі')}`, t(SITE_DESCRIPTION), "/"),
  component: Index,
});

function Index() {
  return <CastingDashboard />;
}
