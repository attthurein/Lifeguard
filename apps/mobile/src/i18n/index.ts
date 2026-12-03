import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import my from './locales/my.json';

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    compatibilityJSON: 'v4',
    lng: 'en',
    fallbackLng: 'en',
    resources: {
      en: { translation: en },
      my: { translation: my },
    },
    interpolation: {
      escapeValue: false,
    },
  });
} else {
  // Ensure Fast Refresh / hot-reload always picks up newly added translation keys
  i18n.addResourceBundle('en', 'translation', en, true, true);
  i18n.addResourceBundle('my', 'translation', my, true, true);
}

export default i18n;
