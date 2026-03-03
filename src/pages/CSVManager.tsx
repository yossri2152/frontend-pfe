// pages/CSVManager.tsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { useAuth } from '../contexts/AuthContext';
import { 
  FileText, 
  Upload, 
  Download, 
  Trash2, 
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Search,
  Loader,
  Edit,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Wifi,
  WifiOff,
  File as FileIcon,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import csvService, { CSVValidationResult } from '../services/csvService';
import socketService from '../services/socketService';
import { CSVFileSummary, CSVFileInfo, CSVDataResponse } from '../types/csv.types';
import '../styles/CSVManager.css';

// Liste des colonnes requises pour affichage et validation
const REQUIRED_COLUMNS = [
  'lot_id', 'category', 'annee', 'trimestre', 'mois', 'qualite_initiale',
  'national', 'international', 'region_origine', 'region_destination',
  'mode_transport', 'distance_km', 'duree_voyage', 'temperature_mesuree_min',
  'temperature_mesuree_max', 'temperature_max', 'temperature_min',
  'humidityMin', 'humidityMax', 'humidite_%_min', 'humidite_%_max',
  'choc_transport', 'pression_hpa', 'pluie_mm', 'temps_exposition_soleil_h',
  'ventilation', 'poids_kg', 'prix_achat_unitaire', 'prix_vente_unitaire',
  'cout_transport_total', 'marge_brute', 'marge_%', 'decision_automatique'
];

// Interface étendue pour inclure fileType
interface ExtendedFileSummary extends CSVFileSummary {
  fileType: 'csv' | 'excel' | 'unknown';
  createdBy?: {
    email: string;
    nom: string;
    prenom: string;
  };
}

interface ExtendedFileInfo extends CSVFileInfo {
  fileType: 'csv' | 'excel' | 'unknown';
}

const CSVManager: React.FC = () => {
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  
  // États pour la liste des fichiers
  const [files, setFiles] = useState<ExtendedFileSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isConnected, setIsConnected] = useState(false);
  const filesPerPage = 12;

  // États pour l'upload avec validation
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [validationResult, setValidationResult] = useState<CSVValidationResult | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // États pour la visualisation
  const [selectedFile, setSelectedFile] = useState<ExtendedFileInfo | null>(null);
  const [fileData, setFileData] = useState<CSVDataResponse['data'] | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [currentDataPage, setCurrentDataPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [jumpToPage, setJumpToPage] = useState<string>('');

  // États pour l'édition
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRow, setEditingRow] = useState<any>(null);
  const [editingRowIndex, setEditingRowIndex] = useState<number>(-1);

  // États pour l'ajout
  const [showAddRowModal, setShowAddRowModal] = useState(false);
  const [newRowData, setNewRowData] = useState<any>({});

  const isResponsable = hasRole(['responsable']);
  const isAdmin = hasRole(['admin']);

  // Configuration de Dropzone pour l'upload
  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0 && isResponsable) {
      const selectedFile = acceptedFiles[0];
      setUploadFile(selectedFile);
      setValidationResult(null);
      setValidationError(null);
      
      // Validation automatique après sélection
      await validateFile(selectedFile);
    }
  }, [isResponsable]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
    disabled: !isResponsable || isUploading
  });

  // Fonction de validation du fichier
  const validateFile = async (fileToValidate: File) => {
    if (!fileToValidate.name.endsWith('.csv')) {
      setValidationResult({
        valid: false,
        message: 'Seuls les fichiers CSV sont acceptés pour la validation stricte des colonnes',
        missingColumns: REQUIRED_COLUMNS
      });
      setValidationError('Format non supporté. Veuillez utiliser un fichier CSV.');
      return;
    }

    setIsValidating(true);
    setValidationError(null);
    
    try {
      const result = await csvService.validateCSV(fileToValidate);
      setValidationResult(result);
      
      if (!result.valid) {
        setValidationError(result.message);
      }
    } catch (err: any) {
      setValidationError(err.message || 'Erreur lors de la validation');
    } finally {
      setIsValidating(false);
    }
  };

  // ==================== FONCTIONS UTILITAIRES POUR LES TYPES DE FICHIERS ====================

  /**
   * Obtenir l'icône selon le type de fichier
   */
  const getFileIcon = (fileType: string = 'csv') => {
    switch(fileType) {
      case 'excel':
        return <FileSpreadsheet size={32} color="#1E6F42" />;
      case 'csv':
        return <FileText size={32} color="#FFD700" />;
      default:
        return <FileIcon size={32} color="#999" />;
    }
  };

  /**
   * Obtenir le label du type de fichier
   */
  const getFileTypeLabel = (fileType: string = 'csv') => {
    switch(fileType) {
      case 'excel':
        return 'Excel';
      case 'csv':
        return 'CSV';
      default:
        return 'Fichier';
    }
  };

  /**
   * Obtenir la couleur du badge selon le type
   */
  const getFileTypeColor = (fileType: string = 'csv') => {
    switch(fileType) {
      case 'excel':
        return '#1E6F42';
      case 'csv':
        return '#FFD700';
      default:
        return '#999';
    }
  };

  // ==================== WEBSOCKET CONNECTION STATUS ====================
  useEffect(() => {
    setIsConnected(socketService.isConnected());

    const checkConnection = setInterval(() => {
      setIsConnected(socketService.isConnected());
    }, 5000);

    return () => clearInterval(checkConnection);
  }, []);

  // ==================== WEBSOCKET EVENT LISTENERS ====================
  useEffect(() => {
    // Écouter les nouveaux fichiers uploadés
    socketService.onFileUploaded((data) => {
      console.log('📁 Nouveau fichier uploadé:', data);
      
      // Admin voit tous les fichiers
      if (isAdmin) {
        setFiles(prev => [data.file, ...prev]);
        showNotification(`Nouveau fichier: ${data.file.originalName} (${getFileTypeLabel(data.file.fileType)}) par ${data.uploadedBy}`);
      } 
      // Responsable voit seulement ses propres fichiers
      else if (isResponsable && data.file.createdBy?.email === user?.email) {
        setFiles(prev => [data.file, ...prev]);
        showNotification(`Votre fichier ${data.file.originalName} a été uploadé`);
      }
    });

    // Écouter les fichiers supprimés
    socketService.onFileDeleted((data) => {
      console.log('🗑️ Fichier supprimé:', data);
      
      setFiles(prev => prev.filter(f => f._id !== data.fileId));
      showNotification(`Fichier supprimé: ${data.fileName} par ${data.deletedBy}`);

      // Fermer le modal si le fichier supprimé était ouvert
      if (selectedFile?._id === data.fileId) {
        setShowViewModal(false);
        setSelectedFile(null);
        setFileData(null);
      }
    });

    // Écouter les lignes ajoutées
    socketService.onRowAdded((data) => {
      console.log('➕ Ligne ajoutée:', data);
      if (selectedFile?._id === data.fileId && isResponsable) {
        refreshFileData();
      }
    });

    // Écouter les lignes modifiées
    socketService.onRowUpdated((data) => {
      console.log('✏️ Ligne modifiée:', data);
      if (selectedFile?._id === data.fileId && isResponsable) {
        refreshFileData();
      }
    });

    // Écouter les lignes supprimées
    socketService.onRowDeleted((data) => {
      console.log('❌ Ligne supprimée:', data);
      if (selectedFile?._id === data.fileId && isResponsable) {
        refreshFileData();
      }
    });

    return () => {
      socketService.offAll();
    };
  }, [selectedFile, currentDataPage, isAdmin, isResponsable, user]);

  const showNotification = (message: string) => {
    setSuccess(message);
    setTimeout(() => setSuccess(''), 3000);
  };

  const refreshFileData = useCallback(async () => {
    if (selectedFile) {
      try {
        const data = await csvService.getFileData(selectedFile._id, currentDataPage, 5);
        setFileData(data.data);
      } catch (err) {
        console.error('Erreur rafraîchissement données:', err);
      }
    }
  }, [selectedFile, currentDataPage]);

  // ==================== CHARGEMENT INITIAL ====================
  useEffect(() => {
    loadFiles();
  }, []);

  const loadFiles = async (showRefreshingState = false) => {
    try {
      if (showRefreshingState) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      
      let data;
      if (isAdmin) {
        data = await csvService.getAllFiles();
      } else {
        data = await csvService.getUserFiles();
      }
      
      setFiles(data);
      setError('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    loadFiles(true);
  };

  // ==================== FONCTIONS POUR LES FICHIERS ====================

  const handleFileUpload = async () => {
    if (!uploadFile) {
      setError('Veuillez sélectionner un fichier');
      return;
    }

    if (!validationResult?.valid) {
      setError('Le fichier doit contenir toutes les colonnes requises');
      return;
    }

    try {
      setIsUploading(true);
      setError('');
      
      await csvService.uploadCSV(uploadFile, (progress) => {
        setUploadProgress(progress);
      });
      
      setSuccess('Fichier uploadé avec succès');
      setShowUploadModal(false);
      setUploadFile(null);
      setValidationResult(null);
      setUploadProgress(0);
      
      await loadFiles();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleViewFile = async (id: string) => {
    try {
      setLoadingData(true);
      setError('');
      
      const info = await csvService.getFileInfo(id);
      setSelectedFile(info as ExtendedFileInfo);
      
      const data = await csvService.getFileData(id, 1, 5);
      setFileData(data.data);
      setCurrentDataPage(1);
      setTotalPages(data.data.pagination.totalPages);
      setJumpToPage('');
      
      setShowViewModal(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingData(false);
    }
  };

  const handleLoadMoreData = async (page: number) => {
    if (!selectedFile) return;

    try {
      setLoadingData(true);
      const data = await csvService.getFileData(selectedFile._id, page, 5);
      setFileData(data.data);
      setCurrentDataPage(page);
      setJumpToPage('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingData(false);
    }
  };

  const handleDownloadFile = async (id: string, filename: string) => {
    try {
      await csvService.downloadFile(id, filename);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteFile = async (id: string) => {
    if (!isResponsable) {
      setError("Vous n'avez pas les droits pour supprimer des fichiers");
      setTimeout(() => setError(''), 3000);
      return;
    }

    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce fichier ?')) {
      return;
    }

    try {
      await csvService.deleteFile(id);
      
      setFiles(prev => prev.filter(f => f._id !== id));
      setSuccess('Fichier supprimé avec succès');
      
      if (selectedFile?._id === id) {
        setShowViewModal(false);
        setSelectedFile(null);
        setFileData(null);
      }
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // ==================== FONCTIONS POUR LES LIGNES ====================

  const handleEditRow = (row: any, index: number) => {
    if (!isResponsable) {
      setError("Vous n'avez pas les droits pour modifier les lignes");
      setTimeout(() => setError(''), 3000);
      return;
    }
    setEditingRow({ ...row });
    setEditingRowIndex(index);
    setShowEditModal(true);
  };

  const handleSaveRow = async () => {
    if (!isResponsable || !selectedFile || editingRowIndex === -1 || !editingRow) return;

    try {
      setLoadingData(true);
      await csvService.updateRow(selectedFile._id, editingRowIndex, editingRow);
      
      const data = await csvService.getFileData(selectedFile._id, currentDataPage, 5);
      setFileData(data.data);
      
      setSuccess('Ligne modifiée avec succès');
      setShowEditModal(false);
      setEditingRow(null);
      setEditingRowIndex(-1);
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingData(false);
    }
  };

  const handleDeleteRow = async (index: number) => {
    if (!isResponsable || !selectedFile) return;

    if (!window.confirm('Supprimer cette ligne ?')) return;

    try {
      setLoadingData(true);
      await csvService.deleteRow(selectedFile._id, index);
      
      const data = await csvService.getFileData(selectedFile._id, currentDataPage, 5);
      
      if (data.data.rows.length === 0 && currentDataPage > 1) {
        const newPage = currentDataPage - 1;
        const prevData = await csvService.getFileData(selectedFile._id, newPage, 5);
        setFileData(prevData.data);
        setCurrentDataPage(newPage);
      } else {
        setFileData(data.data);
      }
      
      setSuccess('Ligne supprimée avec succès');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingData(false);
    }
  };

  // ==================== FONCTIONS POUR L'AJOUT DE LIGNE ====================

  const handleAddRowClick = () => {
    if (!isResponsable) {
      setError("Vous n'avez pas les droits pour ajouter des lignes");
      setTimeout(() => setError(''), 3000);
      return;
    }
    
    const emptyRow: any = {};
    if (fileData) {
      fileData.headers.forEach(header => {
        emptyRow[header] = '';
      });
    }
    setNewRowData(emptyRow);
    setShowAddRowModal(true);
  };

  const handleSaveNewRow = async () => {
    if (!isResponsable || !selectedFile || !fileData) return;

    try {
      setLoadingData(true);
      await csvService.addRow(selectedFile._id, newRowData);
      
      const data = await csvService.getFileData(selectedFile._id, 1, 5);
      setFileData(data.data);
      setCurrentDataPage(1);
      setJumpToPage('');
      
      setSuccess('Ligne ajoutée avec succès');
      setShowAddRowModal(false);
      setNewRowData({});
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingData(false);
    }
  };

  // ==================== FONCTION POUR SAUTER À UNE PAGE ====================

  const handleJumpToPage = async () => {
    if (!selectedFile || !jumpToPage) return;
    
    const pageNum = parseInt(jumpToPage);
    if (isNaN(pageNum) || pageNum < 1 || pageNum > totalPages) {
      setError(`Veuillez entrer un numéro de page entre 1 et ${totalPages}`);
      setTimeout(() => setError(''), 3000);
      return;
    }

    try {
      setLoadingData(true);
      const data = await csvService.getFileData(selectedFile._id, pageNum, 5);
      setFileData(data.data);
      setCurrentDataPage(pageNum);
      setJumpToPage('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingData(false);
    }
  };

  // ==================== FONCTIONS UTILITAIRES ====================

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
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

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  // ==================== FILTRAGE ET PAGINATION ====================

  const filteredFiles = useMemo(() => {
    return files.filter(file =>
      file.originalName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [files, searchTerm]);

  const paginatedFiles = useMemo(() => {
    const start = (currentPage - 1) * filesPerPage;
    const end = start + filesPerPage;
    return filteredFiles.slice(start, end);
  }, [filteredFiles, currentPage]);

  const totalFilePages = Math.ceil(filteredFiles.length / filesPerPage);

  // ==================== RENDU ====================

  return (
    <div className="csv-manager">
      {/* En-tête avec indicateur de connexion */}
      <div className="csv-header">
        <div className="header-left">
          <h1>
            <FileSpreadsheet size={28} />
            Gestion des fichiers
          </h1>
          <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
            {isConnected ? (
              <>
                <Wifi size={16} />
                <span>Temps réel</span>
              </>
            ) : (
              <>
                <WifiOff size={16} />
                <span>Hors ligne</span>
              </>
            )}
          </div>
        </div>
        <div className="role-badges">
          {isAdmin && <span className="role-badge admin-badge">Mode Lecture</span>}
          {isResponsable && <span className="role-badge responsable-badge">Mode Édition</span>}
        </div>
        <div className="header-actions">
          <button 
            className="refresh-btn"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            title="Actualiser la liste"
          >
            <RefreshCw size={18} className={refreshing ? 'spin' : ''} />
            Actualiser
          </button>
          
          {isResponsable && (
            <button 
              className="upload-btn"
              onClick={() => setShowUploadModal(true)}
              disabled={isUploading}
            >
              <Upload size={18} />
              Uploader un fichier
            </button>
          )}
        </div>
      </div>

      {/* Messages d'alerte */}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Barre de recherche */}
      <div className="search-bar">
        <Search size={18} />
        <input
          type="text"
          placeholder="Rechercher un fichier..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Liste des fichiers */}
      {loading ? (
        <div className="loading-spinner">
          <Loader size={40} className="spin" />
          <p>Chargement des fichiers...</p>
        </div>
      ) : (
        <>
          <div className="files-grid">
            {paginatedFiles.map(file => (
              <div key={file._id} className="file-card">
                <div className="file-icon">
                  {getFileIcon(file.fileType)}
                </div>
                <div className="file-info">
                  <h3 title={file.originalName}>
                    {file.originalName.length > 25 
                      ? file.originalName.substring(0, 25) + '...' 
                      : file.originalName}
                  </h3>
                  <div className="file-meta">
                    <span 
                      className="file-type-badge"
                      style={{ backgroundColor: getFileTypeColor(file.fileType) + '20', color: getFileTypeColor(file.fileType) }}
                    >
                      {getFileTypeLabel(file.fileType)}
                    </span>
                    <span className="file-size">{formatFileSize(file.size)}</span>
                    <span className="file-rows">{formatNumber(file.rowCount)} lignes</span>
                  </div>
                  <div className="file-date">
                    {formatDate(file.createdAt)}
                  </div>
                  {isAdmin && file.createdBy && (
                    <div className="file-creator">
                      Par: {file.createdBy.email}
                    </div>
                  )}
                </div>
                <div className="file-actions">
                  <button 
                    className="action-btn view"
                    onClick={() => handleViewFile(file._id)}
                    title="Voir le contenu"
                  >
                    <Eye size={16} />
                    <span className="action-label">Voir</span>
                  </button>
                  <button 
                    className="action-btn download"
                    onClick={() => handleDownloadFile(file._id, file.originalName)}
                    title="Télécharger"
                  >
                    <Download size={16} />
                    <span className="action-label">Télécharger</span>
                  </button>
                  {isResponsable && (
                    <button 
                      className="action-btn delete"
                      onClick={() => handleDeleteFile(file._id)}
                      title="Supprimer"
                    >
                      <Trash2 size={16} />
                      <span className="action-label">Supprimer</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {filteredFiles.length === 0 && !loading && (
            <div className="no-files">
              <FileSpreadsheet size={48} />
              <p>Aucun fichier trouvé</p>
              {isResponsable && (
                <button 
                  className="upload-btn-empty"
                  onClick={() => setShowUploadModal(true)}
                >
                  <Upload size={18} />
                  Uploader votre premier fichier
                </button>
              )}
            </div>
          )}

          {totalFilePages > 1 && (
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
                Page {currentPage} / {totalFilePages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(p + 1, totalFilePages))}
                disabled={currentPage === totalFilePages}
                className="pagination-btn"
              >
                Suivant
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </>
      )}

      {/* ==================== MODALS ==================== */}

      {/* Modal d'upload avec validation des colonnes */}
      {showUploadModal && isResponsable && (
        <div className="modal-overlay" onClick={() => !isUploading && setShowUploadModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                <Upload size={24} />
                Uploader un fichier CSV
              </h2>
              <button 
                className="close-btn"
                onClick={() => {
                  setShowUploadModal(false);
                  setUploadFile(null);
                  setValidationResult(null);
                  setError('');
                  setUploadProgress(0);
                }}
                disabled={isUploading}
              >
                <X size={20} />
              </button>
            </div>

            {/* Section des colonnes requises */}
            <div className="csv-requirements">
              <h3>
                <AlertCircle size={16} />
                Structure requise
              </h3>
              <p>Le fichier CSV doit contenir toutes les colonnes suivantes :</p>
              <div className="columns-list">
                {REQUIRED_COLUMNS.map(col => (
                  <span key={col} className="column-tag">{col}</span>
                ))}
              </div>
            </div>

            {/* Zone de drop */}
            <div 
              {...getRootProps()} 
              className={`upload-area-dropzone ${isDragActive ? 'active' : ''} ${
                validationResult?.valid ? 'valid' : ''
              } ${validationError ? 'error' : ''}`}
            >
              <input {...getInputProps()} />
              {isDragActive ? (
                <p>Déposez le fichier ici...</p>
              ) : (
                <>
                  <Upload size={32} />
                  {uploadFile ? (
                    <div className="file-selected">
                      {uploadFile.name.endsWith('.csv') ? (
                        <FileText size={20} color="#FFD700" />
                      ) : (
                        <FileSpreadsheet size={20} color="#1E6F42" />
                      )}
                      <span className="file-name">{uploadFile.name}</span>
                      <span className="file-size">
                        ({formatFileSize(uploadFile.size)})
                      </span>
                    </div>
                  ) : (
                    <>
                      <span className="upload-text">
                        Glissez-déposez un fichier CSV ici, ou cliquez pour sélectionner
                      </span>
                      <span className="upload-hint">CSV uniquement (Excel non accepté pour validation stricte)</span>
                    </>
                  )}
                </>
              )}
            </div>

            {/* Message de validation */}
            {isValidating && (
              <div className="validation-message info">
                <Loader size={16} className="spin" />
                Validation en cours...
              </div>
            )}

            {validationResult && (
              <div className={`validation-result ${validationResult.valid ? 'success' : 'error'}`}>
                {validationResult.valid ? (
                  <>
                    <CheckCircle size={16} />
                    <p>✅ Fichier valide ! Toutes les colonnes requises sont présentes.</p>
                    {validationResult.columns && (
                      <details>
                        <summary>Voir les colonnes trouvées ({validationResult.columns.length})</summary>
                        <div className="columns-found">
                          {validationResult.columns.map(col => (
                            <span key={col} className="column-tag found">{col}</span>
                          ))}
                        </div>
                      </details>
                    )}
                  </>
                ) : (
                  <>
                    <AlertCircle size={16} />
                    <p>❌ {validationResult.message}</p>
                    {validationResult.missingColumns && validationResult.missingColumns.length > 0 && (
                      <>
                        <p className="missing-title">Colonnes manquantes ({validationResult.missingColumns.length}) :</p>
                        <div className="missing-columns">
                          {validationResult.missingColumns.map(col => (
                            <span key={col} className="column-tag missing">{col}</span>
                          ))}
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            )}

            {validationError && !validationResult && (
              <div className="validation-result error">
                <AlertCircle size={16} />
                <p>❌ {validationError}</p>
              </div>
            )}

            {/* Barre de progression */}
            {isUploading && (
              <div className="upload-progress">
                <div className="progress-bar">
                  <div 
                    className="progress-fill"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="progress-text">
                  Upload en cours... {uploadProgress}%
                </p>
              </div>
            )}

            <div className="modal-actions">
              <button 
                className="cancel-btn"
                onClick={() => setShowUploadModal(false)}
                disabled={isUploading}
              >
                Annuler
              </button>
              <button 
                className="save-btn"
                onClick={handleFileUpload}
                disabled={!uploadFile || !validationResult?.valid || isUploading}
              >
                {isUploading ? 'Upload en cours...' : 'Uploader le fichier'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de visualisation */}
      {showViewModal && selectedFile && fileData && (
        <div className="modal-overlay large" onClick={() => setShowViewModal(false)}>
          <div className="modal-content large" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="header-title">
                {selectedFile.fileType === 'excel' ? (
                  <FileSpreadsheet size={24} color="#1E6F42" />
                ) : (
                  <FileText size={24} color="#FFD700" />
                )}
                <h2>
                  {selectedFile.originalName}
                  <span className="file-stats">
                    <span className={`file-type-badge`} style={{ backgroundColor: getFileTypeColor(selectedFile.fileType) + '20', color: getFileTypeColor(selectedFile.fileType) }}>
                      {getFileTypeLabel(selectedFile.fileType)}
                    </span>
                    {formatNumber(selectedFile.rowCount)} lignes · {selectedFile.headers.length} colonnes
                    {isAdmin && <span className="read-only-badge">Lecture seule</span>}
                  </span>
                </h2>
              </div>
              <button 
                className="close-btn"
                onClick={() => setShowViewModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            {loadingData ? (
              <div className="loading-spinner">
                <Loader size={40} className="spin" />
                <p>Chargement des données...</p>
              </div>
            ) : (
              <div className="csv-data">
                <div className="data-info">
                  <div className="data-stats">
                    <span>
                      Affichage {fileData.rows.length} lignes 
                      (page {currentDataPage}/{totalPages})
                    </span>
                  </div>
                  <div className="data-actions">
                    {isResponsable && (
                      <button 
                        className="data-action-btn add"
                        onClick={handleAddRowClick}
                        title="Ajouter une nouvelle ligne"
                      >
                        <Plus size={16} />
                        Ajouter une ligne
                      </button>
                    )}
                    <button 
                      className="data-action-btn download"
                      onClick={() => handleDownloadFile(selectedFile._id, selectedFile.originalName)}
                    >
                      <Download size={16} />
                      Télécharger
                    </button>
                  </div>
                </div>

                <div className="table-container">
                  <table className="csv-table">
                    <thead>
                      <tr>
                        {fileData.headers.map(header => (
                          <th key={header}>{header}</th>
                        ))}
                        {isResponsable && <th className="actions-column">Actions</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {fileData.rows.map((row, index) => {
                        const globalIndex = (currentDataPage - 1) * 5 + index;
                        return (
                          <tr key={globalIndex}>
                            {fileData.headers.map(header => (
                              <td key={header} title={row[header]}>
                                {row[header]?.length > 50 
                                  ? row[header].substring(0, 50) + '...' 
                                  : row[header] || ''}
                              </td>
                            ))}
                            {isResponsable && (
                              <td className="row-actions">
                                <button 
                                  className="row-action-btn edit"
                                  onClick={() => handleEditRow(row, globalIndex)}
                                  title="Modifier cette ligne"
                                >
                                  <Edit size={14} />
                                  <span>Modifier</span>
                                </button>
                                <button 
                                  className="row-action-btn delete"
                                  onClick={() => handleDeleteRow(globalIndex)}
                                  title="Supprimer cette ligne"
                                >
                                  <Trash2 size={14} />
                                  <span>Supprimer</span>
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <div className="data-pagination">
                    <button
                      className="pagination-btn"
                      onClick={() => handleLoadMoreData(currentDataPage - 1)}
                      disabled={currentDataPage === 1 || loadingData}
                    >
                      <ChevronLeft size={18} />
                      Précédent
                    </button>
                    
                    <div className="pagination-controls">
                      <span className="pagination-info">
                        Page {currentDataPage} / {totalPages}
                      </span>
                      <div className="page-jumper">
                        <input
                          type="number"
                          min="1"
                          max={totalPages}
                          value={jumpToPage}
                          onChange={(e) => setJumpToPage(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && handleJumpToPage()}
                          placeholder="N° page"
                          disabled={loadingData}
                        />
                        <button 
                          className="jump-btn"
                          onClick={handleJumpToPage}
                          disabled={loadingData || !jumpToPage}
                        >
                          Aller
                        </button>
                      </div>
                    </div>
                    
                    <button
                      className="pagination-btn"
                      onClick={() => handleLoadMoreData(currentDataPage + 1)}
                      disabled={currentDataPage === totalPages || loadingData}
                    >
                      Suivant
                      <ChevronRight size={18} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal d'édition de ligne */}
      {showEditModal && editingRow && fileData && isResponsable && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                <Edit size={24} />
                Modifier la ligne
              </h2>
              <button 
                className="close-btn"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingRow(null);
                  setEditingRowIndex(-1);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="edit-form">
              {fileData.headers.map(header => (
                <div key={header} className="form-group">
                  <label>{header}</label>
                  <input
                    type="text"
                    value={editingRow[header] || ''}
                    onChange={(e) => setEditingRow({
                      ...editingRow,
                      [header]: e.target.value
                    })}
                    placeholder={header}
                  />
                </div>
              ))}
            </div>

            <div className="modal-actions">
              <button 
                className="cancel-btn"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingRow(null);
                  setEditingRowIndex(-1);
                }}
              >
                Annuler
              </button>
              <button 
                className="save-btn"
                onClick={handleSaveRow}
              >
                Enregistrer les modifications
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal d'ajout de ligne */}
      {showAddRowModal && fileData && isResponsable && (
        <div className="modal-overlay" onClick={() => setShowAddRowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                <Plus size={24} />
                Ajouter une nouvelle ligne
              </h2>
              <button 
                className="close-btn"
                onClick={() => {
                  setShowAddRowModal(false);
                  setNewRowData({});
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="edit-form">
              {fileData.headers.map(header => (
                <div key={header} className="form-group">
                  <label>{header}</label>
                  <input
                    type="text"
                    value={newRowData[header] || ''}
                    onChange={(e) => setNewRowData({
                      ...newRowData,
                      [header]: e.target.value
                    })}
                    placeholder={`Saisir ${header}`}
                  />
                </div>
              ))}
            </div>

            <div className="modal-actions">
              <button 
                className="cancel-btn"
                onClick={() => {
                  setShowAddRowModal(false);
                  setNewRowData({});
                }}
              >
                Annuler
              </button>
              <button 
                className="save-btn"
                onClick={handleSaveNewRow}
              >
                Ajouter la ligne
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CSVManager;