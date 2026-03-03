// pages/LotAnalysis.tsx

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import socketService from '../services/socketService';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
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
  Download,
  AlertTriangle,
  Printer,
  Thermometer,
  Droplets,
  Gauge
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
  SAIN: number;
  ENDOMMAGÉ: number;
  ERREUR: number;
}

interface Lot {
  _id: string;
  lotId: string;
  fileName: string;
  category: string;
  productType: string;
  year: number;
  month: number;
  initialQuality: string;
  originRegion: string;
  destinationRegion: string;
  transportMode: string;
  distance: number;
  duration: number;
  temperatureMin: number;
  temperatureMax: number;
  humidityMin: number;
  humidityMax: number;
  shock: number;
  pressure: number;
  rain: number;
  sunExposure: number;
  ventilation: string;
  weight: number;
  purchasePrice: number;
  salePrice: number;
  transportCost: number;
  margin: number;
  marginPercent: number;
  automaticDecision: string;
  isPublic?: boolean;
  publishedAt?: string;
  analysis: {
    issues: string[];
    riskLevel: string;
    decision: string;
    isCompliant: boolean;
    details: Record<string, any>;
  };
  detailedReport: string;
  ollamaReport: any;
  analyzedAt: string;
  etat?: string; // Pour compatibilité
  decision_automatique?: string; // Pour compatibilité
  temperature_min?: number; // Pour compatibilité
  temperature_max?: number; // Pour compatibilité
  humidityMin?: number; // Pour compatibilité
  humidityMax?: number; // Pour compatibilité
  pression_hpa?: number; // Pour compatibilité
  duree_voyage?: number; // Pour compatibilité
  choc_transport?: number; // Pour compatibilité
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
    SAIN: 0,
    ENDOMMAGÉ: 0,
    ERREUR: 0
  });
  
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedLot, setSelectedLot] = useState<Lot | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [detailedReport, setDetailedReport] = useState<string>('');
  
  // États pour la progression temps réel
  const [analysisProgress, setAnalysisProgress] = useState<AnalysisProgress | null>(null);
  const [realTimeLots, setRealTimeLots] = useState<Lot[]>([]);
  
  // Statistiques du fichier sélectionné
  const [fileStats, setFileStats] = useState({
    totalLots: 0,
    sains: 0,
    endommages: 0
  });
  
  const itemsPerPage = 10;

  // ==================== CHARGEMENT INITIAL ====================
 useEffect(() => {
  // Vérifier la connexion WebSocket
  const checkConnection = setInterval(() => {
    const connected = socketService.isConnected();
    console.log('🔌 État WebSocket:', connected ? 'Connecté' : 'Déconnecté');
    if (!connected) {
      console.log('🔄 Tentative de reconnexion...');
      socketService.connect();
    }
  }, 5000);

  return () => clearInterval(checkConnection);
}, []);
 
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
       console.log('📡 NOUVEAU RAPPORT REÇU!', data);
  console.log('📦 Données complètes:', JSON.stringify(data, null, 2));
      
      // Créer un lot temporaire avec les données reçues
      const newLot: Lot = {
        _id: `temp-${Date.now()}-${Math.random()}`,
        lotId: data.lotId || `LOT-${Date.now()}`,
        fileName: selectedFile?.originalName || '',
        category: data.lotData?.category || '',
        productType: data.productType || 'inconnu',
        year: data.lotData?.year || 2026,
        month: data.lotData?.month || 0,
        initialQuality: data.lotData?.initialQuality || '',
        originRegion: data.lotData?.originRegion || '',
        destinationRegion: data.lotData?.destinationRegion || '',
        transportMode: data.lotData?.transportMode || '',
        distance: data.lotData?.distance || 0,
        duration: data.lotData?.duration || 0,
        temperatureMin: data.lotData?.temperatureMin || 0,
        temperatureMax: data.lotData?.temperatureMax || 0,
        humidityMin: data.lotData?.humidityMin || 0,
        humidityMax: data.lotData?.humidityMax || 0,
        shock: data.lotData?.shock || 0,
        pressure: data.lotData?.pressure || 0,
        rain: data.lotData?.rain || 0,
        sunExposure: data.lotData?.sunExposure || 0,
        ventilation: data.lotData?.ventilation || '',
        weight: data.lotData?.weight || 0,
        purchasePrice: data.lotData?.purchasePrice || 0,
        salePrice: data.lotData?.salePrice || 0,
        transportCost: data.lotData?.transportCost || 0,
        margin: data.lotData?.margin || 0,
        marginPercent: data.lotData?.marginPercent || 0,
        automaticDecision: data.lotData?.automaticDecision || '',
        analysis: data.analysis,
        detailedReport: data.detailedReport || '',
        ollamaReport: data.aiReport || {},
        analyzedAt: new Date().toISOString()
      };
      
      setRealTimeLots(prev => [newLot, ...prev]);
      
      // Mettre à jour les statistiques du fichier
      if (data.analysis?.decision === 'SAIN') {
        setFileStats(prev => ({ 
          ...prev, 
          sains: prev.sains + 1, 
          totalLots: prev.totalLots + 1 
        }));
      } else if (data.analysis?.decision === 'ENDOMMAGÉ') {
        setFileStats(prev => ({ 
          ...prev, 
          endommages: prev.endommages + 1, 
          totalLots: prev.totalLots + 1 
        }));
      }
      
      // Mettre à jour les stats globales
      if (data.analysis?.decision === 'SAIN') {
        setStats(prev => ({ ...prev, SAIN: prev.SAIN + 1, total: prev.total + 1 }));
      } else if (data.analysis?.decision === 'ENDOMMAGÉ') {
        setStats(prev => ({ ...prev, ENDOMMAGÉ: prev.ENDOMMAGÉ + 1, total: prev.total + 1 }));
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
      const response = await api.get('/csv/');
      setCsvFiles(response.data.data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // pages/LotAnalysis.tsx - Remplacer la fonction loadStats

const loadStats = async () => {
  try {
    console.log('📊 Chargement des statistiques...');
    const response = await api.get('/analysis/stats');
    console.log('📊 Stats reçues du backend:', response.data);
    
    if (response.data.success && response.data.data) {
      const statsData = response.data.data;
      
      // Adapter les noms des propriétés (backend utilise sains/endommages, frontend utilise SAIN/ENDOMMAGÉ)
      setStats({
        total: statsData.total || 0,
        SAIN: statsData.sains || 0,        // Conversion: sains → SAIN
        ENDOMMAGÉ: statsData.endommages || 0, // Conversion: endommages → ENDOMMAGÉ
        ERREUR: statsData.erreurs || 0
      });
      
      console.log('📊 Stats après conversion:', {
        total: statsData.total,
        SAIN: statsData.sains,
        ENDOMMAGÉ: statsData.endommages,
        ERREUR: statsData.erreurs
      });
    }
  } catch (err: any) {
    console.error('❌ Erreur chargement stats:', err);
    setError('Erreur lors du chargement des statistiques');
  }
};

  const loadLots = async (fileId: string) => {
    try {
      setLoading(true);
      const response = await api.get(`/analysis/lots/file/${fileId}`);
      const lotsData = response.data.data || [];
      setLots(lotsData);
      
      // Calculer les statistiques pour ce fichier
      const sains = lotsData.filter((lot: Lot) => 
        lot.analysis?.decision === 'SAIN' || lot.etat === 'sain' || lot.decision_automatique === 'Sain'
      ).length;
      
      const endommages = lotsData.filter((lot: Lot) => 
        lot.analysis?.decision === 'ENDOMMAGÉ' || lot.etat === 'endommagé' || lot.decision_automatique === 'Endommagé'
      ).length;
      
      setFileStats({
        totalLots: lotsData.length,
        sains,
        endommages
      });
      
    } catch (err: any) {
      console.error('Erreur chargement lots:', err);
      setError(err.message || 'Erreur lors du chargement des lots');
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
      setFileStats({ totalLots: 0, sains: 0, endommages: 0 });
      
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
    setFileStats({ totalLots: 0, sains: 0, endommages: 0 });
  };

  /**
   * Fonction pour afficher le rapport détaillé
   */
  const handleViewDetailedReport = async (lot: Lot) => {
    try {
      setSelectedLot(lot);
      
      // Si le lot a déjà un rapport détaillé dans les données, l'utiliser directement
      if (lot.detailedReport) {
        setDetailedReport(lot.detailedReport);
        setShowReportModal(true);
        return;
      }
      
      // Sinon, charger depuis l'API
      setLoading(true);
      const response = await api.get(`/analysis/lot/${lot._id}/report`);
      if (response.data.success) {
        setDetailedReport(response.data.data.detailedReport);
        setShowReportModal(true);
      }
    } catch (err) {
      setError("Erreur lors du chargement du rapport détaillé");
    } finally {
      setLoading(false);
    }
  };

  /**
   * Télécharge le rapport au format PDF avec mise en page professionnelle
   */
  const handleDownloadPDF = async (lot: Lot) => {
    try {
      setLoading(true);
      
      // Utiliser le rapport détaillé stocké
      const reportContent = lot.detailedReport || 
                           `Rapport d'analyse - Lot ${lot.lotId}\n\nRapport non disponible`;
      
      // Créer un élément temporaire pour le contenu
      const element = document.createElement('div');
      element.style.width = '800px';
      element.style.padding = '40px';
      element.style.fontFamily = 'Arial, sans-serif';
      element.style.backgroundColor = 'white';
      element.style.color = '#333';
      element.style.lineHeight = '1.6';
      element.style.position = 'absolute';
      element.style.left = '-9999px';
      
      // Formater le contenu avec une mise en page professionnelle
      const lines = reportContent.split('\n');
      let formattedContent = '';
      
      lines.forEach(line => {
        if (line.includes('📄 Rapport')) {
          formattedContent += `<h1 style="color: #2c3e50; border-bottom: 3px solid #FFD700; padding-bottom: 10px;">${line}</h1>`;
        } else if (line.includes('Catégorie :')) {
          formattedContent += `<p style="font-size: 14px; margin: 5px 0;"><strong>${line}</strong></p>`;
        } else if (line.includes('Décision automatique :')) {
          const isSain = line.includes('SAIN');
          const color = isSain ? '#27ae60' : '#e74c3c';
          formattedContent += `<p style="font-size: 16px; font-weight: bold; color: ${color};">${line}</p>`;
        } else if (line.includes('━━━━')) {
          formattedContent += `<hr style="border: 1px solid #FFD700; margin: 15px 0;">`;
        } else if (line.includes('📋 Informations') || line.includes('🔍 Vérification') || line.includes('📌 Conclusion')) {
          formattedContent += `<h2 style="color: #2c3e50; margin-top: 20px; border-left: 5px solid #FFD700; padding-left: 10px;">${line}</h2>`;
        } else if (line.includes('lot_id :') || line.includes('category :') || line.includes('mode_transport :')) {
          formattedContent += `<p style="margin: 5px 0; font-family: monospace;">${line}</p>`;
        } else if (line.includes('✅') || line.includes('Conforme')) {
          formattedContent += `<p style="color: #27ae60; margin: 3px 0;">${line}</p>`;
        } else if (line.includes('❌') || line.includes('Non conforme')) {
          formattedContent += `<p style="color: #e74c3c; margin: 3px 0;">${line}</p>`;
        } else if (line.includes('⚠️')) {
          formattedContent += `<p style="color: #f39c12; font-weight: bold; margin: 3px 0;">${line}</p>`;
        } else if (line.trim() === '') {
          formattedContent += `<br>`;
        } else {
          formattedContent += `<p style="margin: 3px 0;">${line}</p>`;
        }
      });
      
      element.innerHTML = `
        <div style="max-width: 800px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 5px 20px rgba(0,0,0,0.1);">
          <div style="background: #2c3e50; color: white; padding: 20px; border-radius: 10px 10px 0 0; margin-bottom: 20px;">
            <h1 style="margin: 0; color: #FFD700;">EXPORTCHAIN</h1>
            <p style="margin: 5px 0 0; color: #ecf0f1;">Rapport d'analyse de lot</p>
          </div>
          ${formattedContent}
          <div style="margin-top: 30px; padding-top: 20px; border-top: 2px solid #FFD700; text-align: center; color: #7f8c8d; font-size: 12px;">
            <p>Document généré par ExportChain AI - ${new Date().toLocaleDateString('fr-FR')}</p>
          </div>
        </div>
      `;
      
      document.body.appendChild(element);
      
      // Convertir en canvas puis en PDF
      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        allowTaint: false,
        useCORS: true
      });
      
      document.body.removeChild(element);
      
      const imgData = canvas.toDataURL('image/png');
      
      // Créer le PDF avec jsPDF
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [canvas.width / 2, canvas.height / 2]
      });
      
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 2, canvas.height / 2);
      
      // Télécharger le PDF
      pdf.save(`rapport-${lot.lotId}-${new Date().toISOString().split('T')[0]}.pdf`);
      
      setSuccess('PDF téléchargé avec succès');
      setTimeout(() => setSuccess(''), 3000);
      
    } catch (err: any) {
      console.error('Erreur génération PDF:', err);
      setError(err.message || 'Erreur lors de la génération du PDF');
      
      // Fallback: télécharger en texte si erreur
      try {
        const reportContent = lot.detailedReport || 
                             `Rapport d'analyse - Lot ${lot.lotId}\n\nRapport non disponible`;
        const element = document.createElement('a');
        const file = new Blob([reportContent], {type: 'text/plain'});
        element.href = URL.createObjectURL(file);
        element.download = `rapport-${lot.lotId}-${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
        window.URL.revokeObjectURL(element.href);
        setSuccess('PDF indisponible, téléchargement au format texte effectué');
        setTimeout(() => setSuccess(''), 3000);
      } catch (fallbackErr) {
        setError('Erreur lors du téléchargement');
      }
    } finally {
      setLoading(false);
    }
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
    if (!dateString) return '';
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

  const formatNumber = (num: number) => {
    return num?.toLocaleString('fr-FR') || '0';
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
                <span className="stat-value">{stats.SAIN}</span>
              </div>
            </div>
            <div className="stat-card endommage">
              <AlertCircle size={20} />
              <div>
                <span className="stat-label">Endommagés</span>
                <span className="stat-value">{stats.ENDOMMAGÉ}</span>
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
      {loading && !selectedFile && !lots.length ? (
        <div className="loading-spinner">
          <Loader size={40} className="spin" />
          <p>Chargement...</p>
        </div>
      ) : (
        <>
          {!selectedFile ? (
            /* Liste des fichiers CSV */
            <div className="files-list">
              {currentFiles.length > 0 ? (
                currentFiles.map(file => (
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
                ))
              ) : (
                <div className="no-files">
                  <FileSpreadsheet size={48} />
                  <p>Aucun fichier trouvé</p>
                </div>
              )}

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
                {/* Statistiques du fichier sélectionné */}
                <div className="file-stats-cards">
                  <div className="stat-card total">
                    <span className="stat-label">Total lots</span>
                    <span className="stat-value">{fileStats.totalLots}</span>
                  </div>
                  <div className="stat-card sain">
                    <span className="stat-label">Lots sains</span>
                    <span className="stat-value">{fileStats.sains}</span>
                  </div>
                  <div className="stat-card endommage">
                    <span className="stat-label">Lots endommagés</span>
                    <span className="stat-value">{fileStats.endommages}</span>
                  </div>
                </div>
              </div>

              <div className="lots-grid">
                {displayLots.map(lot => (
                  <div 
                    key={lot._id} 
                    className={`lot-card ${
                      lot.analysis?.decision === "SAIN" || lot.etat === 'sain' || lot.decision_automatique === 'Sain' 
                        ? 'sain' 
                        : 'endommage'
                    } ${lot._id.startsWith('temp-') ? 'new-lot' : ''}`}
                  >
                    {lot._id.startsWith('temp-') && (
                      <div className="new-badge">
                        <Zap size={12} />
                        Nouveau
                      </div>
                    )}
                    
                    <div className="lot-header">
                      <h4 title={lot.lotId}>{lot.lotId?.length > 15 ? lot.lotId.substring(0, 15) + '...' : lot.lotId || 'Lot sans ID'}</h4>
                      <span className={`decision-badge ${
                        lot.analysis?.decision === "SAIN" || lot.etat === 'sain' || lot.decision_automatique === 'Sain' 
                          ? 'sain' 
                          : 'endommage'
                      }`}>
                        {lot.analysis?.decision === "SAIN" || lot.etat === 'sain' || lot.decision_automatique === 'Sain' 
                          ? '✅ SAIN' 
                          : '❌ ENDOMMAGÉ'}
                      </span>
                    </div>
                    
                    {/* Paramètres du lot */}
                    {/* Paramètres du lot - CORRECTION */}
<div className="lot-params">
  <div className="param">
    <Thermometer size={14} />
    <span>Temp:</span>
    <strong>
      {/* Utiliser les données de l'analyse car elles contiennent les valeurs mesurées */}
      {lot.analysis?.details?.temperatureMesureeMin?.toFixed(1) || 
       lot.temperatureMin?.toFixed(1) || 
       lot.temperature_min?.toFixed(1) || 
       0} - 
      {lot.analysis?.details?.temperatureMesureeMax?.toFixed(1) || 
       lot.temperatureMax?.toFixed(1) || 
       lot.temperature_max?.toFixed(1) || 
       0}°C
    </strong>
  </div>
  <div className="param">
    <Droplets size={14} />
    <span>Humidité:</span>
    <strong>
      {lot.analysis?.details?.humiditeMesureeMin?.toFixed(0) || 
       lot.humidityMin?.toFixed(0) || 
       0} - 
      {lot.analysis?.details?.humiditeMesureeMax?.toFixed(0) || 
       lot.humidityMax?.toFixed(0) || 
       0}%
    </strong>
  </div>
  <div className="param">
    <Gauge size={14} />
    <span>Pression:</span>
    <strong>
      {lot.analysis?.details?.pressionMesuree?.toFixed(0) || 
       lot.pressure?.toFixed(0) || 
       lot.pression_hpa?.toFixed(0) || 
       0} hPa
    </strong>
  </div>
  <div className="param">
    <Clock size={14} />
    <span>Durée:</span>
    <strong>
      {lot.analysis?.details?.dureeMesuree?.toFixed(0) || 
       lot.duration || 
       lot.duree_voyage || 
       0} j
    </strong>
  </div>
  <div className="param">
    <Zap size={14} />
    <span>Choc:</span>
    <strong>
      {lot.analysis?.details?.chocMesure?.toFixed(2) || 
       lot.shock?.toFixed(2) || 
       lot.choc_transport?.toFixed(2) || 
       0}
    </strong>
  </div>
</div>
                    
                    {(lot.analysis?.issues?.length > 0) && (
                      <div className="lot-issues">
                        <AlertTriangle size={12} />
                        <small>{lot.analysis.issues.length} problème(s)</small>
                      </div>
                    )}
                    
                    {/* Actions du lot */}
                    <div className="lot-actions">
                      <button 
                        className="view-report-btn"
                        onClick={() => handleViewDetailedReport(lot)}
                      >
                        <Eye size={14} />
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
              {/* Afficher le rapport détaillé formaté */}
              {detailedReport ? (
                <pre className="detailed-report">{detailedReport}</pre>
              ) : (
                <>
                  {/* Décision et résumé */}
                  <div className={`decision-header ${
                    selectedLot.analysis?.decision === "SAIN" || selectedLot.etat === 'sain' 
                      ? 'sain' 
                      : 'endommage'
                  }`}>
                    <h3>{selectedLot.analysis?.decision || selectedLot.decision_automatique || 'Non déterminé'}</h3>
                    <p>Niveau de risque : <strong>{selectedLot.analysis?.riskLevel || 'N/A'}</strong></p>
                  </div>

                  {/* Problèmes détectés */}
                  {selectedLot.analysis?.issues && selectedLot.analysis.issues.length > 0 && (
                    <div className="report-section">
                      <h4>⚠️ Problèmes détectés</h4>
                      <ul className="issues-list">
                        {selectedLot.analysis.issues.map((issue, index) => (
                          <li key={index}>{issue}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Informations générales */}
                  <div className="report-section">
                    <h4>📋 Informations générales</h4>
                    <div className="info-grid">
                      <div><strong>Catégorie:</strong> {selectedLot.category || 'N/A'}</div>
                      <div><strong>Origine:</strong> {selectedLot.originRegion || 'N/A'}</div>
                      <div><strong>Destination:</strong> {selectedLot.destinationRegion || 'N/A'}</div>
                      <div><strong>Transport:</strong> {selectedLot.transportMode || 'N/A'}</div>
                      <div><strong>Distance:</strong> {formatNumber(selectedLot.distance)} km</div>
                      <div><strong>Poids:</strong> {formatNumber(selectedLot.weight)} kg</div>
                    </div>
                  </div>

                  {/* Détails des paramètres */}
                  <div className="report-section">
                    <h4>🔍 Paramètres mesurés</h4>
                    <div className="params-grid">
                      <div className={`param-item ${selectedLot.analysis?.details?.temperatureMin === 'non_conforme' ? 'non-conforme' : ''}`}>
                        <Thermometer size={14} />
                        <span>Temp min:</span> {selectedLot.temperatureMin || selectedLot.temperature_min || 0}°C
                      </div>
                      <div className={`param-item ${selectedLot.analysis?.details?.temperatureMax === 'non_conforme' ? 'non-conforme' : ''}`}>
                        <Thermometer size={14} />
                        <span>Temp max:</span> {selectedLot.temperatureMax || selectedLot.temperature_max || 0}°C
                      </div>
                      <div className={`param-item ${selectedLot.analysis?.details?.humidityMin === 'non_conforme' ? 'non-conforme' : ''}`}>
                        <Droplets size={14} />
                        <span>Hum min:</span> {selectedLot.humidityMin || 0}%
                      </div>
                      <div className={`param-item ${selectedLot.analysis?.details?.humidityMax === 'non_conforme' ? 'non-conforme' : ''}`}>
                        <Droplets size={14} />
                        <span>Hum max:</span> {selectedLot.humidityMax || 0}%
                      </div>
                      <div className={`param-item ${selectedLot.analysis?.details?.pressure === 'non_conforme' ? 'non-conforme' : ''}`}>
                        <Gauge size={14} />
                        <span>Pression:</span> {selectedLot.pressure || selectedLot.pression_hpa || 0} hPa
                      </div>
                      <div className={`param-item ${selectedLot.analysis?.details?.rain === 'non_conforme' ? 'non-conforme' : ''}`}>
                        <span>🌧️ Pluie:</span> {selectedLot.rain || 0} mm
                      </div>
                      <div className={`param-item ${selectedLot.analysis?.details?.shock === 'non_conforme' ? 'non-conforme' : ''}`}>
                        <Zap size={14} />
                        <span>Choc:</span> {selectedLot.shock || selectedLot.choc_transport || 0}
                      </div>
                      <div className={`param-item ${selectedLot.analysis?.details?.sunExposure === 'non_conforme' ? 'non-conforme' : ''}`}>
                        <span>☀️ Soleil:</span> {selectedLot.sunExposure || 0} min
                      </div>
                    </div>
                  </div>
                </>
              )}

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
                className="download-pdf-btn"
                onClick={() => handleDownloadPDF(selectedLot)}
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