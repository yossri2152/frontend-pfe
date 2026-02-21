import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import ApprovalRequests from '../components/ApprovalRequests';
import { Shield, Home } from 'lucide-react';
import '../styles/AdminPanel.css';

const AdminPanel: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="admin-panel">
      <div className="admin-header">
        <Shield size={40} className="admin-icon" />
        <h1>Panneau d'administration</h1>
        <p>Bienvenue, {user?.prenom} {user?.nom}</p>
      </div>

      <div className="admin-content">
        <div className="admin-section">
          <h2>Gestion des utilisateurs</h2>
          <ApprovalRequests />
        </div>
      </div>

      {/* Bouton retour accueil */}
      <div className="back-home-section">
        <button onClick={() => navigate('/')} className="back-home-btn">
          <Home size={20} />
          <span>Retour à l'accueil</span>
        </button>
      </div>
    </div>
  );
};

export default AdminPanel;