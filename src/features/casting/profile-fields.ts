const LABELS: Record<string, string> = {
  submittedAt: 'Дата заполнения', stageName: 'Сценическое имя', pronouns: 'Местоимения', country: 'Страна', email: 'Email',
  playableAgeMin: 'Игровой возраст от', playableAgeMax: 'Игровой возраст до', agentInfo: 'Агент / представитель', emergencyContact: 'Экстренный контакт',
  ethnicity: 'Этническая принадлежность', eyeColor: 'Цвет глаз', hairColor: 'Цвет волос',
  'wardrobe.chest': 'Обхват груди', 'wardrobe.waist': 'Талия', 'wardrobe.hips': 'Бёдра', 'wardrobe.shoeSize': 'Размер обуви', 'wardrobe.jacketSize': 'Размер одежды', 'wardrobe.tattoosOrScars': 'Татуировки и шрамы',
  'hair.cutAllowed': 'Стрижка разрешена', 'hair.dyeAllowed': 'Окрашивание разрешено', 'hair.shaveAllowed': 'Бритьё разрешено',
  unionStatus: 'Профсоюзный статус', instagramUrl: 'Instagram', imdbUrl: 'Кинопрофиль', education: 'Образование', filmography: 'Фильмография',
  languages: 'Языки', accents: 'Акценты / диалекты', stuntSkills: 'Спорт / трюки', instruments: 'Музыкальные инструменты', driverLicense: 'Водительские категории',
  passportExpiry: 'Срок действия паспорта', unavailableDates: 'Даты недоступности', travelReady: 'Готовность к экспедициям', intimacyBoundary: 'Границы интимных сцен', intimacyNotes: 'Границы и условия', signed: 'Подпись', consent: 'Согласие на обработку данных',
};
const VALUES: Record<string, string> = { true: 'Да', false: 'Нет', non_union: 'Не в профсоюзе', sag_aftra: 'SAG-AFTRA', none: 'Не согласен', simulated: 'Только имитация', partial: 'Частичная нагота', full: 'Полная нагота' };
const PRIVATE = new Set(['email', 'agentInfo', 'emergencyContact', 'instagramUrl', 'passportExpiry', 'intimacyBoundary', 'intimacyNotes', 'signed', 'consent']);
export function profileFields(fields: Record<string, string>, pitching: boolean): [string, string][] {
  return Object.entries(fields).filter(([key, value]) => !value.startsWith('data:image/') && (!pitching || !PRIVATE.has(key))).map(([key, value]) => {
    const formatted = key === 'submittedAt' && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleDateString('ru-RU') : (VALUES[value] ?? value);
    return [LABELS[key] ?? key, formatted];
  });
}