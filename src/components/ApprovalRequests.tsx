import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { User } from '../types/auth.types';
import { Check, X, RefreshCw } from 'lucide-react';

const ApprovalRequests: React.FC = () => {
  const [pendingUsers, setPendingUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  useEffect(() => {
    fetchPendingUsers();
  }, []);

  const handleApprove = async (userId: string) => {
    try {
      await api.put(`/users/${userId}/approve`);
      setPendingUsers(pendingUsers.filter(user => user._id !== userId));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur lors de l\'approbation');
    }
  };

  const handleReject = async (userId: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir rejeter cet utilisateur ?')) {
      try {
        await api.delete(`/users/${userId}`);
        setPendingUsers(pendingUsers.filter(user => user._id !== userId));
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
      <div className="loading-spinner">
        <RefreshCw size={30} className="spin" />
      </div>
    );
  }

  return (
    <div className="approval-container">
      <div className="approval-header">
        <h2>Demandes d'approbation</h2>
        <button onClick={fetchPendingUsers} className="refresh-btn">
          <RefreshCw size={16} />
          Actualiser
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {pendingUsers.length === 0 ? (
        <div className="no-requests">
          <p>Aucune demande en attente</p>
        </div>
      ) : (
        <div className="users-list">
          {pendingUsers.map((user) => (
            <div key={user._id} className="user-card">
              <div className="user-info">
                <h3>{user.prenom} {user.nom}</h3>
                <p><strong>Email:</strong> {user.email}</p>
                <p><strong>Téléphone:</strong> {user.telephone}</p>
                <p><strong>Rôle:</strong> {getRoleLabel(user.role)}</p>
                <p><strong>Date d'inscription:</strong> {new Date(user.createdAt).toLocaleDateString()}</p>
              </div>
              <div className="user-actions">
                <button 
                  onClick={() => handleApprove(user._id)}
                  className="btn-approve"
                  title="Approuver"
                >
                  <Check size={20} />
                </button>
                <button 
                  onClick={() => handleReject(user._id)}
                  className="btn-reject"
                  title="Rejeter"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ApprovalRequests;