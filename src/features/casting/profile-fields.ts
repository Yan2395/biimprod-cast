import { displayValue, fieldLabel, recordKey } from '@/features/intake/record-labels';
import { useLocale } from '@/features/localization/locale';
import type { Lang } from '@/features/intake/schema';
const PRIVATE = new Set(['email','phone','agentInfo','emergencyContact','instagramUrl','passportExpiry','intimacyBoundary','intimacyNotes','signed','consent','dayRate']);
export function profileFields(fields: Record<string,string>, pitching: boolean, lang: Lang = useLocale.getState().lang): [string,string][] {
 return Object.entries(fields).filter(([key,value]) => !value.startsWith('data:image/') && recordKey(key) !== 'mimicryAtlas' && (!pitching || !PRIVATE.has(recordKey(key)))).map(([key,value]) => [fieldLabel(key,lang), String(displayValue(recordKey(key),value,lang))]);
}
