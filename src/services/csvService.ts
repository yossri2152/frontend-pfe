// services/csvService.ts

import api from './api';

// Types pour la validation CSV
export interface CSVValidationResult {
  success?: boolean;
  valid: boolean;
  message: string;
  missingColumns?: string[];
  requiredColumns?: string[];
  columns?: string[];
  fileType?: string;
}

export interface CSVUploadResult {
  success: boolean;
  message: string;
  data: {
    _id: string;
    filename: string;
    originalName: string;
    headers: string[];
    rowCount: number;
    fileType: string;
    totalChunks?: number;
    createdAt: string;
    preview: any[];
  };
}

export interface CSVFileSummary {
  _id: string;
  filename: string;
  originalName: string;
  size: number;
  rowCount: number;
  headers: string[];
  fileType: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    _id: string;
    email: string;
    nom: string;
    prenom: string;
  };
}

export interface CSVFileInfo {
  _id: string;
  filename: string;
  originalName: string;
  size: number;
  rowCount: number;
  headers: string[];
  fileType: string;
  createdAt: string;
  updatedAt: string;
  chunkSize: number;
  totalChunks: number;
  canEdit: boolean;
  createdBy?: {
    _id: string;
    email: string;
    nom: string;
    prenom: string;
  };
}

export interface CSVDataResponse {
  success: boolean;
  data: {
    headers: string[];
    rows: any[];
    pagination: {
      currentPage: number;
      limit: number;
      totalRows: number;
      totalPages: number;
      hasMore: boolean;
    };
    canEdit: boolean;
    fileType: string;
  };
}

class CSVService {
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  /**
   * Liste complète des colonnes requises pour la validation
   */
  private REQUIRED_COLUMNS = [
    'lot_id',
    'category',
    'annee',
    'trimestre',
    'mois',
    'qualite_initiale',
    'national',
    'international',
    'region_origine',
    'region_destination',
    'mode_transport',
    'distance_km',
    'duree_voyage',
    'temperature_mesuree_min',
    'temperature_mesuree_max',
    'temperature_max',
    'temperature_min',
    'humidityMin',
    'humidityMax',
    'humidite_%_min',
    'humidite_%_max',
    'choc_transport',
    'pression_hpa',
    'pluie_mm',
    'temps_exposition_soleil_h',
    'ventilation',
    'poids_kg',
    'prix_achat_unitaire',
    'prix_vente_unitaire',
    'cout_transport_total',
    'marge_brute',
    'marge_%',
    'decision_automatique'
  ];

  /**
   * Récupérer la liste des colonnes requises
   */
  getRequiredColumns(): string[] {
    return [...this.REQUIRED_COLUMNS];
  }

  /**
   * Valider les colonnes d'un fichier CSV sans l'uploader
   * @param file Fichier CSV à valider
   */
  async validateCSV(file: File): Promise<CSVValidationResult> {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/csv/validate', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.data) {
        return error.response.data;
      }
      return {
        valid: false,
        message: error.message || 'Erreur lors de la validation du fichier',
        requiredColumns: this.REQUIRED_COLUMNS
      };
    }
  }

  /**
   * Uploader un fichier CSV après validation
   * @param file Fichier CSV à uploader
   * @param onProgress Callback pour suivre la progression
   */
  async uploadCSV(file: File, onProgress?: (progress: number) => void): Promise<CSVUploadResult> {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/csv/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (onProgress && progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            onProgress(percentCompleted);
          }
        }
      });
      
      // Invalider le cache après un upload réussi
      this.cache.clear();
      return response.data;
    } catch (error: any) {
      console.error('Upload error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Erreur lors de l\'upload du fichier');
    }
  }

  /**
   * Récupérer les fichiers de l'utilisateur connecté
   */
  async getUserFiles(): Promise<CSVFileSummary[]> {
    try {
      const response = await api.get('/csv/');
      return response.data.data || [];
    } catch (error: any) {
      console.error('Get user files error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Erreur lors du chargement des fichiers');
    }
  }

  /**
   * Récupérer tous les fichiers (admin uniquement)
   */
  async getAllFiles(): Promise<CSVFileSummary[]> {
    try {
      const response = await api.get('/csv/all');
      return response.data.data || [];
    } catch (error: any) {
      console.error('Get all files error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Erreur lors du chargement des fichiers');
    }
  }

  /**
   * Récupérer les informations détaillées d'un fichier
   * @param id ID du fichier
   */
  async getFileInfo(id: string): Promise<CSVFileInfo> {
    // Vérifier le cache
    const cached = this.cache.get(`info_${id}`);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    try {
      const response = await api.get(`/csv/${id}/info`);
      const data = response.data.data;
      
      // Mettre en cache
      this.cache.set(`info_${id}`, { data, timestamp: Date.now() });
      return data;
    } catch (error: any) {
      console.error('Get file info error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Erreur lors du chargement des informations');
    }
  }

  /**
   * Récupérer les données paginées d'un fichier
   * @param id ID du fichier
   * @param page Numéro de page
   * @param limit Nombre d'éléments par page
   */
  async getFileData(id: string, page: number = 1, limit: number = 100): Promise<CSVDataResponse> {
    try {
      const response = await api.get(`/csv/${id}/data`, {
        params: { page, limit }
      });
      return response.data;
    } catch (error: any) {
      console.error('Get file data error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Erreur lors du chargement des données');
    }
  }

  /**
   * Télécharger un fichier CSV
   * @param id ID du fichier
   * @param filename Nom du fichier pour le téléchargement
   */
  async downloadFile(id: string, filename: string): Promise<void> {
    try {
      const response = await api.get(`/csv/${id}/download`, {
        responseType: 'blob'
      });
      
      // Créer un lien de téléchargement
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      console.error('Download error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Erreur lors du téléchargement');
    }
  }

  /**
   * Supprimer un fichier
   * @param id ID du fichier à supprimer
   */
  async deleteFile(id: string): Promise<void> {
    try {
      await api.delete(`/csv/${id}`);
      
      // Invalider le cache
      this.cache.delete(`info_${id}`);
    } catch (error: any) {
      console.error('Delete error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
    }
  }

  /**
   * Ajouter une ligne à un fichier CSV
   * @param id ID du fichier
   * @param rowData Données de la ligne à ajouter
   */
  async addRow(id: string, rowData: any): Promise<any> {
    try {
      const response = await api.post(`/csv/${id}/rows`, rowData);
      
      // Invalider le cache pour ce fichier
      this.cache.delete(`info_${id}`);
      return response.data;
    } catch (error: any) {
      console.error('Add row error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Erreur lors de l\'ajout de la ligne');
    }
  }

  /**
   * Modifier une ligne existante
   * @param id ID du fichier
   * @param rowIndex Index de la ligne à modifier
   * @param rowData Nouvelles données
   */
  async updateRow(id: string, rowIndex: number, rowData: any): Promise<any> {
    try {
      const response = await api.put(`/csv/${id}/rows/${rowIndex}`, rowData);
      
      // Invalider le cache
      this.cache.delete(`info_${id}`);
      return response.data;
    } catch (error: any) {
      console.error('Update row error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
    }
  }

  /**
   * Supprimer une ligne
   * @param id ID du fichier
   * @param rowIndex Index de la ligne à supprimer
   */
  async deleteRow(id: string, rowIndex: number): Promise<any> {
    try {
      const response = await api.delete(`/csv/${id}/rows/${rowIndex}`);
      
      // Invalider le cache
      this.cache.delete(`info_${id}`);
      return response.data;
    } catch (error: any) {
      console.error('Delete row error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
    }
  }
}

// Exporter une instance unique du service
export default new CSVService();