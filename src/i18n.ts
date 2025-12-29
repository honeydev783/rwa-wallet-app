import { I18n } from 'i18n-js';
import * as Localization from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from '../locales/en.json';
import zh from '../locales/zh.json';

const i18n = new I18n({ en, zh });
i18n.enableFallback = true;

// Load saved language or device language
export const initI18n = async () => {
  const savedLang = await AsyncStorage.getItem('appLanguage');
  if (savedLang) {
    i18n.locale = savedLang;
  } else {
    const deviceLang = Localization.getLocales()[0]?.languageCode || 'en';
    i18n.locale = deviceLang.startsWith('zh') ? 'zh' : 'en';
  }
};

// Change and persist language
export const setAppLanguage = async (lang: string) => {
  i18n.locale = lang;
  await AsyncStorage.setItem('appLanguage', lang);
};

export default i18n;
