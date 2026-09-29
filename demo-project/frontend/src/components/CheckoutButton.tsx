import React, { useState } from 'react';
import axios from 'axios';

export const CheckoutButton: React.FC<{ items: any[]; total: number }> = ({ items, total }) => {
  const [loading, setLoading] = useState(false);
  const [orderStatus, setOrderStatus] = useState<string | null>(null);

  const handleCheckout = async () => {
    try {
      setLoading(true);
      const response = await axios.post('/api/v1/orders/checkout', {
        userId: 101,
        items: items,
        totalAmount: total
      });
      setOrderStatus('CONFIRMED');
    } catch (err) {
      setOrderStatus('FAILED');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="checkout-container">
      <button onClick={handleCheckout} disabled={loading} className="btn-primary">
        {loading ? 'Processing Order...' : 'Pay & Confirm Order'}
      </button>
      {orderStatus && <p className="status-label">Order Status: {orderStatus}</p>}
    </div>
  );
};
