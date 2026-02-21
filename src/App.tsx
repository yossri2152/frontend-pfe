import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import PendingApproval from './pages/PendingApproval';
import DashboardLayout from './layouts/DashboardLayout';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import CSVManager from './pages/CSVManager';
import LotAnalysis from './pages/LotAnalysis';
import ClientReports from './pages/ClientReports';
import PurchaseRequest from './pages/PurchaseRequest'; // Nouvelle page pour les demandes d'achat client
import AdminPurchaseRequests from './pages/AdminPurchaseRequests'; // Nouvelle page pour l'admin
import AdminApproval from './pages/AdminApproval';
import UserManagement from './pages/UserManagement';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import './styles/App.css';
import './styles/themes.css';
import './translations/i18n';

const App: React.FC = () => {
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <div className="App">
            <Routes>
              {/* ==================== ROUTES PUBLIQUES ==================== */}
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/pending-approval" element={<PendingApproval />} />

              {/* ==================== ROUTES DASHBOARD PROTÉGÉES ==================== */}
              <Route 
                path="/dashboard" 
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                {/* Page d'accueil du dashboard */}
                <Route index element={<Dashboard />} />
                
                {/* Profil utilisateur (accessible à tous) */}
                <Route path="profile" element={<Profile />} />
                
                {/* ===== ROUTES CSV (responsable et admin) ===== */}
                <Route 
                  path="csv" 
                  element={
                    <ProtectedRoute requiredRoles={['responsable', 'admin']}>
                      <CSVManager />
                    </ProtectedRoute>
                  } 
                />
                
                {/* ===== ROUTES ANALYSE DES LOTS (responsable et admin) ===== */}
                <Route 
                  path="analysis" 
                  element={
                    <ProtectedRoute requiredRoles={['responsable', 'admin']}>
                      <LotAnalysis />
                    </ProtectedRoute>
                  } 
                />
                
                {/* ===== ROUTES RAPPORTS QUALITÉ (clients) ===== */}
                <Route 
                  path="reports" 
                  element={
                    <ProtectedRoute requiredRoles={['client']}>
                      <ClientReports />
                    </ProtectedRoute>
                  } 
                />
                
                {/* ===== ROUTES DEMANDES D'ACHAT (client) ===== */}
                <Route 
                  path="purchases" 
                  element={
                    <ProtectedRoute requiredRoles={['client']}>
                      <PurchaseRequest />
                    </ProtectedRoute>
                  } 
                />
                
                {/* ===== ROUTES ADMIN UNIQUEMENT ===== */}
                <Route 
                  path="admin/approvals" 
                  element={
                    <ProtectedRoute requiredRoles={['admin']}>
                      <AdminApproval />
                    </ProtectedRoute>
                  } 
                />
                
                <Route 
                  path="admin/users" 
                  element={
                    <ProtectedRoute requiredRoles={['admin']}>
                      <UserManagement />
                    </ProtectedRoute>
                  } 
                />

                {/* ===== ROUTES DEMANDES D'ACHAT (admin) ===== */}
                <Route 
                  path="admin/purchases" 
                  element={
                    <ProtectedRoute requiredRoles={['admin']}>
                      <AdminPurchaseRequests />
                    </ProtectedRoute>
                  } 
                />

                {/* ===== ROUTES RESPONSABLE/CLIENT ===== */}
                <Route 
                  path="vue" 
                  element={
                    <ProtectedRoute requiredRoles={['responsable', 'client']}>
                      <div className="construction-page">
                        <h2>Page en construction</h2>
                        <p>Cette fonctionnalité sera bientôt disponible</p>
                      </div>
                    </ProtectedRoute>
                  } 
                />

                {/* ===== ROUTES ADMIN SUPPLÉMENTAIRES ===== */}
                <Route 
                  path="admin/settings" 
                  element={
                    <ProtectedRoute requiredRoles={['admin']}>
                      <div className="construction-page">
                        <h2>Paramètres</h2>
                        <p>Page en construction</p>
                      </div>
                    </ProtectedRoute>
                  } 
                />
              </Route>

              {/* ==================== REDIRECTIONS POUR COMPATIBILITÉ ==================== */}
              <Route 
                path="/profile" 
                element={
                  <ProtectedRoute>
                    <Navigate to="/dashboard/profile" replace />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/admin" 
                element={
                  <ProtectedRoute requiredRoles={['admin']}>
                    <Navigate to="/dashboard" replace />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/admin/approvals" 
                element={
                  <ProtectedRoute requiredRoles={['admin']}>
                    <Navigate to="/dashboard/admin/approvals" replace />
                  </ProtectedRoute>
                } 
              />

              {/* ==================== REDIRECTION 404 ==================== */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;