import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, Sun, Moon, UserPlus, LogIn, LogOut, User, Shield } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import LanguageToggle from './LanguageToggle';
import '../styles/Navbar.css';

const Navbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [scrolled, setScrolled] = useState<boolean>(false);
  const { t } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { key: 'home', href: '/', type: 'link' },
    { key: 'features', href: '#fonctionnalites', type: 'hash' },
    { key: 'offers', href: '#offres', type: 'hash' },
    { key: 'about', href: '#apropos', type: 'hash' },
    { key: 'contact', href: '#contact', type: 'hash' }
  ];

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string, type: string, itemKey: string) => {
    e.preventDefault();
    
    // Cas spécial pour Accueil et Logo
    if (itemKey === 'home' || href === '/') {
      // Si on est déjà sur la page d'accueil, scroller vers le haut
      if (location.pathname === '/') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        // Sinon, naviguer vers la page d'accueil
        navigate('/');
        // Attendre que la page charge puis scroller vers le haut
        setTimeout(() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 100);
      }
      setIsOpen(false);
      return;
    }

    // Pour les liens hash (Fonctionnalités, Offres, etc.)
    if (type === 'hash') {
      // Si on n'est pas sur la page d'accueil, naviguer d'abord
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          const element = document.querySelector(href);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth' });
          }
        }, 200);
      } else {
        const element = document.querySelector(href);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }
    }
    setIsOpen(false);
  };

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 100);
    }
    setIsOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsOpen(false);
  };

  return (
    <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="nav-container">
        {/* Logo - avec gestion du scroll vers le haut */}
        <a href="/" onClick={handleLogoClick} className="nav-logo">
          <span className="logo-text">YAHIAOUI GLOBAL EXPORT</span>
        </a>

        {/* Desktop Menu */}
        <div className="nav-menu">
          {navItems.map((item) => (
            <a
              key={item.key}
              href={item.type === 'link' ? item.href : item.href}
              onClick={(e) => handleNavClick(e, item.href, item.type, item.key)}
              className="nav-link"
            >
              {t(`nav.${item.key}`)}
            </a>
          ))}
        </div>

        {/* Actions */}
        <div className="nav-actions">
          <LanguageToggle />
          
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>

          {isAuthenticated ? (
            <div className="nav-auth desktop">
              {hasRole(['admin']) && (
                <Link to="/dashboard/admin/approvals" className="auth-btn admin">
                  <Shield size={16} />
                  <span>Admin</span>
                </Link>
              )}
              <Link to="/dashboard/profile" className="auth-btn profile">
                <User size={16} />
                <span>{user?.prenom}</span>
              </Link>
              <button onClick={handleLogout} className="auth-btn logout">
                <LogOut size={16} />
                <span>Déconnexion</span>
              </button>
            </div>
          ) : (
            <div className="nav-auth desktop">
              <Link to="/register" className="auth-btn signup">
                <UserPlus size={16} />
                <span>{t('nav.signup')}</span>
              </Link>
              <Link to="/login" className="auth-btn login">
                <LogIn size={16} />
                <span>{t('nav.login')}</span>
              </Link>
            </div>
          )}

          <button className="mobile-menu-btn" onClick={() => setIsOpen(!isOpen)} aria-label="Toggle menu">
            {isOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="mobile-menu">
          {navItems.map((item) => (
            <a
              key={item.key}
              href={item.type === 'link' ? item.href : item.href}
              onClick={(e) => handleNavClick(e, item.href, item.type, item.key)}
              className="mobile-link"
            >
              {t(`nav.${item.key}`)}
            </a>
          ))}
          
          {isAuthenticated ? (
            <div className="mobile-auth">
              {hasRole(['admin']) && (
                <Link to="/dashboard/admin/approvals" className="auth-btn admin mobile" onClick={() => setIsOpen(false)}>
                  <Shield size={18} />
                  <span>Admin</span>
                </Link>
              )}
              <Link to="/dashboard/profile" className="auth-btn profile mobile" onClick={() => setIsOpen(false)}>
                <User size={18} />
                <span>Profil</span>
              </Link>
              <button onClick={handleLogout} className="auth-btn logout mobile">
                <LogOut size={18} />
                <span>Déconnexion</span>
              </button>
            </div>
          ) : (
            <div className="mobile-auth">
              <Link to="/register" className="auth-btn signup mobile" onClick={() => setIsOpen(false)}>
                <UserPlus size={18} />
                <span>{t('nav.signup')}</span>
              </Link>
              <Link to="/login" className="auth-btn login mobile" onClick={() => setIsOpen(false)}>
                <LogIn size={18} />
                <span>{t('nav.login')}</span>
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;