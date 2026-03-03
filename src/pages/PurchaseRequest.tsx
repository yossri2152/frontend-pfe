// pages/PurchaseRequest.tsx

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  ShoppingCart, 
  Send, 
  Edit2, 
  Trash2, 
  X,
  CheckCircle,
  AlertCircle,
  Clock,
  Globe,
  MapPin,
  Euro,
  Dices,
  Loader,
  FileText,
  Scale,
  Info
} from 'lucide-react';
import api from '../services/api';
import '../styles/PurchaseRequest.css';

interface PriceRange {
  min: number;
  max: number;
  currency: string;
}

interface LotInfo {
  lotId: string;
  lotNumber: string;
  productType: string;
  category: string;
  originRegion: string;
  quality: string;
  decision: string;
  weight: number;
  availableWeight: number;
  originalWeight: number;
  soldWeight: number;
  priceRanges: {
    national: PriceRange;
    international: PriceRange;
  };
}

interface PurchaseRequest {
  _id: string;
  productType: string;
  quantity: number;
  tradeType: 'national' | 'international';
  proposedPrice: number;
  totalPrice: number;
  currency: string;
  status: 'en_attente' | 'approuve' | 'refuse';
  createdAt: string;
  adminComment?: string;
  lotId?: string;
  lotNumber?: string;
  lotSnapshot?: {
    weight: number;
    availableWeight: number;
    originRegion: string;
    quality: string;
    decision: string;
  };
}

// Liste des produits avec leurs labels et valeurs (cohérents)
const PRODUCTS = [
  { value: 'tomates', label: '🍅 Tomates' },
  { value: 'agrumes', label: '🍊 Agrumes' },
  { value: 'fraises', label: '🍓 Fraises' },
  { value: 'dattes', label: '🌴 Dattes' }
];

// Mapping pour normaliser les types de produits
const NORMALIZE_PRODUCT_TYPE = (type: string): string => {
  const t = type.toLowerCase().trim();
  if (t.includes('tomate')) return 'tomates';
  if (t.includes('fraise')) return 'fraises';
  if (t.includes('agrume')) return 'agrumes';
  if (t.includes('datte')) return 'dattes';
  return t;
};

// Mapping pour le formulaire (singulier)
const TO_SINGULAR = (type: string): string => {
  if (type.endsWith('s')) return type.slice(0, -1);
  return type;
};

// Mapping des prix par défaut
const DEFAULT_PRICE_RANGES: Record<string, Record<string, PriceRange>> = {
  tomates: {
    national: { min: 1.5, max: 4, currency: 'DT' },
    international: { min: 2, max: 5, currency: '€' }
  },
  agrumes: {
    national: { min: 2, max: 5, currency: 'DT' },
    international: { min: 3, max: 6, currency: '€' }
  },
  fraises: {
    national: { min: 3, max: 7, currency: 'DT' },
    international: { min: 4, max: 8, currency: '€' }
  },
  dattes: {
    national: { min: 8, max: 18, currency: 'DT' },
    international: { min: 10, max: 22, currency: '€' }
  }
};

const PurchaseRequest: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingLotInfo, setLoadingLotInfo] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<PriceRange>({ min: 0, max: 0, currency: 'DT' });
  const [selectedLotInfo, setSelectedLotInfo] = useState<LotInfo | null>(null);
  const [stats, setStats] = useState({
    total: 0,
    en_attente: 0,
    approuve: 0,
    refuse: 0
  });

  const [formData, setFormData] = useState({
    productType: 'dattes',
    quantity: '',
    tradeType: 'national' as 'national' | 'international',
    proposedPrice: '',
    lotId: '',
    lotNumber: ''
  });

  // ==================== FONCTIONS UTILITAIRES ====================

  const extractId = (id: any): string => {
    if (!id) return '';
    if (typeof id === 'string') return id;
    if (typeof id === 'object') {
      return id._id || id.toString() || '';
    }
    return String(id);
  };

  // ==================== CHARGEMENT DES DONNÉES ====================

  useEffect(() => {
    loadRequests();
  }, []);

  // Vérifier si on a reçu un lot présélectionné depuis la navigation
  useEffect(() => {
    if (location.state?.lotId) {
      const lotId = location.state.lotId;
      const lotName = location.state.lotName;
      
      console.log('🔍 Lot reçu du rapport:', { lotId, lotName });
      
      const lotIdString = extractId(lotId);
      
      setFormData(prev => ({
        ...prev,
        lotId: lotIdString,
        lotNumber: lotName || ''
      }));
      
      if (lotIdString) {
        loadLotInfo(lotIdString);
      }
      setShowForm(true);
    }
  }, [location.state]);

  // Charger la fourchette de prix - VERSION CORRIGÉE
  useEffect(() => {
    if (formData.tradeType) {
      console.log('📊 Chargement des prix pour tradeType:', formData.tradeType);
      
      // Si on a des infos de lot, utiliser les prix du lot
      if (selectedLotInfo) {
        const productTypeFromLot = NORMALIZE_PRODUCT_TYPE(selectedLotInfo.productType);
        console.log('📊 Type produit pour prix (du lot):', productTypeFromLot);
        
        const lotPriceRange = selectedLotInfo.priceRanges[formData.tradeType];
        if (lotPriceRange) {
          setPriceRange(lotPriceRange);
          
          if (!formData.proposedPrice) {
            const avgPrice = (lotPriceRange.min + lotPriceRange.max) / 2;
            setFormData(prev => ({
              ...prev,
              proposedPrice: avgPrice.toFixed(2)
            }));
          }
          return;
        }
      }
      
      // Si pas de lot, utiliser les données locales
      const localRange = DEFAULT_PRICE_RANGES[formData.productType]?.[formData.tradeType];
      if (localRange) {
        setPriceRange(localRange);
        
        if (!formData.proposedPrice) {
          const avgPrice = (localRange.min + localRange.max) / 2;
          setFormData(prev => ({
            ...prev,
            proposedPrice: avgPrice.toFixed(2)
          }));
        }
      }
      
      fetchPriceRange();
    }
  }, [formData.tradeType, selectedLotInfo]); // NE PAS inclure formData.productType

  // Calculer le total quand quantité ou prix change
  useEffect(() => {
    if (formData.quantity && formData.proposedPrice) {
      calculateTotal();
    }
  }, [formData.quantity, formData.proposedPrice]);

  // Vérifier la validité de la quantité par rapport au poids disponible
  useEffect(() => {
    if (selectedLotInfo && formData.quantity) {
      const qty = parseFloat(formData.quantity);
      if (qty > selectedLotInfo.availableWeight) {
        setError(`Quantité maximale disponible: ${selectedLotInfo.availableWeight} kg`);
      } else {
        setError('');
      }
    }
  }, [formData.quantity, selectedLotInfo]);

  // ==================== FONCTIONS API ====================

  const loadRequests = async () => {
    try {
      setLoading(true);
      const response = await api.get('/purchases/requests/my');
      console.log('📥 Réponse API requests:', response.data);
      
      let requestsData = [];
      let statsData = { total: 0, en_attente: 0, approuve: 0, refuse: 0 };
      
      if (response.data && response.data.success && response.data.data) {
        if (response.data.data.requests && Array.isArray(response.data.data.requests)) {
          requestsData = response.data.data.requests;
          if (response.data.data.stats) {
            statsData = response.data.data.stats;
          }
        } else if (Array.isArray(response.data.data)) {
          requestsData = response.data.data;
        }
      } else if (response.data && Array.isArray(response.data.requests)) {
        requestsData = response.data.requests;
      } else if (Array.isArray(response.data)) {
        requestsData = response.data;
      }
      
      setRequests(requestsData);
      setStats(statsData);
      
    } catch (err: any) {
      console.error('❌ Erreur chargement demandes:', err);
      setError(err.response?.data?.message || err.message || 'Erreur lors du chargement');
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  // VERSION CORRIGÉE DE loadLotInfo
  const loadLotInfo = async (lotId: any) => {
    try {
      setLoadingLotInfo(true);
      
      const lotIdString = extractId(lotId);
      
      if (!lotIdString) {
        console.error('❌ lotId invalide:', lotId);
        setError('Identifiant de lot invalide');
        return;
      }
      
      console.log('🔍 Chargement lot avec ID:', lotIdString);
      const response = await api.get(`/purchases/lot/${lotIdString}`);
      
      if (response.data.success) {
        const lotData = response.data.data;
        setSelectedLotInfo(lotData);
        
        // Normaliser le type de produit
        const normalizedProductType = NORMALIZE_PRODUCT_TYPE(lotData.productType);
        const formProductType = TO_SINGULAR(normalizedProductType);
        
        console.log('📦 Type produit original:', lotData.productType);
        console.log('📦 Type produit normalisé:', normalizedProductType);
        console.log('📦 Type produit formulaire:', formProductType);
        
        const matchedProduct = PRODUCTS.find(p => p.value === normalizedProductType);
        
        setFormData(prev => ({
          ...prev,
          productType: matchedProduct?.value || 'tomates',
          lotId: lotData.lotId,
          lotNumber: lotData.lotNumber
        }));
        
        // Forcer la mise à jour des prix avec le type du lot
        if (lotData.priceRanges) {
          const currentTradeType = formData.tradeType || 'national';
          const lotPriceRange = lotData.priceRanges[currentTradeType];
          if (lotPriceRange) {
            setPriceRange(lotPriceRange);
            
            const avgPrice = (lotPriceRange.min + lotPriceRange.max) / 2;
            setFormData(prev => ({
              ...prev,
              proposedPrice: avgPrice.toFixed(2)
            }));
          }
        }
        
        setSuccess(`Lot disponible: ${lotData.availableWeight} kg sur ${lotData.originalWeight} kg`);
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err: any) {
      console.error('❌ Erreur chargement lot:', err);
      setError(err.response?.data?.message || err.message || 'Erreur chargement du lot');
    } finally {
      setLoadingLotInfo(false);
    }
  };

  const fetchPriceRange = async () => {
    try {
      const response = await api.get('/purchases/price-range', {
        params: {
          productType: formData.productType,
          tradeType: formData.tradeType
        }
      });
      
      if (response.data.success) {
        setPriceRange(response.data.data);
      }
    } catch (err: any) {
      console.error('Erreur prix:', err);
    }
  };

  // ==================== FONCTIONS DE VALIDATION ====================

  const calculateTotal = () => {
    const qty = parseFloat(formData.quantity) || 0;
    const price = parseFloat(formData.proposedPrice) || 0;
    return (qty * price).toFixed(2);
  };

  const validatePrice = () => {
    const price = parseFloat(formData.proposedPrice);
    if (price < priceRange.min || price > priceRange.max) {
      setError(`Le prix doit être entre ${priceRange.min} et ${priceRange.max} ${priceRange.currency}`);
      return false;
    }
    return true;
  };

  const validateQuantity = () => {
    const qty = parseFloat(formData.quantity);
    if (qty <= 0) {
      setError('La quantité doit être supérieure à 0');
      return false;
    }
    
    if (selectedLotInfo && qty > selectedLotInfo.availableWeight) {
      setError(`Quantité maximale disponible: ${selectedLotInfo.availableWeight} kg`);
      return false;
    }
    return true;
  };

  // ==================== ACTIONS SUR LES DEMANDES ====================

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!validatePrice()) return;
    if (!validateQuantity()) return;

    try {
      setLoading(true);
      
      const data = {
        productType: formData.productType,
        quantity: parseFloat(formData.quantity),
        tradeType: formData.tradeType,
        proposedPrice: parseFloat(formData.proposedPrice),
        lotId: extractId(formData.lotId) || undefined,
        lotNumber: formData.lotNumber || undefined
      };

      console.log('📤 Envoi demande:', data);

      if (editingId) {
        await api.put(`/purchases/requests/${editingId}`, data);
        setSuccess('Demande modifiée avec succès');
      } else {
        await api.post('/purchases/requests', data);
        setSuccess('Demande créée avec succès');
      }

      setShowForm(false);
      setEditingId(null);
      setSelectedLotInfo(null);
      resetForm();
      loadRequests();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      console.error('❌ Erreur:', err);
      setError(err.response?.data?.message || err.message || 'Erreur lors de la création');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (request: PurchaseRequest) => {
    setFormData({
      productType: request.productType,
      quantity: request.quantity.toString(),
      tradeType: request.tradeType,
      proposedPrice: request.proposedPrice.toString(),
      lotId: extractId(request.lotId),
      lotNumber: request.lotNumber || ''
    });
    
    setEditingId(request._id);
    setShowForm(true);
    
    if (request.lotId) {
      loadLotInfo(request.lotId);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Supprimer cette demande ?')) return;

    try {
      await api.delete(`/purchases/requests/${id}`);
      setSuccess('Demande supprimée');
      loadRequests();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const resetForm = () => {
    setFormData({
      productType: 'dattes',
      quantity: '',
      tradeType: 'national',
      proposedPrice: '',
      lotId: '',
      lotNumber: ''
    });
  };

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'en_attente':
        return <span className="status-badge pending"><Clock size={14} /> En attente</span>;
      case 'approuve':
        return <span className="status-badge approved"><CheckCircle size={14} /> Approuvé</span>;
      case 'refuse':
        return <span className="status-badge rejected"><AlertCircle size={14} /> Refusé</span>;
      default:
        return null;
    }
  };

  const total = calculateTotal();
  const maxQuantity = selectedLotInfo?.availableWeight || 999999;

  // ==================== RENDU ====================

  return (
    <div className="purchase-requests">
      <div className="requests-header">
        <h1>
          <ShoppingCart size={28} />
          Demandes d'achat
        </h1>
        <button 
          className="new-request-btn"
          onClick={() => {
            resetForm();
            setEditingId(null);
            setSelectedLotInfo(null);
            setShowForm(!showForm);
          }}
        >
          {showForm ? 'Annuler' : 'Nouvelle demande'}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {stats.total > 0 && !showForm && (
        <div className="stats-summary">
          <div className="stat-item">
            <span>Total:</span>
            <strong>{stats.total}</strong>
          </div>
          <div className="stat-item pending">
            <span>En attente:</span>
            <strong>{stats.en_attente}</strong>
          </div>
          <div className="stat-item approved">
            <span>Approuvées:</span>
            <strong>{stats.approuve}</strong>
          </div>
          <div className="stat-item rejected">
            <span>Refusées:</span>
            <strong>{stats.refuse}</strong>
          </div>
        </div>
      )}

      {showForm && (
        <div className="request-form">
          <h2>{editingId ? 'Modifier la demande' : 'Nouvelle demande d\'achat'}</h2>
          
          {loadingLotInfo && (
            <div className="loading-lot">
              <Loader size={20} className="spin" />
              <span>Chargement des informations du lot...</span>
            </div>
          )}
          
          {selectedLotInfo && (
            <div className="lot-info-banner">
              <FileText size={16} />
              <div className="lot-info-content">
                <span>Demande basée sur le rapport qualité du lot <strong>{selectedLotInfo.lotNumber}</strong></span>
                <div className="lot-stock-info">
                  <Scale size={14} />
                  <span>
                    Poids disponible: <strong>{selectedLotInfo.availableWeight} kg</strong> 
                    (sur {selectedLotInfo.originalWeight} kg)
                  </span>
                  <span className="stock-badge">
                    {((selectedLotInfo.availableWeight / selectedLotInfo.originalWeight) * 100).toFixed(0)}% restant
                  </span>
                </div>
              </div>
            </div>
          )}
          
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Produit</label>
              <select
                value={formData.productType}
                onChange={(e) => setFormData({...formData, productType: e.target.value})}
                required
                disabled={!!selectedLotInfo}
              >
                {PRODUCTS.map(p => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
              {selectedLotInfo && (
                <small className="field-note">Produit défini par le rapport qualité</small>
              )}
            </div>

            <div className="form-group">
              <label>Quantité (kg) {selectedLotInfo && <span className="max-hint">Max: {selectedLotInfo.availableWeight} kg</span>}</label>
              <input
                type="number"
                min="1"
                max={maxQuantity}
                step="0.1"
                value={formData.quantity}
                onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                required
                placeholder="Ex: 100"
                className={selectedLotInfo && parseFloat(formData.quantity) > selectedLotInfo.availableWeight ? 'invalid' : ''}
              />
              {selectedLotInfo && parseFloat(formData.quantity) > selectedLotInfo.availableWeight && (
                <small className="error-text">Dépasse la quantité disponible</small>
              )}
            </div>

            <div className="form-group">
              <label>Type de transaction</label>
              <div className="trade-type-selector">
                <button
                  type="button"
                  className={`trade-btn ${formData.tradeType === 'national' ? 'active' : ''}`}
                  onClick={() => setFormData({...formData, tradeType: 'national'})}
                >
                  <MapPin size={18} />
                  National (DT)
                </button>
                <button
                  type="button"
                  className={`trade-btn ${formData.tradeType === 'international' ? 'active' : ''}`}
                  onClick={() => setFormData({...formData, tradeType: 'international'})}
                >
                  <Globe size={18} />
                  International (€)
                </button>
              </div>
            </div>

            <div className="price-range-info">
              <Info size={16} />
              <span>Prix autorisé :</span>
              <strong>{priceRange.min} - {priceRange.max} {priceRange.currency}/kg</strong>
            </div>

            <div className="form-group">
              <label>Prix proposé ({priceRange.currency}/kg)</label>
              <input
                type="number"
                min={priceRange.min}
                max={priceRange.max}
                step="0.01"
                value={formData.proposedPrice}
                onChange={(e) => setFormData({...formData, proposedPrice: e.target.value})}
                required
              />
            </div>

            <div className="total-price">
              <span>Prix total:</span>
              <strong>{total} {priceRange.currency}</strong>
            </div>

            <div className="form-actions">
              <button type="button" className="cancel-btn" onClick={() => setShowForm(false)}>
                Annuler
              </button>
              <button 
                type="submit" 
                className="submit-btn" 
                disabled={loading || (selectedLotInfo && parseFloat(formData.quantity) > selectedLotInfo.availableWeight)}
              >
                <Send size={18} />
                {editingId ? 'Modifier' : 'Envoyer la demande'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="requests-list">
        <h2>Mes demandes</h2>
        
        {loading && <div className="loading-spinner"><Loader size={40} className="spin" /></div>}

        {requests && Array.isArray(requests) && requests.length === 0 && !loading ? (
          <div className="no-requests">
            <ShoppingCart size={48} />
            <p>Aucune demande d'achat</p>
          </div>
        ) : requests && Array.isArray(requests) ? (
          <div className="requests-grid">
            {requests.map(request => (
              <div key={request._id} className={`request-card ${request.status}`}>
                <div className="request-header">
                  <h3>{PRODUCTS.find(p => p.value === request.productType)?.label || request.productType}</h3>
                  {getStatusBadge(request.status)}
                </div>

                <div className="request-details">
                  {request.lotNumber && (
                    <div className="detail-item">
                      <span>Lot:</span>
                      <strong>{request.lotNumber}</strong>
                    </div>
                  )}
                  <div className="detail-item">
                    <span>Quantité:</span>
                    <strong>{request.quantity} kg</strong>
                  </div>
                  <div className="detail-item">
                    <span>Type:</span>
                    <strong className={request.tradeType}>
                      {request.tradeType === 'national' ? '🇹🇳 National' : '🌍 International'}
                    </strong>
                  </div>
                  <div className="detail-item">
                    <span>Prix unitaire:</span>
                    <strong>{request.proposedPrice} {request.currency}/kg</strong>
                  </div>
                  <div className="detail-item total">
                    <span>Total:</span>
                    <strong>{request.totalPrice} {request.currency}</strong>
                  </div>
                  <div className="detail-item date">
                    <span>Date:</span>
                    <small>{new Date(request.createdAt).toLocaleDateString()}</small>
                  </div>
                </div>

                {request.lotSnapshot && (
                  <div className="lot-snapshot">
                    <small>
                      📦 Lot: {request.lotSnapshot.originRegion} - {request.lotSnapshot.quality}
                    </small>
                  </div>
                )}

                {request.adminComment && (
                  <div className="admin-comment">
                    <strong>Commentaire admin:</strong>
                    <p>{request.adminComment}</p>
                  </div>
                )}

                {request.status === 'en_attente' && (
                  <div className="request-actions">
                    <button 
                      className="edit-btn"
                      onClick={() => handleEdit(request)}
                      title="Modifier"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      className="delete-btn"
                      onClick={() => handleDelete(request._id)}
                      title="Supprimer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default PurchaseRequest;