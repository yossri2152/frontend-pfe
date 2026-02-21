import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Check, X, RefreshCw, UserCheck } from 'lucide-react';
import '../styles/AdminApproval.css';

interface PendingUser {
  _id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  role: string;
  createdAt: string;
}

const AdminApproval: React.FC = () => {
  const { hasRole } = useAuth();
  const navigate = useNavigate();
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!hasRole(['admin'])) {
      navigate('/');
      return;
    }
    fetchPendingUsers();
  }, []);

  const fetchPendingUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/users/pending');
      setPendingUsers(response.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (userId: string) => {
    try {
      await api.put(`/users/${userId}/approve`);
      setPendingUsers(pendingUsers.filter(u => u._id !== userId));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur lors de l\'approbation');
    }
  };

  const handleReject = async (userId: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir rejeter cet utilisateur ?')) {
      try {
        await api.delete(`/users/${userId}`);
        setPendingUsers(pendingUsers.filter(u => u._id !== userId));
      } catch (err: any) {
        alert(err.response?.data?.message || 'Erreur lors du rejet');
      }
    }
  };

  const getRoleLabel = (role: string) => {
    switch(role) {
      case 'admin': return 'Administrateur';
      case 'responsable': return 'Responsable Export';
      case 'client': return 'Client';
      default: return role;
    }
  };

  if (loading) {
    return (
      <div className="admin-loading">
        <RefreshCw size={40} className="spin" />
      </div>
    );
  }

  return (
    <div className="admin-approval">
      <div className="approval-header">
        <h1>Approbations en attente</h1>
        <button onClick={fetchPendingUsers} className="refresh-btn">
          <RefreshCw size={16} />
          Actualiser
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {pendingUsers.length === 0 ? (
        <div className="no-users">
          <UserCheck size={60} />
          <p>Aucune demande d'approbation en attente</p>
        </div>
      ) : (
        <div className="users-grid">
          {pendingUsers.map((user) => (
            <div key={user._id} className="user-card">
              <div className="user-header">
                <h3>{user.prenom} {user.nom}</h3>
                <span className={`role-badge role-${user.role}`}>
                  {getRoleLabel(user.role)}
                </span>
              </div>
              
              <div className="user-details">
                <p><strong>Email:</strong> {user.email}</p>
                <p><strong>Téléphone:</strong> {user.telephone}</p>
                <p><strong>Inscrit le:</strong> {new Date(user.createdAt).toLocaleDateString()}</p>
              </div>

              <div className="user-actions">
                <button 
                  onClick={() => handleApprove(user._id)}
                  className="btn-approve"
                  title="Approuver"
                >
                  <Check size={20} />
                  Approuver
                </button>
                <button 
                  onClick={() => handleReject(user._id)}
                  className="btn-reject"
                  title="Rejeter"
                >
                  <X size={20} />
                  Rejeter
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminApproval;