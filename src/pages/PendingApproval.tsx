import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Mail } from 'lucide-react';
import '../styles/PendingApproval.css';

const PendingApproval: React.FC = () => {
  return (
    <div className="pending-container">
      <div className="pending-card">
        <div className="pending-icon">
          <Clock size={60} />
        </div>
        <h1>Compte en attente d'approbation</h1>
        <p className="pending-message">
          Votre compte a été créé avec succès et est en attente d'approbation par un administrateur.
          Vous recevrez une notification dès que votre compte sera activé.
        </p>
        <div className="pending-info">
          <Mail size={18} />
          <span>Vérifiez votre boîte email régulièrement</span>
        </div>
        <Link to="/" className="pending-btn">
          Retour à l'accueil
        </Link>
      </div>
    </div>
  );
};

export default PendingApproval;