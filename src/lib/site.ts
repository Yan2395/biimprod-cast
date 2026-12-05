export const SITE_NAME = "Кастинг-директор";
export const SITE_SUBTITLE = "Рабочая база";
export const SITE_DESCRIPTION = "Анкеты актёров, отбор по ролям, экранная химия, сметы в тенге и презентации для продюсеров.";
export const SITE_ORIGIN = "https://biimprod-cast.lovable.app";
export function siteHead(title: string, description: string, path: string) {
 return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { property: "og:url", content: `${SITE_ORIGIN}${path}` }, { name: "twitter:card", content: "summary" }], links: [{ rel: "canonical", href: `${SITE_ORIGIN}${path}` }] };
}
