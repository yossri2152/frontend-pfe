import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Users, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  TrendingUp,
  Package
} from 'lucide-react';
import '../styles/Dashboard.css';

const Dashboard: React.FC = () => {
  const { user, hasRole } = useAuth();

  const stats = {
    totalUsers: 150,
    pendingApprovals: 3,
    activeLots: 45,
    completedExports: 128
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Tableau de bord</h1>
        <p>Bienvenue, {user?.prenom} {user?.nom}</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon users">
            <Users size={24} />
          </div>
          <div className="stat-info">
            <h3>Utilisateurs</h3>
            <p>{stats.totalUsers}</p>
          </div>
        </div>

        {hasRole(['admin']) && (
          <div className="stat-card">
            <div className="stat-icon pending">
              <Clock size={24} />
            </div>
            <div className="stat-info">
              <h3>En attente</h3>
              <p>{stats.pendingApprovals}</p>
            </div>
          </div>
        )}

        <div className="stat-card">
          <div className="stat-icon lots">
            <Package size={24} />
          </div>
          <div className="stat-info">
            <h3>Lots actifs</h3>
            <p>{stats.activeLots}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon exports">
            <TrendingUp size={24} />
          </div>
          <div className="stat-info">
            <h3>Exportations</h3>
            <p>{stats.completedExports}</p>
          </div>
        </div>
      </div>

      {hasRole(['admin']) && (
        <div className="admin-widgets">
          <div className="widget">
            <h2>Approbations en attente</h2>
            <div className="pending-list">
              <div className="pending-item">
                <div className="pending-info">
                  <strong>Jean Dupont</strong>
                  <span>Client</span>
                </div>
                <div className="pending-actions">
                  <button className="btn-approve">✓</button>
                  <button className="btn-reject">✗</button>
                </div>
              </div>
              <div className="pending-item">
                <div className="pending-info">
                  <strong>Marie Martin</strong>
                  <span>Responsable</span>
                </div>
                <div className="pending-actions">
                  <button className="btn-approve">✓</button>
                  <button className="btn-reject">✗</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;