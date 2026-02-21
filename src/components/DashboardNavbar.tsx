import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { 
  LayoutDashboard, 
  Users, 
  UserCircle, 
  LogOut, 
  Menu, 
  X,
  ChevronDown,
  Shield,
  Clock,
  FileText,
  Database,
  Settings,
  Brain,
  Newspaper,
  ShoppingCart,
  Sun,
  Moon
} from 'lucide-react';
import api from '../services/api';
import '../styles/DashboardNavbar.css';

interface DashboardNavbarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

const DashboardNavbar: React.FC<DashboardNavbarProps> = ({ sidebarOpen, setSidebarOpen }) => {
  const { user, logout, hasRole } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [showUserMenu, setShowUserMenu] = useState(false);
  
  // États pour les compteurs
  const [pendingApprovals, setPendingApprovals] = useState(0);
  const [newReports, setNewReports] = useState(0);
  const [pendingClientRequests, setPendingClientRequests] = useState(0);
  const [pendingAdminRequests, setPendingAdminRequests] = useState(0);

  // Charger les données selon le rôle
  useEffect(() => {
    if (hasRole(['admin'])) {
      fetchPendingApprovals();
      fetchPendingPurchaseRequests();
    }
    if (hasRole(['client'])) {
      fetchClientPendingRequests();
      fetchNewReports();
    }
  }, [hasRole]);

  const fetchPendingApprovals = async () => {
    try {
      const response = await api.get('/users/pending');
      setPendingApprovals(response.data.count || 0);
    } catch (error) {
      console.error('Erreur chargement approbations:', error);
    }
  };

  const fetchPendingPurchaseRequests = async () => {
    try {
      const response = await api.get('/purchases/requests/all', {
        params: { status: 'en_attente' }
      });
      setPendingAdminRequests(response.data.count || 0);
    } catch (error) {
      console.error('Erreur chargement demandes:', error);
    }
  };

  const fetchClientPendingRequests = async () => {
    try {
      const response = await api.get('/purchases/requests/my', {
        params: { status: 'en_attente' }
      });
      setPendingClientRequests(response.data.count || 0);
    } catch (error) {
      console.error('Erreur chargement demandes client:', error);
    }
  };

  const fetchNewReports = async () => {
    try {
      const response = await api.get('/analysis/public/lots', {
        params: { limit: 1, new: true }
      });
      // Logique pour déterminer les nouveaux rapports
      setNewReports(response.data.data?.newCount || 0);
    } catch (error) {
      console.error('Erreur chargement rapports:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getRoleLabel = (role: string) => {
    switch(role) {
      case 'admin': return 'Administrateur';
      case 'responsable': return 'Responsable Export';
      case 'client': return 'Client';
      default: return role;
    }
  };

  // Vérifier si un lien est actif
  const isActive = (path: string) => {
    return location.pathname === path;
  };

  return (
    <>
      {/* Navbar supérieure */}
      <nav className="dashboard-navbar">
        <div className="navbar-left">
          <button 
            className="menu-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle menu"
          >
            {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          <Link to="/dashboard" className="navbar-brand">
            EXPORTCHAIN
          </Link>
        </div>

        <div className="navbar-right">
          {/* Bouton de changement de thème */}
          <button 
            className="theme-toggle" 
            onClick={toggleTheme} 
            aria-label="Toggle theme"
            title={theme === 'light' ? 'Passer en mode clair' : 'Passer en mode sombre'}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          {/* Menu utilisateur */}
          <div className="user-menu-container">
            <button 
              className="user-menu-button"
              onClick={() => setShowUserMenu(!showUserMenu)}
              aria-label="User menu"
            >
              <div className="user-avatar">
                <UserCircle size={24} />
              </div>
              <div className="user-info">
                <span className="user-name">{user?.prenom} {user?.nom}</span>
                <span className="user-role">{getRoleLabel(user?.role || '')}</span>
              </div>
            </button>

            
          </div>
        </div>
      </nav>

      {/* Sidebar */}
      <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <nav className="sidebar-nav">
          {/* Tableau de bord - accessible à tous */}
          <Link 
            to="/dashboard" 
            className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}
          >
            <LayoutDashboard size={20} />
            <span>Tableau de bord</span>
          </Link>

          {/* Section Administration - uniquement pour les admins */}
          {hasRole(['admin']) && (
            <>
              <div className="nav-section">Administration</div>
              <Link 
                to="/dashboard/admin/approvals" 
                className={`nav-item ${isActive('/dashboard/admin/approvals') ? 'active' : ''}`}
              >
                <Shield size={20} />
                <span>Approbations</span>
                {pendingApprovals > 0 && (
                  <span className="nav-badge">{pendingApprovals}</span>
                )}
              </Link>
              <Link 
                to="/dashboard/admin/users" 
                className={`nav-item ${isActive('/dashboard/admin/users') ? 'active' : ''}`}
              >
                <Users size={20} />
                <span>Gestion utilisateurs</span>
              </Link>
              
              {/* Gestion CSV pour admin */}
              <Link 
                to="/dashboard/csv" 
                className={`nav-item ${isActive('/dashboard/csv') ? 'active' : ''}`}
              >
                <FileText size={20} />
                <span>Gestion CSV</span>
              </Link>

              {/* Demandes d'achat pour admin */}
              <Link 
                to="/dashboard/admin/purchases" 
                className={`nav-item ${isActive('/dashboard/admin/purchases') ? 'active' : ''}`}
              >
                <ShoppingCart size={20} />
                <span>Demandes d'achat</span>
                {pendingAdminRequests > 0 && (
                  <span className="nav-badge">{pendingAdminRequests}</span>
                )}
              </Link>
            </>
          )}

          {/* Section Responsable */}
          {hasRole(['responsable']) && (
            <>
              <div className="nav-section">Espace Responsable</div>
              
              {/* Gestion CSV - pour responsables */}
              <Link 
                to="/dashboard/csv" 
                className={`nav-item ${isActive('/dashboard/csv') ? 'active' : ''}`}
              >
                <FileText size={20} />
                <span>Gestion CSV</span>
              </Link>
              
              {/* Analyse des lots - pour responsables */}
              <Link 
                to="/dashboard/analysis" 
                className={`nav-item ${isActive('/dashboard/analysis') ? 'active' : ''}`}
              >
                <Brain size={20} />
                <span>Analyse des lots</span>
              </Link>
            </>
          )}

          {/* Section Client */}
          {hasRole(['client']) && (
            <>
              <div className="nav-section">Espace Client</div>
              
              {/* Rapports qualité - pour clients */}
              <Link 
                to="/dashboard/reports" 
                className={`nav-item ${isActive('/dashboard/reports') ? 'active' : ''}`}
              >
                <Newspaper size={20} />
                <span>Rapports qualité</span>
                {newReports > 0 && (
                  <span className="nav-badge">{newReports}</span>
                )}
              </Link>
              
              {/* Demandes d'achat - pour clients */}
              <Link 
                to="/dashboard/purchases" 
                className={`nav-item ${isActive('/dashboard/purchases') ? 'active' : ''}`}
              >
                <ShoppingCart size={20} />
                <span>Demandes d'achat</span>
                {pendingClientRequests > 0 && (
                  <span className="nav-badge">{pendingClientRequests}</span>
                )}
              </Link>
            </>
          )}

          {/* Section Compte - accessible à tous */}
          <div className="nav-section">Compte</div>
          <Link 
            to="/dashboard/profile" 
            className={`nav-item ${isActive('/dashboard/profile') ? 'active' : ''}`}
          >
            <UserCircle size={20} />
            <span>Profil</span>
          </Link>
        </nav>

        <div className="sidebar-footer">
          <button onClick={handleLogout} className="logout-button">
            <LogOut size={20} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default DashboardNavbar;