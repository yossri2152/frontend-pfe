import api from './api';
import { 
  RegisterData, 
  LoginData, 
  AuthResponse, 
  User, 
  UpdateProfileData,
  ChangePasswordData,
  ApiResponse 
} from '../types/auth.types';

class AuthService {
  // ==================== CONSTANTES ====================
  private readonly TOKEN_KEY = 'token';
  private readonly USER_KEY = 'user';

  // ==================== INSCRIPTION ====================
  async register(userData: RegisterData): Promise<ApiResponse> {
    try {
      // Validation côté client
      this.validateRegisterData(userData);

      const response = await api.post('/auth/register', userData);
      
      if (response.data.success) {
        console.log('✅ Inscription réussie pour:', userData.email);
      }
      
      return response.data;
    } catch (error: any) {
      console.error('❌ Erreur register:', error);
      throw new Error(this.getErrorMessage(error, 'Erreur lors de l\'inscription'));
    }
  }

  // ==================== CONNEXION ====================
  async login(credentials: LoginData): Promise<AuthResponse> {
    try {
      // Validation côté client
      if (!credentials.email || !credentials.password) {
        throw new Error('Email et mot de passe requis');
      }

      const response = await api.post('/auth/login', credentials);
      
      if (response.data.success && response.data.token) {
        this.setSession(response.data.token, response.data.user);
        console.log('✅ Utilisateur connecté:', response.data.user.email);
      }
      
      return response.data;
    } catch (error: any) {
      console.error('❌ Erreur login:', error);
      throw new Error(this.getErrorMessage(error, 'Erreur de connexion'));
    }
  }

  // ==================== MISE À JOUR DU PROFIL ====================
  async updateProfile(data: UpdateProfileData): Promise<User> {
    try {
      // Validation côté client
      this.validateProfileData(data);

      const response = await api.put('/users/profile', data);
      
      if (response.data.success) {
        // Mettre à jour l'utilisateur dans localStorage
        const updatedUser = this.mergeUserData(response.data.data);
        this.setUser(updatedUser);
        console.log('✅ Profil mis à jour:', updatedUser.email);
        return updatedUser;
      }
      
      throw new Error(response.data.message);
    } catch (error: any) {
      console.error('❌ Erreur updateProfile:', error);
      throw new Error(this.getErrorMessage(error, 'Erreur lors de la mise à jour du profil'));
    }
  }

  // ==================== CHANGEMENT DE MOT DE PASSE ====================
  async changePassword(data: ChangePasswordData): Promise<void> {
    try {
      // Validation côté client
      this.validatePasswordData(data);

      const response = await api.post('/users/change-password', data);

      if (!response.data.success) {
        throw new Error(response.data.message);
      }

      console.log('✅ Mot de passe changé avec succès');
    } catch (error: any) {
      console.error('❌ Erreur changePassword:', error);
      throw new Error(this.getErrorMessage(error, 'Erreur lors du changement de mot de passe'));
    }
  }

  // ==================== SUPPRESSION DE COMPTE ====================
  async deleteAccount(): Promise<void> {
    try {
      const userEmail = this.getCurrentUser()?.email;
      const response = await api.delete('/users/profile');
      
      if (response.data.success) {
        this.logout();
        console.log('✅ Compte supprimé:', userEmail);
      } else {
        throw new Error(response.data.message);
      }
    } catch (error: any) {
      console.error('❌ Erreur deleteAccount:', error);
      throw new Error(this.getErrorMessage(error, 'Erreur lors de la suppression du compte'));
    }
  }

  // ==================== DÉCONNEXION ====================
  logout(): void {
    const user = this.getCurrentUser();
    this.clearSession();
    if (user) {
      console.log('👋 Utilisateur déconnecté:', user.email);
    }
  }

  // ==================== GESTION DE SESSION ====================
  private setSession(token: string, user: User): void {
    try {
      localStorage.setItem(this.TOKEN_KEY, token);
      localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    } catch (error) {
      console.error('❌ Erreur lors de la sauvegarde de la session:', error);
    }
  }

  private setUser(user: User): void {
    try {
      localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    } catch (error) {
      console.error('❌ Erreur lors de la sauvegarde de l\'utilisateur:', error);
    }
  }

  private clearSession(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
  }

  private mergeUserData(newData: Partial<User>): User {
    const currentUser = this.getCurrentUser();
    if (!currentUser) {
      throw new Error('Aucun utilisateur connecté');
    }
    return { ...currentUser, ...newData };
  }

  // ==================== RÉCUPÉRATION DES DONNÉES ====================
  getCurrentUser(): User | null {
    try {
      const userStr = localStorage.getItem(this.USER_KEY);
      if (userStr) {
        const user = JSON.parse(userStr);
        // Vérifier que l'objet a la structure attendue
        if (this.isValidUser(user)) {
          return user;
        }
        console.warn('⚠️ Structure utilisateur invalide, nettoyage...');
        this.clearSession();
      }
    } catch (error) {
      console.error('❌ Erreur parsing user:', error);
      this.clearSession(); // Nettoyer en cas d'erreur
    }
    return null;
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  // ==================== VALIDATION ====================
  private isValidUser(user: any): user is User {
    return user && 
           typeof user === 'object' &&
           '_id' in user &&
           'email' in user &&
           'role' in user;
  }

  private validateRegisterData(data: RegisterData): void {
    if (!data.nom || data.nom.trim().length < 2) {
      throw new Error('Le nom doit contenir au moins 2 caractères');
    }
    if (!data.prenom || data.prenom.trim().length < 2) {
      throw new Error('Le prénom doit contenir au moins 2 caractères');
    }
    if (!data.email || !this.isValidEmail(data.email)) {
      throw new Error('Email invalide');
    }
    if (!data.password || data.password.length < 6) {
      throw new Error('Le mot de passe doit contenir au moins 6 caractères');
    }
    if (!data.telephone || !this.isValidPhone(data.telephone)) {
      throw new Error('Format de téléphone invalide. Utilisez: +21698654123 (code pays + 8 chiffres)');
    }
  }

  private validateProfileData(data: UpdateProfileData): void {
    if (data.nom && data.nom.trim().length < 2) {
      throw new Error('Le nom doit contenir au moins 2 caractères');
    }
    if (data.prenom && data.prenom.trim().length < 2) {
      throw new Error('Le prénom doit contenir au moins 2 caractères');
    }
    if (data.email && !this.isValidEmail(data.email)) {
      throw new Error('Email invalide');
    }
    if (data.telephone && !this.isValidPhone(data.telephone)) {
      throw new Error('Format de téléphone invalide. Utilisez: +21698654123 (code pays + 8 chiffres)');
    }
  }

  private validatePasswordData(data: ChangePasswordData): void {
    if (!data.currentPassword) {
      throw new Error('Mot de passe actuel requis');
    }
    if (!data.newPassword || data.newPassword.length < 6) {
      throw new Error('Le nouveau mot de passe doit contenir au moins 6 caractères');
    }
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    return emailRegex.test(email);
  }

  private isValidPhone(phone: string): boolean {
    const cleaned = phone.replace(/[\s-]/g, '');
    // Format international: +XXX suivi de 8 chiffres
    const phoneRegex = /^\+\d{1,4}\d{8}$/;
    return phoneRegex.test(cleaned);
  }

  // ==================== GESTION DES ERREURS ====================
  private getErrorMessage(error: any, defaultMessage: string): string {
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
    if (error.message) {
      return error.message;
    }
    return defaultMessage;
  }

  // ==================== VÉRIFICATIONS ====================
  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    // Vérifier si le token est expiré
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const exp = payload.exp * 1000; // Convertir en millisecondes
      
      if (Date.now() >= exp) {
        console.log('⚠️ Token expiré');
        this.clearSession();
        return false;
      }
      
      // Vérifier que l'utilisateur existe toujours
      const user = this.getCurrentUser();
      if (!user) {
        console.log('⚠️ Utilisateur non trouvé en localStorage');
        this.clearSession();
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('❌ Erreur vérification token:', error);
      this.clearSession();
      return false;
    }
  }

  // ==================== UTILITAIRES ====================
  getAuthHeaders(): Record<string, string> {
    const token = this.getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  getUserRole(): string | null {
    const user = this.getCurrentUser();
    return user?.role || null;
  }

  hasRole(role: string | string[]): boolean {
    const userRole = this.getUserRole();
    if (!userRole) return false;
    
    if (Array.isArray(role)) {
      return role.includes(userRole);
    }
    return userRole === role;
  }

  getFullName(): string {
    const user = this.getCurrentUser();
    if (!user) return '';
    return `${user.prenom} ${user.nom}`.trim();
  }

  getInitials(): string {
    const user = this.getCurrentUser();
    if (!user) return '';
    return `${user.prenom?.charAt(0) || ''}${user.nom?.charAt(0) || ''}`.toUpperCase();
  }

  // ==================== RAFRAÎCHISSEMENT ====================
  async refreshUserData(): Promise<User | null> {
    try {
      const token = this.getToken();
      if (!token) return null;

      const response = await api.get('/users/profile');
      
      if (response.data.success && response.data.data) {
        this.setUser(response.data.data);
        return response.data.data;
      }
      
      return this.getCurrentUser();
    } catch (error) {
      console.error('❌ Erreur refreshUserData:', error);
      return this.getCurrentUser();
    }
  }

  // ==================== STATISTIQUES ====================
  getSessionInfo(): { isAuthenticated: boolean; role: string | null; email: string | null } {
    const user = this.getCurrentUser();
    return {
      isAuthenticated: this.isAuthenticated(),
      role: user?.role || null,
      email: user?.email || null
    };
  }
}

export default new AuthService();