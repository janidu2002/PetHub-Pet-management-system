import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Star, Heart, X } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import ReviewForm from '../components/ReviewForm';
import ReviewDisplay from '../components/ReviewDisplay';

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showQuantityModal, setShowQuantityModal] = useState(false);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    fetchProduct();
    fetchReviews();
  }, [id]);

  const fetchProduct = async () => {
    try {
      const { data } = await api.get(`/products/${id}`);
      if (data.success) {
        setProduct(data.data);
      }
    } catch (error) {
      setError('Failed to fetch product details');
      console.error('Error fetching product:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const { data } = await api.get(`/reviews/product/${id}`);
      if (data.success) {
        setReviews(data.data);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
    }
  };

  const handleReviewSubmitted = () => {
    fetchReviews();
    fetchProduct(); // Refresh product to update ratings
    setShowReviewForm(false);
  };

  const handleAddToCart = async () => {
    if (!user) {
      toast.error('Please login to add items to cart');
      navigate('/login');
      return;
    }

    setQuantity(1);
    setShowQuantityModal(true);
  };

  const confirmAddToCart = () => {
    if (quantity > (product?.stockQty || 0)) {
      toast.error(`Cannot add ${quantity} items. Only ${product?.stockQty || 0} available in stock.`);
      return;
    }

    try {
      // Use localStorage for cart management (same as Shop page)
      const raw = localStorage.getItem('cart') || '[]';
      const cart = JSON.parse(raw);
      const idx = cart.findIndex((i) => i._id === product._id);
      
      if (idx >= 0) {
        cart[idx].qty += quantity;
      } else {
        cart.push({ ...product, qty: quantity });
      }
      
      localStorage.setItem('cart', JSON.stringify(cart));
      toast.success(`Added ${quantity} item(s) to cart!`);
      setShowQuantityModal(false);
    } catch (error) {
      toast.error('Failed to add to cart');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Product Not Found</h2>
          <p className="text-gray-600 mb-4">{error || 'The product you are looking for does not exist.'}</p>
          <button
            onClick={() => navigate('/shop')}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Shop
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="mb-8">
          <ol className="flex items-center space-x-2 text-sm text-gray-500">
            <li>
              <button onClick={() => navigate('/shop')} className="hover:text-blue-600">
                Shop
              </button>
            </li>
            <li>/</li>
            <li className="text-gray-900">{product.name}</li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Product Image */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <img
              src={product.imageUrl || '/api/placeholder/500/500'}
              alt={product.name}
              className="w-full h-96 object-cover"
            />
          </div>

          {/* Product Details */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">{product.name}</h1>
            
            {/* Rating Display */}
            <div className="flex items-center mb-4">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <svg
                    key={i}
                    className={`w-5 h-5 ${
                      i < Math.floor(product.averageRating || 0)
                        ? 'text-yellow-400'
                        : 'text-gray-300'
                    }`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <span className="ml-2 text-sm text-gray-600">
                {product.averageRating?.toFixed(1) || '0.0'} ({product.totalReviews || 0} reviews)
              </span>
            </div>

            <p className="text-gray-700 mb-6 text-lg leading-relaxed">
              {product.description}
            </p>

            <div className="mb-6">
              <span className="text-3xl font-bold text-blue-600">
                LKR {product.price?.toFixed(2)}
              </span>
            </div>

            <div className="mb-6">
              <span className="text-sm text-gray-500">Category: </span>
              <span className="text-sm font-medium text-gray-900">{product.category}</span>
            </div>

            {product.brand && (
              <div className="mb-6">
                <span className="text-sm text-gray-500">Brand: </span>
                <span className="text-sm font-medium text-gray-900">{product.brand}</span>
              </div>
            )}

            {product.weight && (
              <div className="mb-6">
                <span className="text-sm text-gray-500">Weight: </span>
                <span className="text-sm font-medium text-gray-900">{product.weight}</span>
              </div>
            )}

            {product.dimensions && (
              <div className="mb-6">
                <span className="text-sm text-gray-500">Dimensions: </span>
                <span className="text-sm font-medium text-gray-900">{product.dimensions}</span>
              </div>
            )}

            {product.volume && (
              <div className="mb-6">
                <span className="text-sm text-gray-500">Volume: </span>
                <span className="text-sm font-medium text-gray-900">{product.volume}</span>
              </div>
            )}

            {product.features && product.features.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-medium text-gray-900 mb-3">Features</h3>
                <div className="flex flex-wrap gap-2">
                  {product.features.map((feature, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-gray-100 text-gray-700 text-sm rounded"
                    >
                      {feature}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mb-6">
              <span className="text-sm text-gray-500">Stock: </span>
              <span className={`text-sm font-medium ${
                product.stockQty > 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {product.stockQty > 0 ? `${product.stockQty} available` : 'Out of stock'}
              </span>
            </div>

            <button
              onClick={handleAddToCart}
              disabled={product.stockQty === 0}
              className={`w-full py-3 px-6 rounded-lg font-medium transition-colors ${
                product.stockQty > 0
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {product.stockQty > 0 ? 'Add to Cart' : 'Out of Stock'}
            </button>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="mt-12">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Reviews</h2>
              {user && (
                <button
                  onClick={() => setShowReviewForm(!showReviewForm)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {showReviewForm ? 'Cancel' : 'Write a Review'}
                </button>
              )}
            </div>

            <ReviewForm
              isOpen={showReviewForm}
              onClose={() => setShowReviewForm(false)}
              productId={id}
              onReviewSubmitted={handleReviewSubmitted}
            />

            <ReviewDisplay
              reviews={reviews}
              onReviewUpdate={fetchReviews}
            />
          </div>
        </div>
      </div>

      {/* Quantity Selection Modal */}
      {showQuantityModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Add to Cart</h3>
              <button
                onClick={() => setShowQuantityModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="mb-4">
              <div className="flex items-center space-x-3 mb-3">
                <img
                  src={product?.imageUrl || '/api/placeholder/100/100'}
                  alt={product?.name}
                  className="w-16 h-16 object-cover rounded-lg"
                />
                <div>
                  <h4 className="font-medium">{product?.name}</h4>
                  <p className="text-sm text-gray-600">LKR {product?.price?.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Quantity
              </label>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                >
                  -
                </button>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Math.min(product?.stockQty || 1, parseInt(e.target.value) || 1)))}
                  className="w-20 text-center border border-gray-300 rounded px-2 py-1"
                  min="1"
                  max={product?.stockQty || 1}
                />
                <button
                  onClick={() => setQuantity(Math.min(product?.stockQty || 1, quantity + 1))}
                  className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                >
                  +
                </button>
              </div>
              <div className="mt-2 text-sm text-gray-600">
                Available stock: <span className="font-medium text-blue-600">{product?.stockQty || 0}</span>
              </div>
              {quantity > (product?.stockQty || 0) && (
                <div className="mt-1 text-sm text-red-600">
                  ⚠️ Quantity exceeds available stock
                </div>
              )}
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowQuantityModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmAddToCart}
                disabled={quantity > (product?.stockQty || 0)}
                className={`flex-1 px-4 py-2 rounded-lg transition-colors ${
                  quantity > (product?.stockQty || 0)
                    ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetail;