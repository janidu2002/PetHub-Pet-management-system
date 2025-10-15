import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  Edit2, 
  Trash2, 
  Eye, 
  Package,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  X,
  Save,
  Upload,
  Image as ImageIcon,
  FileText
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';

const AdminProductManagement = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  
  // Modal states
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productData, setProductData] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    stockQty: '',
    imageUrl: '',
    brand: '',
    weight: '',
    dimensions: '',
    volume: '',
    features: []
  });

  const categories = [
    'Food', 'Toy', 'Medicine', 'Accessory', 'Bedding', 'Grooming', 'Training', 'Safety'
  ];


  useEffect(() => {
    fetchProducts();
  }, [currentPage, categoryFilter, sortBy, sortOrder]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage,
        limit: 10,
        category: categoryFilter,
        sortBy,
        sortOrder
      });
      
      if (searchQuery) {
        params.append('search', searchQuery);
      }

      const { data } = await api.get(`/products?${params}`);
      if (data.success) {
        setProducts(data.data);
        setPagination(data.pagination);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Failed to fetch products');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setCurrentPage(1);
    fetchProducts();
  };

  // Image compression helper
  const compressImage = (file, maxWidth = 800, quality = 0.8) => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img;
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // Draw and compress
        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      
      img.src = URL.createObjectURL(file);
    });
  };

  const handleAddProduct = () => {
    setEditingProduct(null);
    setProductData({
      name: '',
      description: '',
      price: '',
      category: '',
      stockQty: '',
      imageUrl: '',
      brand: '',
      weight: '',
      dimensions: '',
      features: []
    });
    setShowProductModal(true);
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setProductData({
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      category: product.category,
      stockQty: product.stockQty.toString(),
      imageUrl: product.imageUrl || '',
      brand: product.brand || '',
      weight: product.weight || '',
      dimensions: product.dimensions || '',
      features: product.features || []
    });
    setShowProductModal(true);
  };

  const handleSaveProduct = async () => {
    try {
      if (!productData.name || !productData.price || !productData.category || productData.stockQty === '') {
        toast.error('Please fill in all required fields');
        return;
      }

      const submitData = {
        ...productData,
        features: productData.features.filter(f => f.trim() !== '')
      };

      if (editingProduct) {
        const { data } = await api.put(`/products/${editingProduct._id}`, submitData);
        if (data.success) {
          toast.success('Product updated successfully');
          fetchProducts();
        }
      } else {
        const { data } = await api.post('/products', submitData);
        if (data.success) {
          toast.success('Product created successfully');
          fetchProducts();
        }
      }
      
      setShowProductModal(false);
    } catch (error) {
      console.error('Error saving product:', error);
      toast.error(error.response?.data?.message || 'Failed to save product');
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) {
      return;
    }

    try {
      const { data } = await api.delete(`/products/${productId}`);
      if (data.success) {
        toast.success('Product deleted successfully');
        fetchProducts();
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      toast.error('Failed to delete product');
    }
  };

  const addFeature = () => {
    setProductData(prev => ({
      ...prev,
      features: [...prev.features, '']
    }));
  };

  const updateFeature = (index, value) => {
    setProductData(prev => ({
      ...prev,
      features: prev.features.map((f, i) => i === index ? value : f)
    }));
  };

  const removeFeature = (index) => {
    setProductData(prev => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index)
    }));
  };

  const getStockStatus = (stockQty) => {
    if (stockQty === 0) return { status: 'Out of Stock', color: 'text-red-600', bg: 'bg-red-100' };
    if (stockQty < 10) return { status: 'Low Stock', color: 'text-orange-600', bg: 'bg-orange-100' };
    return { status: 'In Stock', color: 'text-green-600', bg: 'bg-green-100' };
  };

  const generateProductReport = () => {
    const doc = new jsPDF();
    
    // Set font
    doc.setFont('helvetica', 'normal');
    
    // Title
    doc.setFontSize(20);
    doc.text('PetHub Pet Care System', 20, 30);
    doc.setFontSize(16);
    doc.text('Product Inventory Report', 20, 45);
    
    // Report Details
    doc.setFontSize(12);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 65);
    doc.text(`Generated at: ${new Date().toLocaleTimeString()}`, 20, 75);
    doc.text(`Total Products: ${products.length}`, 20, 85);
    
    // Calculate statistics
    const totalValue = products.reduce((sum, product) => sum + (product.price * product.stockQty), 0);
    const lowStockProducts = products.filter(product => product.stockQty < 10 && product.stockQty > 0).length;
    const outOfStockProducts = products.filter(product => product.stockQty === 0).length;
    const inStockProducts = products.filter(product => product.stockQty >= 10).length;
    
    doc.text(`Total Inventory Value: LKR ${totalValue.toFixed(2)}`, 20, 95);
    doc.text(`Low Stock Items: ${lowStockProducts}`, 20, 105);
    doc.text(`Out of Stock Items: ${outOfStockProducts}`, 20, 115);
    doc.text(`In Stock Items: ${inStockProducts}`, 20, 125);
    
    // Product Details Table Header
    doc.setFontSize(14);
    doc.text('Product Details', 20, 145);
    
    // Table headers with better spacing
    doc.setFontSize(10);
    doc.text('Product Name', 20, 160);
    doc.text('Category', 70, 160);
    doc.text('Price', 110, 160);
    doc.text('Stock', 140, 160);
    doc.text('Status', 160, 160);
    doc.text('Brand', 190, 160);
    
    // Draw line under headers
    doc.line(20, 165, 200, 165);
    
    // Product data with better spacing
    let yPosition = 175;
    products.forEach((product, index) => {
      // Check if we need a new page
      if (yPosition > 280) {
        doc.addPage();
        yPosition = 20;
        
        // Redraw headers on new page
        doc.setFontSize(10);
        doc.text('Product Name', 20, yPosition);
        doc.text('Category', 70, yPosition);
        doc.text('Price', 110, yPosition);
        doc.text('Stock', 140, yPosition);
        doc.text('Status', 160, yPosition);
        doc.text('Brand', 190, yPosition);
        doc.line(20, yPosition + 5, 200, yPosition + 5);
        yPosition = 35;
      }
      
      const stockStatus = getStockStatus(product.stockQty);
      
      // Add numbering and better formatting
      doc.text(`${index + 1}. ${product.name}`, 20, yPosition);
      doc.text(product.category, 70, yPosition);
      doc.text(`LKR ${product.price.toFixed(2)}`, 110, yPosition);
      doc.text(product.stockQty.toString(), 140, yPosition);
      doc.text(stockStatus.status, 160, yPosition);
      doc.text(product.brand || 'N/A', 190, yPosition);
      
      yPosition += 12; // Increased spacing between rows
    });
    
    // Summary section with better spacing
    doc.setFontSize(12);
    doc.text('Inventory Summary:', 20, yPosition + 20);
    doc.text(`• Total Products: ${products.length}`, 20, yPosition + 35);
    doc.text(`• Total Inventory Value: LKR ${totalValue.toFixed(2)}`, 20, yPosition + 45);
    doc.text(`• Low Stock Items: ${lowStockProducts}`, 20, yPosition + 55);
    doc.text(`• Out of Stock Items: ${outOfStockProducts}`, 20, yPosition + 65);
    doc.text(`• In Stock Items: ${inStockProducts}`, 20, yPosition + 75);
    
    // Category breakdown
    const categoryStats = {};
    products.forEach(product => {
      categoryStats[product.category] = (categoryStats[product.category] || 0) + 1;
    });
    
    doc.text('Category Breakdown:', 20, yPosition + 95);
    let categoryY = yPosition + 110;
    Object.entries(categoryStats).forEach(([category, count]) => {
      if (categoryY > 280) {
        doc.addPage();
        categoryY = 20;
      }
      doc.text(`• ${category}: ${count} products`, 20, categoryY);
      categoryY += 10;
    });
    
    // Footer with better positioning
    doc.setFontSize(10);
    doc.text('This report was generated by PetHub Pet Care System Admin Dashboard', 20, doc.internal.pageSize.height - 20);
    
    // Save the PDF
    doc.save(`product-report-${Date.now()}.pdf`);
    toast.success('Product report generated successfully!');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Product Management</h2>
            <p className="text-gray-600 mt-1">Manage your product inventory and catalog</p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={generateProductReport}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
            >
              <FileText className="w-4 h-4" />
              <span>Generate Report</span>
            </button>
            <button
              onClick={handleAddProduct}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search products by name, description, or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Categories</option>
            {categories.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <select
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split('-');
              setSortBy(field);
              setSortOrder(order);
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="createdAt-desc">Newest First</option>
            <option value="createdAt-asc">Oldest First</option>
            <option value="name-asc">Name A-Z</option>
            <option value="name-desc">Name Z-A</option>
            <option value="price-asc">Price Low-High</option>
            <option value="price-desc">Price High-Low</option>
            <option value="stockQty-desc">Stock High-Low</option>
            <option value="stockQty-asc">Stock Low-High</option>
          </select>
          <button
            onClick={handleSearch}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors flex items-center space-x-2"
          >
            <Search className="w-4 h-4" />
            <span>Search</span>
          </button>
        </div>

        {/* Products Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-700">Product</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Category</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Price</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Stock</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-500">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-500">
                    No products found
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const stockStatus = getStockStatus(product.stockQty);
                  return (
                    <tr key={product._id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-4 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                            {product.imageUrl ? (
                              <img
                                src={product.imageUrl}
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Package className="w-6 h-6 text-gray-400" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{product.name}</p>
                            <p className="text-sm text-gray-500">{product.brand || 'No brand'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                          {product.category}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-gray-700 font-medium">
                        LKR {product.price.toFixed(2)}
                      </td>
                      <td className="py-4 px-4 text-gray-700">
                        {product.stockQty}
                      </td>
                      <td className="py-4 px-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${stockStatus.bg} ${stockStatus.color}`}>
                          {stockStatus.status}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleEditProduct(product)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit Product"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(product._id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && (
          <div className="flex justify-between items-center mt-6">
            <p className="text-sm text-gray-600">
              Showing {((pagination.current - 1) * 10) + 1} to {Math.min(pagination.current * 10, pagination.total)} of {pagination.total} products
            </p>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Previous
              </button>
              <span className="px-3 py-1 bg-blue-600 text-white rounded-lg">
                {currentPage}
              </span>
              <button
                onClick={() => setCurrentPage(Math.min(pagination.pages, currentPage + 1))}
                disabled={currentPage === pagination.pages}
                className="px-3 py-1 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Product Modal */}
      {showProductModal && (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-900">
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h3>
                <button
                  onClick={() => setShowProductModal(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Product Image Preview */}
                {productData.imageUrl && (
                  <div className="flex justify-center">
                    <div className="w-32 h-32 bg-gray-100 rounded-lg overflow-hidden">
                      <img
                        src={productData.imageUrl}
                        alt="Product preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}

                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      value={productData.name}
                      onChange={(e) => setProductData(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter product name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Brand
                    </label>
                    <input
                      type="text"
                      value={productData.brand}
                      onChange={(e) => setProductData(prev => ({ ...prev, brand: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter brand name"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={productData.description}
                    onChange={(e) => setProductData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows="3"
                    placeholder="Enter product description"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product Image
                  </label>
                  
                  {/* Upload from PC */}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-600 mb-2">
                      Upload from PC
                    </label>
                    
                    {/* Drag and Drop Area */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.currentTarget.classList.add('bg-blue-50', 'border-blue-300');
                      }}
                      onDragLeave={(e) => {
                        e.currentTarget.classList.remove('bg-blue-50', 'border-blue-300');
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.currentTarget.classList.remove('bg-blue-50', 'border-blue-300');
                        
                        const files = e.dataTransfer.files;
                        if (files.length > 0) {
                          const file = files[0];
                          if (!file.type.startsWith('image/')) {
                            toast.error('Please drop a valid image file');
                            return;
                          }
                          if (file.size > 5 * 1024 * 1024) {
                            toast.error('Image size must be less than 5MB');
                            return;
                          }
                          
                          // Compress image before setting
                          compressImage(file).then(compressedDataUrl => {
                            setProductData(prev => ({ ...prev, imageUrl: compressedDataUrl }));
                            toast.success('Image uploaded and compressed successfully!');
                          }).catch(() => {
                            // Fallback to original method if compression fails
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              setProductData(prev => ({ ...prev, imageUrl: event.target.result }));
                              toast.success('Image uploaded successfully!');
                            };
                            reader.readAsDataURL(file);
                          });
                        }
                      }}
                      className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors cursor-pointer"
                      onClick={() => document.getElementById('image-upload').click()}
                    >
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-600 mb-1">
                        Drag and drop an image here, or click to browse
                      </p>
                      <p className="text-xs text-gray-500">
                        Supports JPG, PNG, GIF (max 5MB)
                      </p>
                    </div>
                    
                    <div className="flex items-center space-x-3 mt-3">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            // Validate file type
                            if (!file.type.startsWith('image/')) {
                              toast.error('Please select a valid image file');
                              return;
                            }
                            
                            // Validate file size (max 5MB)
                            if (file.size > 5 * 1024 * 1024) {
                              toast.error('Image size must be less than 5MB');
                              return;
                            }
                            
                            // Compress image before setting
                            compressImage(file).then(compressedDataUrl => {
                              setProductData(prev => ({ ...prev, imageUrl: compressedDataUrl }));
                              toast.success('Image uploaded and compressed successfully!');
                            }).catch(() => {
                              // Fallback to original method if compression fails
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                setProductData(prev => ({ ...prev, imageUrl: event.target.result }));
                                toast.success('Image uploaded successfully!');
                              };
                              reader.readAsDataURL(file);
                            });
                          }
                        }}
                        className="hidden"
                        id="image-upload"
                      />
                      <label
                        htmlFor="image-upload"
                        className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer transition-colors"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Choose File</span>
                      </label>
                      {productData.imageUrl && productData.imageUrl.startsWith('data:') && (
                        <span className="text-sm text-green-600">✓ Image uploaded</span>
                      )}
                    </div>
                  </div>

                  
                  {/* Selected image preview */}
                  {productData.imageUrl && (
                    <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <img
                          src={productData.imageUrl}
                          alt="Selected"
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {productData.imageUrl.startsWith('data:') 
                              ? 'Uploaded Image' 
                              : 'Selected Image'
                            }
                          </div>
                          <div className="text-xs text-gray-500">
                            {productData.imageUrl.startsWith('data:') 
                              ? 'From your computer' 
                              : 'External URL'
                            }
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setProductData(prev => ({ ...prev, imageUrl: '' }))}
                          className="ml-auto p-1 text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Price *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={productData.price}
                      onChange={(e) => setProductData(prev => ({ ...prev, price: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="0.00 (LKR)"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category *
                    </label>
                    <select
                      value={productData.category}
                      onChange={(e) => setProductData(prev => ({ ...prev, category: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Category</option>
                      {categories.map(category => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Stock Quantity *
                    </label>
                    <input
                      type="number"
                      value={productData.stockQty}
                      onChange={(e) => setProductData(prev => ({ ...prev, stockQty: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="0"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Weight
                    </label>
                    <input
                      type="text"
                      value={productData.weight}
                      onChange={(e) => setProductData(prev => ({ ...prev, weight: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., 2.5 kg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Dimensions or Volume
                    </label>
                    <input
                      type="text"
                      value={productData.dimensions || productData.volume}
                      onChange={(e) => {
                        const value = e.target.value;
                        // If it contains volume indicators, store in volume, otherwise in dimensions
                        if (value.includes('ml') || value.includes('L') || value.includes('liter') || value.includes('oz') || value.includes('fl')) {
                          setProductData(prev => ({ ...prev, volume: value, dimensions: '' }));
                        } else {
                          setProductData(prev => ({ ...prev, dimensions: value, volume: '' }));
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., 10x15x5 cm OR 750 ml"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Enter dimensions (cm, inches) OR volume (ml, L, oz) - not both
                    </p>
                  </div>
                </div>

                {/* Features */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Features
                    </label>
                    <button
                      type="button"
                      onClick={addFeature}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      + Add Feature
                    </button>
                  </div>
                  <div className="space-y-2">
                    {productData.features.map((feature, index) => (
                      <div key={index} className="flex space-x-2">
                        <input
                          type="text"
                          value={feature}
                          onChange={(e) => updateFeature(index, e.target.value)}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Enter feature"
                        />
                        <button
                          type="button"
                          onClick={() => removeFeature(index)}
                          className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                <button
                  onClick={() => setShowProductModal(false)}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveProduct}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingProduct ? 'Update Product' : 'Create Product'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProductManagement;
