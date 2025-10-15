import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, X, Search, Filter, ChevronDown } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const Shop = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showQuantityModal, setShowQuantityModal] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [sortBy, setSortBy] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  
  // Get unique categories from products
  const categories = ['All', ...new Set(products.map(p => p.category))];
  
  const categoryImages = {
    Food: 'https://images.unsplash.com/photo-1596495578065-8b87d4e8e2d4?q=80&w=1200&auto=format&fit=crop',
    Toy: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?q=80&w=1200&auto=format&fit=crop',
    Medicine: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?q=80&w=1200&auto=format&fit=crop',
    Accessory: 'https://images.unsplash.com/photo-1546443046-ed1ce6ffd1ab?q=80&w=1200&auto=format&fit=crop'
  };
  const keywordImages = [
    { k: ['dog food','dog kibble','dog'], url: 'https://images.unsplash.com/photo-1596495578065-8b87d4e8e2d4?q=80&w=1200&auto=format&fit=crop' },
    { k: ['cat food','kitten','cat'], url: 'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?q=80&w=1200&auto=format&fit=crop' },
    { k: ['ball','toy'], url: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?q=80&w=1200&auto=format&fit=crop' },
    { k: ['feather','wand'], url: 'https://images.unsplash.com/photo-1574158622682-e40e69881006?q=80&w=1200&auto=format&fit=crop' },
    { k: ['flea','tick','medicine'], url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?q=80&w=1200&auto=format&fit=crop' },
    { k: ['probiotic','digest'], url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?q=80&w=1200&auto=format&fit=crop' },
    { k: ['shampoo','wash'], url: 'https://images.unsplash.com/photo-1615485737651-3a5a7cba1cc3?q=80&w=1200&auto=format&fit=crop' },
    { k: ['brush','groom'], url: 'https://images.unsplash.com/photo-1546443046-ed1ce6ffd1ab?q=80&w=1200&auto=format&fit=crop' }
  ];

  const getProductImage = (p) => {
    if (p.imageUrl) return p.imageUrl;
    const name = (p.name || '').toLowerCase();
    for (const m of keywordImages) {
      if (m.k.some(kw => name.includes(kw))) return m.url;
    }
    return categoryImages[p.category] || '/petbg.jpg';
  };

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-3 h-3 ${
          i < rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
        }`}
      />
    ));
  };

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/products');
        if (data.success) {
          setProducts(data.data);
          setFilteredProducts(data.data);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Filter and sort products based on all criteria
  useEffect(() => {
    let filtered = [...products];

    // Search filter
    if (searchTerm.trim()) {
      filtered = filtered.filter(product => 
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Category filter
    if (selectedCategory && selectedCategory !== 'All') {
      filtered = filtered.filter(product => product.category === selectedCategory);
    }

    // Price range filter
    if (minPrice) {
      filtered = filtered.filter(product => product.price >= parseFloat(minPrice));
    }
    if (maxPrice) {
      filtered = filtered.filter(product => product.price <= parseFloat(maxPrice));
    }

    // Rating filter
    if (minRating) {
      filtered = filtered.filter(product => (product.averageRating || 0) >= parseFloat(minRating));
    }

    // Sort products
    if (sortBy) {
      filtered.sort((a, b) => {
        switch (sortBy) {
          case 'price-low':
            return a.price - b.price;
          case 'price-high':
            return b.price - a.price;
          case 'rating':
            return (b.averageRating || 0) - (a.averageRating || 0);
          case 'name':
            return a.name.localeCompare(b.name);
          default:
            return 0;
        }
      });
    }

    setFilteredProducts(filtered);
  }, [searchTerm, selectedCategory, minPrice, maxPrice, minRating, sortBy, products]);

  const addToCart = (product) => {
    setSelectedProduct(product);
    setQuantity(1);
    setShowQuantityModal(true);
  };

  const confirmAddToCart = () => {
    if (quantity > (selectedProduct?.stockQty || 0)) {
      toast.error(`Cannot add ${quantity} items. Only ${selectedProduct?.stockQty || 0} available in stock.`);
      return;
    }

    const raw = localStorage.getItem('cart') || '[]';
    const cart = JSON.parse(raw);
    const idx = cart.findIndex((i) => i._id === selectedProduct._id);
    if (idx >= 0) {
      cart[idx].qty += quantity;
    } else {
      cart.push({ ...selectedProduct, qty: quantity });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    toast.success(`Added ${quantity} item(s) to cart`);
    setShowQuantityModal(false);
  };

  const clearAllFilters = () => {
    setSearchTerm('');
    setSelectedCategory('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('');
    setSortBy('');
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Pet Shop</h1>
      
      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative max-w-md mx-auto">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search products by name, category, or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Filter Controls */}
      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-center gap-4 mb-4">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <Filter className="h-4 w-4" />
            Filters
            <ChevronDown className={`h-4 w-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
          
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Sort by</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="rating">Rating: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>

          {(searchTerm || selectedCategory || minPrice || maxPrice || minRating || sortBy) && (
            <button
              onClick={clearAllFilters}
              className="px-4 py-2 text-blue-600 hover:text-blue-800 underline"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Expandable Filter Panel */}
        {showFilters && (
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Category Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Categories</option>
                  {categories.filter(cat => cat !== 'All').map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              {/* Price Range Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Price Range (LKR)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Rating Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Rating</label>
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Any Rating</option>
                  <option value="4">4+ Stars</option>
                  <option value="3">3+ Stars</option>
                  <option value="2">2+ Stars</option>
                  <option value="1">1+ Stars</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Results Summary */}
        <div className="text-center text-sm text-gray-600">
          {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''} found
          {(searchTerm || selectedCategory || minPrice || maxPrice || minRating) && (
            <span className="ml-2">
              {searchTerm && `matching "${searchTerm}"`}
              {selectedCategory && ` in ${selectedCategory}`}
              {minPrice && ` above LKR ${minPrice}`}
              {maxPrice && ` below LKR ${maxPrice}`}
              {minRating && ` rated ${minRating}+ stars`}
            </span>
          )}
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-500 text-lg mb-2">
            {(searchTerm || selectedCategory || minPrice || maxPrice || minRating) 
              ? 'No products found matching your criteria' 
              : 'No products available'}
          </div>
          {(searchTerm || selectedCategory || minPrice || maxPrice || minRating) && (
            <button
              onClick={clearAllFilters}
              className="text-blue-600 hover:text-blue-800 underline"
            >
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {filteredProducts.map((p) => (
            <div key={p._id} className="bg-white rounded-xl shadow p-4 hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate(`/product/${p._id}`)}>
              <img src={getProductImage(p)} alt={p.name} className="w-full h-40 object-cover rounded" />
              <h3 className="mt-3 text-lg font-semibold">{p.name}</h3>
              <p className="text-sm text-gray-500">{p.category}</p>
              
              {/* Rating */}
              <div className="flex items-center mt-2">
                <div className="flex items-center">
                  {renderStars(Math.floor(p.averageRating || 0))}
                </div>
                <span className="ml-2 text-xs text-gray-600">
                  ({p.totalReviews || 0})
                </span>
              </div>
              
              <p className="mt-2 font-bold">LKR {p.price?.toFixed(2)}</p>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  addToCart(p);
                }} 
                className="mt-3 w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
              >
                Add to Cart
              </button>
            </div>
          ))}
        </div>
      )}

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
                  src={selectedProduct?.imageUrl || '/api/placeholder/100/100'}
                  alt={selectedProduct?.name}
                  className="w-16 h-16 object-cover rounded-lg"
                />
                <div>
                  <h4 className="font-medium">{selectedProduct?.name}</h4>
                  <p className="text-sm text-gray-600">LKR {selectedProduct?.price?.toFixed(2)}</p>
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
                  onChange={(e) => setQuantity(Math.max(1, Math.min(selectedProduct?.stockQty || 1, parseInt(e.target.value) || 1)))}
                  className="w-20 text-center border border-gray-300 rounded px-2 py-1"
                  min="1"
                  max={selectedProduct?.stockQty || 1}
                />
                <button
                  onClick={() => setQuantity(Math.min(selectedProduct?.stockQty || 1, quantity + 1))}
                  className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                >
                  +
                </button>
              </div>
              <div className="mt-2 text-sm text-gray-600">
                Available stock: <span className="font-medium text-blue-600">{selectedProduct?.stockQty || 0}</span>
              </div>
              {quantity > (selectedProduct?.stockQty || 0) && (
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
                disabled={quantity > (selectedProduct?.stockQty || 0)}
                className={`flex-1 px-4 py-2 rounded-lg transition-colors ${
                  quantity > (selectedProduct?.stockQty || 0)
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

export default Shop;


