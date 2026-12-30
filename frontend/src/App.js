import React, { useState } from 'react';
import './App.css';

function App() {
  const [order, setOrder] = useState({
    order_id: '',
    product: '',
    amount: ''
  });

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const submitOrder = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...order,
          amount: Number(order.amount)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Order submission failed');
      }

      setMessage(`Success! Order ${data.event.data.order_id} Kafka mein publish ho gaya.`);
      setOrder({ order_id: '', product: '', amount: '' });
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <nav className="navbar">
        <div className="brand">Enterprise<span>DevOps</span></div>
        <div className="status"><span className="dot"></span> Application Dashboard</div>
      </nav>

      <main className="container">
        <section className="welcome">
          <p className="eyebrow">CLOUD NATIVE PLATFORM</p>
          <h1>Enterprise DevOps Dashboard</h1>
          <p>Manage orders with FastAPI, Kubernetes and Apache Kafka.</p>
        </section>

        <section className="cards">
          <div className="card">
            <span>Frontend</span>
            <h2>React</h2>
            <p>Application UI</p>
          </div>
          <div className="card">
            <span>Backend</span>
            <h2>FastAPI</h2>
            <p>REST API Service</p>
          </div>
          <div className="card">
            <span>Messaging</span>
            <h2>Kafka</h2>
            <p>Orders Event Stream</p>
          </div>
          <div className="card">
            <span>Orchestration</span>
            <h2>Kubernetes</h2>
            <p>Amazon EKS</p>
          </div>
        </section>

        <section className="order-panel">
          <div>
            <p className="eyebrow">ORDER MANAGEMENT</p>
            <h2>Create New Order</h2>
            <p className="description">Submit an order and publish an event to Kafka.</p>
          </div>

          <form onSubmit={submitOrder}>
            <label>Order ID</label>
            <input
              required
              value={order.order_id}
              placeholder="ORD-1003"
              onChange={e => setOrder({ ...order, order_id: e.target.value })}
            />

            <label>Product</label>
            <input
              required
              value={order.product}
              placeholder="Laptop"
              onChange={e => setOrder({ ...order, product: e.target.value })}
            />

            <label>Amount</label>
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={order.amount}
              placeholder="55000"
              onChange={e => setOrder({ ...order, amount: e.target.value })}
            />

            <button disabled={loading}>
              {loading ? 'Submitting...' : 'Publish Order Event'}
            </button>
          </form>

          {message && <div className="message">{message}</div>}
        </section>

        <footer>Powered by React · FastAPI · Apache Kafka · Amazon EKS</footer>
      </main>
    </div>
  );
}

export default App;
