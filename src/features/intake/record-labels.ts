import { steps } from './fields';
import type { Lang } from './schema';
const labels: Record<string, [string, string, string]> = Object.fromEntries(steps.flat().map(field => [field.key, field.labels.map(value => value.replace(/\s*\*$/, '')) as [string, string, string]]));
Object.assign(labels, {
  submittedAt: ['Толтыру күні', 'Дата заполнения', 'Submission date'], fullName: ['Толық аты-жөні', 'Полное имя', 'Full name'], dateOfBirth: ['Туған күні', 'Дата рождения', 'Date of birth'],
  heightCm: ['Бойы (см)', 'Рост (см)', 'Height (cm)'], weightKg: ['Салмағы (кг)', 'Вес (кг)', 'Weight (kg)'], gender: ['Жынысы', 'Пол', 'Gender'],
  primaryPhotoUrl: ['Актёр фотосы', 'Фотография актёра', 'Actor photo'], showreelUrl: ['Шоурил', 'Шоурил', 'Showreel'],
  unionStatus: ['Кәсіподақ мәртебесі', 'Профсоюзный статус', 'Union status'], instagramUrl: ['Instagram', 'Instagram', 'Instagram'],
  intimacyBoundary: ['Интимдік көріністер шектеулері', 'Границы интимных сцен', 'Intimacy boundaries'], signed: ['Қол қойылған', 'Подписано', 'Signed'], consent: ['Деректерді өңдеуге келісім', 'Согласие на обработку данных', 'Data processing consent'],
  dayRate: ['Актёр гонорары (₸ / ауысым)', 'Гонорар актёра (₸ / смена)', 'Actor fees (₸ / shift)'], mimicryAtlas: ['Мимика атласы', 'Атлас мимики', 'Mimicry atlas'],
  'wardrobe.chest': labels['chest'], 'wardrobe.waist': labels['waist'], 'wardrobe.hips': labels['hips'], 'wardrobe.shoeSize': labels['shoeSize'], 'wardrobe.jacketSize': labels['jacketSize'], 'wardrobe.tattoosOrScars': labels['tattoosOrScars'],
  'hair.cutAllowed': labels['hairCut'], 'hair.dyeAllowed': labels['hairDye'], 'hair.shaveAllowed': labels['hairShave'],
  Образование: labels['education'], Навыки: ['Дағдылар', 'Навыки', 'Skills'],
});
export function recordKey(label: string): string {
  if (labels[label]) return label;
  return Object.keys(labels).find(key => labels[key]?.includes(label)) ?? label;
}
export function fieldLabel(key: string, lang: Lang = 'en'): string {
  const entry = labels[recordKey(key)];
  if (entry) return entry[lang === 'kk' ? 0 : lang === 'ru' ? 1 : 2];
  return key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[._]+/g, ' ').replace(/^\w/, character => character.toUpperCase());
}
export function readableRecord(record: Record<string, unknown>, lang: Lang = 'en'): Record<string, unknown> {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [fieldLabel(key, lang), displayValue(key, value, lang)]));
}
const choices: Record<string, [string, string, string]> = {
  male: ['Ер', 'Мужской', 'Male'], female: ['Әйел', 'Женский', 'Female'], other: ['Басқа', 'Другой', 'Other'], true: ['Иә', 'Да', 'Yes'], false: ['Жоқ', 'Нет', 'No'], non_union: ['Кәсіподаққа кірмейді', 'Не в профсоюзе', 'Non-union'], sag_aftra: ['SAG-AFTRA', 'SAG-AFTRA', 'SAG-AFTRA'], none: ['Келіспеймін', 'Не согласен', 'No consent'], simulated: ['Тек имитация', 'Только имитация', 'Simulated only'], partial: ['Ішінара жалаңаштық', 'Частичная нагота', 'Partial nudity'], full: ['Толық жалаңаштық', 'Полная нагота', 'Full nudity'],
  short: ['Қысқа', 'Короткие', 'Short'], shoulders: ['Иыққа дейін', 'До плеч', 'Shoulder-length'], below_shoulders: ['Иықтан төмен', 'Ниже плеч', 'Below shoulders'], bald: ['Таза қырылған', 'Налысо', 'Bald'], clean: ['Таза қырылған', 'Гладко выбрит', 'Clean-shaven'], stubble: ['Түк', 'Щетина', 'Stubble'], beard_shave: ['Сақал, қыруға дайын', 'Борода, готов сбрить', 'Beard, willing to shave'], beard_keep: ['Сақал, қырмаймын', 'Борода, не сбриваю', 'Beard, will not shave'],
  film: ['Кино', 'Кино', 'Film'], tv: ['Сериалдар / ТВ', 'Сериалы/ТВ', 'TV / series'], theater: ['Театр', 'Театр', 'Theatre'], commercial: ['Жарнама', 'Реклама', 'Commercials'], extra: ['Массовка', 'Массовка', 'Background work'],
  dancing: ['Би', 'Танцы', 'Dancing'], singing: ['Вокал', 'Вокал', 'Singing'], instruments: ['Муз. аспаптар', 'Муз. инструменты', 'Musical instruments'], sports: ['Спорт', 'Спорт', 'Sports'], martial_arts: ['Жекпе-жек өнері', 'Боевые искусства', 'Martial arts'], driving: ['Жүргізу', 'Вождение', 'Driving'], weapons: ['Қаруды меңгеру', 'Владение оружием', 'Weapons handling'], acrobatics: ['Акробатика', 'Акробатика', 'Acrobatics'],
  basic: ['Бастапқы', 'Базовый', 'Basic'], confident: ['Сенімді', 'Уверенно', 'Confident'], professional: ['Кәсіби', 'Профессионально', 'Professional'], manual: ['МКПП', 'МКПП', 'Manual'], automatic: ['АКПП', 'АКПП', 'Automatic'], moto: ['Мото', 'Мото', 'Motorbike'],
  individual_entrepreneur: ['ЖК', 'ИП', 'Individual entrepreneur'], gph: ['ГПХ', 'ГПХ', 'GPH'], self_employed: ['Өзін-өзі жұмыспен қамту', 'Самозанятый', 'Self-employed'], agency: ['Агенттік', 'Агентство', 'Agency'], local: ['Тек менің қала', 'Только мой город', 'My city only'], kazakhstan: ['Қазақстан бойынша', 'По Казахстану', 'Within Kazakhstan'], international: ['Шет елге', 'За границу', 'International'],
};
export function displayValue(key: string, value: unknown, lang: Lang): unknown {
  const index = lang === 'kk' ? 0 : lang === 'ru' ? 1 : 2;
  if (key === 'submittedAt' && Number.isFinite(Date.parse(String(value)))) return new Date(String(value)).toLocaleString(lang === 'kk' ? 'kk-KZ' : lang === 'ru' ? 'ru-RU' : 'en-US');
  const text = String(value ?? '');
  if ((key === 'experienceCategories' || key === 'skills') && text) return text.split(',').map(part => choices[part.trim()]?.[index] ?? part.trim()).join(', ');
  return choices[text]?.[index] ?? value;
}
