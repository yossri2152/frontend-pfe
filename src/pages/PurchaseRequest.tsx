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
  FileText
} from 'lucide-react';
import api from '../services/api';
import '../styles/PurchaseRequest.css';

interface PriceRange {
  min: number;
  max: number;
  currency: string;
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
}

// Liste des produits avec leurs labels et valeurs (cohérents)
const PRODUCTS = [
  { value: 'tomates', label: '🍅 Tomates' },
  { value: 'agrumes', label: '🍊 Agrumes' },
  { value: 'fraises', label: '🍓 Fraises' },
  { value: 'dattes', label: '🌴 Dattes' }
];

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
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<PriceRange>({ min: 0, max: 0, currency: 'DT' });
  const [selectedLotInfo, setSelectedLotInfo] = useState<{lotId: string, lotName: string} | null>(null);

  const [formData, setFormData] = useState({
    productType: 'dattes',
    quantity: '',
    tradeType: 'national' as 'national' | 'international',
    proposedPrice: '',
    lotId: '',
    lotNumber: ''
  });

  // Charger les demandes au chargement
  useEffect(() => {
    loadRequests();
  }, []);

  // Vérifier si on a reçu un produit présélectionné depuis la navigation
  useEffect(() => {
    if (location.state?.preselectedProduct) {
      const product = location.state.preselectedProduct;
      const lotId = location.state.lotId;
      const lotName = location.state.lotName;
      const fromReport = location.state.fromReport;
      
      console.log('🔍 Produit reçu du rapport:', product);
      console.log('🔍 Lot:', lotName);
      
      // Vérifier que le produit est dans la liste
      const isValidProduct = PRODUCTS.some(p => p.value === product);
      
      if (!isValidProduct) {
        console.warn('⚠️ Produit invalide reçu, utilisation de dattes par défaut');
      }
      
      setFormData(prev => ({
        ...prev,
        productType: isValidProduct ? product : 'dattes',
        lotId: lotId || '',
        lotNumber: lotName || ''
      }));
      
      if (lotId || lotName) {
        setSelectedLotInfo({
          lotId: lotId || '',
          lotName: lotName || ''
        });
      }
      
      setShowForm(true);
    }
  }, [location.state]);

  // Charger la fourchette de prix quand le produit ou le type change
  useEffect(() => {
    if (formData.productType && formData.tradeType) {
      console.log('📊 Chargement des prix pour:', formData.productType, formData.tradeType);
      fetchPriceRange();
    }
  }, [formData.productType, formData.tradeType]);

  // Calculer le total quand quantité ou prix change
  useEffect(() => {
    if (formData.quantity && formData.proposedPrice) {
      calculateTotal();
    }
  }, [formData.quantity, formData.proposedPrice]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const response = await api.get('/purchases/requests/my');
      setRequests(response.data.data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPriceRange = async () => {
    try {
      // Utiliser d'abord les données locales
      const localRange = DEFAULT_PRICE_RANGES[formData.productType]?.[formData.tradeType];
      if (localRange) {
        setPriceRange(localRange);
        
        // Suggérer un prix moyen
        const avgPrice = (localRange.min + localRange.max) / 2;
        setFormData(prev => ({
          ...prev,
          proposedPrice: avgPrice.toFixed(2)
        }));
      }
      
      // Appeler l'API pour confirmation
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!validatePrice()) return;

    try {
      setLoading(true);
      
      const data = {
        productType: formData.productType,
        quantity: parseFloat(formData.quantity),
        tradeType: formData.tradeType,
        proposedPrice: parseFloat(formData.proposedPrice),
        lotId: formData.lotId || undefined,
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
      setError(err.message);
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
      lotId: request.lotId || '',
      lotNumber: request.lotNumber || ''
    });
    setEditingId(request._id);
    setShowForm(true);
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

      {showForm && (
        <div className="request-form">
          <h2>{editingId ? 'Modifier la demande' : 'Nouvelle demande d\'achat'}</h2>
          
          {selectedLotInfo && (
            <div className="lot-info-banner">
              <FileText size={16} />
              <span>Demande basée sur le rapport qualité du lot <strong>{selectedLotInfo.lotName}</strong></span>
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
              <label>Quantité (kg)</label>
              <input
                type="number"
                min="1"
                step="0.1"
                value={formData.quantity}
                onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                required
                placeholder="Ex: 100"
              />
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
              <button type="submit" className="submit-btn" disabled={loading}>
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

        {requests.length === 0 && !loading ? (
          <div className="no-requests">
            <ShoppingCart size={48} />
            <p>Aucune demande d'achat</p>
          </div>
        ) : (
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
        )}
      </div>
    </div>
  );
};

export default PurchaseRequest;