import { createFileRoute } from "@tanstack/react-router";
import { CastingDashboard } from "@/components/casting-dashboard";
import { t } from "@/features/localization/locale";
import { SITE_DESCRIPTION, siteHead } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => siteHead(t("«Casting Director» - система пре-продакшна"), t(SITE_DESCRIPTION), "/"),
  component: Index,
});

function Index() {
  return <CastingDashboard />;
}
