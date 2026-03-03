import React, { createContext, useState, useContext, useEffect, ReactNode, useRef } from 'react';
import authService from '../services/authService'; // CORRIGÉ : import par défaut
import  socketService  from '../services/socketService';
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
  isAdmin: boolean;
  isResponsable: boolean;
  isClient: boolean;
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
  const socketInitialized = useRef(false);

  // ==================== RÔLES UTILISATEURS ====================
  const ROLES = {
    ADMIN: 'admin',
    RESPONSABLE: 'responsable',
    CLIENT: 'client'
  } as const;

  // ==================== INITIALISATION ====================
  useEffect(() => {
    const initAuth = async () => {
      try {
        console.log('🔄 Initialisation de l\'authentification...');
        
        const token = localStorage.getItem('token');
        const userData = localStorage.getItem('user');
        
        if (token && userData) {
          const parsedUser = JSON.parse(userData);
          console.log('✅ Utilisateur trouvé dans localStorage:', parsedUser.email);
          setUser(parsedUser);
          
          if (!socketInitialized.current && token) {
            socketInitialized.current = true;
            
            setTimeout(() => {
              try {
                socketService.connect(token, parsedUser._id || parsedUser.id, parsedUser.role);
                console.log('✅ WebSocket connecté pour:', parsedUser.email);
              } catch (socketError) {
                console.error('❌ Erreur connexion WebSocket:', socketError);
              }
            }, 500);
          }
        } else {
          console.log('ℹ️ Aucun utilisateur connecté');
        }
      } catch (error) {
        console.error('❌ Erreur initialisation:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    return () => {
      console.log('🛑 Nettoyage de la connexion WebSocket');
      socketService.disconnect();
      socketInitialized.current = false;
    };
  }, []);

  // ==================== AUTHENTIFICATION ====================

  const login = async (email: string, password: string): Promise<void> => {
    try {
      setLoading(true);
      console.log(`📧 Tentative de connexion pour: ${email}`);
      
      const response = await authService.login({ email, password });
      
      if (response.success && response.user && response.token) {
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        
        setUser(response.user);
        console.log(`✅ Connexion réussie pour: ${email} (rôle: ${response.user.role})`);
        
        socketInitialized.current = true;
        
        try {
          socketService.connect(
            response.token, 
            response.user._id || response.user.id, 
            response.user.role
          );
          console.log('✅ WebSocket connecté après login');
        } catch (socketError) {
          console.error('❌ Erreur connexion WebSocket après login:', socketError);
        }
      } else {
        throw new Error(response.message || 'Réponse invalide du serveur');
      }
    } catch (error) {
      console.error('❌ Erreur login:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData: any): Promise<void> => {
    try {
      setLoading(true);
      console.log('📝 Tentative d\'inscription pour:', userData.email);
      
      const response = await authService.register(userData);
      
      if (!response.success) {
        throw new Error(response.message || "Erreur lors de l'inscription");
      }
      
      console.log(`✅ Inscription réussie pour: ${userData.email}`);
      
      if (response.token && response.user) {
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        setUser(response.user);
        
        socketInitialized.current = true;
        socketService.connect(response.token, response.user._id || response.user.id, response.user.role);
        console.log('✅ WebSocket connecté après inscription');
      }
    } catch (error) {
      console.error('❌ Erreur register:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = (): void => {
    try {
      console.log('🔓 Déconnexion de:', user?.email);
      
      socketService.disconnect();
      socketInitialized.current = false;
      console.log('✅ WebSocket déconnecté');
      
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
      
      console.log('✅ Déconnexion réussie');
    } catch (error) {
      console.error('❌ Erreur logout:', error);
      socketService.disconnect();
      socketInitialized.current = false;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
    }
  };

  // ==================== GESTION DU PROFIL ====================

  const updateProfile = async (data: UpdateProfileData): Promise<User> => {
    try {
      setLoading(true);
      console.log('📝 Mise à jour du profil pour:', user?.email);
      
      const updatedUser = await authService.updateProfile(data);
      
      if (updatedUser) {
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        console.log('✅ Profil mis à jour avec succès');
      }
      
      return updatedUser;
    } catch (error) {
      console.error('❌ Erreur updateProfile:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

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

  const deleteAccount = async (): Promise<void> => {
    try {
      setLoading(true);
      console.log('🗑️ Suppression du compte pour:', user?.email);
      
      await authService.deleteAccount();
      
      socketService.disconnect();
      socketInitialized.current = false;
      console.log('✅ WebSocket déconnecté');
      
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
      
      console.log('✅ Compte supprimé avec succès');
    } catch (error) {
      console.error('❌ Erreur deleteAccount:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = async (): Promise<void> => {
    try {
      console.log('🔄 Rafraîchissement des données utilisateur...');
      
      const refreshedUser = await authService.refreshUserData();
      
      if (refreshedUser) {
        setUser(refreshedUser);
        localStorage.setItem('user', JSON.stringify(refreshedUser));
        console.log('✅ Données utilisateur rafraîchies');
      }
    } catch (error) {
      console.error('❌ Erreur refreshUser:', error);
    }
  };

  // ==================== UTILITAIRES ====================

  const hasRole = (roles: string[]): boolean => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  const isAdmin = (): boolean => {
    return user?.role === ROLES.ADMIN;
  };

  const isResponsable = (): boolean => {
    return user?.role === ROLES.RESPONSABLE;
  };

  const isClient = (): boolean => {
    return user?.role === ROLES.CLIENT;
  };

  const isAuthenticated = !!user;

  const getUserFullName = (): string => {
    if (!user) return '';
    if (user.nom && user.prenom) {
      return `${user.prenom} ${user.nom}`;
    }
    return user.email || '';
  };

  const getUserInitials = (): string => {
    if (!user) return '';
    if (user.prenom && user.nom) {
      return `${user.prenom.charAt(0)}${user.nom.charAt(0)}`.toUpperCase();
    }
    return user.email?.charAt(0).toUpperCase() || '';
  };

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
    isAdmin: isAdmin(),
    isResponsable: isResponsable(),
    isClient: isClient(),
    getUserFullName,
    getUserInitials,
    ROLES
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;