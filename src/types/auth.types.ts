// ==================== INTERFACES PRINCIPALES ====================

/**
 * Interface représentant un utilisateur dans le système
 */
export interface User {
  _id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string; // Stocké comme "+21698654123" dans la BD
  role: 'admin' | 'responsable' | 'client';
  isApproved: boolean;
  createdAt: string;
  lastLogin?: string;
}

/**
 * Données nécessaires pour l'inscription
 */
export interface RegisterData {
  nom: string;
  prenom: string;
  email: string;
  password: string;
  telephone: string; // Format complet avec code
  role: 'admin' | 'responsable' | 'client';
}

/**
 * Données pour le formulaire d'inscription avec code pays
 */
export interface RegisterFormData {
  nom: string;
  prenom: string;
  email: string;
  password: string;
  confirmPassword: string;
  telephoneCode: string;
  telephoneNumber: string;
  role: 'admin' | 'responsable' | 'client';
}

/**
 * Données nécessaires pour la connexion
 */
export interface LoginData {
  email: string;
  password: string;
}

/**
 * Données pour la mise à jour du profil (par l'utilisateur lui-même)
 */
export interface UpdateProfileData {
  nom?: string;
  prenom?: string;
  email?: string;
  telephone?: string;
}

/**
 * Données pour le formulaire de mise à jour du profil avec code pays
 */
export interface UpdateProfileFormData {
  nom?: string;
  prenom?: string;
  email?: string;
  telephoneCode?: string;
  telephoneNumber?: string;
}

/**
 * Données pour le changement de mot de passe
 */
export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

/**
 * Données pour le formulaire de changement de mot de passe avec confirmation
 */
export interface ChangePasswordFormData extends ChangePasswordData {
  confirmPassword: string;
}

/**
 * Données pour la mise à jour d'un utilisateur (par l'admin)
 */
export interface UpdateUserData {
  nom?: string;
  prenom?: string;
  email?: string;
  telephone?: string;
  role?: 'admin' | 'responsable' | 'client';
  isApproved?: boolean;
}

/**
 * Interface pour un utilisateur en attente d'approbation
 */
export interface PendingUser {
  _id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  role: string;
  createdAt: string;
}

/**
 * Statistiques pour le dashboard
 */
export interface UserStats {
  totalUsers: number;
  pendingApprovals: number;
  activeLots: number;
  completedExports: number;
}

// ==================== INTERFACES DE RÉPONSE API ====================

/**
 * Réponse standard de l'API pour l'authentification
 */
export interface AuthResponse {
  success: boolean;
  message: string;
  token: string;
  user: User;
}

/**
 * Réponse standard de l'API (générique)
 */
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  count?: number;
  code?: string;
  errors?: string[];
}

/**
 * Réponse pour une liste d'utilisateurs
 */
export interface UsersResponse extends ApiResponse<User[]> {
  count: number;
}

/**
 * Réponse pour un utilisateur unique
 */
export interface UserResponse extends ApiResponse<User> {}

/**
 * Réponse pour la liste des utilisateurs en attente
 */
export interface PendingUsersResponse extends ApiResponse<PendingUser[]> {
  count: number;
}

// ==================== INTERFACES POUR LES ERREURS ====================

/**
 * Interface pour les erreurs de validation
 */
export interface ValidationError {
  field: string;
  message: string;
}

/**
 * Interface pour les erreurs API détaillées
 */
export interface ApiError {
  success: false;
  message: string;
  code?: string;
  errors?: ValidationError[];
  status?: number;
}

// ==================== CONSTANTES ====================

/**
 * Rôles disponibles dans l'application
 */
export const ROLES = {
  ADMIN: 'admin' as const,
  RESPONSABLE: 'responsable' as const,
  CLIENT: 'client' as const
} as const;

export type UserRole = typeof ROLES[keyof typeof ROLES];

/**
 * Libellés des rôles pour l'affichage
 */
export const ROLE_LABELS: Record<UserRole, string> = {
  [ROLES.ADMIN]: 'Administrateur',
  [ROLES.RESPONSABLE]: 'Responsable Export',
  [ROLES.CLIENT]: 'Client'
};

/**
 * Statuts de compte
 */
export const ACCOUNT_STATUS = {
  APPROVED: 'approved' as const,
  PENDING: 'pending' as const
} as const;

export type AccountStatus = typeof ACCOUNT_STATUS[keyof typeof ACCOUNT_STATUS];

/**
 * Libellés des statuts pour l'affichage
 */
export const STATUS_LABELS: Record<AccountStatus, string> = {
  [ACCOUNT_STATUS.APPROVED]: 'Approuvé',
  [ACCOUNT_STATUS.PENDING]: 'En attente'
};

// ==================== CONSTANTES POUR LE TÉLÉPHONE ====================

/**
 * Interface pour un code pays
 */
export interface CountryCode {
  code: string;
  country: string;
  flag: string;
  example: string;
  format: string;
}

/**
 * Liste des codes pays disponibles
 */
export const COUNTRY_CODES: CountryCode[] = [
  { code: '+216', country: 'Tunisie', flag: '🇹🇳', example: '98 654 123', format: 'XX XXX XXX' },
  { code: '+33', country: 'France', flag: '🇫🇷', example: '6 98 65 41 23', format: 'X XX XX XX XX' },
  { code: '+32', country: 'Belgique', flag: '🇧🇪', example: '498 65 41 23', format: 'XXX XX XX XX' },
  { code: '+41', country: 'Suisse', flag: '🇨🇭', example: '79 865 41 23', format: 'XX XXX XX XX' },
  { code: '+1', country: 'Canada', flag: '🇨🇦', example: '416 986 5412', format: 'XXX XXX XXXX' },
  { code: '+212', country: 'Maroc', flag: '🇲🇦', example: '6 98 65 41 23', format: 'X XX XX XX XX' },
  { code: '+213', country: 'Algérie', flag: '🇩🇿', example: '6 98 65 41 23', format: 'X XX XX XX XX' },
  { code: '+44', country: 'Royaume-Uni', flag: '🇬🇧', example: '7984 654123', format: 'XXXX XXXXXX' },
  { code: '+49', country: 'Allemagne', flag: '🇩🇪', example: '176 9865 4123', format: 'XXX XXXX XXXX' },
  { code: '+39', country: 'Italie', flag: '🇮🇹', example: '398 654 1234', format: 'XXX XXX XXXX' },
  { code: '+34', country: 'Espagne', flag: '🇪🇸', example: '698 654 123', format: 'XXX XXX XXX' },
  { code: '+31', country: 'Pays-Bas', flag: '🇳🇱', example: '6 98 65 41 23', format: 'X XX XX XX XX' },
  { code: '+46', country: 'Suède', flag: '🇸🇪', example: '70 986 54 12', format: 'XX XXX XX XX' },
  { code: '+47', country: 'Norvège', flag: '🇳🇴', example: '498 65 412', format: 'XXX XX XXX' },
  { code: '+45', country: 'Danemark', flag: '🇩🇰', example: '29 86 54 12', format: 'XX XX XX XX' },
  { code: '+358', country: 'Finlande', flag: '🇫🇮', example: '40 986 5412', format: 'XX XXX XXXX' },
  { code: '+48', country: 'Pologne', flag: '🇵🇱', example: '698 654 123', format: 'XXX XXX XXX' },
  { code: '+420', country: 'République tchèque', flag: '🇨🇿', example: '725 986 541', format: 'XXX XXX XXX' },
  { code: '+36', country: 'Hongrie', flag: '🇭🇺', example: '30 986 5412', format: 'XX XXX XXXX' },
  { code: '+40', country: 'Roumanie', flag: '🇷🇴', example: '72 986 5412', format: 'XX XXX XXXX' },
  { code: '+359', country: 'Bulgarie', flag: '🇧🇬', example: '88 986 5412', format: 'XX XXX XXXX' },
  { code: '+30', country: 'Grèce', flag: '🇬🇷', example: '69 9865 4123', format: 'XX XXXX XXXX' },
  { code: '+90', country: 'Turquie', flag: '🇹🇷', example: '532 986 5412', format: 'XXX XXX XXXX' },
  { code: '+20', country: 'Égypte', flag: '🇪🇬', example: '10 098 6541', format: 'XX XXX XXXX' },
  { code: '+27', country: 'Afrique du Sud', flag: '🇿🇦', example: '82 986 5412', format: 'XX XXX XXXX' },
  { code: '+55', country: 'Brésil', flag: '🇧🇷', example: '11 99865 4123', format: 'XX XXXXX XXXX' },
  { code: '+52', country: 'Mexique', flag: '🇲🇽', example: '55 9865 4123', format: 'XX XXXX XXXX' },
  { code: '+54', country: 'Argentine', flag: '🇦🇷', example: '11 6985 4123', format: 'XX XXXX XXXX' },
  { code: '+56', country: 'Chili', flag: '🇨🇱', example: '9 9865 4123', format: 'X XXXX XXXX' },
  { code: '+57', country: 'Colombie', flag: '🇨🇴', example: '312 986 5412', format: 'XXX XXX XXXX' },
  { code: '+81', country: 'Japon', flag: '🇯🇵', example: '90 9865 4123', format: 'XX XXXX XXXX' },
  { code: '+82', country: 'Corée du Sud', flag: '🇰🇷', example: '10 9865 4123', format: 'XX XXXX XXXX' },
  { code: '+86', country: 'Chine', flag: '🇨🇳', example: '138 9865 4123', format: 'XXX XXXX XXXX' },
  { code: '+91', country: 'Inde', flag: '🇮🇳', example: '98 9865 4123', format: 'XX XXXX XXXX' },
  { code: '+61', country: 'Australie', flag: '🇦🇺', example: '412 986 541', format: 'XXX XXX XXX' },
  { code: '+64', country: 'Nouvelle-Zélande', flag: '🇳🇿', example: '21 986 5412', format: 'XX XXX XXXX' }
];

// ==================== TYPES UTILITAIRES ====================

/**
 * Type pour les filtres de recherche d'utilisateurs
 */
export interface UserFilters {
  role?: UserRole;
  isApproved?: boolean;
  search?: string;
}

/**
 * Type pour la pagination
 */
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/**
 * Type pour une réponse paginée
 */
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: Pagination;
}

// ==================== GUARDS DE TYPE ====================

/**
 * Vérifie si une réponse est une erreur API
 */
export function isApiError(response: any): response is ApiError {
  return response && response.success === false && typeof response.message === 'string';
}

/**
 * Vérifie si un utilisateur a un rôle spécifique
 */
export function hasRole(user: User | null, role: UserRole | UserRole[]): boolean {
  if (!user) return false;
  
  const roles = Array.isArray(role) ? role : [role];
  return roles.includes(user.role);
}

/**
 * Vérifie si un compte est approuvé
 */
export function isApproved(user: User | null): boolean {
  return user?.isApproved === true;
}

// ==================== FONCTIONS UTILITAIRES POUR LE TÉLÉPHONE ====================

/**
 * Nettoie un numéro de téléphone (enlève les espaces)
 */
export function cleanPhone(phone: string): string {
  return phone.replace(/\s/g, '');
}

/**
 * Extrait le code pays d'un numéro de téléphone
 */
export function extractPhoneCode(phone: string): string {
  const cleaned = cleanPhone(phone);
  // Cherche le code pays (commence par +)
  const match = cleaned.match(/^\+\d+/);
  return match ? match[0] : '';
}

/**
 * Extrait le numéro sans le code pays
 */
export function extractPhoneNumber(phone: string): string {
  const cleaned = cleanPhone(phone);
  const code = extractPhoneCode(cleaned);
  return code ? cleaned.substring(code.length) : cleaned;
}

/**
 * Valide le format du téléphone (8 chiffres après le code)
 */
export function validatePhone(phone: string): boolean {
  const cleaned = cleanPhone(phone);
  // Format: +XXX suivi de 8 chiffres
  const phoneRegex = /^\+\d{1,4}\d{8}$/;
  return phoneRegex.test(cleaned);
}

/**
 * Valide que le numéro local fait 8 chiffres
 */
export function validateLocalNumber(number: string): boolean {
  const cleaned = number.replace(/\D/g, '');
  return cleaned.length === 8;
}

/**
 * Formate un numéro de téléphone selon le pays
 */
export function formatPhone(phone: string, countryCode?: string): string {
  const cleaned = cleanPhone(phone);
  
  if (!countryCode) {
    countryCode = extractPhoneCode(cleaned);
  }
  
  const number = extractPhoneNumber(cleaned);
  
  // Trouver le pays correspondant
  const country = COUNTRY_CODES.find(c => c.code === countryCode);
  
  if (country) {
    // Formater selon le pays
    return formatPhoneByCountry(number, country);
  }
  
  // Format par défaut: +XXX XX XXX XXX
  const code = countryCode;
  const num = number;
  if (num.length === 8) {
    return `${code} ${num.slice(0, 2)} ${num.slice(2, 5)} ${num.slice(5)}`;
  }
  
  return phone;
}

/**
 * Formate un numéro selon le format du pays
 */
function formatPhoneByCountry(number: string, country: CountryCode): string {
  const num = number;
  
  switch (country.code) {
    case '+216': // Tunisie: XX XXX XXX
      return `${num.slice(0, 2)} ${num.slice(2, 5)} ${num.slice(5)}`;
    case '+33': // France: X XX XX XX XX
      return `${num[0]} ${num.slice(1, 3)} ${num.slice(3, 5)} ${num.slice(5, 7)} ${num.slice(7)}`;
    case '+32': // Belgique: XXX XX XX XX
      return `${num.slice(0, 3)} ${num.slice(3, 5)} ${num.slice(5, 7)} ${num.slice(7)}`;
    case '+41': // Suisse: XX XXX XX XX
      return `${num.slice(0, 2)} ${num.slice(2, 5)} ${num.slice(5, 7)} ${num.slice(7)}`;
    case '+1': // Canada/USA: XXX XXX XXXX
      return `${num.slice(0, 3)} ${num.slice(3, 6)} ${num.slice(6)}`;
    default:
      return `${num.slice(0, 2)} ${num.slice(2, 5)} ${num.slice(5)}`;
  }
}

/**
 * Combine le code pays et le numéro local
 */
export function combinePhone(code: string, number: string): string {
  const cleanCode = code.replace(/\s/g, '');
  const cleanNumber = number.replace(/\D/g, '');
  return `${cleanCode}${cleanNumber}`;
}

/**
 * Sépare un numéro complet en code et numéro local
 */
export function splitPhone(phone: string): { code: string; number: string } {
  const cleaned = cleanPhone(phone);
  const code = extractPhoneCode(cleaned);
  const number = extractPhoneNumber(cleaned);
  return { code, number };
}

// ==================== FONCTIONS UTILITAIRES GÉNÉRALES ====================

/**
 * Formate la date d'inscription pour l'affichage
 */
export function formatMemberSince(dateString?: string): string {
  if (!dateString || dateString === 'Invalid Date') {
    return 'Non disponible';
  }
  
  try {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  } catch {
    return 'Non disponible';
  }
}

/**
 * Obtient le libellé d'un rôle
 */
export function getRoleLabel(role: UserRole | string): string {
  return ROLE_LABELS[role as UserRole] || role;
}

/**
 * Obtient le libellé d'un statut
 */
export function getStatusLabel(isApproved: boolean): string {
  return isApproved ? STATUS_LABELS.APPROVED : STATUS_LABELS.PENDING;
}

// ==================== CONSTANTES DE VALIDATION ====================

export const VALIDATION = {
  PASSWORD_MIN_LENGTH: 6,
  PHONE_REGEX: /^\+\d{1,4}\d{8}$/,
  LOCAL_NUMBER_LENGTH: 8,
  EMAIL_REGEX: /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/
} as const;

// ==================== MESSAGES D'ERREUR ====================

export const ERROR_MESSAGES = {
  INVALID_EMAIL: "Veuillez fournir un email valide",
  INVALID_PHONE: "Format de téléphone invalide. Utilisez le format: +216 98 654 123",
  INVALID_LOCAL_NUMBER: `Le numéro doit contenir ${VALIDATION.LOCAL_NUMBER_LENGTH} chiffres`,
  PASSWORD_TOO_SHORT: `Le mot de passe doit contenir au moins ${VALIDATION.PASSWORD_MIN_LENGTH} caractères`,
  PASSWORDS_DONT_MATCH: "Les mots de passe ne correspondent pas",
  EMAIL_EXISTS: "Cet email est déjà utilisé",
  USER_NOT_FOUND: "Utilisateur non trouvé",
  INVALID_CREDENTIALS: "Email ou mot de passe incorrect",
  ACCOUNT_PENDING: "Votre compte est en attente d'approbation",
  UNAUTHORIZED: "Vous n'êtes pas autorisé à effectuer cette action",
  SERVER_ERROR: "Erreur serveur",
  NETWORK_ERROR: "Erreur de connexion au serveur"
} as const;