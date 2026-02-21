import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Home, Send, ArrowLeft } from 'lucide-react';
import api from '../services/api';
import '../styles/ForgotPassword.css';

const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'newPassword'>('email');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSendResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.post('/auth/forgot-password', { email });
      setSuccess('Un code de réinitialisation a été envoyé à votre email');
      setStep('code');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de l\'envoi du code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.post('/auth/verify-reset-code', { email, code: resetCode });
      setSuccess('Code vérifié avec succès');
      setStep('newPassword');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Code invalide');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (newPassword !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      setLoading(false);
      return;
    }

    if (newPassword.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      setLoading(false);
      return;
    }

    try {
      await api.post('/auth/reset-password', { 
        email, 
        code: resetCode, 
        newPassword 
      });
      setSuccess('Mot de passe réinitialisé avec succès !');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la réinitialisation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-password-container">
      <div className="forgot-password-card">
        <button onClick={() => navigate('/login')} className="back-to-login-btn">
          <ArrowLeft size={20} />
          <span>Retour à la connexion</span>
        </button>

        <div className="forgot-password-header">
          <Mail size={40} className="forgot-password-icon" />
          <h2>Mot de passe oublié</h2>
          <p>
            {step === 'email' && "Entrez votre email pour recevoir un code de réinitialisation"}
            {step === 'code' && "Entrez le code reçu par email"}
            {step === 'newPassword' && "Choisissez votre nouveau mot de passe"}
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {step === 'email' && (
          <form onSubmit={handleSendResetCode} className="forgot-password-form">
            <div className="form-group">
              <label htmlFor="email">
                <Mail size={18} />
                Email
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="votre@email.com"
              />
            </div>

            <button type="submit" className="forgot-password-btn" disabled={loading}>
              {loading ? 'Envoi...' : 'Envoyer le code'}
              <Send size={18} />
            </button>
          </form>
        )}

        {step === 'code' && (
          <form onSubmit={handleVerifyCode} className="forgot-password-form">
            <div className="form-group">
              <label htmlFor="code">
                Code de réinitialisation
              </label>
              <input
                type="text"
                id="code"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                required
                placeholder="Entrez le code à 6 chiffres"
                maxLength={6}
              />
            </div>

            <button type="submit" className="forgot-password-btn" disabled={loading}>
              {loading ? 'Vérification...' : 'Vérifier le code'}
            </button>

            <button 
              type="button" 
              onClick={() => setStep('email')} 
              className="resend-link"
            >
              Renvoyer le code
            </button>
          </form>
        )}

        {step === 'newPassword' && (
          <form onSubmit={handleResetPassword} className="forgot-password-form">
            <div className="form-group">
              <label htmlFor="newPassword">
                Nouveau mot de passe
              </label>
              <input
                type="password"
                id="newPassword"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                placeholder="••••••••"
                minLength={6}
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">
                Confirmer le mot de passe
              </label>
              <input
                type="password"
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="••••••••"
                minLength={6}
              />
            </div>

            <button type="submit" className="forgot-password-btn" disabled={loading}>
              {loading ? 'Réinitialisation...' : 'Réinitialiser le mot de passe'}
            </button>
          </form>
        )}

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

export default ForgotPassword;