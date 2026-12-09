import { z } from 'zod';

export const MAX_SCRIPT_CHARS = 200000;
export const MAX_SCRIPT_BYTES = 10 * 1024 * 1024;
export const MAX_SCRIPT_PAGES = 200;
export const screenplayInput = z.object({ text: z.string().trim().min(30).max(MAX_SCRIPT_CHARS), language: z.enum(['en', 'ru', 'kk']) });
const sceneNumbers = z.array(z.number().int().min(1).max(10000)).max(2000);
export const scriptSourceSchema = z.object({ roleId: z.string().max(200), roleName: z.string().max(200), importId: z.string().max(200), sceneNumbers });
export const scenePlanSchema = z.object({ sources: z.array(scriptSourceSchema).max(200), scenesPerShift: z.number().finite().positive().max(10000).optional() });
export type ScenePlan = z.infer<typeof scenePlanSchema>;
export const extractedRoleSchema = z.object({ name: z.string().trim().min(1).max(200), gender: z.enum(['male', 'female', 'any']), ageMin: z.number().int().min(0).max(120).nullable(), ageMax: z.number().int().min(0).max(120).nullable(), description: z.string().max(4000), assumptions: z.string().max(1000), sceneNumbers });
export type ExtractedRole = z.infer<typeof extractedRoleSchema>;
export const screenplayResultSchema = z.object({ scenes: z.array(z.object({ number: z.number().int().min(1).max(10000), heading: z.string().max(300) })).max(2000), roles: z.array(extractedRoleSchema).max(200), warning: z.string().max(2000) });
export type ScreenplayResult = z.infer<typeof screenplayResultSchema>;
export function validateScreenplayResult(input: unknown): ScreenplayResult {
  const result = screenplayResultSchema.parse(input);
  const scenes = new Map(result.scenes.map(s => [s.number, s]));
  if (scenes.size !== result.scenes.length) throw new Error('duplicate-scene');
  const names = new Set<string>();
  const roles = result.roles.map(role => {
    const key = normalizedRoleName(role.name);
    if (names.has(key)) throw new Error('duplicate-role');
    names.add(key);
    if (role.ageMin !== null && role.ageMax !== null && role.ageMin > role.ageMax) throw new Error('invalid-age');
    const refs = [...new Set(role.sceneNumbers)].sort((a,b) => a-b);
    if (refs.some(n => !scenes.has(n))) throw new Error('unknown-scene');
    return { ...role, sceneNumbers: refs };
  });
  return { ...result, scenes: [...scenes.values()], roles };
}
export const normalizedRoleName = (name: string) => name.trim().toLocaleLowerCase().replace(/\s+/g, ' ');
export function uniqueSceneCount(sources: ScenePlan['sources']): number {
  return new Set(sources.flatMap(s => s.sceneNumbers.map(n => `${s.importId}:${n}`))).size;
}
export function suggestShifts(count: number, norm?: number): number | null {
  return Number.isInteger(count) && count > 0 && norm !== undefined && Number.isFinite(norm) && norm > 0 ? Math.ceil(count / norm) : null;
}
export function roleFromExtraction(role: ExtractedRole, importId: string, label: string) {
  const refs = [...new Set(role.sceneNumbers)].sort((a,b)=>a-b);
  return { title: role.name.trim(), description: [role.description, role.assumptions].filter(Boolean).join('\n'), targetGender: role.gender,
    ...(role.ageMin !== null && role.ageMax !== null ? { targetAgeRange: [role.ageMin, role.ageMax] as [number, number] } : {}),
    scriptScenes: { importId, label, sceneNumbers: refs } };
}
export const screenplayJsonSchema = {
  type: 'object', additionalProperties: false, required: ['scenes','roles','warning'], properties: {
    warning: { type: 'string' }, scenes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['number','heading'], properties: { number: {type:'integer'}, heading:{type:'string'} } } },
    roles: { type:'array', items:{type:'object', additionalProperties:false, required:['name','gender','ageMin','ageMax','description','assumptions','sceneNumbers'], properties:{name:{type:'string'},gender:{type:'string',enum:['male','female','any']},ageMin:{type:['integer','null']},ageMax:{type:['integer','null']},description:{type:'string'},assumptions:{type:'string'},sceneNumbers:{type:'array',items:{type:'integer'}}}} }
  }
};
