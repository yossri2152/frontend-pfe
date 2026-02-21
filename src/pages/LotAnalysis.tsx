import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import socketService from '../services/socketService';
import { 
  Brain, 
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
  Zap,
  Globe,
  Download
} from 'lucide-react';
import api from '../services/api';
import '../styles/LotAnalysis.css';

interface CSVFile {
  _id: string;
  originalName: string;
  size: number;
  rowCount: number;
  createdAt: string;
  analyzedAt?: string;
  lotCount?: number;
}

interface AnalysisStats {
  total: number;
  sains: number;
  endommages: number;
  erreurs: number;
}

interface Lot {
  _id: string;
  lotId: string;
  fileName: string;
  productType: string;
  temperature: number;
  humidity: number;
  rain: number;
  pressure: number;
  duration: number;
  shock: string;
  sunExposure: number;
  isPublic?: boolean;
  publishedAt?: string;
  analysis: {
    issues: string[];
    riskLevel: string;
    decision: string;
    issueCount: number;
  };
  aiReport: {
    resume: string;
    niveau_risque: string;
    details: {
      temperature: string;
      humidite: string;
      pression: string;
      pluie: string;
      duree: string;
      choc: string;
      soleil: string;
    };
    recommandations: string[];
    conclusion: string;
  };
  analyzedAt: string;
}

interface AnalysisProgress {
  current: number;
  total: number;
  percentage: number;
  status: 'processing' | 'completed' | 'error';
  currentLot?: string;
  lotData?: Lot;
}

const LotAnalysis: React.FC = () => {
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  
  // États existants
  const [csvFiles, setCsvFiles] = useState<CSVFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<CSVFile | null>(null);
  const [lots, setLots] = useState<Lot[]>([]);
  const [stats, setStats] = useState<AnalysisStats>({
    total: 0,
    sains: 0,
    endommages: 0,
    erreurs: 0
  });
  
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedLot, setSelectedLot] = useState<Lot | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  
  // États pour la progression temps réel
  const [analysisProgress, setAnalysisProgress] = useState<AnalysisProgress | null>(null);
  const [realTimeLots, setRealTimeLots] = useState<Lot[]>([]);
  
  const itemsPerPage = 10;

  // ==================== CHARGEMENT INITIAL ====================
  useEffect(() => {
    loadCSVFiles();
    loadStats();
    
    // Écouter les événements WebSocket
    setupSocketListeners();
    
    return () => {
      // Nettoyer les écouteurs
      socketService.offAll();
    };
  }, []);

  // ==================== WEBSOCKET ====================
  const setupSocketListeners = () => {
    // Progression du batch
    socketService.on('analysis:batch-progress', (data) => {
      setAnalysisProgress({
        current: data.current,
        total: data.total,
        percentage: data.percentage,
        status: 'processing',
        currentLot: data.currentLot
      });
    });

    // Nouveau rapport disponible
    socketService.on('analysis:new-report', (data) => {
      console.log('📡 Nouveau rapport reçu:', data);
      
      // Créer un lot temporaire avec les données reçues
      const newLot: Lot = {
        _id: `temp-${Date.now()}-${Math.random()}`,
        lotId: data.lotId || `LOT-${Date.now()}`,
        fileName: selectedFile?.originalName || '',
        productType: data.productType || 'inconnu',
        temperature: data.lotData?.temperature || 0,
        humidity: data.lotData?.humidity || 0,
        rain: data.lotData?.rain || 0,
        pressure: data.lotData?.pressure || 0,
        duration: data.lotData?.duration || 0,
        shock: data.lotData?.shock || 'non',
        sunExposure: data.lotData?.sunExposure || 0,
        analysis: data.analysis,
        aiReport: data.aiReport,
        analyzedAt: new Date().toISOString()
      };
      
      setRealTimeLots(prev => [newLot, ...prev]);
      
      // Mettre à jour les statistiques
      if (data.analysis?.decision === 'Lot Sain') {
        setStats(prev => ({ ...prev, sains: prev.sains + 1, total: prev.total + 1 }));
      } else if (data.analysis?.decision === 'Lot Endommagé') {
        setStats(prev => ({ ...prev, endommages: prev.endommages + 1, total: prev.total + 1 }));
      }
    });

    // Analyse terminée
    socketService.on('analysis:completed', (data) => {
      setAnalysisProgress({
        current: data.total,
        total: data.total,
        percentage: 100,
        status: 'completed'
      });
      
      setSuccess(`Analyse terminée en ${data.duration}s`);
      setTimeout(() => setSuccess(''), 3000);
      
      // Recharger les données finales
      if (selectedFile) {
        loadLots(selectedFile._id);
      }
      loadStats();
      loadCSVFiles();
      setAnalyzing(false);
      
      // Nettoyer les lots temporaires
      setRealTimeLots([]);
      setAnalysisProgress(null);
    });
  };

  // ==================== FONCTIONS API ====================
  const loadCSVFiles = async () => {
    try {
      setLoading(true);
      const response = await api.get('/csv');
      setCsvFiles(response.data.data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await api.get('/analysis/stats');
      setStats(response.data.data);
    } catch (err: any) {
      console.error('Erreur chargement stats:', err);
    }
  };

  const loadLots = async (fileId: string) => {
    try {
      setLoading(true);
      const response = await api.get(`/analysis/lots/file/${fileId}`);
      setLots(response.data.data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ==================== ACTIONS ====================
  const handleAnalyzeFile = async (file: CSVFile, isReanalysis = false) => {
    const message = isReanalysis 
      ? `Réanalyser le fichier "${file.originalName}" ?\nLes anciens résultats (${file.lotCount || 0} lots) seront supprimés.`
      : `Lancer l'analyse IA pour le fichier "${file.originalName}" ?`;

    if (!window.confirm(message)) {
      return;
    }

    try {
      setAnalyzing(true);
      setError('');
      setSelectedFile(file);
      setRealTimeLots([]);
      
      const response = await api.post(`/analysis/csv/${file._id}/analyze`);
      
      const stats = response.data.data.stats;
      const deletedMsg = response.data.data.deletedCount 
        ? ` (${response.data.data.deletedCount} anciens lots supprimés)` 
        : '';
      
      setSuccess(`Analyse terminée : ${stats.sains} lots sains, ${stats.endommages} endommagés${deletedMsg}`);
      
      // Recharger les lots et les stats
      await loadLots(file._id);
      await loadStats();
      await loadCSVFiles();
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleViewFileLots = (file: CSVFile) => {
    setSelectedFile(file);
    loadLots(file._id);
  };

  const handleBackToFiles = () => {
    setSelectedFile(null);
    setLots([]);
    setRealTimeLots([]);
    setAnalysisProgress(null);
  };

  const handleViewLot = (lot: Lot) => {
    setSelectedLot(lot);
    setShowReportModal(true);
  };

  const handlePublishLot = async (lotId: string, isCurrentlyPublic: boolean) => {
    try {
      setLoading(true);
      const endpoint = isCurrentlyPublic ? 'unpublish' : 'publish';
      await api.put(`/analysis/lot/${lotId}/${endpoint}`);
      
      // Mettre à jour l'état local
      setLots(lots.map(lot => 
        lot._id === lotId 
          ? { 
              ...lot, 
              isPublic: !isCurrentlyPublic,
              publishedAt: !isCurrentlyPublic ? new Date().toISOString() : undefined 
            }
          : lot
      ));
      
      setSuccess(isCurrentlyPublic ? 'Rapport dépublié' : 'Rapport publié');
      setTimeout(() => setSuccess(''), 3000);
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ==================== UTILITAIRES ====================
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  // Filtrer et paginer les fichiers
  const filteredFiles = csvFiles.filter(file =>
    file.originalName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentFiles = filteredFiles.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredFiles.length / itemsPerPage);

  // Combiner les lots réels et temps réel
  const displayLots = [...realTimeLots, ...lots];

  // ==================== RENDU ====================
  return (
    <div className="lot-analysis">
      {/* En-tête */}
      <div className="analysis-header">
        <div className="header-left">
          <h1>
            <Brain size={28} />
            Analyse des lots
          </h1>
          {selectedFile && (
            <button 
              className="back-btn"
              onClick={handleBackToFiles}
            >
              <ChevronLeft size={18} />
              Retour aux fichiers
            </button>
          )}
        </div>
        
        {/* Statistiques globales */}
        {!selectedFile && (
          <div className="stats-cards">
            <div className="stat-card total">
              <BarChart3 size={20} />
              <div>
                <span className="stat-label">Total lots</span>
                <span className="stat-value">{stats.total}</span>
              </div>
            </div>
            <div className="stat-card sain">
              <CheckCircle size={20} />
              <div>
                <span className="stat-label">Lots sains</span>
                <span className="stat-value">{stats.sains}</span>
              </div>
            </div>
            <div className="stat-card endommage">
              <AlertCircle size={20} />
              <div>
                <span className="stat-label">Endommagés</span>
                <span className="stat-value">{stats.endommages}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Messages */}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Barre de recherche */}
      {!selectedFile && (
        <div className="search-bar">
          <Search size={18} />
          <input
            type="text"
            placeholder="Rechercher un fichier..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      )}

      {/* Barre de progression */}
      {analysisProgress && (
        <div className="analysis-progress">
          <div className="progress-header">
            <Zap size={18} className="pulse-icon" />
            <span>Analyse en cours...</span>
            <span className="progress-percentage">{analysisProgress.percentage}%</span>
          </div>
          <div className="progress-bar-container">
            <div 
              className="progress-bar-fill"
              style={{ width: `${analysisProgress.percentage}%` }}
            />
          </div>
          <div className="progress-details">
            <span>Lot {analysisProgress.current} / {analysisProgress.total}</span>
            {analysisProgress.currentLot && (
              <span className="current-lot">• {analysisProgress.currentLot}</span>
            )}
          </div>
          <div className="progress-status">
            {analysisProgress.status === 'processing' && (
              <span className="status-badge processing">
                <Loader size={12} className="spin" />
                Traitement en cours
              </span>
            )}
          </div>
        </div>
      )}

      {/* Contenu principal */}
      {loading && !selectedFile ? (
        <div className="loading-spinner">
          <Loader size={40} className="spin" />
          <p>Chargement...</p>
        </div>
      ) : (
        <>
          {!selectedFile ? (
            /* Liste des fichiers CSV */
            <div className="files-list">
              {currentFiles.map(file => (
                <div key={file._id} className="file-card">
                  <div className="file-icon">
                    <FileSpreadsheet size={32} />
                  </div>
                  <div className="file-info">
                    <h3>{file.originalName}</h3>
                    <div className="file-meta">
                      <span className="file-size">{formatFileSize(file.size)}</span>
                      <span className="file-rows">{file.rowCount} lignes</span>
                      <span className="file-date">{formatDate(file.createdAt)}</span>
                    </div>
                    {file.analyzedAt && (
                      <div className="file-analysis">
                        <span className="analyzed-badge">
                          <CheckCircle size={14} />
                          Analysé le {formatDate(file.analyzedAt)}
                        </span>
                        <span className="lot-count">{file.lotCount || 0} lots</span>
                      </div>
                    )}
                  </div>
                  <div className="file-actions">
                    <button 
                      className="action-btn view"
                      onClick={() => handleViewFileLots(file)}
                      title="Voir les lots"
                    >
                      <Eye size={16} />
                      <span>Voir lots</span>
                    </button>
                    <button 
                      className={`action-btn analyze ${file.analyzedAt ? 'reanalyze' : ''}`}
                      onClick={() => handleAnalyzeFile(file, !!file.analyzedAt)}
                      disabled={analyzing}
                      title={file.analyzedAt ? "Réanalyser (supprime les anciens résultats)" : "Lancer l'analyse IA"}
                    >
                      {analyzing && selectedFile?._id === file._id ? (
                        <>
                          <Loader size={16} className="spin" />
                          <span>Analyse...</span>
                        </>
                      ) : file.analyzedAt ? (
                        <>
                          <RefreshCw size={16} />
                          <span>Réanalyser</span>
                        </>
                      ) : (
                        <>
                          <Brain size={16} />
                          <span>Analyser</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft size={18} />
                    Précédent
                  </button>
                  <span>Page {currentPage} / {totalPages}</span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                    disabled={currentPage === totalPages}
                  >
                    Suivant
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Liste des lots du fichier sélectionné */
            <div className="lots-list">
              <div className="file-header">
                <h2>{selectedFile.originalName}</h2>
                <div className="file-stats">
                  <span>Total lots: {displayLots.length}</span>
                  <span className="sain">Sains: {displayLots.filter(l => l.analysis?.decision === "Lot Sain").length}</span>
                  <span className="endommage">Endommagés: {displayLots.filter(l => l.analysis?.decision === "Lot Endommagé").length}</span>
                </div>
              </div>

              <div className="lots-grid">
                {displayLots.map(lot => (
                  <div 
                    key={lot._id} 
                    className={`lot-card ${lot.analysis?.decision === "Lot Sain" ? 'sain' : 'endommage'} 
                      ${lot._id.startsWith('temp-') ? 'new-lot' : ''}`}
                  >
                    {lot._id.startsWith('temp-') && (
                      <div className="new-badge">
                        <Zap size={12} />
                        Nouveau
                      </div>
                    )}
                    
                    <div className="lot-header">
                      <h4>{lot.lotId || 'Lot sans ID'}</h4>
                      <span className={`decision-badge ${lot.analysis?.decision === "Lot Sain" ? 'sain' : 'endommage'}`}>
                        {lot.analysis?.decision === "Lot Sain" ? '✅ Sain' : '❌ Endommagé'}
                      </span>
                    </div>
                    
                    <div className="lot-params">
                      <div className="param">
                        <span>🌡️ Temp:</span>
                        <strong>{lot.temperature ? lot.temperature.toFixed(2) : '0'}°C</strong>
                      </div>
                      <div className="param">
                        <span>💧 Humidité:</span>
                        <strong>{lot.humidity || 0}%</strong>
                      </div>
                      <div className="param">
                        <span>🌧️ Pluie:</span>
                        <strong>{lot.rain || 0} mm</strong>
                      </div>
                      <div className="param">
                        <span>📊 Pression:</span>
                        <strong>{lot.pressure || 0} hPa</strong>
                      </div>
                      <div className="param">
                        <span>⏱️ Durée:</span>
                        <strong>{lot.duration || 0} j</strong>
                      </div>
                    </div>
                    
                    {lot.analysis?.issues.length > 0 && (
                      <div className="lot-issues">
                        <small>⚠️ {lot.analysis.issues.length} problème(s)</small>
                      </div>
                    )}
                    
                    <div className="lot-actions">
                      <button 
                        className="view-report-btn"
                        onClick={() => handleViewLot(lot)}
                      >
                        Voir le rapport
                      </button>
                      
                      {/* Bouton de publication (visible uniquement pour les responsables) */}
                      {hasRole(['responsable']) && (
                        <button 
                          className={`publish-btn ${lot.isPublic ? 'published' : ''}`}
                          onClick={() => handlePublishLot(lot._id, !!lot.isPublic)}
                          title={lot.isPublic ? "Dépublier le rapport" : "Publier pour les clients"}
                        >
                          {lot.isPublic ? (
                            <>
                              <Globe size={14} />
                              <span>Publié</span>
                            </>
                          ) : (
                            <>
                              <Eye size={14} />
                              <span>Publier</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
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
                Rapport d'analyse - Lot {selectedLot.lotId}
                {selectedLot.isPublic && (
                  <span className="public-badge">
                    <Globe size={14} />
                    Publié
                  </span>
                )}
              </h2>
              <button 
                className="close-btn"
                onClick={() => setShowReportModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="report-content">
              {/* Décision et résumé */}
              <div className={`decision-header ${selectedLot.analysis?.decision === "Lot Sain" ? 'sain' : 'endommage'}`}>
                <h3>{selectedLot.analysis?.decision}</h3>
                <p>Niveau de risque : <strong>{selectedLot.analysis?.riskLevel || selectedLot.aiReport?.niveau_risque}</strong></p>
              </div>

              {/* Résumé IA */}
              {selectedLot.aiReport?.resume && (
                <div className="report-section">
                  <h4>📋 Résumé</h4>
                  <p>{selectedLot.aiReport.resume}</p>
                </div>
              )}

              {/* Détails par paramètre */}
              <div className="report-section">
                <h4>🔍 Analyse détaillée</h4>
                <div className="details-grid">
                  {selectedLot.aiReport?.details ? (
                    <>
                      <div className="detail-item">
                        <label>🌡️ Température</label>
                        <p>{selectedLot.aiReport.details.temperature}</p>
                      </div>
                      <div className="detail-item">
                        <label>💧 Humidité</label>
                        <p>{selectedLot.aiReport.details.humidite}</p>
                      </div>
                      <div className="detail-item">
                        <label>🌧️ Pluie</label>
                        <p>{selectedLot.aiReport.details.pluie}</p>
                      </div>
                      <div className="detail-item">
                        <label>📊 Pression</label>
                        <p>{selectedLot.aiReport.details.pression}</p>
                      </div>
                      <div className="detail-item">
                        <label>⏱️ Durée</label>
                        <p>{selectedLot.aiReport.details.duree}</p>
                      </div>
                      <div className="detail-item">
                        <label>🚛 Choc</label>
                        <p>{selectedLot.aiReport.details.choc}</p>
                      </div>
                      <div className="detail-item">
                        <label>☀️ Soleil</label>
                        <p>{selectedLot.aiReport.details.soleil}</p>
                      </div>
                    </>
                  ) : (
                    selectedLot.analysis?.issues.map((issue, index) => (
                      <div key={index} className="issue-item">
                        ⚠️ {issue}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Recommandations */}
              {selectedLot.aiReport?.recommandations && selectedLot.aiReport.recommandations.length > 0 && (
                <div className="report-section">
                  <h4>💡 Recommandations</h4>
                  <ul className="recommandations-list">
                    {selectedLot.aiReport.recommandations.map((rec, index) => (
                      <li key={index}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Conclusion */}
              <div className="report-section conclusion">
                <h4>📌 Conclusion</h4>
                <p className={selectedLot.analysis?.decision === "Lot Sain" ? 'text-sain' : 'text-endommage'}>
                  {selectedLot.aiReport?.conclusion || selectedLot.analysis?.decision}
                </p>
              </div>

              {/* Date d'analyse et publication */}
              <div className="report-footer">
                <small>Analysé le {formatDate(selectedLot.analyzedAt)}</small>
                {selectedLot.publishedAt && (
                  <small className="publication-date">
                    Publié le {formatDate(selectedLot.publishedAt)}
                  </small>
                )}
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
                className="save-btn"
                onClick={() => window.print()}
              >
                <Download size={16} />
                Télécharger PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LotAnalysis;