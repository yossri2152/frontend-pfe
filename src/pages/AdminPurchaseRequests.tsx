import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  ShoppingCart, 
  CheckCircle, 
  XCircle,
  Clock,
  Mail,
  User,
  Package,
  Calendar,
  MessageSquare,
  Send
} from 'lucide-react';
import api from '../services/api';
import '../styles/AdminPurchaseRequests.css';

interface PurchaseRequest {
  _id: string;
  clientId: {
    _id: string;
    nom: string;
    prenom: string;
    email: string;
    telephone: string;
  };
  clientName: string;
  clientEmail: string;
  productType: string;
  quantity: number;
  tradeType: 'national' | 'international';
  proposedPrice: number;
  totalPrice: number;
  currency: string;
  status: 'en_attente' | 'approuve' | 'refuse';
  createdAt: string;
  processedAt?: string;
  processedBy?: {
    nom: string;
    prenom: string;
  };
  adminComment?: string;
}

const PRODUCT_LABELS: Record<string, string> = {
  dattes: '🍇 Dattes',
  fraises: '🍓 Fraises',
  tomates: '🍅 Tomates',
  agrumes: '🍊 Agrumes'
};

const AdminPurchaseRequests: React.FC = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<PurchaseRequest | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [rejectComment, setRejectComment] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const response = await api.get('/purchases/requests/all');
      setRequests(response.data.data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId: string) => {
    if (!window.confirm('Approuver cette demande ?')) return;

    try {
      await api.put(`/purchases/requests/${requestId}/approve`);
      setSuccess('Demande approuvée avec succès');
      loadRequests();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleReject = async (requestId: string) => {
    try {
      await api.put(`/purchases/requests/${requestId}/reject`, {
        comment: rejectComment
      });
      setSuccess('Demande refusée');
      setShowModal(false);
      setRejectComment('');
      loadRequests();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const filteredRequests = requests.filter(req => {
    if (filter === 'all') return true;
    return req.status === filter;
  });

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'en_attente':
        return <span className="status-badge pending"><Clock size={14} /> En attente</span>;
      case 'approuve':
        return <span className="status-badge approved"><CheckCircle size={14} /> Approuvé</span>;
      case 'refuse':
        return <span className="status-badge rejected"><XCircle size={14} /> Refusé</span>;
      default:
        return null;
    }
  };

  return (
    <div className="admin-purchase-requests">
      <div className="admin-header">
        <h1>
          <ShoppingCart size={28} />
          Gestion des demandes d'achat
        </h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="filters-bar">
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Toutes les demandes</option>
          <option value="en_attente">En attente</option>
          <option value="approuve">Approuvées</option>
          <option value="refuse">Refusées</option>
        </select>
      </div>

      {loading ? (
        <div className="loading">Chargement...</div>
      ) : (
        <div className="requests-table-container">
          <table className="requests-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Produit</th>
                <th>Quantité</th>
                <th>Type</th>
                <th>Prix total</th>
                <th>Statut</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.map(request => (
                <tr key={request._id}>
                  <td>
                    <div className="client-info">
                      <strong>{request.clientName}</strong>
                      <small>{request.clientEmail}</small>
                    </div>
                  </td>
                  <td>{PRODUCT_LABELS[request.productType]}</td>
                  <td>{request.quantity} kg</td>
                  <td>
                    {request.tradeType === 'national' ? '🇹🇳 National' : '🌍 International'}
                  </td>
                  <td className="price-cell">
                    <strong>{request.totalPrice} {request.currency}</strong>
                  </td>
                  <td>{getStatusBadge(request.status)}</td>
                  <td>
                    <small>{new Date(request.createdAt).toLocaleDateString()}</small>
                  </td>
                  <td>
                    {request.status === 'en_attente' && (
                      <div className="action-buttons">
                        <button 
                          className="approve-btn"
                          onClick={() => handleApprove(request._id)}
                          title="Approuver"
                        >
                          <CheckCircle size={18} />
                        </button>
                        <button 
                          className="reject-btn"
                          onClick={() => {
                            setSelectedRequest(request);
                            setShowModal(true);
                          }}
                          title="Refuser"
                        >
                          <XCircle size={18} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal de refus */}
      {showModal && selectedRequest && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Refuser la demande</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <div className="modal-body">
              <p>Vous allez refuser la demande de <strong>{selectedRequest.clientName}</strong></p>
              
              <div className="form-group">
                <label>Commentaire (optionnel) :</label>
                <textarea
                  value={rejectComment}
                  onChange={(e) => setRejectComment(e.target.value)}
                  placeholder="Expliquez le motif du refus..."
                  rows={4}
                />
              </div>
            </div>

            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowModal(false)}>
                Annuler
              </button>
              <button 
                className="reject-confirm-btn"
                onClick={() => handleReject(selectedRequest._id)}
              >
                Confirmer le refus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPurchaseRequests;