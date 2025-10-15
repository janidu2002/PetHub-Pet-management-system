import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import toast from 'react-hot-toast';

const Orders = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/orders/my');
        if (data.success) setOrders(data.data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order? This action cannot be undone.')) {
      return;
    }

    setCancelling(orderId);
    try {
      const { data } = await api.patch(`/orders/${orderId}/cancel`);
      if (data.success) {
        toast.success('Order cancelled successfully');
        // Update the order in the list
        setOrders(orders.map(order => 
          order._id === orderId 
            ? { ...order, status: 'Cancelled' }
            : order
        ));
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelling(null);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Paid': return 'bg-green-100 text-green-800';
      case 'Cancelled': return 'bg-red-100 text-red-800';
      case 'Processing': return 'bg-yellow-100 text-yellow-800';
      case 'Shipped': return 'bg-blue-100 text-blue-800';
      case 'Delivered': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const canCancelOrder = (order) => {
    return order.status === 'Paid' || order.status === 'Processing';
  };

  const handleOrderClick = (orderId) => {
    navigate(`/orders/${orderId}`);
  };

  const handleCancelClick = (e, orderId) => {
    e.stopPropagation(); // Prevent navigation when clicking cancel button
    handleCancelOrder(orderId);
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-4">My Orders</h1>
      {orders.length === 0 ? (
        <p>No orders yet.</p>
      ) : (
        <div className="space-y-4">
          {orders.map(o => (
            <div 
              key={o._id} 
              className="bg-white rounded shadow p-4 cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => handleOrderClick(o._id)}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Order #{o._id.slice(-6)}</div>
                  <div className="text-sm text-gray-500">{new Date(o.createdAt).toLocaleString()}</div>
                </div>
                <div className="flex items-center space-x-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(o.status)}`}>
                    {o.status}
                  </span>
                  <div className="font-semibold">LKR {o.total?.toFixed(2)}</div>
                </div>
              </div>
              <div className="mt-3 text-sm text-gray-700">
                {o.items.map(i => (
                  <div key={i.productId} className="flex items-center justify-between">
                    <span>{i.name} × {i.qty}</span>
                    <span>LKR {(i.price * i.qty).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              {canCancelOrder(o) && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={(e) => handleCancelClick(e, o._id)}
                    disabled={cancelling === o._id}
                    className="flex items-center space-x-2 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-red-400 disabled:cursor-not-allowed transition-colors"
                  >
                    <X className="w-4 h-4" />
                    <span>{cancelling === o._id ? 'Cancelling...' : 'Cancel Order'}</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Orders;


