import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  fr: {
    translation: {
      companyName: "YAHIAOUI GLOBAL EXPORT",
      tagline: "Plateforme intelligente et sécurisée de traçabilité des produits d'exportation",
      nav: {
        home: "Accueil",
        features: "Fonctionnalités",
        offers: "Offres",
        about: "À propos",
        contact: "Contact",
        signup: "S'inscrire",
        login: "Se connecter"
      },
      hero: {
        discover: "Découvrir ExportChain",
        viewOffers: "Voir les offres"
      },
      features: {
        title: "Nos Fonctionnalités",
        subtitle: "Une solution complète pour la traçabilité de vos exportations",
        realtime: "Suivi en temps réel",
        realtimeDesc: "Surveillance des conditions de transport (température, humidité, ventilation)",
        qr: "QR Code unique",
        qrDesc: "Chaque lot possède son identifiant unique pour une traçabilité parfaite",
        ai: "IA Intelligente",
        aiDesc: "Analyse automatique et rapports détaillés via API OpenAI",
        security: "Sécurité maximale",
        securityDesc: "Données immuables et authentification sécurisée",
        international: "Export international",
        internationalDesc: "Adapté aux normes et standards internationaux",
        dashboard: "Dashboard Power BI",
        dashboardDesc: "Visualisation avancée des données et statistiques"
      },
      offers: {
        title: "Nos Offres",
        customPrice: "Sur mesure",
        basic: {
          name: "Basic",
          features: [
            "Suivi de base des lots",
            "QR Code standard",
            "Rapports mensuels",
            "Support email"
          ]
        },
        pro: {
          name: "Professional",
          features: [
            "Suivi avancé des lots",
            "QR Code personnalisé",
            "Rapports IA en temps réel",
            "Dashboard Power BI",
            "Support prioritaire"
          ]
        },
        enterprise: {
          name: "Enterprise",
          features: [
            "Toutes les fonctionnalités Pro",
            "Intégration IoT en temps réel",
            "API personnalisée",
            "Formation équipe",
            "Support dédié 24/7"
          ]
        },
        contact: "Contactez-nous"
      },
      about: {
        title: "À propos de nous",
        p1: "YAHIAOUI GLOBAL EXPORT est spécialisée dans l'exportation de produits vers les marchés internationaux. Notre projet ExportChain vise à révolutionner la traçabilité des produits exportés grâce à une plateforme intelligente et sécurisée.",
        p2: "Avec ExportChain, chaque lot de produits (agrumes, tomates, fraises, dattes) bénéficie d'un suivi complet des conditions de transport et d'une analyse automatique via notre API OpenAI intégrée."
      },
      contact: {
        title: "Contactez-nous",
        info: "Informations de contact",
        name: "Votre nom",
        email: "Votre email",
        subject: "Sujet",
        message: "Votre message",
        send: "Envoyer"
      },
      footer: {
        rights: "Tous droits réservés"
      }
    }
  },
  en: {
    translation: {
      companyName: "YAHIAOUI GLOBAL EXPORT",
      tagline: "Intelligent and secure traceability platform for export products",
      nav: {
        home: "Home",
        features: "Features",
        offers: "Offers",
        about: "About",
        contact: "Contact",
        signup: "Sign up",
        login: "Login"
      },
      hero: {
        discover: "Discover ExportChain",
        viewOffers: "View Offers"
      },
      features: {
        title: "Our Features",
        subtitle: "A complete solution for your export traceability",
        realtime: "Real-time tracking",
        realtimeDesc: "Monitoring of transport conditions (temperature, humidity, ventilation)",
        qr: "Unique QR Code",
        qrDesc: "Each batch has its unique identifier for perfect traceability",
        ai: "Smart AI",
        aiDesc: "Automatic analysis and detailed reports via OpenAI API",
        security: "Maximum security",
        securityDesc: "Immutable data and secure authentication",
        international: "International export",
        internationalDesc: "Adapted to international norms and standards",
        dashboard: "Power BI Dashboard",
        dashboardDesc: "Advanced data visualization and statistics"
      },
      offers: {
        title: "Our Offers",
        customPrice: "Custom pricing",
        basic: {
          name: "Basic",
          features: [
            "Basic batch tracking",
            "Standard QR Code",
            "Monthly reports",
            "Email support"
          ]
        },
        pro: {
          name: "Professional",
          features: [
            "Advanced batch tracking",
            "Custom QR Code",
            "Real-time AI reports",
            "Power BI Dashboard",
            "Priority support"
          ]
        },
        enterprise: {
          name: "Enterprise",
          features: [
            "All Pro features",
            "Real-time IoT integration",
            "Custom API",
            "Team training",
            "24/7 dedicated support"
          ]
        },
        contact: "Contact us"
      },
      about: {
        title: "About us",
        p1: "YAHIAOUI GLOBAL EXPORT specializes in exporting products to international markets. Our ExportChain project aims to revolutionize the traceability of exported products through an intelligent and secure platform.",
        p2: "With ExportChain, each batch of products (citrus, tomatoes, strawberries, dates) benefits from complete monitoring of transport conditions and automatic analysis via our integrated OpenAI API."
      },
      contact: {
        title: "Contact us",
        info: "Contact information",
        name: "Your name",
        email: "Your email",
        subject: "Subject",
        message: "Your message",
        send: "Send"
      },
      footer: {
        rights: "All rights reserved"
      }
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'fr',
    fallbackLng: 'fr',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;