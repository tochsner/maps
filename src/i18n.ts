import { useSyncExternalStore } from 'react'

export type Language = 'en' | 'de'

/** Something written in both languages. */
export type Text = [english: string, german: string]

const STORAGE_KEY = 'language'

let language = findLanguage()
const listeners = new Set<() => void>()
document.documentElement.lang = language

/** Returns the language that was chosen before, or otherwise the one of the browser. */
function findLanguage(): Language {
  const chosen = localStorage.getItem(STORAGE_KEY)
  if (chosen === 'en' || chosen === 'de') return chosen
  return navigator.language.startsWith('de') ? 'de' : 'en'
}

export function getLanguage() {
  return language
}

export function setLanguage(next: Language) {
  language = next
  localStorage.setItem(STORAGE_KEY, next)
  document.documentElement.lang = next
  for (const listener of listeners) listener()
}

/** Returns the current language, and renders again when it changes. */
export function useLanguage() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, getLanguage)
}

/** Picks the current language. */
export function t(english: string, german: string) {
  return language === 'de' ? german : english
}

/** Returns the same words in both languages, such as for names. */
export function untranslated(words: string): Text {
  return [words, words]
}

export function getCityName({ name }: { name: string }) {
  return name === 'Zurich' ? t('Zurich', 'Zürich') : name
}
