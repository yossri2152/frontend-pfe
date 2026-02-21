import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  User, 
  Mail, 
  Phone, 
  Briefcase, 
  Calendar,
  Edit2,
  Save,
  X,
  Lock,
  AlertTriangle,
  Home,
  Key,
  Trash2
} from 'lucide-react';
import '../styles/Profile.css';

const Profile: React.FC = () => {
  const { user, updateProfile, changePassword, deleteAccount, logout } = useAuth();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    nom: user?.nom || '',
    prenom: user?.prenom || '',
    email: user?.email || '',
    telephone: user?.telephone || ''
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  if (!user) {
    return <div className="loading">Chargement...</div>;
  }

  const getRoleLabel = (role: string) => {
    switch(role) {
      case 'admin': return 'Administrateur';
      case 'responsable': return 'Responsable Export';
      case 'client': return 'Client';
      default: return role;
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) {
      return 'Non disponible';
    }
    
    try {
      // Vérifier si c'est une date valide
      const date = new Date(dateString);
      
      // Vérifier si la date est valide (pas 'Invalid Date')
      if (isNaN(date.getTime())) {
        console.error('Date invalide:', dateString);
        return 'Non disponible';
      }
      
      return date.toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      console.error('Erreur formatage date:', error);
      return 'Non disponible';
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value
    });
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await updateProfile(formData);
      setSuccess('Profil mis à jour avec succès');
      setIsEditing(false);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la mise à jour');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('Les nouveaux mots de passe ne correspondent pas');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    setLoading(true);

    try {
      await changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      setSuccess('Mot de passe changé avec succès');
      setShowPasswordModal(false);
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (err: any) {
      setError(err.message || 'Erreur lors du changement de mot de passe');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setLoading(true);
    setError('');

    try {
      await deleteAccount();
      logout();
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la suppression du compte');
      setShowDeleteModal(false);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setFormData({
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      telephone: user.telephone
    });
    setIsEditing(false);
    setError('');
  };

  return (
    <div className="profile-container">
      <div className="profile-card">
        <div className="profile-header">
          <div className="profile-avatar">
            <User size={60} />
          </div>
          <div className="profile-title">
            <h1>{user.prenom} {user.nom}</h1>
            <span className={`role-badge role-${user.role}`}>
              {getRoleLabel(user.role)}
            </span>
          </div>
          {!isEditing && (
            <button 
              className="edit-profile-btn"
              onClick={() => setIsEditing(true)}
            >
              <Edit2 size={18} />
              Modifier le profil
            </button>
          )}
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {isEditing ? (
          <form onSubmit={handleUpdateProfile} className="profile-edit-form">
            <div className="form-row">
              <div className="form-group">
                <label>
                  <User size={18} />
                  Nom
                </label>
                <input
                  type="text"
                  name="nom"
                  value={formData.nom}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>
                  <User size={18} />
                  Prénom
                </label>
                <input
                  type="text"
                  name="prenom"
                  value={formData.prenom}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>
                <Mail size={18} />
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label>
                <Phone size={18} />
                Téléphone
              </label>
              <input
                type="tel"
                name="telephone"
                value={formData.telephone}
                onChange={handleInputChange}
                required
                placeholder="0612345678"
              />
            </div>

            <div className="form-actions">
              <button type="button" onClick={handleCancelEdit} className="cancel-btn">
                <X size={18} />
                Annuler
              </button>
              <button type="submit" className="save-btn" disabled={loading}>
                <Save size={18} />
                {loading ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="profile-info">
              <div className="info-item">
                <Mail size={20} />
                <div>
                  <label>Email</label>
                  <p>{user.email}</p>
                </div>
              </div>

              <div className="info-item">
                <Phone size={20} />
                <div>
                  <label>Téléphone</label>
                  <p>{user.telephone}</p>
                </div>
              </div>

              <div className="info-item">
                <Briefcase size={20} />
                <div>
                  <label>Rôle</label>
                  <p>{getRoleLabel(user.role)}</p>
                </div>
              </div>

              <div className="info-item">
                <Calendar size={20} />
                <div>
                  <label>Membre depuis</label>
                  <p>{formatDate(user.createdAt)}</p>
                </div>
              </div>
            </div>

            <div className="profile-status">
              <div className={`status-badge ${user.isApproved ? 'approved' : 'pending'}`}>
                {user.isApproved ? '✅ Compte approuvé' : '⏳ En attente d\'approbation'}
              </div>
            </div>

            <div className="profile-actions">
              <button 
                className="action-btn password-btn"
                onClick={() => setShowPasswordModal(true)}
              >
                <Key size={18} />
                Changer le mot de passe
              </button>
              
              <button 
                className="action-btn delete-btn"
                onClick={() => setShowDeleteModal(true)}
              >
                <Trash2 size={18} />
                Supprimer mon compte
              </button>
            </div>
          </>
        )}

        <div className="back-home-section">
          <button onClick={() => navigate('/dashboard')} className="back-home-btn">
            <Home size={20} />
            <span>Retour au tableau de bord</span>
          </button>
        </div>
      </div>

      {/* Modal de changement de mot de passe */}
      {showPasswordModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>
                <Lock size={24} />
                Changer le mot de passe
              </h2>
              <button 
                className="close-btn"
                onClick={() => {
                  setShowPasswordModal(false);
                  setError('');
                  setSuccess('');
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="modal-form">
              <div className="form-group">
                <label>Mot de passe actuel</label>
                <input
                  type="password"
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  required
                  placeholder="••••••••"
                />
              </div>

              <div className="form-group">
                <label>Nouveau mot de passe</label>
                <input
                  type="password"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordChange}
                  required
                  placeholder="••••••••"
                  minLength={6}
                />
              </div>

              <div className="form-group">
                <label>Confirmer le nouveau mot de passe</label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={passwordData.confirmPassword}
                  onChange={handlePasswordChange}
                  required
                  placeholder="••••••••"
                />
              </div>

              {error && <div className="alert alert-error">{error}</div>}
              {success && <div className="alert alert-success">{success}</div>}

              <div className="modal-actions">
                <button 
                  type="button" 
                  className="cancel-btn"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setError('');
                    setSuccess('');
                  }}
                >
                  Annuler
                </button>
                <button 
                  type="submit" 
                  className="save-btn"
                  disabled={loading}
                >
                  {loading ? 'Changement...' : 'Changer le mot de passe'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de suppression de compte */}
      {showDeleteModal && (
        <div className="modal-overlay">
          <div className="modal-content delete-modal">
            <div className="modal-header">
              <h2>
                <AlertTriangle size={24} className="warning-icon" />
                Supprimer le compte
              </h2>
              <button 
                className="close-btn"
                onClick={() => {
                  setShowDeleteModal(false);
                  setError('');
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              <p className="warning-text">
                Êtes-vous sûr de vouloir supprimer votre compte ?
              </p>
              <p className="warning-details">
                Cette action est <strong>irréversible</strong>. Toutes vos données seront définitivement effacées.
              </p>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <div className="modal-actions">
              <button 
                className="cancel-btn"
                onClick={() => setShowDeleteModal(false)}
              >
                Annuler
              </button>
              <button 
                className="delete-confirm-btn"
                onClick={handleDeleteAccount}
                disabled={loading}
              >
                {loading ? 'Suppression...' : 'Oui, supprimer mon compte'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;