import { createFileRoute } from "@tanstack/react-router";
import { CastingDashboard } from "@/components/casting-dashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Кастинг-директор — база актёров и PDF-презентации" },
      { name: "description", content: "Рабочая панель для импорта базы актёров, отбора кандидатов и создания PDF-презентаций." },
      { property: "og:title", content: "Кастинг-директор" },
      { property: "og:description", content: "Отбор актёров и создание презентаций для продюсеров." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <CastingDashboard />;
}
