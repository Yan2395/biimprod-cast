import { createFileRoute } from "@tanstack/react-router";
import { CastingDashboard } from "@/components/casting-dashboard";
import { SITE_NAME, SITE_DESCRIPTION, siteHead } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => siteHead(`${SITE_NAME} — «Пепел и свет» · рабочая база`, SITE_DESCRIPTION, "/", true),
  component: Index,
});

function Index() {
  return <CastingDashboard />;
}
