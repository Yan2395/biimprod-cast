export type ActorGender = "male" | "female" | "other";
export type ActorStatus = "new" | "shortlist" | "audition" | "rejected";
export type ViewMode = "grid" | "table" | "shelf" | "breakdown" | "chemistry";
export type TaxStatus = "individual_entrepreneur" | "self_employed" | "gph" | "llc";
export const TAX_LABELS: Record<TaxStatus, string> = {
  individual_entrepreneur: "ИП",
  self_employed: "Самозанятый",
  gph: "ГПХ (физлицо)",
  llc: "ТОО",
};
export interface Wardrobe {
  shoeSize?: string;
  clothingSize?: string;
  headSize?: string;
  bustWaistHips?: string;
  tattoosOrScars?: string;
  hairModificationAllowed: boolean;
}
export interface Financials {
  dayRate: number;
  overtimeHourlyRate: number;
  taxStatus: TaxStatus;
  buyoutRights: string;
}
export interface Logistics {
  cityOfOrigin: string;
  passportValidUntil?: string;
  readyForExpeditions: boolean;
  unavailabilityDates: string[];
}
export type SortMode =
  "date" | "age-asc" | "age-desc" | "height-asc" | "height-desc" | "rating-desc" | "fee-asc" | "fee-desc";

export interface ActorProfile {
  mimicryAtlas?: import("@/features/intake/atlas").ExpressionImage[];
  id: string;
  fullName: string;
  gender: ActorGender;
  age: number;
  dateOfBirth?: string;
  height: number;
  weight?: number;
  location: string;
  contacts: { phone?: string; telegram?: string; whatsapp?: string; rawText?: string };
  primaryPhotoUrl: string;
  galleryPhotoUrls: string[];
  videoShowreelUrl?: string;
  experienceText?: string;
  status: ActorStatus;
  rating: number;
  directorNotes: string;
  customFields: Record<string, string>;
  createdAt: number;
  wardrobe?: Wardrobe;
  financials?: Financials;
  logistics?: Logistics;
}

export interface PdfExportConfig {
  projectTitle: string;
  clientName: string;
  agencyName: string;
  castingDirectorName: string;
  contactDetails: string;
  logoUrl: string;
  date: string;
  layoutTemplate: "2x2_grid" | "hero_single" | "compact_table";
  colorTheme: "dark" | "light" | "minimal";
  externalMode: boolean;
  visibleFields: {
    showContacts: boolean;
    showAge: boolean;
    showHeight: boolean;
    showLocation: boolean;
    showNotes: boolean;
    showQrCodeVideo: boolean;
  };
}

export interface Filters {
  search: string;
  genders: ActorGender[];
  statuses: ActorStatus[];
  minAge: number;
  maxAge: number;
  minHeight: number;
  maxHeight: number;
  minWeight: number;
  maxWeight: number;
  hasVideo: boolean;
  maxFee?: number;
  minFee?: number;
  location?: string;
  skills?: string;
  languages?: string;
  eyeColor?: string;
  hairColor?: string;
  travelReady?: boolean;
  hasAtlas?: boolean;
}

export const STATUS_LABELS: Record<ActorStatus, string> = {
  new: "Новый",
  shortlist: "В шорт-листе",
  audition: "На пробах",
  rejected: "Отклонён",
};
