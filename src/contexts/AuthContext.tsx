import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import authService from '../services/authService';
import socketService from '../services/socketService';
import { User, UpdateProfileData, ChangePasswordData } from '../types/auth.types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: any) => Promise<void>;
  logout: () => void;
  updateProfile: (data: UpdateProfileData) => Promise<User>;
  changePassword: (data: ChangePasswordData) => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshUser: () => Promise<void>;
  isAuthenticated: boolean;
  hasRole: (roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // ==================== INITIALISATION ====================
  useEffect(() => {
    const initAuth = async () => {
      try {
        console.log('🔄 Initialisation de l\'authentification...');
        const currentUser = authService.getCurrentUser();
        const token = authService.getToken();
        
        if (currentUser && token) {
          console.log('✅ Utilisateur trouvé dans localStorage:', currentUser.email);
          setUser(currentUser);
          
          // Connecter WebSocket
          try {
            socketService.connect(token, currentUser._id, currentUser.role);
            console.log('✅ WebSocket connecté pour:', currentUser.email);
          } catch (socketError) {
            console.error('❌ Erreur connexion WebSocket:', socketError);
          }
        } else {
          console.log('ℹ️ Aucun utilisateur connecté');
        }
      } catch (error) {
        console.error('❌ Erreur initialisation:', error);
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    // Nettoyage à la déconnexion
    return () => {
      console.log('🛑 Nettoyage de la connexion WebSocket');
      socketService.disconnect();
    };
  }, []);

  // ==================== AUTHENTIFICATION ====================

  /**
   * Connecter un utilisateur
   */
  const login = async (email: string, password: string): Promise<void> => {
    try {
      setLoading(true);
      console.log(`📧 Tentative de connexion pour: ${email}`);
      
      const response = await authService.login({ email, password });
      
      if (response.success && response.user && response.token) {
        setUser(response.user);
        console.log(`✅ Connexion réussie pour: ${email}`);
        
        // Connecter WebSocket après login
        try {
          socketService.connect(response.token, response.user._id, response.user.role);
          console.log('✅ WebSocket connecté après login');
        } catch (socketError) {
          console.error('❌ Erreur connexion WebSocket après login:', socketError);
        }
      } else {
        throw new Error('Réponse invalide du serveur');
      }
    } catch (error) {
      console.error('❌ Erreur login:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Inscrire un nouvel utilisateur
   */
  const register = async (userData: any): Promise<void> => {
    try {
      setLoading(true);
      console.log('📝 Tentative d\'inscription pour:', userData.email);
      
      const response = await authService.register(userData);
      
      if (!response.success) {
        throw new Error(response.message || "Erreur lors de l'inscription");
      }
      
      console.log(`✅ Inscription réussie pour: ${userData.email}`);
    } catch (error) {
      console.error('❌ Erreur register:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Déconnecter l'utilisateur
   */
  const logout = (): void => {
    try {
      console.log('🔓 Déconnexion de:', user?.email);
      
      // Déconnecter WebSocket d'abord
      socketService.disconnect();
      console.log('✅ WebSocket déconnecté');
      
      // Puis déconnecter l'utilisateur
      authService.logout();
      setUser(null);
      
      console.log('✅ Déconnexion réussie');
    } catch (error) {
      console.error('❌ Erreur logout:', error);
      // Même en cas d'erreur, on nettoie le state
      socketService.disconnect();
      authService.logout();
      setUser(null);
    }
  };

  // ==================== GESTION DU PROFIL ====================

  /**
   * Mettre à jour le profil de l'utilisateur
   */
  const updateProfile = async (data: UpdateProfileData): Promise<User> => {
    try {
      setLoading(true);
      console.log('📝 Mise à jour du profil pour:', user?.email);
      
      const updatedUser = await authService.updateProfile(data);
      
      if (updatedUser) {
        setUser(updatedUser);
        console.log('✅ Profil mis à jour avec succès');
        
        // Mettre à jour les infos dans localStorage
        const currentUser = authService.getCurrentUser();
        if (currentUser) {
          localStorage.setItem('user', JSON.stringify(updatedUser));
        }
      }
      
      return updatedUser;
    } catch (error) {
      console.error('❌ Erreur updateProfile:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Changer le mot de passe
   */
  const changePassword = async (data: ChangePasswordData): Promise<void> => {
    try {
      setLoading(true);
      console.log('🔐 Changement de mot de passe pour:', user?.email);
      
      await authService.changePassword(data);
      
      console.log('✅ Mot de passe changé avec succès');
    } catch (error) {
      console.error('❌ Erreur changePassword:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Supprimer le compte utilisateur
   */
  const deleteAccount = async (): Promise<void> => {
    try {
      setLoading(true);
      console.log('🗑️ Suppression du compte pour:', user?.email);
      
      await authService.deleteAccount();
      
      // Déconnecter WebSocket
      socketService.disconnect();
      console.log('✅ WebSocket déconnecté');
      
      setUser(null);
      console.log('✅ Compte supprimé avec succès');
    } catch (error) {
      console.error('❌ Erreur deleteAccount:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Rafraîchir les données utilisateur
   */
  const refreshUser = async (): Promise<void> => {
    try {
      console.log('🔄 Rafraîchissement des données utilisateur...');
      const currentUser = authService.getCurrentUser();
      
      if (currentUser) {
        setUser(currentUser);
        console.log('✅ Données utilisateur rafraîchies');
      }
    } catch (error) {
      console.error('❌ Erreur refreshUser:', error);
    }
  };

  // ==================== UTILITAIRES ====================

  /**
   * Vérifier si l'utilisateur a un rôle spécifique
   */
  const hasRole = (roles: string[]): boolean => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  /**
   * Vérifier si l'utilisateur est authentifié
   */
  const isAuthenticated = !!user;

  // Valeur du contexte
  const value = {
    user,
    loading,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    deleteAccount,
    refreshUser,
    isAuthenticated,
    hasRole,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};