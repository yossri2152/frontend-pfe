import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserPlus, Mail, Lock, User, Phone, Briefcase, ChevronDown, Home } from 'lucide-react';
import '../styles/Register.css';

// Liste des codes pays
const countryCodes = [
  { code: '+216', country: 'Tunisie', flag: '🇹🇳', example: '98 654 123' },
  { code: '+33', country: 'France', flag: '🇫🇷', example: '6 98 65 41 23' },
  { code: '+32', country: 'Belgique', flag: '🇧🇪', example: '498 65 41 23' },
  { code: '+41', country: 'Suisse', flag: '🇨🇭', example: '79 865 41 23' },
  { code: '+1', country: 'Canada', flag: '🇨🇦', example: '416 986 5412' },
  { code: '+212', country: 'Maroc', flag: '🇲🇦', example: '6 98 65 41 23' },
  { code: '+213', country: 'Algérie', flag: '🇩🇿', example: '6 98 65 41 23' },
  { code: '+44', country: 'Royaume-Uni', flag: '🇬🇧', example: '7984 654123' },
  { code: '+49', country: 'Allemagne', flag: '🇩🇪', example: '176 9865 4123' },
  { code: '+39', country: 'Italie', flag: '🇮🇹', example: '398 654 1234' },
  { code: '+34', country: 'Espagne', flag: '🇪🇸', example: '698 654 123' },
];

const Register: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);

  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    password: '',
    confirmPassword: '',
    telephoneCode: '+216',
    telephoneNumber: '',
    role: 'client'
  });

  const [selectedCountry, setSelectedCountry] = useState(countryCodes.find(c => c.code === '+216') || countryCodes[0]);

  const roles = [
    { value: 'admin', label: 'Administrateur' },
    { value: 'responsable', label: 'Responsable Export' },
    { value: 'client', label: 'Client' }
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleTelephoneNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Ne garder que les chiffres
    const value = e.target.value.replace(/\D/g, '');
    // Limiter à 8 chiffres
    if (value.length <= 8) {
      setFormData({
        ...formData,
        telephoneNumber: value
      });
    }
  };

  const selectCountryCode = (country: typeof countryCodes[0]) => {
    setSelectedCountry(country);
    setFormData({
      ...formData,
      telephoneCode: country.code
    });
    setShowCountryDropdown(false);
  };

  const validateForm = () => {
    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return false;
    }
    if (formData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return false;
    }
    if (formData.telephoneNumber.length !== 8) {
      setError('Le numéro de téléphone doit contenir 8 chiffres');
      return false;
    }
    if (!formData.nom || formData.nom.trim().length < 2) {
      setError('Le nom doit contenir au moins 2 caractères');
      return false;
    }
    if (!formData.prenom || formData.prenom.trim().length < 2) {
      setError('Le prénom doit contenir au moins 2 caractères');
      return false;
    }
    if (!formData.email || !/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(formData.email)) {
      setError('Email invalide');
      return false;
    }
    return true;
  };

  const formatTelephoneNumber = (num: string) => {
    if (num.length <= 2) return num;
    if (num.length <= 5) return `${num.slice(0, 2)} ${num.slice(2)}`;
    return `${num.slice(0, 2)} ${num.slice(2, 5)} ${num.slice(5)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateForm()) return;

    setLoading(true);

    try {
      // Combiner le code pays et le numéro SANS ESPACES
      const fullTelephone = `${formData.telephoneCode}${formData.telephoneNumber}`;
      
      console.log('📞 Téléphone formaté:', fullTelephone);
      
      await register({
        nom: formData.nom,
        prenom: formData.prenom,
        email: formData.email,
        password: formData.password,
        telephone: fullTelephone,
        role: formData.role
      });

      setSuccess('Inscription réussie ! Votre compte est en attente d\'approbation.');
      
      setTimeout(() => {
        navigate('/pending-approval');
      }, 2000);

    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'inscription');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-container">
      <div className="register-card">
        <div className="register-header">
          <UserPlus size={40} className="register-icon" />
          <h2>Inscription ExportChain</h2>
          <p>Créez votre compte en attendant l'approbation</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit} className="register-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="nom">
                <User size={18} />
                Nom
              </label>
              <input
                type="text"
                id="nom"
                name="nom"
                value={formData.nom}
                onChange={handleChange}
                required
                placeholder="Votre nom"
                minLength={2}
              />
            </div>

            <div className="form-group">
              <label htmlFor="prenom">
                <User size={18} />
                Prénom
              </label>
              <input
                type="text"
                id="prenom"
                name="prenom"
                value={formData.prenom}
                onChange={handleChange}
                required
                placeholder="Votre prénom"
                minLength={2}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="email">
              <Mail size={18} />
              Email
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="votre@email.com"
            />
          </div>

          <div className="form-group telephone-group">
            <label>
              <Phone size={18} />
              Téléphone
            </label>
            <div className="telephone-input-container">
              {/* Sélecteur de code pays */}
              <div className="country-code-selector">
                <button 
                  type="button"
                  className="code-selector-btn"
                  onClick={() => setShowCountryDropdown(!showCountryDropdown)}
                >
                  <span className="selected-flag">{selectedCountry.flag}</span>
                  <span className="selected-code">{selectedCountry.code}</span>
                  <ChevronDown size={16} className={`dropdown-arrow ${showCountryDropdown ? 'open' : ''}`} />
                </button>
                
                {showCountryDropdown && (
                  <div className="country-dropdown">
                    {countryCodes.map((country) => (
                      <button
                        key={country.code}
                        type="button"
                        className={`country-option ${country.code === selectedCountry.code ? 'selected' : ''}`}
                        onClick={() => selectCountryCode(country)}
                      >
                        <span className="country-flag">{country.flag}</span>
                        <span className="country-code">{country.code}</span>
                        <span className="country-name">{country.country}</span>
                        <span className="country-example">{country.example}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Champ pour les 8 chiffres */}
              <div className="telephone-number-input">
                <input
                  type="tel"
                  id="telephoneNumber"
                  name="telephoneNumber"
                  value={formData.telephoneNumber}
                  onChange={handleTelephoneNumberChange}
                  required
                  placeholder="98 654 123"
                  maxLength={8}
                  pattern="\d*"
                  inputMode="numeric"
                />
                <div className="telephone-preview">
                  {formData.telephoneNumber && (
                    <span className="preview-text">
                      {selectedCountry.code} {formatTelephoneNumber(formData.telephoneNumber)}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="telephone-helper">
              <span className="helper-text">
                {selectedCountry.code} suivi de 8 chiffres (ex: {selectedCountry.code} {selectedCountry.example})
              </span>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="role">
              <Briefcase size={18} />
              Rôle
            </label>
            <select
              id="role"
              name="role"
              value={formData.role}
              onChange={handleChange}
              required
            >
              {roles.map(role => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="password">
                <Lock size={18} />
                Mot de passe
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                placeholder="••••••••"
                minLength={6}
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">
                <Lock size={18} />
                Confirmer
              </label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                placeholder="••••••••"
                minLength={6}
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="register-btn"
            disabled={loading}
          >
            {loading ? 'Inscription...' : "S'inscrire"}
          </button>
        </form>

        <div className="register-footer">
          <p>Déjà un compte ? <Link to="/login">Se connecter</Link></p>
        </div>

        {/* Bouton retour accueil en bas */}
        <div className="back-home-section">
          <button onClick={() => navigate('/')} className="back-home-btn">
            <Home size={20} />
            <span>Retour à l'accueil</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Register;