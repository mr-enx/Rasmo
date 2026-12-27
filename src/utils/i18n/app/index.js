import React from 'react'
import en from './en'
import fa from './fa'
import zh from './zh'
import es from './es'
import fr from './fr'

export const appTranslations = {
  en,
  fa,
  zh,
  es,
  fr,
}

export const getAppTranslation = (language) => appTranslations[language] || appTranslations.en

export const formatTemplate = (template, vars) =>
  String(template || '').replace(/\{(\w+)\}/g, (_, key) => (vars && vars[key] != null ? String(vars[key]) : ''))

const getStoredLanguage = () => {
  try {
    return localStorage.getItem('settingsLanguage') || 'fa'
  } catch {
    return 'en'
  }
}

export const useAppTranslation = (language) => {
  const [currentLanguage, setCurrentLanguage] = React.useState(language || getStoredLanguage())

  React.useEffect(() => {
    if (language) setCurrentLanguage(language)
  }, [language])

  React.useEffect(() => {
    if (language) return
    const updateLanguage = () => setCurrentLanguage(getStoredLanguage())
    window.addEventListener('rasmo-language-change', updateLanguage)
    window.addEventListener('storage', updateLanguage)
    return () => {
      window.removeEventListener('rasmo-language-change', updateLanguage)
      window.removeEventListener('storage', updateLanguage)
    }
  }, [language])

  const currentTranslations = getAppTranslation(currentLanguage)
  const enTranslations = getAppTranslation('en')
  const t = React.useCallback(
    (key, vars) => formatTemplate(currentTranslations[key] || enTranslations[key] || key, vars),
    [currentTranslations, enTranslations]
  )

  return { t, language: currentLanguage, setLanguage: setCurrentLanguage }
}
