import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'react-native-localize';
import es from './locales/es.json';
import en from './locales/en.json';

const deviceLanguage = getLocales()[0]?.languageCode ?? 'es';

i18n.use(initReactI18next).init({
  resources: {
    es: { translation: es },
    en: { translation: en },
  },
  lng: deviceLanguage,
  fallbackLng: 'es',
  interpolation: { escapeValue: false },
});

export default i18n;
