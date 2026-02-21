import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { Truck, Shield, Globe, BarChart3, QrCode, Cpu } from 'lucide-react';
import '../styles/HomePage.css';

interface Feature {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  // Rediriger les utilisateurs connectés vers le dashboard
  useEffect(() => {
    if (isAuthenticated) {
      console.log('✅ Utilisateur connecté, redirection vers dashboard');
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const features: Feature[] = [
    {
      icon: <Truck size={40} />,
      title: t('features.realtime'),
      description: t('features.realtimeDesc')
    },
    {
      icon: <QrCode size={40} />,
      title: t('features.qr'),
      description: t('features.qrDesc')
    },
    {
      icon: <Cpu size={40} />,
      title: t('features.ai'),
      description: t('features.aiDesc')
    },
    {
      icon: <Shield size={40} />,
      title: t('features.security'),
      description: t('features.securityDesc')
    },
    {
      icon: <Globe size={40} />,
      title: t('features.international'),
      description: t('features.internationalDesc')
    },
    {
      icon: <BarChart3 size={40} />,
      title: t('features.dashboard'),
      description: t('features.dashboardDesc')
    }
  ];

  const handleContactSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    console.log('Formulaire soumis');
    // Ajoutez ici la logique d'envoi du formulaire
  };

  // Si l'utilisateur est connecté, on ne rend rien pendant la redirection
  if (isAuthenticated) {
    return (
      <div className="redirect-loader">
        <div className="loader"></div>
        <p>Redirection vers ExportChain...</p>
      </div>
    );
  }

  return (
    <div className="homepage">
      <Navbar />
      
      {/* Section Hero */}
      <section id="accueil" className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">
            {t('companyName')}
          </h1>
          <p className="hero-subtitle">
            {t('tagline')}
          </p>
          <div className="hero-buttons">
            <button className="btn-primary">
              {t('hero.discover')}
            </button>
            <button className="btn-secondary">
              {t('hero.viewOffers')}
            </button>
          </div>
        </div>
      </section>

      {/* Section Fonctionnalités */}
      <section id="fonctionnalites" className="features-section">
        <div className="section-header">
          <h2>{t('features.title')}</h2>
          <div className="yellow-line"></div>
          <p>{t('features.subtitle')}</p>
        </div>
        
        <div className="features-grid">
          {features.map((feature, index) => (
            <div key={index} className="feature-card">
              <div className="feature-icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section Offres */}
      <section id="offres" className="offers-section">
        <div className="section-header">
          <h2>{t('offers.title')}</h2>
          <div className="yellow-line"></div>
        </div>
        
        <div className="offers-grid">
          {(['basic', 'pro', 'enterprise'] as const).map((offer, index) => (
            <div key={index} className={`offer-card ${offer}`}>
              <h3>{t(`offers.${offer}.name`)}</h3>
              <div className="price">{t('offers.customPrice')}</div>
              <ul>
                {(t(`offers.${offer}.features`, { returnObjects: true }) as string[]).map((feature: string, idx: number) => (
                  <li key={idx}>✓ {feature}</li>
                ))}
              </ul>
              <button className="offer-btn">{t('offers.contact')}</button>
            </div>
          ))}
        </div>
      </section>

      {/* Section À propos */}
      <section id="apropos" className="about-section">
        <div className="about-container">
          <div className="about-content">
            <h2>{t('about.title')}</h2>
            <div className="yellow-line"></div>
            <p>{t('about.p1')}</p>
            <p>{t('about.p2')}</p>
          </div>
        </div>
      </section>

      {/* Section Contact */}
      <section id="contact" className="contact-section">
        <div className="section-header">
          <h2>{t('contact.title')}</h2>
          <div className="yellow-line"></div>
        </div>
        
        <div className="contact-container">
          <div className="contact-info">
            <h3>{t('contact.info')}</h3>
            <p>📍 123 Rue du Commerce, Alger, Algérie</p>
            <p>📞 +213 (0) 123 456 789</p>
            <p>✉️ contact@yahiaoui-export.com</p>
            <p>🌍 www.yahiaoui-export.com</p>
          </div>
          
          <form className="contact-form" onSubmit={handleContactSubmit}>
            <input 
              type="text" 
              placeholder={t('contact.name')} 
              required 
            />
            <input 
              type="email" 
              placeholder={t('contact.email')} 
              required 
            />
            <input 
              type="text" 
              placeholder={t('contact.subject')} 
              required 
            />
            <textarea 
              placeholder={t('contact.message')} 
              rows={5} 
              required
            />
            <button type="submit" className="submit-btn">
              {t('contact.send')}
            </button>
          </form>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default HomePage;