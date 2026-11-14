import cover from "@/assets/casting-cover.jpg.asset.json";
export const SITE_NAME = "Кастинг-директор";
export const SITE_SUBTITLE = "«Пепел и свет» · рабочая база";
export const SITE_DESCRIPTION = "Рабочая база кастинг-директора проекта «Пепел и свет»: анкеты актёров, отбор по ролям, экранная химия, сметы в тенге и PDF-презентации для продюсеров.";
export const SITE_ORIGIN = "https://biimprod-cast.lovable.app";
export const COVER_URL = cover.url.startsWith("https://") ? cover.url : `${SITE_ORIGIN}${cover.url}`;
export function siteHead(title: string, description: string, path: string, image = false) {
  return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { property: "og:url", content: `${SITE_ORIGIN}${path}` }, { name: "twitter:card", content: "summary_large_image" }, ...(image ? [{ property: "og:image", content: COVER_URL }, { name: "twitter:image", content: COVER_URL }] : [])], links: [{ rel: "canonical", href: `${SITE_ORIGIN}${path}` }] };
}