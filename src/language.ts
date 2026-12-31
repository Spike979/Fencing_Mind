export const languageOptions = [
  { value: 'female', label: 'Kobieta' },
  { value: 'male', label: 'Mężczyzna' },
] as const
export type LanguageForm = typeof languageOptions[number]['value']
export const isLanguageForm = (value: unknown): value is LanguageForm =>
  languageOptions.some(option => option.value === value)

export const profileTitle = {
  female: 'Profil zawodniczki',
  male: 'Profil zawodnika',
}
export const athleteLabel = {
  female: 'Szpadzistka',
  male: 'Szpadzista',
}
