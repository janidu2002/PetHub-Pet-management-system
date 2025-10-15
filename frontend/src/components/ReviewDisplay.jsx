import React, { useState } from 'react';
import { Star, ThumbsUp, ThumbsDown, MoreVertical, Flag, Edit, Trash2 } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const ReviewDisplay = ({ 
  reviews, 
  onReviewUpdate, 
  onReviewDelete, 
  currentUserId, 
  isAdmin = false 
}) => {
  const [sortBy, setSortBy] = useState('newest');
  const [filterBy, setFilterBy] = useState('all');
  const [expandedReviews, setExpandedReviews] = useState(new Set());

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

  const getReviewTypeColor = (type) => {
    switch (type) {
      case 'Complaint': return 'bg-red-100 text-red-800';
      case 'Suggestion': return 'bg-blue-100 text-blue-800';
      default: return 'bg-green-100 text-green-800';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Resolved': return 'bg-green-100 text-green-800';
      case 'Closed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-yellow-100 text-yellow-800';
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const toggleExpanded = (reviewId) => {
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

  const sortedAndFilteredReviews = (reviews || [])
    .filter(review => {
      if (filterBy === 'all') return true;
      if (filterBy === 'complaints') return review.reviewType === 'Complaint';
      if (filterBy === 'suggestions') return review.reviewType === 'Suggestion';
      if (filterBy === 'reviews') return review.reviewType === 'Review';
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.createdAt) - new Date(b.createdAt);
        case 'highest':
          return b.rating - a.rating;
        case 'lowest':
          return a.rating - b.rating;
        case 'newest':
        default:
          return new Date(b.createdAt) - new Date(a.createdAt);
      }
    });

  const canEditReview = (review) => {
    return currentUserId && (
      review.user._id === currentUserId || 
      isAdmin
    );
  };

  const handleHelpfulVote = async (reviewId, isHelpful) => {
    try {
      const { data } = await api.post(`/reviews/${reviewId}/vote`, { isHelpful });
      
      if (data.success) {
        toast.success(isHelpful ? 'Marked as helpful!' : 'Marked as not helpful');
        // Update the review in the parent component
        if (onReviewUpdate) {
          onReviewUpdate(reviewId, { helpfulVotes: data.data.helpfulVotes });
        }
      }
    } catch (error) {
      console.error('Error voting on review:', error);
      toast.error('Failed to vote on review');
    }
  };

  const handleReportReview = async (reviewId) => {
    const reason = prompt('Please select a reason for reporting:\n1. Spam\n2. Inappropriate content\n3. Fake review\n4. Offensive content\n5. Other\n\nEnter the number (1-5):');
    
    if (!reason || reason < 1 || reason > 5) {
      toast.error('Please select a valid reason');
      return;
    }

    const reasonMap = {
      '1': 'spam',
      '2': 'inappropriate', 
      '3': 'fake',
      '4': 'offensive',
      '5': 'other'
    };

    const description = prompt('Please provide additional details (optional):');

    try {
      const { data } = await api.post(`/reviews/${reviewId}/report`, {
        reason: reasonMap[reason],
        description: description || ''
      });
      
      if (data.success) {
        toast.success('Review reported successfully');
      }
    } catch (error) {
      console.error('Error reporting review:', error);
      toast.error('Failed to report review');
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters and Sort */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 bg-gray-50 rounded-lg">
        <div className="flex flex-wrap gap-2">
          <select
            value={filterBy}
            onChange={(e) => setFilterBy(e.target.value)}
            className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Reviews</option>
            <option value="reviews">Reviews Only</option>
            <option value="complaints">Complaints</option>
            <option value="suggestions">Suggestions</option>
          </select>
        </div>
        
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="highest">Highest Rating</option>
            <option value="lowest">Lowest Rating</option>
          </select>
        </div>
      </div>

      {/* Reviews List */}
      <div className="space-y-4">
        {sortedAndFilteredReviews.length > 0 ? (
          sortedAndFilteredReviews.map((review) => {
            const isExpanded = expandedReviews.has(review._id);
            const canEdit = canEditReview(review);
            
            return (
              <div key={review._id} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                {/* Review Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                      <span className="text-gray-600 font-medium">
                        {review.isAnonymous ? 'A' : (review.user?.name?.charAt(0) || 'U')}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <p className="font-medium text-gray-900">
                          {review.isAnonymous ? 'Anonymous' : (review.user?.name || 'Unknown User')}
                        </p>
                        {review.verifiedPurchase && (
                          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                            Verified Purchase
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 mt-1">
                        <div className="flex items-center">
                          {renderStars(review.rating)}
                        </div>
                        <span className="text-sm text-gray-500">
                          {formatDate(review.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 text-xs rounded-full ${getReviewTypeColor(review.reviewType)}`}>
                      {review.reviewType}
                    </span>
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(review.status)}`}>
                      {review.status}
                    </span>
                    {canEdit && (
                      <div className="relative group">
                        <button className="p-1 text-gray-400 hover:text-gray-600">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                        <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-md shadow-lg py-1 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button className="flex items-center px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full">
                            <Edit className="w-4 h-4 mr-2" />
                            Edit
                          </button>
                          <button className="flex items-center px-3 py-2 text-sm text-red-600 hover:bg-gray-100 w-full">
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Review Content */}
                <div className="mb-4">
                  <h4 className="font-semibold text-gray-900 mb-2">{review.title}</h4>
                  <div className="text-gray-700">
                    {review.content.length > 200 && !isExpanded ? (
                      <>
                        <p>{review.content.substring(0, 200)}...</p>
                        <button
                          onClick={() => toggleExpanded(review._id)}
                          className="text-blue-600 hover:text-blue-800 text-sm mt-1"
                        >
                          Read more
                        </button>
                      </>
                    ) : (
                      <>
                        <p>{review.content}</p>
                        {review.content.length > 200 && (
                          <button
                            onClick={() => toggleExpanded(review._id)}
                            className="text-blue-600 hover:text-blue-800 text-sm mt-1"
                          >
                            Show less
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Admin Response */}
                {review.response && (
                  <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-4">
                    <div className="flex items-center mb-2">
                      <span className="font-medium text-blue-900">Admin Response</span>
                      <span className="ml-2 text-sm text-blue-600">
                        {formatDate(review.responseDate)}
                      </span>
                    </div>
                    <p className="text-blue-800">{review.response}</p>
                  </div>
                )}

                {/* Review Actions */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <div className="flex items-center space-x-4">
                    <button
                      onClick={() => handleHelpfulVote(review._id, true)}
                      className="flex items-center space-x-1 text-sm text-gray-600 hover:text-green-600"
                    >
                      <ThumbsUp className="w-4 h-4" />
                      <span>Helpful ({review.helpfulVotes || 0})</span>
                    </button>
                    <button
                      onClick={() => handleHelpfulVote(review._id, false)}
                      className="flex items-center space-x-1 text-sm text-gray-600 hover:text-red-600"
                    >
                      <ThumbsDown className="w-4 h-4" />
                      <span>Not helpful</span>
                    </button>
                  </div>
                  
                  <button
                    onClick={() => handleReportReview(review._id)}
                    className="flex items-center space-x-1 text-sm text-gray-500 hover:text-red-600"
                  >
                    <Flag className="w-4 h-4" />
                    <span>Report</span>
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <Star className="w-16 h-16 mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No reviews found</h3>
            <p className="text-gray-500">
              {filterBy === 'all' 
                ? "No reviews have been submitted yet." 
                : `No ${filterBy} found. Try adjusting your filters.`
              }
            </p>
          </div>
        )}
      </div>

      {/* Load More Button (if pagination is needed) */}
      {sortedAndFilteredReviews.length > 0 && (
        <div className="text-center pt-6">
          <button className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
            Load More Reviews
          </button>
        </div>
      )}
    </div>
  );
};

export default ReviewDisplay;
