import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import jsPDF from 'jspdf';

const Checkout = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [shipping, setShipping] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: '',
    postalCode: ''
  });
  const [method, setMethod] = useState('card');
  const [savedMethods, setSavedMethods] = useState([]);
  const [selectedCardIdx, setSelectedCardIdx] = useState(0);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: '',
    saveCard: false,
    cardLabel: ''
  });
  const [validationErrors, setValidationErrors] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: ''
  });

  useEffect(() => {
    const raw = localStorage.getItem('cart') || '[]';
    const cart = JSON.parse(raw);
    setItems(cart);
    setTotal(cart.reduce((sum, i) => sum + (i.price || 0) * (i.qty || 1), 0));
    
    const loadCards = async () => {
      try {
        const { data } = await api.get('/payment/methods');
        if (data.success) {
          setSavedMethods(data.methods);
          // If no saved methods, show payment form
          if (data.methods.length === 0) {
            setShowPaymentForm(true);
          }
        }
      } catch (error) {
        // If no saved methods, show payment form
        setShowPaymentForm(true);
      }
    };
    loadCards();
  }, []);

  const formatCardNumber = (value) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = matches && matches[0] || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(' ');
    } else {
      return v;
    }
  };

  const validateCardNumber = (cardNumber) => {
    const cleaned = cardNumber.replace(/\s/g, '');
    if (cleaned.length < 13 || cleaned.length > 19) return false;
    
    // Check if it's a valid test card number (for development/testing)
    const testCards = [
      '4111111111111111', // Valid Visa test card
      '5555555555554444', // Valid Mastercard test card
      '378282246310005',  // Valid Amex test card
      '6011111111111117', // Valid Discover test card
      '4242424242424242', // Another valid Visa test card
      '4000000000000002', // Valid Visa test card
      '4000000000000069', // Valid Visa test card
      '4000000000000119', // Valid Visa test card
    ];
    
    if (testCards.includes(cleaned)) return true;
    
    // Luhn algorithm validation
    let sum = 0;
    let isEven = false;
    for (let i = cleaned.length - 1; i >= 0; i--) {
      let digit = parseInt(cleaned[i]);
      if (isEven) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      isEven = !isEven;
    }
    return sum % 10 === 0;
  };

  const validateExpiryDate = (expiryDate) => {
    if (!expiryDate || !expiryDate.includes('/')) return false;
    const [month, year] = expiryDate.split('/');
    const monthNum = parseInt(month);
    const yearNum = parseInt(year);
    const currentYear = new Date().getFullYear() % 100;
    const currentMonth = new Date().getMonth() + 1;
    
    if (monthNum < 1 || monthNum > 12) return false;
    if (yearNum < currentYear || (yearNum === currentYear && monthNum < currentMonth)) return false;
    return true;
  };

  const validateCVV = (cvv) => {
    return /^\d{3,4}$/.test(cvv);
  };

  const getCardBrand = (cardNumber) => {
    const cleaned = cardNumber.replace(/\s/g, '');
    if (cleaned.startsWith('4')) return 'Visa';
    if (cleaned.startsWith('5') || cleaned.startsWith('2')) return 'Mastercard';
    if (cleaned.startsWith('3')) return 'American Express';
    if (cleaned.startsWith('6')) return 'Discover';
    return 'Unknown';
  };

  const formatExpiryDate = (value) => {
    const v = value.replace(/\D/g, '');
    if (v.length >= 2) {
      return v.substring(0, 2) + '/' + v.substring(2, 4);
    }
    return v;
  };

  const handleCardNumberChange = (e) => {
    const formatted = formatCardNumber(e.target.value);
    setPaymentForm({...paymentForm, cardNumber: formatted});
    
    // Real-time validation
    const isValid = validateCardNumber(formatted);
    setValidationErrors(prev => ({
      ...prev,
      cardNumber: formatted && !isValid ? 'Invalid card number. Try: 4111 1111 1111 1111 (Visa) or 5555 5555 5555 4444 (Mastercard)' : ''
    }));
  };

  const handleExpiryChange = (e) => {
    const formatted = formatExpiryDate(e.target.value);
    setPaymentForm({...paymentForm, expiryDate: formatted});
    
    // Real-time validation
    const isValid = validateExpiryDate(formatted);
    setValidationErrors(prev => ({
      ...prev,
      expiryDate: formatted && !isValid ? 'Invalid expiry date' : ''
    }));
  };

  const handleCVVChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    setPaymentForm({...paymentForm, cvv: value});
    
    // Real-time validation
    const isValid = validateCVV(value);
    setValidationErrors(prev => ({
      ...prev,
      cvv: value && !isValid ? 'Invalid CVV' : ''
    }));
  };

  const handleCardholderNameChange = (e) => {
    const value = e.target.value;
    setPaymentForm({...paymentForm, cardholderName: value});
    
    // Real-time validation
    const isValid = value.trim().length >= 2;
    setValidationErrors(prev => ({
      ...prev,
      cardholderName: value && !isValid ? 'Name must be at least 2 characters' : ''
    }));
  };

  const handleAddPaymentMethod = async () => {
    // Validate card details
    if (!paymentForm.cardNumber || !paymentForm.expiryDate || !paymentForm.cvv || !paymentForm.cardholderName) {
      alert('Please fill in all card details');
      return;
    }

    // Validate each field individually
    const isCardNumberValid = validateCardNumber(paymentForm.cardNumber);
    const isExpiryValid = validateExpiryDate(paymentForm.expiryDate);
    const isCVVValid = validateCVV(paymentForm.cvv);
    const isNameValid = paymentForm.cardholderName.trim().length >= 2;

    if (!isCardNumberValid) {
      alert('Please enter a valid card number');
      return;
    }

    if (!isExpiryValid) {
      alert('Please enter a valid expiry date');
      return;
    }

    if (!isCVVValid) {
      alert('Please enter a valid CVV');
      return;
    }

    if (!isNameValid) {
      alert('Please enter a valid cardholder name');
      return;
    }

    try {
      // Extract card details for processing
      const cardNumber = paymentForm.cardNumber.replace(/\s/g, '');
      const [expMonth, expYear] = paymentForm.expiryDate.split('/');
      
      await api.post('/payment/methods', {
        brand: cardNumber.startsWith('4') ? 'Visa' : cardNumber.startsWith('5') ? 'Mastercard' : 'Unknown',
        last4: cardNumber.slice(-4),
        expMonth: parseInt(expMonth),
        expYear: parseInt(expYear),
        label: paymentForm.cardLabel || 'Card'
      });

      // Reload saved methods
      const { data } = await api.get('/payment/methods');
      if (data.success) {
        setSavedMethods(data.methods);
        setShowPaymentForm(false);
        // Reset form
        setPaymentForm({
          cardNumber: '',
          expiryDate: '',
          cvv: '',
          cardholderName: '',
          saveCard: false,
          cardLabel: ''
        });
        setValidationErrors({
          cardNumber: '',
          expiryDate: '',
          cvv: '',
          cardholderName: ''
        });
        alert('Payment method added successfully!');
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to add payment method. Please try again.';
      alert(errorMessage);
      console.error('Add payment method error:', error);
    }
  };

  const generateOrderReport = (orderData) => {
    const doc = new jsPDF();
    
    // Set font
    doc.setFont('helvetica', 'normal');
    
    // Title
    doc.setFontSize(20);
    doc.text('PetHub Pet Care System', 20, 30);
    doc.setFontSize(16);
    doc.text('Order Confirmation Report', 20, 45);
    
    // Order Details
    doc.setFontSize(12);
    doc.text(`Order Date: ${new Date().toLocaleDateString()}`, 20, 65);
    doc.text(`Order Time: ${new Date().toLocaleTimeString()}`, 20, 75);
    
    // Shipping Information
    doc.setFontSize(14);
    doc.text('Shipping Information', 20, 95);
    doc.setFontSize(12);
    doc.text(`Name: ${shipping.fullName}`, 20, 110);
    doc.text(`Phone: ${shipping.phone}`, 20, 120);
    doc.text(`Address: ${shipping.address}`, 20, 130);
    doc.text(`City: ${shipping.city}`, 20, 140);
    doc.text(`Postal Code: ${shipping.postalCode}`, 20, 150);
    
    // Payment Information
    doc.setFontSize(14);
    doc.text('Payment Information', 20, 170);
    doc.setFontSize(12);
    const selectedCard = savedMethods[selectedCardIdx];
    if (selectedCard) {
      doc.text(`Payment Method: ${selectedCard.label || selectedCard.brand}`, 20, 185);
      doc.text(`Card: •••• ${selectedCard.last4}`, 20, 195);
      doc.text(`Expires: ${selectedCard.expMonth}/${selectedCard.expYear}`, 20, 205);
    }
    
    // Order Items
    doc.setFontSize(14);
    doc.text('Order Items', 20, 225);
    doc.setFontSize(12);
    
    let yPosition = 240;
    items.forEach((item, index) => {
      doc.text(`${index + 1}. ${item.name}`, 20, yPosition);
      doc.text(`   Quantity: ${item.qty}`, 30, yPosition + 8);
      doc.text(`   Price: LKR ${(item.price * item.qty).toFixed(2)}`, 30, yPosition + 16);
      yPosition += 30;
    });
    
    // Total
    doc.setFontSize(14);
    doc.text(`Total Amount: LKR ${total.toFixed(2)}`, 20, yPosition + 10);
    
    // Footer - Add more spacing to prevent overlap
    doc.setFontSize(10);
    doc.text('Thank you for choosing PetHub Pet Care System!', 20, yPosition + 40);
    
    // Save the PDF
    doc.save(`order-report-${Date.now()}.pdf`);
  };

  const handlePay = async () => {
    if (items.length === 0) return;
    
    // Validate required fields
    if (!shipping.fullName || !shipping.phone || !shipping.address || !shipping.city || !shipping.postalCode) {
      alert('Please fill in all shipping details');
      return;
    }

    // Check if payment method is selected
    if (savedMethods.length === 0) {
      alert('Please add a payment method first');
      return;
    }

    setProcessing(true);
    try {
      const paymentData = {
        items: items.map(({ _id, qty }) => ({ productId: _id, qty })),
        total,
        shipping,
        paymentMethod: 'card',
        paymentCard: savedMethods[selectedCardIdx]
      };

      await api.post('/orders', paymentData);
      localStorage.removeItem('cart');
      
      // Generate PDF report
      generateOrderReport(paymentData);
      
      alert('Order placed successfully! PDF report generated.');
      navigate('/orders');
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Payment failed. Please try again.';
      alert(errorMessage);
      console.error('Payment error:', error);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Checkout</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded shadow p-4">
            <h2 className="text-lg font-semibold mb-3">Shipping Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input className="border p-2 rounded" placeholder="Full Name" value={shipping.fullName} onChange={e=>setShipping({...shipping, fullName:e.target.value})} required />
              <input className="border p-2 rounded" placeholder="Phone" value={shipping.phone} onChange={e=>setShipping({...shipping, phone:e.target.value})} required />
              <input className="border p-2 rounded md:col-span-2" placeholder="Address" value={shipping.address} onChange={e=>setShipping({...shipping, address:e.target.value})} required />
              <input className="border p-2 rounded" placeholder="City" value={shipping.city} onChange={e=>setShipping({...shipping, city:e.target.value})} required />
              <input className="border p-2 rounded" placeholder="Postal Code" value={shipping.postalCode} onChange={e=>setShipping({...shipping, postalCode:e.target.value})} required />
            </div>
          </div>

          <div className="bg-white rounded shadow p-4">
            <h2 className="text-lg font-semibold mb-3">Payment Method</h2>
            
            {savedMethods.length > 0 ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium mb-2">Select Payment Method</label>
                  <select 
                    className="border p-2 rounded w-full" 
                    value={selectedCardIdx} 
                    onChange={(e)=>setSelectedCardIdx(Number(e.target.value))}
                  >
                    {savedMethods.map((m, idx)=>(
                      <option key={idx} value={idx}>
                        {m.label || m.brand} •••• {m.last4} (exp {m.expMonth}/{m.expYear})
                      </option>
                    ))}
                  </select>
                </div>
                <button 
                  onClick={() => setShowPaymentForm(true)}
                  className="text-blue-600 text-sm hover:underline"
                >
                  + Add New Payment Method
                </button>
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-gray-500 mb-3">No payment methods added yet</p>
                <button 
                  onClick={() => setShowPaymentForm(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                  Add Payment Method
                </button>
              </div>
            )}

            {showPaymentForm && (
              <div className="mt-4 pt-4 border-t">
                <h3 className="font-medium mb-3">Add New Payment Method</h3>
                <div className="space-y-3">
                  <div>
                    <input 
                      className={`border p-2 rounded w-full ${validationErrors.cardholderName ? 'border-red-500' : ''}`}
                      placeholder="Cardholder Name" 
                      value={paymentForm.cardholderName} 
                      onChange={handleCardholderNameChange}
                      required 
                    />
                    {validationErrors.cardholderName && (
                      <p className="text-red-500 text-sm mt-1">{validationErrors.cardholderName}</p>
                    )}
                  </div>
                  
                  <div>
                    <input 
                      className={`border p-2 rounded w-full ${validationErrors.cardNumber ? 'border-red-500' : ''}`}
                      placeholder="Card Number (4111 1111 1111 1111)" 
                      value={paymentForm.cardNumber} 
                      onChange={handleCardNumberChange}
                      maxLength={19}
                      required 
                    />
                    {validationErrors.cardNumber && (
                      <p className="text-red-500 text-sm mt-1">{validationErrors.cardNumber}</p>
                    )}
                    {paymentForm.cardNumber && !validationErrors.cardNumber && (
                      <p className="text-green-600 text-sm mt-1">✓ {getCardBrand(paymentForm.cardNumber)}</p>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <input 
                        className={`border p-2 rounded w-full ${validationErrors.expiryDate ? 'border-red-500' : ''}`}
                        placeholder="MM/YY" 
                        value={paymentForm.expiryDate} 
                        onChange={handleExpiryChange}
                        maxLength={5}
                        required 
                      />
                      {validationErrors.expiryDate && (
                        <p className="text-red-500 text-sm mt-1">{validationErrors.expiryDate}</p>
                      )}
                    </div>
                    <div>
                      <input 
                        className={`border p-2 rounded w-full ${validationErrors.cvv ? 'border-red-500' : ''}`}
                        placeholder="CVV" 
                        value={paymentForm.cvv} 
                        onChange={handleCVVChange}
                        maxLength={4}
                        required 
                      />
                      {validationErrors.cvv && (
                        <p className="text-red-500 text-sm mt-1">{validationErrors.cvv}</p>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <input 
                      className="border p-2 rounded w-full" 
                      placeholder="Card label (e.g., Personal Card)" 
                      value={paymentForm.cardLabel} 
                      onChange={e=>setPaymentForm({...paymentForm, cardLabel:e.target.value})} 
                    />
                  </div>
                  
                  <div className="flex gap-2">
                    <button 
                      onClick={handleAddPaymentMethod}
                      className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                    >
                      Add Payment Method
                    </button>
                    <button 
                      onClick={() => setShowPaymentForm(false)}
                      className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="bg-white rounded shadow p-4">
            <h2 className="text-lg font-semibold mb-3">Order Summary</h2>
            <div className="divide-y">
              {items.map(i => (
                <div key={i._id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-medium">{i.name}</div>
                    <div className="text-sm text-gray-500">Qty {i.qty}</div>
                  </div>
                  <div>LKR {(((i.price||0)*(i.qty||1))).toFixed(2)}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="font-semibold">Total</span>
              <span className="text-xl font-bold">LKR {total.toFixed(2)}</span>
            </div>
            <div className="mt-4 space-y-2">
              <button 
                disabled={processing || savedMethods.length === 0} 
                onClick={handlePay} 
                className="w-full bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
              >
                {processing ? 'Processing payment...' : savedMethods.length === 0 ? 'Add Payment Method First' : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;


