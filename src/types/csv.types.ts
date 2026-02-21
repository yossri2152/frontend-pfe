/**
 * Types pour la gestion des fichiers CSV dans ExportChain
 */

// Liste des colonnes requises pour les fichiers CSV
export const REQUIRED_COLUMNS = [
  'lot_id',
  'category',
  'annee',
  'mois',
  'trimestre',
  'date_entree',
  'date_sortie',
  'temperature_max',
  'temperature_min',
  'duree_voyage',
  'duree_limite_jours',
  'pression_hpa',
  'pluie_mm',
  'humidite_%',
  'ventilation',
  'choc_transport',
  'etat_emballage',
  'distance_km',
  'temps_exposition_soleil',
  'qualite_initiale',
  'extra_commentaire',
  'jour_semaine',
  'region_origine',
  'region_destination',
  'mode_transport',
  'type_conteneur',
  'stabilite_temperature',
  'niveau_risque_estime'
] as const;

export type RequiredColumn = typeof REQUIRED_COLUMNS[number];

/**
 * Résumé d'un fichier CSV (pour la liste)
 */
export interface CSVFileSummary {
  _id: string;
  filename: string;
  originalName: string;
  size: number;
  headers: string[];
  rowCount: number;
  category: string;
  annee: number;
  mois: number;
  trimestre: number;
  validationStatus: 'valid' | 'warning' | 'invalid';
  createdAt: string;
  updatedAt: string;
}

/**
 * Informations détaillées d'un fichier CSV
 */
export interface CSVFileInfo {
  _id: string;
  filename: string;
  originalName: string;
  size: number;
  headers: string[];
  rowCount: number;
  category: string;
  annee: number;
  mois: number;
  trimestre: number;
  validationStatus: 'valid' | 'warning' | 'invalid';
  createdAt: string;
  updatedAt: string;
  chunkSize: number;
  totalChunks: number;
}

/**
 * Réponse de l'API pour les données paginées
 */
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
  };
}

/**
 * Résultat de validation des colonnes
 */
export interface ColumnValidation {
  isValid: boolean;
  missingColumns: string[];
  extraColumns: string[];
  allColumns: string[];
}

/**
 * Réponse de l'API pour l'upload
 */
export interface CSVUploadResponse {
  success: boolean;
  message: string;
  validation?: ColumnValidation;
  data: CSVFileSummary;
}

/**
 * Résultat de validation d'une ligne
 */
export interface RowValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Statistiques d'un fichier CSV
 */
export interface CSVStats {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  warningRows: number;
  categories: {
    [key: string]: number;
  };
  years: {
    [key: number]: number;
  };
  months: {
    [key: number]: number;
  };
  trimesters: {
    [key: number]: number;
  };
  riskLevels: {
    Faible: number;
    Moyen: number;
    Élevé: number;
    Critique: number;
  };
}

/**
 * Filtres pour la recherche
 */
export interface CSVFilter {
  category?: string;
  annee?: number;
  mois?: number;
  trimestre?: number;
  validationStatus?: 'valid' | 'warning' | 'invalid';
  searchTerm?: string;
  startDate?: string;
  endDate?: string;
}

/**
 * Options de tri
 */
export interface CSVSortOptions {
  field: 'createdAt' | 'rowCount' | 'category' | 'annee' | 'mois';
  direction: 'asc' | 'desc';
}

/**
 * Métadonnées extraites d'une ligne CSV
 */
export interface CSVRowMetadata {
  lot_id: string;
  category: string;
  annee: number;
  mois: number;
  trimestre: number;
  date_entree: string;
  date_sortie: string;
  temperature_max: number;
  temperature_min: number;
  duree_voyage: number;
  duree_limite_jours: number;
  pression_hpa: number;
  pluie_mm: number;
  humidite: number;
  ventilation: string;
  choc_transport: string;
  etat_emballage: string;
  distance_km: number;
  temps_exposition_soleil: number;
  qualite_initiale: string;
  extra_commentaire?: string;
  jour_semaine: string;
  region_origine: string;
  region_destination: string;
  mode_transport: string;
  type_conteneur: string;
  stabilite_temperature: string;
  niveau_risque_estime: string;
}

/**
 * Analyse de risque pour un lot
 */
export interface RiskAnalysis {
  lot_id: string;
  category: string;
  estimatedRisk: 'Faible' | 'Moyen' | 'Élevé' | 'Critique';
  factors: {
    temperature: number;
    duree: number;
    choc: number;
    humidite: number;
    emballage: number;
  };
  recommendations: string[];
  validUntil: string;
}

/**
 * Export types
 */
export type {
  CSVFileSummary,
  CSVFileInfo,
  CSVDataResponse,
  ColumnValidation,
  CSVUploadResponse,
  RowValidation,
  CSVStats,
  CSVFilter,
  CSVSortOptions,
  CSVRowMetadata,
  RiskAnalysis
};