import { z } from 'zod';
import { isPhotoValue } from './photo';
export const MAX_ATLAS_ITEMS = 8;
export const MAX_ATLAS_LENGTH = 45000;
export const expressionSchema = z.object({ label: z.string().trim().max(80), photo: z.string().max(6000).refine(v => Boolean(v) && isPhotoValue(v)) });
export type ExpressionImage = z.infer<typeof expressionSchema>;
export const atlasSchema = z.array(expressionSchema).max(MAX_ATLAS_ITEMS);
export function parseAtlas(value: string): ExpressionImage[] {
  try { const result = atlasSchema.safeParse(JSON.parse(value || '[]')); return result.success ? result.data : []; } catch { return []; }
}
export function validAtlas(value: string): boolean {
  try { return value.length <= MAX_ATLAS_LENGTH && atlasSchema.safeParse(JSON.parse(value || '[]')).success; } catch { return false; }
}
