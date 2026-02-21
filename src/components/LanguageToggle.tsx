import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

const LanguageToggle: React.FC = () => {
  const { i18n } = useTranslation();

  const toggleLanguage = () => {
    const newLang = i18n.language === 'fr' ? 'en' : 'fr';
    i18n.changeLanguage(newLang);
  };

  return (
    <button className="language-toggle" onClick={toggleLanguage} aria-label="Toggle language">
      <Globe size={16} />
      <span>{i18n.language === 'fr' ? 'FR' : 'EN'}</span>
    </button>
  );
};

export default LanguageToggle;