import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import jsPDF from 'jspdf';

const OrderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      try {
        const response = await api.get(`/orders/${id}`);
        if (response.data.success) {
          setOrder(response.data.data);
        } else {
          setError('Order not found');
        }
      } catch (err) {
        setError('Failed to load order details');
        console.error('Error fetching order:', err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchOrderDetails();
    }
  }, [id]);

  const generateOrderReport = () => {
    if (!order) return;

    const doc = new jsPDF();
    
    // Set font
    doc.setFont('helvetica', 'normal');
    
    // Title
    doc.setFontSize(20);
    doc.text('PetHub Pet Care System', 20, 30);
    doc.setFontSize(16);
    doc.text('Order Report', 20, 45);
    
    // Order Details
    doc.setFontSize(12);
    doc.text(`Order ID: #${order._id.slice(-6)}`, 20, 65);
    doc.text(`Order Date: ${new Date(order.createdAt).toLocaleDateString()}`, 20, 75);
    doc.text(`Order Time: ${new Date(order.createdAt).toLocaleTimeString()}`, 20, 85);
    doc.text(`Status: ${order.status}`, 20, 95);
    
    // Shipping Information
    if (order.shipping) {
      doc.setFontSize(14);
      doc.text('Shipping Information', 20, 115);
      doc.setFontSize(12);
      doc.text(`Name: ${order.shipping.fullName}`, 20, 130);
      doc.text(`Phone: ${order.shipping.phone}`, 20, 140);
      doc.text(`Address: ${order.shipping.address}`, 20, 150);
      doc.text(`City: ${order.shipping.city}`, 20, 160);
      doc.text(`Postal Code: ${order.shipping.postalCode}`, 20, 170);
    }
    
    // Payment Information
    doc.setFontSize(14);
    doc.text('Payment Information', 20, order.shipping ? 190 : 115);
    doc.setFontSize(12);
    doc.text(`Payment Method: ${order.paymentMethod}`, 20, order.shipping ? 205 : 130);
    
    if (order.paymentCard) {
      doc.text(`Card: •••• ${order.paymentCard.last4}`, 20, order.shipping ? 215 : 140);
      doc.text(`Brand: ${order.paymentCard.brand}`, 20, order.shipping ? 225 : 150);
      if (order.paymentCard.expMonth && order.paymentCard.expYear) {
        doc.text(`Expires: ${order.paymentCard.expMonth}/${order.paymentCard.expYear}`, 20, order.shipping ? 235 : 160);
      }
    }
    
    // Order Items
    const startY = order.shipping ? 255 : 180;
    doc.setFontSize(14);
    doc.text('Order Items', 20, startY);
    doc.setFontSize(12);
    
    let yPosition = startY + 15;
    order.items.forEach((item, index) => {
      doc.text(`${index + 1}. ${item.name}`, 20, yPosition);
      doc.text(`   Quantity: ${item.qty}`, 30, yPosition + 8);
      doc.text(`   Price: LKR ${(item.price * item.qty).toFixed(2)}`, 30, yPosition + 16);
      yPosition += 30;
    });
    
    // Total
    doc.setFontSize(14);
    doc.text(`Total Amount: LKR ${order.total?.toFixed(2)}`, 20, yPosition + 10);
    
    // Footer - Add more spacing to prevent overlap
    doc.setFontSize(10);
    doc.text('Thank you for choosing PetHub Pet Care System!', 20, yPosition + 40);
    
    // Save the PDF
    doc.save(`order-report-${order._id.slice(-6)}-${Date.now()}.pdf`);
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading order details...</div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center text-red-600">
          {error || 'Order not found'}
        </div>
        <div className="text-center mt-4">
          <button 
            onClick={() => navigate('/orders')}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Back to Orders
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Order Details</h1>
        <button 
          onClick={() => navigate('/orders')}
          className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
        >
          Back to Orders
        </button>
      </div>

      <div className="bg-white rounded shadow p-6">
        {/* Order Info */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">Order Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p><span className="font-medium">Order ID:</span> #{order._id.slice(-6)}</p>
              <p><span className="font-medium">Date:</span> {new Date(order.createdAt).toLocaleDateString()}</p>
              <p><span className="font-medium">Time:</span> {new Date(order.createdAt).toLocaleTimeString()}</p>
            </div>
            <div>
              <p><span className="font-medium">Status:</span> 
                <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${
                  order.status === 'Paid' ? 'bg-green-100 text-green-800' :
                  order.status === 'Cancelled' ? 'bg-red-100 text-red-800' :
                  order.status === 'Processing' ? 'bg-yellow-100 text-yellow-800' :
                  order.status === 'Shipped' ? 'bg-blue-100 text-blue-800' :
                  order.status === 'Delivered' ? 'bg-purple-100 text-purple-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {order.status}
                </span>
              </p>
              <p><span className="font-medium">Total:</span> LKR {order.total?.toFixed(2)}</p>
            </div>
          </div>
        </div>

        {/* Shipping Information */}
        {order.shipping && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-3">Shipping Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p><span className="font-medium">Name:</span> {order.shipping.fullName}</p>
                <p><span className="font-medium">Phone:</span> {order.shipping.phone}</p>
              </div>
              <div>
                <p><span className="font-medium">Address:</span> {order.shipping.address}</p>
                <p><span className="font-medium">City:</span> {order.shipping.city}</p>
                <p><span className="font-medium">Postal Code:</span> {order.shipping.postalCode}</p>
              </div>
            </div>
          </div>
        )}

        {/* Payment Information */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">Payment Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p><span className="font-medium">Payment Method:</span> {order.paymentMethod}</p>
              {order.paymentCard && (
                <>
                  <p><span className="font-medium">Card:</span> •••• {order.paymentCard.last4}</p>
                  <p><span className="font-medium">Brand:</span> {order.paymentCard.brand}</p>
                  {order.paymentCard.expMonth && order.paymentCard.expYear && (
                    <p><span className="font-medium">Expires:</span> {order.paymentCard.expMonth}/{order.paymentCard.expYear}</p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Order Items */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">Order Items</h2>
          <div className="space-y-2">
            {order.items.map((item, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                <div>
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-gray-600">Quantity: {item.qty}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">LKR {(item.price * item.qty).toFixed(2)}</p>
                  <p className="text-sm text-gray-600">LKR {item.price?.toFixed(2)} each</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Total */}
        <div className="border-t pt-4">
          <div className="flex justify-between items-center">
            <span className="text-lg font-semibold">Total Amount</span>
            <span className="text-xl font-bold">LKR {order.total?.toFixed(2)}</span>
          </div>
        </div>

        {/* Generate Report Button */}
        <div className="mt-6 text-center">
          <button 
            onClick={generateOrderReport}
            className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 font-medium"
          >
            Generate Report
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderDetails;


