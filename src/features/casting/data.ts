import artem from "@/assets/actor-artem.jpg";
import dmitry from "@/assets/actor-dmitry.jpg";
import elena from "@/assets/actor-elena.jpg";
import marina from "@/assets/actor-marina.jpg";
import type { ActorProfile, PdfExportConfig } from "./types";

export const demoActors: ActorProfile[] = [
  { id: "artem", fullName: "Артём Соколов", gender: "male", age: 28, height: 182, location: "Москва", contacts: { phone: "+7 999 310-24-18", telegram: "artem_sokolov" }, primaryPhotoUrl: artem, galleryPhotoUrls: [], videoShowreelUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", experienceText: "ГИТИС, театр и восемь ролей в полном метре. Английский C1, сценический бой.", status: "shortlist", rating: 4.8, directorNotes: "Точный типаж, сильная камерная проба.", customFields: { Образование: "ГИТИС", Навыки: "Сценический бой, верховая езда" }, createdAt: 4, wardrobe: { shoeSize: "43", clothingSize: "50", hairModificationAllowed: true }, financials: { dayRate: 300000, overtimeHourlyRate: 30000, taxStatus: "self_employed", buyoutRights: "Казахстан / Интернет / 1 год" }, logistics: { cityOfOrigin: "Москва", readyForExpeditions: true, unavailabilityDates: [] } },
  { id: "marina", fullName: "Марина Ковалёва", gender: "female", age: 31, height: 170, location: "Санкт-Петербург", contacts: { phone: "+7 921 440-18-32", whatsapp: "+79214401832" }, primaryPhotoUrl: marina, galleryPhotoUrls: [], experienceText: "Актриса театра и кино. Музыкальная школа, вокал, современный танец.", status: "audition", rating: 4.6, directorNotes: "Тёплая фактура. Позвать на парную пробу.", customFields: { Образование: "СПбГАТИ", Навыки: "Вокал, танец" }, createdAt: 3, wardrobe: { shoeSize: "38", clothingSize: "44", bustWaistHips: "88-64-92", hairModificationAllowed: false }, financials: { dayRate: 250000, overtimeHourlyRate: 25000, taxStatus: "individual_entrepreneur", buyoutRights: "Казахстан / ТВ / 2 года" }, logistics: { cityOfOrigin: "Санкт-Петербург", readyForExpeditions: true, unavailabilityDates: [] } },
  { id: "dmitry", fullName: "Дмитрий Волков", gender: "male", age: 42, height: 188, location: "Казань", contacts: { phone: "+7 917 280-64-09", telegram: "d_volkov" }, primaryPhotoUrl: dmitry, galleryPhotoUrls: [], videoShowreelUrl: "https://youtu.be/dQw4w9WgXcQ", experienceText: "20 лет в профессии, характерные роли, каскадёрская подготовка.", status: "shortlist", rating: 4.9, directorNotes: "Главный кандидат на роль Виктора.", customFields: { Навыки: "Вождение, трюки" }, createdAt: 2, wardrobe: { shoeSize: "45", clothingSize: "54", tattoosOrScars: "Шрам на левом предплечье", hairModificationAllowed: true }, financials: { dayRate: 450000, overtimeHourlyRate: 45000, taxStatus: "llc", buyoutRights: "Весь мир / Все носители / Бессрочно" }, logistics: { cityOfOrigin: "Казань", readyForExpeditions: false, unavailabilityDates: [] } },
  { id: "elena", fullName: "Елена Морозова", gender: "female", age: 26, height: 168, location: "Москва", contacts: { phone: "+7 916 118-02-44" }, primaryPhotoUrl: elena, galleryPhotoUrls: [], experienceText: "Школа-студия МХАТ. Короткий метр, реклама, пластический театр.", status: "new", rating: 4.5, directorNotes: "Посмотреть вторую сцену.", customFields: { Образование: "Школа-студия МХАТ", Навыки: "Пластика, английский B2" }, createdAt: 1, wardrobe: { shoeSize: "37", clothingSize: "42", hairModificationAllowed: true }, financials: { dayRate: 180000, overtimeHourlyRate: 18000, taxStatus: "self_employed", buyoutRights: "Казахстан / Интернет / 1 год" }, logistics: { cityOfOrigin: "Москва", readyForExpeditions: true, unavailabilityDates: [] } },
];

export const defaultPdfConfig: PdfExportConfig = {
  projectTitle: "Пепел и свет",
  clientName: "",
  agencyName: "",
  castingDirectorName: "",
  contactDetails: "",
  logoUrl: "",
  date: new Date().toISOString().slice(0, 10),
  layoutTemplate: "2x2_grid",
  colorTheme: "dark",
  externalMode: true,
  visibleFields: { showContacts: true, showAge: true, showHeight: true, showLocation: true, showNotes: true, showQrCodeVideo: true },
};
