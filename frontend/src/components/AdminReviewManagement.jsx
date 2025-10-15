import React, { useState, useEffect } from 'react';
import { 
  Star, 
  Search, 
  Filter, 
  Eye, 
  CheckCircle, 
  XCircle, 
  MessageSquare, 
  Trash2, 
  Flag, 
  MoreVertical,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  User,
  Package,
  Calendar,
  CheckSquare,
  Square,
  FileText
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';

const AdminReviewManagement = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedReviews, setSelectedReviews] = useState([]);
  const [expandedReviews, setExpandedReviews] = useState(new Set());
  const [showReportsModal, setShowReportsModal] = useState(false);
  const [currentReviewReports, setCurrentReviewReports] = useState([]);
  const [currentReviewId, setCurrentReviewId] = useState(null);

  useEffect(() => {
    fetchReviews();
  }, [currentPage, statusFilter, typeFilter]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage,
        limit: 10,
        status: statusFilter,
        type: typeFilter
      });
      
      if (searchQuery) {
        params.append('search', searchQuery);
      }

      const { data } = await api.get(`/admin/reviews?${params}`);
      if (data.success) {
        setReviews(data.reviews);
        setPagination(data.pagination);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
      toast.error('Failed to fetch reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setCurrentPage(1);
    fetchReviews();
  };

  const toggleReviewExpansion = (reviewId) => {
    setExpandedReviews(prev => {
      const newSet = new Set(prev);
      if (newSet.has(reviewId)) {
        newSet.delete(reviewId);
      } else {
        newSet.add(reviewId);
      }
      return newSet;
    });
  };

  const toggleReviewSelection = (reviewId) => {
    setSelectedReviews(prev => {
      if (prev.includes(reviewId)) {
        return prev.filter(id => id !== reviewId);
      } else {
        return [...prev, reviewId];
      }
    });
  };

  const selectAllReviews = () => {
    if (selectedReviews.length === reviews.length) {
      setSelectedReviews([]);
    } else {
      setSelectedReviews(reviews.map(review => review._id));
    }
  };

  const handleModerateReview = async (reviewId, action, reason = '', response = '') => {
    try {
      const { data } = await api.patch(`/admin/reviews/${reviewId}/moderate`, {
        action,
        reason,
        response
      });
      
      if (data.success) {
        toast.success(data.message);
        fetchReviews();
      }
    } catch (error) {
      console.error('Error moderating review:', error);
      toast.error(error.response?.data?.message || 'Failed to moderate review');
    }
  };


  const handleViewReports = async (reviewId) => {
    try {
      const { data } = await api.get(`/admin/reviews/${reviewId}/reports`);
      if (data.success) {
        setCurrentReviewReports(data.reports);
        setCurrentReviewId(reviewId);
        setShowReportsModal(true);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
      toast.error('Failed to fetch reports');
    }
  };


  const getTypeColor = (type) => {
    switch (type) {
      case 'Complaint': return 'bg-red-100 text-red-800';
      case 'Suggestion': return 'bg-blue-100 text-blue-800';
      case 'Review': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Approved': return 'bg-green-100 text-green-800';
      case 'Rejected': return 'bg-red-100 text-red-800';
      case 'Pending': return 'bg-yellow-100 text-yellow-800';
      case 'Responded': return 'bg-blue-100 text-blue-800';
      case 'Resolved': return 'bg-purple-100 text-purple-800';
      case 'Closed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${
          i < rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
        }`}
      />
    ));
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const generateReviewReport = () => {
    const doc = new jsPDF();
    
    // Set font
    doc.setFont('helvetica', 'normal');
    
    // Title
    doc.setFontSize(20);
    doc.text('PetHub Pet Care System', 20, 30);
    doc.setFontSize(16);
    doc.text('Review Management Report', 20, 45);
    
    // Report Details
    doc.setFontSize(12);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 65);
    doc.text(`Generated at: ${new Date().toLocaleTimeString()}`, 20, 75);
    doc.text(`Total Reviews: ${reviews.length}`, 20, 85);
    
    // Calculate statistics
    const approvedReviews = reviews.filter(r => r.status === 'Approved').length;
    const rejectedReviews = reviews.filter(r => r.status === 'Rejected').length;
    const pendingReviews = reviews.filter(r => r.status === 'Pending').length;
    const respondedReviews = reviews.filter(r => r.status === 'Responded').length;
    const reportedReviews = reviews.filter(r => r.reportCount > 0).length;
    
    doc.text(`Approved Reviews: ${approvedReviews}`, 20, 95);
    doc.text(`Rejected Reviews: ${rejectedReviews}`, 20, 105);
    doc.text(`Pending Reviews: ${pendingReviews}`, 20, 115);
    doc.text(`Responded Reviews: ${respondedReviews}`, 20, 125);
    doc.text(`Reported Reviews: ${reportedReviews}`, 20, 135);
    
    // Review Details Table Header
    doc.setFontSize(14);
    doc.text('Review Details', 20, 155);
    
    // Table headers with better spacing
    doc.setFontSize(9);
    doc.text('Rating', 20, 170);
    doc.text('Title', 40, 170);
    doc.text('Type', 90, 170);
    doc.text('Status', 120, 170);
    doc.text('User', 150, 170);
    doc.text('Reports', 180, 170);
    
    // Draw line under headers
    doc.line(20, 175, 200, 175);
    
    // Review data with better spacing
    let yPosition = 185;
    reviews.forEach((review, index) => {
      // Check if we need a new page
      if (yPosition > 280) {
        doc.addPage();
        yPosition = 20;
        
        // Redraw headers on new page
        doc.setFontSize(9);
        doc.text('Rating', 20, yPosition);
        doc.text('Title', 40, yPosition);
        doc.text('Type', 90, yPosition);
        doc.text('Status', 120, yPosition);
        doc.text('User', 150, yPosition);
        doc.text('Reports', 180, yPosition);
        doc.line(20, yPosition + 5, 200, yPosition + 5);
        yPosition = 35;
      }
      
      // Add numbering and better formatting
      const title = review.title.length > 30 ? review.title.substring(0, 30) + '...' : review.title;
      const userName = review.user?.name || 'Unknown';
      
      doc.text(`${review.rating}★`, 20, yPosition);
      doc.text(title, 40, yPosition);
      doc.text(review.reviewType || 'Review', 90, yPosition);
      doc.text(review.status, 120, yPosition);
      doc.text(userName, 150, yPosition);
      doc.text(review.reportCount?.toString() || '0', 180, yPosition);
      
      yPosition += 12; // Increased spacing between rows
    });
    
    // Summary section with better spacing
    doc.setFontSize(12);
    doc.text('Review Summary:', 20, yPosition + 20);
    doc.text(`• Total Reviews: ${reviews.length}`, 20, yPosition + 35);
    doc.text(`• Approved Reviews: ${approvedReviews}`, 20, yPosition + 45);
    doc.text(`• Rejected Reviews: ${rejectedReviews}`, 20, yPosition + 55);
    doc.text(`• Pending Reviews: ${pendingReviews}`, 20, yPosition + 65);
    doc.text(`• Responded Reviews: ${respondedReviews}`, 20, yPosition + 75);
    doc.text(`• Reported Reviews: ${reportedReviews}`, 20, yPosition + 85);
    
    // Type breakdown
    const typeStats = {};
    reviews.forEach(review => {
      const type = review.reviewType || 'Review';
      typeStats[type] = (typeStats[type] || 0) + 1;
    });
    
    doc.text('Review Type Breakdown:', 20, yPosition + 105);
    let typeY = yPosition + 120;
    Object.entries(typeStats).forEach(([type, count]) => {
      if (typeY > 280) {
        doc.addPage();
        typeY = 20;
      }
      doc.text(`• ${type}: ${count} reviews`, 20, typeY);
      typeY += 10;
    });
    
    // Footer with better positioning
    doc.setFontSize(10);
    doc.text('This report was generated by PetHub Pet Care System Admin Dashboard', 20, doc.internal.pageSize.height - 20);
    
    // Save the PDF
    doc.save(`review-report-${Date.now()}.pdf`);
    toast.success('Review report generated successfully!');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Review Management</h2>
            <p className="text-gray-600 mt-1">Moderate user reviews that have been reported, approve/reject content, and manage review policies</p>
          </div>
          <button
            onClick={generateReviewReport}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
          >
            <FileText className="w-4 h-4" />
            <span>Generate Report</span>
          </button>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search reviews by title, content, or user name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Responded">Responded</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Types</option>
            <option value="Review">Reviews</option>
            <option value="Complaint">Complaints</option>
            <option value="Suggestion">Suggestions</option>
          </select>
          <button
            onClick={handleSearch}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors flex items-center space-x-2"
          >
            <Search className="w-4 h-4" />
            <span>Search</span>
          </button>
        </div>

        {/* Reviews Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-700">
                  <button
                    onClick={selectAllReviews}
                    className="flex items-center space-x-2 hover:text-blue-600"
                  >
                    {selectedReviews.length === reviews.length && reviews.length > 0 ? (
                      <CheckSquare className="w-4 h-4" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                    <span>Select</span>
                  </button>
                </th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Review</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">User</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Product/Service</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Reports</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Date</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-500">
                    Loading reviews...
                  </td>
                </tr>
              ) : reviews.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-500">
                    No reviews found
                  </td>
                </tr>
              ) : (
                reviews.map((review) => {
                  const isExpanded = expandedReviews.has(review._id);
                  const isSelected = selectedReviews.includes(review._id);
                  
                  return (
                    <React.Fragment key={review._id}>
                      <tr className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-4 px-4">
                          <button
                            onClick={() => toggleReviewSelection(review._id)}
                            className="hover:text-blue-600"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-blue-600" />
                            ) : (
                              <Square className="w-4 h-4 text-gray-400" />
                            )}
                          </button>
                        </td>
                        <td className="py-4 px-4">
                          <div className="max-w-xs">
                            <div className="flex items-center space-x-2 mb-1">
                              <div className="flex items-center">
                                {renderStars(review.rating)}
                              </div>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(review.reviewType)}`}>
                                {review.reviewType}
                              </span>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(review.status)}`}>
                                {review.status}
                              </span>
                            </div>
                            <p className="font-medium text-gray-900 truncate">{review.title}</p>
                            <p className="text-sm text-gray-500 truncate">{review.content}</p>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center space-x-2">
                            <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                              <User className="w-4 h-4 text-gray-600" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{review.user?.name || 'Unknown'}</p>
                              <p className="text-sm text-gray-500">{review.user?.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center space-x-2">
                            {review.product ? (
                              <>
                                <Package className="w-4 h-4 text-blue-600" />
                                <div>
                                  <p className="font-medium text-gray-900">{review.product.name}</p>
                                  <p className="text-sm text-gray-500">Product</p>
                                </div>
                              </>
                            ) : review.doctor ? (
                              <>
                                <User className="w-4 h-4 text-green-600" />
                                <div>
                                  <p className="font-medium text-gray-900">{review.doctor.name}</p>
                                  <p className="text-sm text-gray-500">Service</p>
                                </div>
                              </>
                            ) : (
                              <span className="text-gray-500">Unknown</span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          {review.reportCount > 0 ? (
                            <button
                              onClick={() => handleViewReports(review._id)}
                              className="flex items-center space-x-1 text-red-600 hover:text-red-700"
                            >
                              <Flag className="w-4 h-4" />
                              <span>{review.reportCount}</span>
                              <span className="text-xs text-green-600 font-medium">(Can moderate)</span>
                            </button>
                          ) : (
                            <div className="flex items-center space-x-1">
                              <span className="text-gray-400">0</span>
                              <span className="text-xs text-gray-500">(No reports)</span>
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4 text-gray-700">
                          {formatDate(review.createdAt)}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => toggleReviewExpansion(review._id)}
                              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                              title="View Details"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              onClick={() => handleModerateReview(review._id, 'approve')}
                              disabled={review.reportCount === 0}
                              className={`p-2 rounded-lg transition-colors ${
                                review.reportCount > 0 
                                  ? 'text-green-600 hover:bg-green-50' 
                                  : 'text-gray-400 cursor-not-allowed'
                              }`}
                              title={review.reportCount > 0 ? "Approve" : "Can only moderate reviews with reports"}
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleModerateReview(review._id, 'reject', 'Inappropriate content')}
                              disabled={review.reportCount === 0}
                              className={`p-2 rounded-lg transition-colors ${
                                review.reportCount > 0 
                                  ? 'text-red-600 hover:bg-red-50' 
                                  : 'text-gray-400 cursor-not-allowed'
                              }`}
                              title={review.reportCount > 0 ? "Reject" : "Can only moderate reviews with reports"}
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleModerateReview(review._id, 'delete')}
                              disabled={review.reportCount === 0}
                              className={`p-2 rounded-lg transition-colors ${
                                review.reportCount > 0 
                                  ? 'text-red-600 hover:bg-red-50' 
                                  : 'text-gray-400 cursor-not-allowed'
                              }`}
                              title={review.reportCount > 0 ? "Delete" : "Can only moderate reviews with reports"}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                      
                      {/* Expanded Review Details */}
                      {isExpanded && (
                        <tr>
                          <td colSpan="8" className="px-4 py-4 bg-gray-50">
                            <div className="space-y-4">
                              <div>
                                <h4 className="font-semibold text-gray-900 mb-2">Full Review Content:</h4>
                                <p className="text-gray-700 bg-white p-4 rounded-lg border">
                                  {review.content}
                                </p>
                              </div>
                              
                              {review.response && (
                                <div>
                                  <h4 className="font-semibold text-gray-900 mb-2">Admin Response:</h4>
                                  <p className="text-blue-700 bg-blue-50 p-4 rounded-lg border">
                                    {review.response}
                                  </p>
                                </div>
                              )}
                              
                              {review.rejectionReason && (
                                <div>
                                  <h4 className="font-semibold text-gray-900 mb-2">Rejection Reason:</h4>
                                  <p className="text-red-700 bg-red-50 p-4 rounded-lg border">
                                    {review.rejectionReason}
                                  </p>
                                </div>
                              )}
                              
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => {
                                    const response = prompt('Enter admin response:');
                                    if (response) {
                                      handleModerateReview(review._id, 'respond', '', response);
                                    }
                                  }}
                                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                                >
                                  <MessageSquare className="w-4 h-4" />
                                  <span>Respond</span>
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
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
              Showing {((pagination.current - 1) * 10) + 1} to {Math.min(pagination.current * 10, pagination.total)} of {pagination.total} reviews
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

      {/* Reports Modal */}
      {showReportsModal && (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-900">Review Reports</h3>
                <button
                  onClick={() => setShowReportsModal(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                {currentReviewReports.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No reports found for this review</p>
                ) : (
                  currentReviewReports.map((report) => (
                    <div key={report._id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center space-x-2">
                          <User className="w-4 h-4 text-gray-600" />
                          <span className="font-medium text-gray-900">
                            {report.reporter?.name || 'Anonymous'}
                          </span>
                        </div>
                        <span className="text-sm text-gray-500">
                          {formatDate(report.createdAt)}
                        </span>
                      </div>
                      <div className="mb-2">
                        <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                          {report.reason}
                        </span>
                      </div>
                      {report.description && (
                        <p className="text-gray-700">{report.description}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminReviewManagement;
