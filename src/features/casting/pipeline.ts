export interface CastingRole {
  id: string;
  title: string;
  description: string;
  targetGender?: "male" | "female" | "any";
  targetAgeRange?: [number, number];
  targetHeightRange?: [number, number];
  scriptScenes?: { importId: string; label: string; sceneNumbers: number[] };
}

export interface PipelineStage {
  id: string;
  label: string;
  tone: "neutral" | "primary" | "rating" | "success" | "destructive";
}

/** roleId -> actorId -> stageId */
export type RoleAssignments = Record<string, Record<string, string>>;

export const defaultStages: PipelineStage[] = [
  { id: "applied", label: "Заявка", tone: "neutral" },
  { id: "selftape", label: "Самопробы", tone: "primary" },
  { id: "audition", label: "Очные пробы", tone: "rating" },
  { id: "callback", label: "Повторные пробы", tone: "rating" },
  { id: "approved", label: "Утверждён", tone: "success" },
  { id: "declined", label: "Отказ", tone: "destructive" },
];

export const defaultRoles: CastingRole[] = [
  { id: "role-lead", title: "Андрей — главный герой", description: "Мужчина 27–35 лет, сдержанный, внутренний надлом, харизма без пафоса.", targetGender: "male", targetAgeRange: [27, 35], targetHeightRange: [178, 192] },
  { id: "role-vera", title: "Вера — сестра героя", description: "Женщина 24–32 лет, живая, ироничная, сильный характер.", targetGender: "female", targetAgeRange: [24, 32], targetHeightRange: [160, 175] },
];

export const defaultAssignments: RoleAssignments = {
  "role-lead": { artem: "audition", dmitry: "selftape" },
  "role-vera": { marina: "callback", elena: "applied" },
};

export const TONE_CLASS: Record<PipelineStage["tone"], string> = {
  neutral: "border-border bg-muted/40 text-muted-foreground",
  primary: "border-primary/40 bg-primary/15 text-primary",
  rating: "border-rating/40 bg-rating/15 text-rating",
  success: "border-success/40 bg-success/15 text-success",
  destructive: "border-destructive/40 bg-destructive/15 text-destructive",
};

export const TONE_LABELS: Record<PipelineStage["tone"], string> = {
  neutral: "Серый",
  primary: "Голубой",
  rating: "Золотой",
  success: "Зелёный",
  destructive: "Красный",
};

export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
