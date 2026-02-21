import api from './api';
import { CSVFileSummary, CSVFileInfo, CSVDataResponse } from '../types/csv.types';

class CSVService {
  private cache: Map<string, { data: any, timestamp: number }> = new Map();
  private CACHE_DURATION = 5 * 60 * 1000;

  /**
   * Récupérer les fichiers CSV de l'utilisateur connecté
   * Pour responsable : ses propres fichiers
   * Pour admin : cette méthode ne sera pas utilisée (on utilisera getAllFiles à la place)
   */
  async getUserFiles(): Promise<CSVFileSummary[]> {
    try {
      const response = await api.get('/csv');
      return response.data.data || [];
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erreur lors du chargement des fichiers');
    }
  }

  /**
   * Récupérer TOUS les fichiers CSV (pour admin uniquement)
   */
  async getAllFiles(): Promise<CSVFileSummary[]> {
    try {
      const response = await api.get('/csv/all');
      return response.data.data || [];
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erreur lors du chargement des fichiers');
    }
  }

  /**
   * Récupérer les informations d'un fichier
   */
  async getFileInfo(id: string): Promise<CSVFileInfo> {
    const cached = this.cache.get(`info_${id}`);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    try {
      const response = await api.get(`/csv/${id}/info`);
      const data = response.data.data;
      this.cache.set(`info_${id}`, { data, timestamp: Date.now() });
      return data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erreur lors du chargement');
    }
  }

  /**
   * Récupérer les données paginées d'un fichier
   */
  async getFileData(id: string, page: number = 1, limit: number = 100): Promise<CSVDataResponse> {
    try {
      const response = await api.get(`/csv/${id}/data`, {
        params: { page, limit }
      });
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erreur lors du chargement');
    }
  }

  /**
   * Uploader un fichier CSV
   */
  async uploadFile(file: File, onProgress?: (progress: number) => void): Promise<any> {
    try {
      const formData = new FormData();
      formData.append('csvFile', file);

      const response = await api.post('/csv/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          if (onProgress && progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            onProgress(percentCompleted);
          }
        }
      });
      
      this.cache.clear();
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erreur lors de l\'upload');
    }
  }

  /**
   * Télécharger un fichier
   */
  async downloadFile(id: string, filename: string): Promise<void> {
    try {
      const response = await api.get(`/csv/${id}/download`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erreur lors du téléchargement');
    }
  }

  /**
   * Supprimer un fichier (uniquement pour responsable)
   */
  async deleteFile(id: string): Promise<void> {
    try {
      await api.delete(`/csv/${id}`);
      this.cache.clear();
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
    }
  }

  /**
   * Ajouter une ligne à un fichier CSV (uniquement pour responsable)
   */
  async addRow(id: string, rowData: any): Promise<any> {
    try {
      const response = await api.post(`/csv/${id}/rows`, rowData);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erreur lors de l\'ajout de la ligne');
    }
  }

  /**
   * Modifier une ligne (uniquement pour responsable)
   */
  async updateRow(id: string, rowIndex: number, rowData: any): Promise<any> {
    try {
      const response = await api.put(`/csv/${id}/rows/${rowIndex}`, rowData);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
    }
  }

  /**
   * Supprimer une ligne (uniquement pour responsable)
   */
  async deleteRow(id: string, rowIndex: number): Promise<any> {
    try {
      const response = await api.delete(`/csv/${id}/rows/${rowIndex}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
    }
  }

  /**
   * Vider le cache
   */
  clearCache(): void {
    this.cache.clear();
  }
}

export default new CSVService();