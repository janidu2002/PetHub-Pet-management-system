import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const Payment = () => {
  const [methods, setMethods] = useState([]);
  const [form, setForm] = useState({ brand: '', last4: '', expMonth: '', expYear: '', label: '' });
  const [cartItems, setCartItems] = useState([]);
  const [cartTotal, setCartTotal] = useState(0);

  const load = async () => {
    try {
      const { data } = await api.get('/payment/methods');
      if (data.success) setMethods(data.methods);
    } catch {}
  };

  useEffect(() => { 
    load(); 
    // Load cart items
    const raw = localStorage.getItem('cart') || '[]';
    const cart = JSON.parse(raw);
    setCartItems(cart);
    setCartTotal(cart.reduce((sum, i) => sum + (i.price || 0) * (i.qty || 1), 0));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      // Only masked metadata; never send raw card number/CVV in production
      await api.post('/payment/methods', {
        brand: form.brand,
        last4: form.last4,
        expMonth: Number(form.expMonth),
        expYear: Number(form.expYear),
        label: form.label
      });
      setForm({ brand: '', last4: '', expMonth: '', expYear: '', label: '' });
      await load();
      alert('Card saved');
    } catch (e) {
      alert('Failed to save card');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Cart Section */}
        <div>
          <h1 className="text-2xl font-bold mb-4">Cart Items</h1>
          {cartItems.length === 0 ? (
            <div className="bg-white rounded shadow p-6 text-center">
              <p className="text-gray-500 mb-4">Your cart is empty</p>
              <Link to="/shop" className="bg-blue-600 text-white px-4 py-2 rounded">Go Shopping</Link>
            </div>
          ) : (
            <div className="bg-white rounded shadow p-4 mb-6">
              <div className="space-y-3">
                {cartItems.map(item => (
                  <div key={item._id} className="flex items-center justify-between border-b pb-3">
                    <div className="flex-1">
                      <div className="font-medium">{item.name}</div>
                      <div className="text-sm text-gray-500">Qty: {item.qty} × LKR {(item.price || 0).toFixed(2)}</div>
                    </div>
                    <div className="font-semibold">LKR {((item.price || 0) * (item.qty || 1)).toFixed(2)}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t pt-4">
                <span className="text-lg font-bold">Total: LKR {cartTotal.toFixed(2)}</span>
                <Link to="/cart" className="bg-green-600 text-white px-4 py-2 rounded">View Cart</Link>
              </div>
            </div>
          )}
        </div>

        {/* Payment Methods Section */}
        <div>
          <h1 className="text-2xl font-bold mb-4">Saved Cards</h1>
          <div className="bg-white rounded shadow p-4 mb-8">
            {methods.length === 0 ? (
              <p>No saved cards.</p>
            ) : (
              <ul className="space-y-2">
                {methods.map((m, idx) => (
                  <li key={m._id || idx} className="flex items-center justify-between gap-2 p-3 border rounded">
                    <div className="flex-1">
                      <div className="font-medium">{m.label || m.brand}</div>
                      <div className="text-sm text-gray-500">
                        Brand: {m.brand} •••• {m.last4} (exp {m.expMonth}/{m.expYear})
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <input
                        className="border p-1 rounded w-32 text-sm"
                        placeholder="Edit label"
                        defaultValue={m.label}
                        onBlur={async (e)=>{
                          try{ await api.put(`/payment/methods/${m._id}`, { label: e.target.value }); await load(); }catch{}
                        }}
                      />
                      <button className="text-red-600 text-sm" onClick={async()=>{ try{ await api.delete(`/payment/methods/${m._id}`); await load(); }catch{} }}>Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <h2 className="text-xl font-semibold mb-2">Add Card (demo)</h2>
          <form onSubmit={save} className="grid grid-cols-1 gap-4 bg-white rounded shadow p-4">
            <input placeholder="Brand (Visa/Mastercard)" value={form.brand} onChange={e=>setForm({...form, brand:e.target.value})} className="border p-2 rounded" required />
            <input placeholder="Last 4 digits" value={form.last4} onChange={e=>setForm({...form, last4:e.target.value})} className="border p-2 rounded" required maxLength={4} />
            <div className="grid grid-cols-2 gap-4">
              <input placeholder="Exp Month (MM)" value={form.expMonth} onChange={e=>setForm({...form, expMonth:e.target.value})} className="border p-2 rounded" required />
              <input placeholder="Exp Year (YYYY)" value={form.expYear} onChange={e=>setForm({...form, expYear:e.target.value})} className="border p-2 rounded" required />
            </div>
            <input placeholder="Label (e.g., Personal)" value={form.label} onChange={e=>setForm({...form, label:e.target.value})} className="border p-2 rounded" />
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">Save Card</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Payment;


