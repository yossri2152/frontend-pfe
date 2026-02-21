import React from 'react';
import { useTranslation } from 'react-i18next';

const Footer: React.FC = () => {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <p>&copy; {currentYear} YAHIAOUI GLOBAL EXPORT - {t('footer.rights')}</p>
    </footer>
  );
};

export default Footer;