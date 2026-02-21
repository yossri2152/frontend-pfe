import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  FileText, 
  Eye, 
  Search,
  Loader,
  Filter,
  Calendar,
  User,
  CheckCircle,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  ShoppingCart
} from 'lucide-react';
import api from '../services/api';
import '../styles/ClientReports.css';

interface Report {
  _id: string;
  lotId: string;
  productType: string;
  analysis: {
    decision: string;
    riskLevel: string;
    issueCount: number;
  };
  aiReport: {
    resume: string;
    conclusion: string;
    details?: Record<string, string>;
    recommandations?: string[];
  };
  publishedAt: string;
  publishedBy: string | null;
}

const ClientReports: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('all');
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 12;

  useEffect(() => {
    loadPublicReports();
  }, [currentPage, selectedProduct]);

  const loadPublicReports = async () => {
    try {
      setLoading(true);
      const response = await api.get('/analysis/public/lots', {
        params: {
          page: currentPage,
          limit: itemsPerPage,
          productType: selectedProduct !== 'all' ? selectedProduct : undefined
        }
      });
      setReports(response.data.data.lots);
      setTotalPages(response.data.data.pagination.pages);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredReports = reports.filter(report =>
    report.lotId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    report.productType.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (decision: string) => {
    return decision === 'Lot Sain' ? 'status-sain' : 'status-endommage';
  };

  const getStatusIcon = (decision: string) => {
    return decision === 'Lot Sain' ? <CheckCircle size={16} /> : <AlertCircle size={16} />;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getProductLabel = (type: string) => {
    const labels: Record<string, string> = {
      tomate: '🍅 Tomates',
      agrume: '🍊 Agrumes',
      fraise: '🍓 Fraises',
      datte: '🌴 Dattes'
    };
    return labels[type] || type;
  };

  const handlePurchaseRequest = (report: Report) => {
    navigate('/dashboard/purchases', {
      state: {
        preselectedProduct: report.productType,
        lotId: report.lotId
      }
    });
  };

  return (
    <div className="client-reports">
      <div className="reports-header">
        <h1>
          <FileText size={28} />
          Rapports qualité publiés
        </h1>
        <p className="welcome-message">
          Bienvenue {user?.prenom} {user?.nom}, voici les derniers rapports publiés.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="filters-bar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Rechercher un lot..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="product-filter">
          <Filter size={18} />
          <select 
            value={selectedProduct}
            onChange={(e) => {
              setSelectedProduct(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="all">Tous les produits</option>
            <option value="tomate">🍅 Tomates</option>
            <option value="agrume">🍊 Agrumes</option>
            <option value="fraise">🍓 Fraises</option>
            <option value="datte">🌴 Dattes</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading-spinner">
          <Loader size={40} className="spin" />
          <p>Chargement des rapports...</p>
        </div>
      ) : (
        <>
          {filteredReports.length === 0 ? (
            <div className="no-reports">
              <FileText size={48} />
              <p>Aucun rapport publié pour le moment</p>
            </div>
          ) : (
            <div className="reports-grid">
              {filteredReports.map((report) => (
                <div key={report._id} className="report-card">
                  <div className="report-header">
                    <span className="product-badge">{getProductLabel(report.productType)}</span>
                    <span className={`status-badge ${getStatusColor(report.analysis?.decision)}`}>
                      {getStatusIcon(report.analysis?.decision)}
                      {report.analysis?.decision}
                    </span>
                  </div>
                  
                  <div className="report-body">
                    <h3>{report.lotId}</h3>
                    <p className="report-resume">{report.aiReport?.resume || 'Aucun résumé disponible'}</p>
                    
                    <div className="report-meta">
                      <div className="meta-item">
                        <Calendar size={14} />
                        <span>Publié le {formatDate(report.publishedAt)}</span>
                      </div>
                      {report.publishedBy && (
                        <div className="meta-item">
                          <User size={14} />
                          <span>par {report.publishedBy}</span>
                        </div>
                      )}
                    </div>

                    <div className="risk-indicator">
                      <span className="risk-label">Niveau de risque:</span>
                      <span className={`risk-value risk-${report.analysis?.riskLevel?.toLowerCase()}`}>
                        {report.analysis?.riskLevel}
                      </span>
                    </div>
                  </div>
                  
                  <div className="report-actions">
                    <button 
                      className="view-details-btn"
                      onClick={() => {
                        setSelectedReport(report);
                        setShowDetailModal(true);
                      }}
                    >
                      <Eye size={16} />
                      Détails
                    </button>
                    
                    <button 
                      className="purchase-btn"
                      onClick={() => handlePurchaseRequest(report)}
                    >
                      <ShoppingCart size={16} />
                      Acheter
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="pagination-btn"
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft size={18} />
                Précédent
              </button>
              <span className="pagination-info">
                Page {currentPage} / {totalPages}
              </span>
              <button
                className="pagination-btn"
                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
              >
                Suivant
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </>
      )}

      {/* Modal de détail */}
      {showDetailModal && selectedReport && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal-content large" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                <FileText size={24} />
                Rapport détaillé - {selectedReport.lotId}
              </h2>
              <button className="close-btn" onClick={() => setShowDetailModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="report-detail">
              <div className={`detail-status ${getStatusColor(selectedReport.analysis?.decision)}`}>
                <h3>{selectedReport.analysis?.decision}</h3>
                <p>Niveau de risque : <strong>{selectedReport.analysis?.riskLevel}</strong></p>
                <p className="product-info">Produit : {getProductLabel(selectedReport.productType)}</p>
              </div>

              {selectedReport.aiReport?.resume && (
                <div className="detail-section">
                  <h4>📋 Résumé</h4>
                  <p>{selectedReport.aiReport.resume}</p>
                </div>
              )}

              {selectedReport.aiReport?.details && (
                <div className="detail-section">
                  <h4>📊 Analyse détaillée</h4>
                  <div className="details-grid">
                    {Object.entries(selectedReport.aiReport.details).map(([key, value]) => (
                      <div key={key} className="detail-item">
                        <strong>{key}:</strong>
                        <span>{value as string}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedReport.aiReport?.recommandations && selectedReport.aiReport.recommandations.length > 0 && (
                <div className="detail-section">
                  <h4>💡 Recommandations</h4>
                  <ul className="recommandations-list">
                    {selectedReport.aiReport.recommandations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="detail-section">
                <h4>📌 Conclusion</h4>
                <p className={`conclusion ${getStatusColor(selectedReport.analysis?.decision)}`}>
                  {selectedReport.aiReport?.conclusion || selectedReport.analysis?.decision}
                </p>
              </div>

              <div className="detail-footer">
                <small>Publié le {formatDate(selectedReport.publishedAt)}</small>
                {selectedReport.publishedBy && (
                  <small> par {selectedReport.publishedBy}</small>
                )}
              </div>
            </div>

            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowDetailModal(false)}>
                Fermer
              </button>
              <button 
                className="purchase-modal-btn"
                onClick={() => {
                  setShowDetailModal(false);
                  handlePurchaseRequest(selectedReport);
                }}
              >
                <ShoppingCart size={16} />
                Faire une demande d'achat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientReports;