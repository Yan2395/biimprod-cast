import { createFileRoute } from "@tanstack/react-router";
import { CastingDashboard } from "@/components/casting-dashboard";
import { SITE_DESCRIPTION, siteHead } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => siteHead("«Casting Director» - система пре-продакшна", SITE_DESCRIPTION, "/", true),
  component: Index,
});

function Index() {
  return <CastingDashboard />;
}
