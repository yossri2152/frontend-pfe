import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  FileText, 
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Search,
  Loader,
  FileSpreadsheet,
  CheckCircle,
  AlertCircle,
  Clock,
  BarChart3,
  RefreshCw,
  Filter,
  Calendar,
  Download,
  ShoppingCart,
  Globe,
  User
} from 'lucide-react';
import api from '../services/api';
import '../styles/ClientReports.css';

interface PublicLot {
  _id: string;
  lotId: string;
  productType: string;
  fileName: string;
  category: string;
  analysis: {
    decision: string;
    riskLevel: string;
    issueCount: number;
  };
  aiReport?: {
    resume?: string;
    conclusion?: string;
    details?: Record<string, string>;
    recommandations?: string[];
  };
  detailedReport: string;
  publishedAt: string;
  publishedBy: string | { prenom: string; nom: string; };
  analyzedAt: string;
}

// Mapping pour normaliser les types de produits (de la BD vers l'affichage)
const PRODUCT_TYPE_MAP: Record<string, string> = {
  'tomate': 'tomates',
  'tomates': 'tomates',
  'agrume': 'agrumes',
  'agrumes': 'agrumes',
  'fraise': 'fraises',
  'fraises': 'fraises',
  'datte': 'dattes',
  'dattes': 'dattes'
};

// Mapping inverse pour les filtres (de l'affichage vers la BD)
const FILTER_TO_DB: Record<string, string[]> = {
  'tomates': ['tomate', 'tomates'],
  'agrumes': ['agrume', 'agrumes'],
  'fraises': ['fraise', 'fraises'],
  'dattes': ['datte', 'dattes']
};

const ClientReports: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [lots, setLots] = useState<PublicLot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProductType, setSelectedProductType] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedLot, setSelectedLot] = useState<PublicLot | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);

  const itemsPerPage = 12;

  /**
   * Extrait un résumé du rapport détaillé
   */
  const extractSummary = (detailedReport: string): string => {
    if (!detailedReport) return '';
    
    const lines = detailedReport.split('\n');
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.includes('━━━━')) continue;
      
      if (trimmed.length > 15 && 
          !trimmed.includes('Catégorie') && 
          !trimmed.includes('lot_id') &&
          !trimmed.includes('━━━━')) {
        return trimmed;
      }
    }
    
    for (let i = 2; i < Math.min(10, lines.length); i++) {
      const line = lines[i].trim();
      if (line && !line.includes('━━━━') && line.length > 10) {
        return line;
      }
    }
    
    return 'Rapport disponible';
  };

  // Charger les lots publics
  useEffect(() => {
    loadPublicLots();
  }, [currentPage, selectedProductType]);

  const loadPublicLots = async () => {
    try {
      setLoading(true);
      const params: any = {
        page: currentPage,
        limit: itemsPerPage
      };
      
      // Si un filtre est sélectionné, envoyer le bon format à l'API
      if (selectedProductType !== 'all') {
        // Envoyer le singulier à l'API (format probable dans la BD)
        const dbValue = selectedProductType === 'tomates' ? 'tomate' :
                       selectedProductType === 'agrumes' ? 'agrume' :
                       selectedProductType === 'fraises' ? 'fraise' :
                       selectedProductType === 'dattes' ? 'datte' : 
                       selectedProductType;
        params.productType = dbValue;
      }
      
      console.log('🔍 Filtre appliqué:', selectedProductType, '→', params.productType);
      
      const response = await api.get('/analysis/public/lots', { params });
      
      if (response.data.success) {
        setLots(response.data.data.lots || []);
        setTotalPages(response.data.data.pagination.pages);
      }
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des rapports');
    } finally {
      setLoading(false);
    }
  };

  // Fonction de filtrage local (pour la recherche textuelle uniquement)
  const filteredLots = lots.filter(lot => {
    // Normaliser le type de produit du lot pour l'affichage
    const normalizedLotType = PRODUCT_TYPE_MAP[lot.productType?.toLowerCase()] || lot.productType;
    
    // Recherche textuelle
    const matchesSearch = searchTerm === '' || 
      lot.lotId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      normalizedLotType?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  const handleViewReport = (lot: PublicLot) => {
    setSelectedLot(lot);
    setShowReportModal(true);
  };

  /**
   * Normaliser le type de produit et rediriger vers la page d'achat
   */
  const handleCreatePurchaseRequest = (lot: PublicLot) => {
    // Normaliser le type de produit
    const rawProductType = lot.productType?.toLowerCase().trim() || 'dattes';
    const normalizedProduct = PRODUCT_TYPE_MAP[rawProductType] || 'dattes';
    
    console.log('📦 Produit original:', rawProductType);
    console.log('📦 Produit normalisé:', normalizedProduct);
    
    navigate('/dashboard/purchases', {
      state: {
        preselectedProduct: normalizedProduct,
        lotId: lot._id,
        lotName: lot.lotId,
        fromReport: true
      }
    });
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getProductIcon = (productType: string) => {
    // Normaliser d'abord
    const normalized = PRODUCT_TYPE_MAP[productType?.toLowerCase()] || productType;
    
    switch(normalized) {
      case 'tomates': return '🍅';
      case 'agrumes': return '🍊';
      case 'fraises': return '🍓';
      case 'dattes': return '🌴';
      default: return '📦';
    }
  };

  const getProductLabel = (type: string) => {
    // Normaliser d'abord
    const normalized = PRODUCT_TYPE_MAP[type?.toLowerCase()] || type;
    
    const labels: Record<string, string> = {
      tomates: 'Tomates',
      agrumes: 'Agrumes',
      fraises: 'Fraises',
      dattes: 'Dattes'
    };
    return labels[normalized] || type;
  };

  const getDecisionBadge = (decision: string) => {
    if (decision === 'SAIN') {
      return <span className="badge-sain">✅ SAIN</span>;
    }
    return <span className="badge-endommage">❌ ENDOMMAGÉ</span>;
  };

  const getStatusColor = (decision: string) => {
    return decision === 'SAIN' ? 'sain' : 'endommage';
  };

  /**
   * Obtient un résumé pour le lot
   */
  const getLotSummary = (lot: PublicLot): string => {
    if (lot.aiReport?.resume) {
      return lot.aiReport.resume;
    }
    
    if (lot.detailedReport) {
      const summary = extractSummary(lot.detailedReport);
      if (summary) return summary;
    }
    
    return lot.analysis?.decision === 'SAIN' 
      ? 'Lot conforme aux normes de qualité'
      : 'Lot présentant des anomalies de qualité';
  };

  return (
    <div className="client-reports">
      {/* En-tête */}
      <div className="reports-header">
        <h1>
          <FileText size={28} />
          Rapports qualité publiés
        </h1>
        <p className="welcome-message">
          Bienvenue {user?.prenom} {user?.nom}, voici les derniers rapports publiés.
        </p>
      </div>

      {/* Messages */}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Filtres */}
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

        <div className="product-filters">
          <button
            className={`filter-btn ${selectedProductType === 'all' ? 'active' : ''}`}
            onClick={() => {
              setSelectedProductType('all');
              setCurrentPage(1);
            }}
          >
            Tous les produits
          </button>
          <button
            className={`filter-btn ${selectedProductType === 'tomates' ? 'active' : ''}`}
            onClick={() => {
              setSelectedProductType('tomates');
              setCurrentPage(1);
            }}
          >
            🍅 Tomates
          </button>
          <button
            className={`filter-btn ${selectedProductType === 'agrumes' ? 'active' : ''}`}
            onClick={() => {
              setSelectedProductType('agrumes');
              setCurrentPage(1);
            }}
          >
            🍊 Agrumes
          </button>
          <button
            className={`filter-btn ${selectedProductType === 'fraises' ? 'active' : ''}`}
            onClick={() => {
              setSelectedProductType('fraises');
              setCurrentPage(1);
            }}
          >
            🍓 Fraises
          </button>
          <button
            className={`filter-btn ${selectedProductType === 'dattes' ? 'active' : ''}`}
            onClick={() => {
              setSelectedProductType('dattes');
              setCurrentPage(1);
            }}
          >
            🌴 Dattes
          </button>
        </div>
      </div>

      {/* Grille des rapports */}
      {loading ? (
        <div className="loading-spinner">
          <Loader size={40} className="spin" />
          <p>Chargement des rapports...</p>
        </div>
      ) : (
        <>
          <div className="reports-grid">
            {filteredLots.length > 0 ? (
              filteredLots.map(lot => (
                <div key={lot._id} className="report-card">
                  <div className="report-header">
                    <div className="product-icon">
                      {getProductIcon(lot.productType)}
                    </div>
                    <div className="report-title">
                      <h3>{lot.lotId}</h3>
                      {getDecisionBadge(lot.analysis?.decision)}
                    </div>
                  </div>

                  <div className="report-summary">
                    <p className="summary-text">
                      {getLotSummary(lot)}
                    </p>
                  </div>

                  <div className="report-meta">
                    <div className="meta-item">
                      <Calendar size={14} />
                      <span>Publié le {formatDate(lot.publishedAt)}</span>
                    </div>
                    <div className="meta-item">
                      <User size={14} />
                      <span>par {typeof lot.publishedBy === 'string' ? lot.publishedBy : `${lot.publishedBy?.prenom} ${lot.publishedBy?.nom}`}</span>
                    </div>
                    <div className="meta-item risk">
                      <AlertCircle size={14} />
                      <span>Niveau de risque: <strong>{lot.analysis?.riskLevel || 'Non défini'}</strong></span>
                    </div>
                  </div>

                  <div className="report-actions">
                    <button 
                      className="btn-view"
                      onClick={() => handleViewReport(lot)}
                    >
                      <Eye size={16} />
                      Détails
                    </button>
                    <button 
                      className="btn-purchase"
                      onClick={() => handleCreatePurchaseRequest(lot)}
                    >
                      <ShoppingCart size={16} />
                      Acheter
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="no-results">
                <FileText size={48} />
                <p>Aucun rapport trouvé</p>
              </div>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="pagination-btn"
              >
                <ChevronLeft size={18} />
                Précédent
              </button>
              <span className="pagination-info">
                Page {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="pagination-btn"
              >
                Suivant
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </>
      )}

      {/* Modal de rapport détaillé */}
      {showReportModal && selectedLot && (
        <div className="modal-overlay" onClick={() => setShowReportModal(false)}>
          <div className="modal-content large" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                <FileText size={24} />
                Rapport détaillé - {selectedLot.lotId}
              </h2>
              <button 
                className="close-btn"
                onClick={() => setShowReportModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="report-content">
              {/* Décision en haut */}
              <div className={`decision-banner ${getStatusColor(selectedLot.analysis?.decision)}`}>
                <h3>{selectedLot.analysis?.decision === 'SAIN' ? '✅ SAIN' : '❌ ENDOMMAGÉ'}</h3>
                <p>Niveau de risque : <strong>{selectedLot.analysis?.riskLevel || 'Non défini'}</strong></p>
                <p className="product-info-text">Produit : {getProductLabel(selectedLot.productType)}</p>
              </div>

              {/* Résumé si disponible */}
              {selectedLot.aiReport?.resume && (
                <div className="detail-section">
                  <h4>📋 Résumé</h4>
                  <p>{selectedLot.aiReport.resume}</p>
                </div>
              )}

              {/* RAPPORT DÉTAILLÉ */}
              {selectedLot.detailedReport ? (
                <div className="detailed-report">
                  <h4>📄 Rapport complet</h4>
                  <pre className="report-pre">{selectedLot.detailedReport}</pre>
                </div>
              ) : (
                <div className="no-report">
                  <p>Aucun rapport détaillé disponible</p>
                </div>
              )}

              {/* Recommandations si disponibles */}
              {selectedLot.aiReport?.recommandations && selectedLot.aiReport.recommandations.length > 0 && (
                <div className="detail-section">
                  <h4>💡 Recommandations</h4>
                  <ul className="recommandations-list">
                    {selectedLot.aiReport.recommandations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Conclusion */}
              {selectedLot.aiReport?.conclusion && (
                <div className="detail-section">
                  <h4>📌 Conclusion</h4>
                  <p className={`conclusion ${getStatusColor(selectedLot.analysis?.decision)}`}>
                    {selectedLot.aiReport.conclusion}
                  </p>
                </div>
              )}

              {/* Métadonnées */}
              <div className="report-metadata">
                <p>
                  <Clock size={14} />
                  Publié le {formatDate(selectedLot.publishedAt)} par {typeof selectedLot.publishedBy === 'string' ? selectedLot.publishedBy : `${selectedLot.publishedBy?.prenom} ${selectedLot.publishedBy?.nom}`}
                </p>
              </div>
            </div>

            <div className="modal-actions">
              <button 
                className="cancel-btn"
                onClick={() => setShowReportModal(false)}
              >
                Fermer
              </button>
              <button 
                className="purchase-modal-btn"
                onClick={() => {
                  setShowReportModal(false);
                  handleCreatePurchaseRequest(selectedLot);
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