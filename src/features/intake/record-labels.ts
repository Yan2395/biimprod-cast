import { steps } from './fields';
import type { Lang } from './schema';
const labels: Record<string, [string,string,string]> = Object.fromEntries(steps.flat().map(f => [f.key, f.labels.map(v => v.replace(/\s*\*$/, '')) as [string,string,string]]));
Object.assign(labels, {
 submittedAt:['Толтыру күні','Дата заполнения','Submission date'], fullName:['Толық аты-жөні','Полное имя','Full name'], dateOfBirth:['Туған күні','Дата рождения','Date of birth'],
 heightCm:['Бойы (см)','Рост (см)','Height (cm)'], weightKg:['Салмағы (кг)','Вес (кг)','Weight (kg)'], gender:['Жынысы','Пол','Gender'],
 primaryPhotoUrl:['Актёр фотосы','Фотография актёра','Actor photo'], showreelUrl:['Шоурил','Шоурил','Showreel'],
 unionStatus:['Кәсіподақ мәртебесі','Профсоюзный статус','Union status'], instagramUrl:['Instagram','Instagram','Instagram'],
 intimacyBoundary:['Интимдік көріністер шектеулері','Границы интимных сцен','Intimacy boundaries'], signed:['Қол қойылған','Подписано','Signed'], consent:['Деректерді өңдеуге келісім','Согласие на обработку данных','Data processing consent'],
 dayRate:['Актёр гонорары (₸ / ауысым)','Гонорар актёра (₸ / смена)','Actor fees (₸ / shift)'], mimicryAtlas:['Мимика атласы','Атлас мимики','Mimicry atlas'],
 'wardrobe.chest':labels['chest'], 'wardrobe.waist':labels['waist'], 'wardrobe.hips':labels['hips'], 'wardrobe.shoeSize':labels['shoeSize'], 'wardrobe.jacketSize':labels['jacketSize'], 'wardrobe.tattoosOrScars':labels['tattoosOrScars'],
 'hair.cutAllowed':labels['hairCut'], 'hair.dyeAllowed':labels['hairDye'], 'hair.shaveAllowed':labels['hairShave'],
 Образование:labels['education'], Навыки:['Дағдылар','Навыки','Skills'],
});
export function recordKey(label: string): string {
 if (labels[label]) return label;
 return Object.keys(labels).find(key => labels[key]?.includes(label)) ?? label;
}
export function fieldLabel(key: string, lang: Lang = 'en'): string {
 const entry = labels[recordKey(key)];
 if (entry) return entry[lang === 'kk' ? 0 : lang === 'ru' ? 1 : 2];
 // Unknown imported columns are humanized, never rendered as dotted machine paths.
 return key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[._]+/g,' ').replace(/^\w/, c => c.toUpperCase());
}
export function readableRecord(record: Record<string, unknown>, lang: Lang = 'en'): Record<string, unknown> {
 return Object.fromEntries(Object.entries(record).map(([key,value]) => [fieldLabel(key,lang), displayValue(key,value,lang)]));
}
export function displayValue(key: string, value: unknown, lang: Lang): unknown {
 const choices: Record<string,[string,string,string]> = { male:['Ер','Мужской','Male'], female:['Әйел','Женский','Female'], other:['Басқа','Другой','Other'], true:['Иә','Да','Yes'], false:['Жоқ','Нет','No'], non_union:['Кәсіподаққа кірмейді','Не в профсоюзе','Non-union'], sag_aftra:['SAG-AFTRA','SAG-AFTRA','SAG-AFTRA'], none:['Келіспеймін','Не согласен','No consent'], simulated:['Тек имитация','Только имитация','Simulated only'], partial:['Ішінара жалаңаштық','Частичная нагота','Partial nudity'], full:['Толық жалаңаштық','Полная нагота','Full nudity'] };
 const index = lang === 'kk' ? 0 : lang === 'ru' ? 1 : 2;
 if (key === 'submittedAt' && Number.isFinite(Date.parse(String(value)))) return new Date(String(value)).toLocaleString(lang === 'kk' ? 'kk-KZ' : lang === 'ru' ? 'ru-RU' : 'en-US');
 return choices[String(value)]?.[index] ?? value;
}
