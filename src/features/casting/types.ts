export type ActorGender = "male" | "female" | "other";
export type ActorStatus = "new" | "shortlist" | "audition" | "rejected";
export type ViewMode = "grid" | "table" | "shelf";
export type SortMode = "date" | "age-asc" | "age-desc" | "height-asc" | "height-desc" | "rating-desc";

export interface ActorProfile {
  id: string;
  fullName: string;
  gender: ActorGender;
  age: number;
  height: number;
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
  hasVideo: boolean;
}

export const STATUS_LABELS: Record<ActorStatus, string> = {
  new: "Новый",
  shortlist: "В шорт-листе",
  audition: "На пробах",
  rejected: "Отклонён",
};
