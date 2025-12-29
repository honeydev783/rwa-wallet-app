import React, { createContext, useState, useEffect, useContext } from 'react';
import i18n, { initI18n, setAppLanguage } from '../i18n';

type LanguageContextType = {
  language: string;
  changeLanguage: (lang: string) => Promise<void>;
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  changeLanguage: async () => {},
});

export const useLanguage = () => useContext(LanguageContext);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState('en');

  useEffect(() => {
    (async () => {
      await initI18n();
      setLanguage(i18n.locale);
    })();
  }, []);

  const changeLanguage = async (lang: string) => {
    await setAppLanguage(lang);
    setLanguage(lang);
  };

  return (
    <LanguageContext.Provider value={{ language, changeLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};
