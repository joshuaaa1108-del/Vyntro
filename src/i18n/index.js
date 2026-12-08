import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import fil from './fil.json'

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'fil', label: 'Filipino' },
]

export function detectLanguage() {
  const nav = (navigator.language || 'en').toLowerCase()
  return nav.startsWith('fil') || nav.startsWith('tl') ? 'fil' : 'en'
}

export function initI18n(language) {
  i18n.use(initReactI18next).init({
    resources: { en: { translation: en }, fil: { translation: fil } },
    lng: language,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  })
  return i18n
}

export default i18n
