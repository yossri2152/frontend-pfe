// pages/AdminPurchaseRequests.tsx

import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  ShoppingCart, 
  CheckCircle, 
  XCircle, 
  Clock,
  Search,
  Loader,
  Filter,
  Eye,
  Calendar,
  User,
  Package,
  Scale,
  Euro,
  Globe,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  FileText
} from 'lucide-react';
import api from '../services/api';
import '../styles/AdminPurchaseRequests.css';

interface PurchaseRequest {
  _id: string;
  lotId?: any;
  lotNumber?: string;
  clientId: {
    _id: string;
    nom: string;
    prenom: string;
    email: string;
    telephone?: string;
  };
  clientName?: string;
  clientEmail?: string;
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
    _id: string;
    nom: string;
    prenom: string;
  };
  adminComment?: string;
  lotSnapshot?: {
    weight: number;
    availableWeight: number;
    originRegion: string;
    quality: string;
    decision: string;
  };
}

interface Stats {
  total: number;
  en_attente: number;
  approuve: number;
  refuse: number;
  totalQuantity?: number;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

const PRODUCT_LABELS: Record<string, string> = {
  dattes: '🌴 Dattes',
  fraises: '🍓 Fraises',
  tomates: '🍅 Tomates',
  agrumes: '🍊 Agrumes'
};

const AdminPurchaseRequests: React.FC = () => {
  const { user } = useAuth();
  
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<PurchaseRequest[]>([]);
  const [stats, setStats] = useState<Stats>({
    total: 0,
    en_attente: 0,
    approuve: 0,
    refuse: 0
  });
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    pages: 1
  });
  
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRequest, setSelectedRequest] = useState<PurchaseRequest | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [rejectionComment, setRejectionComment] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  // Charger les demandes au chargement
  useEffect(() => {
    loadRequests();
  }, [currentPage]);

  // Filtrer les demandes quand le terme de recherche ou le filtre change
  useEffect(() => {
    if (requests && Array.isArray(requests) && requests.length > 0) {
      let filtered = [...requests];
      
      // Filtre par statut
      if (statusFilter !== 'all') {
        filtered = filtered.filter(r => r.status === statusFilter);
      }
      
      // Filtre par recherche
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filtered = filtered.filter(r => {
          const clientNom = r.clientId?.nom?.toLowerCase() || '';
          const clientPrenom = r.clientId?.prenom?.toLowerCase() || '';
          const clientEmail = r.clientId?.email?.toLowerCase() || '';
          const clientName = r.clientName?.toLowerCase() || '';
          const lotNumber = r.lotNumber?.toLowerCase() || '';
          const productType = r.productType?.toLowerCase() || '';
          
          return clientNom.includes(term) || 
                 clientPrenom.includes(term) || 
                 clientEmail.includes(term) || 
                 clientName.includes(term) || 
                 lotNumber.includes(term) || 
                 productType.includes(term);
        });
      }
      
      setFilteredRequests(filtered);
    } else {
      setFilteredRequests([]);
    }
  }, [requests, searchTerm, statusFilter]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const response = await api.get('/purchases/requests/all', {
        params: {
          page: currentPage,
          limit: 20
        }
      });
      
      console.log('📥 Réponse API admin:', response.data);
      
      // Initialiser avec des valeurs par défaut
      let requestsData: PurchaseRequest[] = [];
      let statsData: Stats = { total: 0, en_attente: 0, approuve: 0, refuse: 0 };
      let paginationData: Pagination = { page: 1, limit: 20, total: 0, pages: 1 };
      
      if (response.data && response.data.success) {
        // Format: { success: true, data: { requests: [...], stats: {...}, pagination: {...} } }
        if (response.data.data) {
          const responseData = response.data.data;
          
          // Extraire les demandes
          if (responseData.requests && Array.isArray(responseData.requests)) {
            requestsData = responseData.requests;
          } else if (Array.isArray(responseData)) {
            requestsData = responseData;
          }
          
          // Extraire les stats
          if (responseData.stats) {
            statsData = responseData.stats;
          }
          
          // Extraire la pagination
          if (responseData.pagination) {
            paginationData = responseData.pagination;
          }
        } else if (Array.isArray(response.data.data)) {
          // Format: { success: true, data: [...] }
          requestsData = response.data.data;
        }
      } else if (Array.isArray(response.data)) {
        // Format: tableau direct
        requestsData = response.data;
      } else if (response.data.requests && Array.isArray(response.data.requests)) {
        // Format: { requests: [...] }
        requestsData = response.data.requests;
        
        if (response.data.stats) {
          statsData = response.data.stats;
        }
        if (response.data.pagination) {
          paginationData = response.data.pagination;
        }
      }
      
      console.log('📋 Demandes extraites:', requestsData.length);
      console.log('📊 Stats extraites:', statsData);
      
      setRequests(requestsData);
      setFilteredRequests(requestsData);
      setStats(statsData);
      setPagination(paginationData);
      
    } catch (err: any) {
      console.error('❌ Erreur chargement demandes admin:', err);
      setError(err.response?.data?.message || err.message || 'Erreur lors du chargement');
      setRequests([]);
      setFilteredRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId: string) => {
    if (!window.confirm('Approuver cette demande d\'achat ?')) return;
    
    try {
      setProcessing(requestId);
      await api.put(`/purchases/requests/${requestId}/approve`);
      
      setSuccess('Demande approuvée avec succès');
      loadRequests();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Erreur lors de l\'approbation');
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (requestId: string) => {
    try {
      setProcessing(requestId);
      await api.put(`/purchases/requests/${requestId}/reject`, {
        comment: rejectionComment
      });
      
      setSuccess('Demande refusée');
      setShowRejectModal(false);
      setRejectionComment('');
      loadRequests();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Erreur lors du refus');
    } finally {
      setProcessing(null);
    }
  };

  const openRejectModal = (request: PurchaseRequest) => {
    setSelectedRequest(request);
    setRejectionComment('');
    setShowRejectModal(true);
  };

  const viewDetails = (request: PurchaseRequest) => {
    setSelectedRequest(request);
    setShowDetailsModal(true);
  };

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

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return dateString;
    }
  };

  const formatNumber = (num: number) => {
    return num?.toLocaleString('fr-FR') || '0';
  };

  const getProductLabel = (productType: string) => {
    return PRODUCT_LABELS[productType] || productType || 'Produit inconnu';
  };

  const getClientName = (request: PurchaseRequest): string => {
    if (request.clientId?.prenom && request.clientId?.nom) {
      return `${request.clientId.prenom} ${request.clientId.nom}`;
    }
    if (request.clientName) {
      return request.clientName;
    }
    return 'Client inconnu';
  };

  const getClientEmail = (request: PurchaseRequest): string => {
    if (request.clientId?.email) {
      return request.clientId.email;
    }
    if (request.clientEmail) {
      return request.clientEmail;
    }
    return 'Email non disponible';
  };

  const goToPage = (page: number) => {
    if (page >= 1 && page <= pagination.pages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="admin-purchase-requests">
      <div className="admin-header">
        <h1>
          <ShoppingCart size={28} />
          Gestion des demandes d'achat
        </h1>
        <button 
          className="refresh-btn"
          onClick={() => loadRequests()}
          disabled={loading}
        >
          <RefreshCw size={18} className={loading ? 'spin' : ''} />
          Actualiser
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Statistiques */}
      <div className="stats-cards">
        <div className="stat-card total">
          <Package size={24} />
          <div>
            <span className="stat-label">Total demandes</span>
            <span className="stat-value">{stats.total || 0}</span>
          </div>
        </div>
        <div className="stat-card pending">
          <Clock size={24} />
          <div>
            <span className="stat-label">En attente</span>
            <span className="stat-value">{stats.en_attente || 0}</span>
          </div>
        </div>
        <div className="stat-card approved">
          <CheckCircle size={24} />
          <div>
            <span className="stat-label">Approuvées</span>
            <span className="stat-value">{stats.approuve || 0}</span>
          </div>
        </div>
        <div className="stat-card rejected">
          <XCircle size={24} />
          <div>
            <span className="stat-label">Refusées</span>
            <span className="stat-value">{stats.refuse || 0}</span>
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="filters-bar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Rechercher par lot, client, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="status-filter">
          <Filter size={18} />
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">Tous les statuts</option>
            <option value="en_attente">En attente</option>
            <option value="approuve">Approuvées</option>
            <option value="refuse">Refusées</option>
          </select>
        </div>
      </div>

      {/* Liste des demandes */}
      {loading ? (
        <div className="loading-spinner">
          <Loader size={40} className="spin" />
          <p>Chargement des demandes...</p>
        </div>
      ) : (
        <>
          <div className="requests-table-container">
            {!filteredRequests || filteredRequests.length === 0 ? (
              <div className="no-requests">
                <ShoppingCart size={48} />
                <p>Aucune demande d'achat trouvée</p>
                {(searchTerm || statusFilter !== 'all') && (
                  <button 
                    className="clear-filters-btn"
                    onClick={() => {
                      setSearchTerm('');
                      setStatusFilter('all');
                    }}
                  >
                    Effacer les filtres
                  </button>
                )}
              </div>
            ) : (
              <table className="requests-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Client</th>
                    <th>Lot</th>
                    <th>Produit</th>
                    <th>Quantité</th>
                    <th>Prix total</th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map(request => (
                    <tr key={request._id} className={request.status}>
                      <td>
                        <div className="cell-with-icon">
                          <Calendar size={14} />
                          {formatDate(request.createdAt)}
                        </div>
                      </td>
                      <td>
                        <div className="client-info">
                          <User size={14} />
                          <div>
                            <div className="client-name">
                              {getClientName(request)}
                            </div>
                            <div className="client-email">{getClientEmail(request)}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        {request.lotNumber ? (
                          <span className="lot-badge" title={`Lot ID: ${request.lotId?._id || request.lotId}`}>
                            {request.lotNumber}
                          </span>
                        ) : (
                          <span className="no-lot">-</span>
                        )}
                      </td>
                      <td>{getProductLabel(request.productType)}</td>
                      <td className="quantity-cell">
                        <Scale size={14} />
                        {formatNumber(request.quantity)} kg
                      </td>
                      <td className="price-cell">
                        <Euro size={14} />
                        {formatNumber(request.totalPrice)} {request.currency}
                      </td>
                      <td>{getStatusBadge(request.status)}</td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="view-btn"
                            onClick={() => viewDetails(request)}
                            title="Voir détails"
                          >
                            <Eye size={16} />
                          </button>
                          
                          {request.status === 'en_attente' && (
                            <>
                              <button
                                className="approve-btn"
                                onClick={() => handleApprove(request._id)}
                                disabled={processing === request._id}
                                title="Approuver"
                              >
                                {processing === request._id ? (
                                  <Loader size={16} className="spin" />
                                ) : (
                                  <CheckCircle size={16} />
                                )}
                              </button>
                              <button
                                className="reject-btn"
                                onClick={() => openRejectModal(request)}
                                disabled={processing === request._id}
                                title="Refuser"
                              >
                                <XCircle size={16} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && filteredRequests.length > 0 && (
            <div className="pagination">
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                <ChevronLeft size={18} />
                Précédent
              </button>
              <span>Page {currentPage} / {pagination.pages}</span>
              <button
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === pagination.pages}
              >
                Suivant
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </>
      )}

      {/* Modal de détails */}
      {showDetailsModal && selectedRequest && (
        <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
          <div className="modal-content large" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                <FileText size={20} />
                Détails de la demande
              </h2>
              <button className="close-btn" onClick={() => setShowDetailsModal(false)}>
                <XCircle size={20} />
              </button>
            </div>

            <div className="modal-body">
              <div className="detail-section">
                <h3>👤 Informations client</h3>
                <div className="detail-grid">
                  <div><strong>Nom:</strong> {getClientName(selectedRequest)}</div>
                  <div><strong>Email:</strong> {getClientEmail(selectedRequest)}</div>
                  {selectedRequest.clientId?.telephone && (
                    <div><strong>Téléphone:</strong> {selectedRequest.clientId.telephone}</div>
                  )}
                </div>
              </div>

              <div className="detail-section">
                <h3>📦 Informations produit</h3>
                <div className="detail-grid">
                  <div><strong>Produit:</strong> {getProductLabel(selectedRequest.productType)}</div>
                  <div><strong>Lot:</strong> {selectedRequest.lotNumber || 'Non spécifié'}</div>
                  <div><strong>Quantité:</strong> {formatNumber(selectedRequest.quantity)} kg</div>
                  <div><strong>Type:</strong> {selectedRequest.tradeType === 'national' ? '🇹🇳 National' : '🌍 International'}</div>
                  <div><strong>Prix unitaire:</strong> {selectedRequest.proposedPrice} {selectedRequest.currency}/kg</div>
                  <div><strong>Prix total:</strong> {formatNumber(selectedRequest.totalPrice)} {selectedRequest.currency}</div>
                </div>
              </div>

              {selectedRequest.lotSnapshot && (
                <div className="detail-section">
                  <h3>📊 Informations du lot (au moment de la demande)</h3>
                  <div className="detail-grid">
                    <div><strong>Région:</strong> {selectedRequest.lotSnapshot.originRegion || 'N/A'}</div>
                    <div><strong>Qualité:</strong> {selectedRequest.lotSnapshot.quality || 'N/A'}</div>
                    <div><strong>Décision:</strong> {selectedRequest.lotSnapshot.decision || 'N/A'}</div>
                    <div><strong>Poids disponible:</strong> {selectedRequest.lotSnapshot.availableWeight || 0} kg</div>
                  </div>
                </div>
              )}

              <div className="detail-section">
                <h3>⏱️ Chronologie</h3>
                <div className="timeline">
                  <div className="timeline-item">
                    <Calendar size={14} />
                    <div>
                      <strong>Demande créée:</strong>
                      <span>{formatDate(selectedRequest.createdAt)}</span>
                    </div>
                  </div>
                  {selectedRequest.processedAt && (
                    <div className="timeline-item">
                      <CheckCircle size={14} />
                      <div>
                        <strong>Traitée le:</strong>
                        <span>{formatDate(selectedRequest.processedAt)}</span>
                      </div>
                      {selectedRequest.processedBy && (
                        <div className="processed-by">
                          par {selectedRequest.processedBy.prenom} {selectedRequest.processedBy.nom}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {selectedRequest.adminComment && (
                <div className="detail-section">
                  <h3>💬 Commentaire admin</h3>
                  <div className="admin-comment">
                    <AlertCircle size={14} />
                    <p>{selectedRequest.adminComment}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowDetailsModal(false)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de refus */}
      {showRejectModal && selectedRequest && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Refuser la demande</h2>
              <button className="close-btn" onClick={() => setShowRejectModal(false)}>
                <XCircle size={20} />
              </button>
            </div>

            <div className="modal-body">
              <div className="request-summary">
                <p><strong>Client:</strong> {getClientName(selectedRequest)}</p>
                <p><strong>Email:</strong> {getClientEmail(selectedRequest)}</p>
                <p><strong>Produit:</strong> {getProductLabel(selectedRequest.productType)} - {selectedRequest.quantity} kg</p>
                <p><strong>Prix total:</strong> {selectedRequest.totalPrice} {selectedRequest.currency}</p>
              </div>
              
              <div className="form-group">
                <label>Commentaire (optionnel)</label>
                <textarea
                  value={rejectionComment}
                  onChange={(e) => setRejectionComment(e.target.value)}
                  placeholder="Expliquer la raison du refus..."
                  rows={4}
                />
              </div>
            </div>

            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowRejectModal(false)}>
                Annuler
              </button>
              <button 
                className="reject-btn"
                onClick={() => handleReject(selectedRequest._id)}
                disabled={processing === selectedRequest._id}
              >
                {processing === selectedRequest._id ? (
                  <>
                    <Loader size={16} className="spin" />
                    Traitement...
                  </>
                ) : (
                  'Confirmer le refus'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPurchaseRequests;