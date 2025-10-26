import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = 'http://localhost:5000/api';

function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [cart, setCart] = useState([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  
  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  // Products data
  const products = [
    { id: 1, name: 'Wireless Headphones', price: 79.99, description: 'High-quality audio experience' },
    { id: 2, name: 'Smart Watch', price: 199.99, description: 'Track your fitness goals' },
    { id: 3, name: 'Laptop Stand', price: 49.99, description: 'Ergonomic design for comfort' }
  ];

  // Check if user is logged in on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    }
  }, []);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API_URL}/auth/me`);
      setUser(response.data.user);
      setIsLoggedIn(true);
    } catch (error) {
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
    }
  };

  // Add to cart
  const addToCart = (product) => {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      setCart(cart.map(item => 
        item.id === product.id 
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  // Remove from cart
  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
  };

  // Update quantity
  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity === 0) {
      removeFromCart(productId);
    } else {
      setCart(cart.map(item =>
        item.id === productId ? { ...item, quantity: newQuantity } : item
      ));
    }
  };

  // Calculate total
  const getTotal = () => {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2);
  };

  // Handle authentication
  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    
    try {
      if (authMode === 'signup') {
        const response = await axios.post(`${API_URL}/auth/register`, {
          name,
          email,
          password
        });
        
        localStorage.setItem('token', response.data.token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
        setUser(response.data.user);
        setIsLoggedIn(true);
        setShowAuthModal(false);
        resetForm();
      } else {
        const response = await axios.post(`${API_URL}/auth/login`, {
          email,
          password
        });
        
        localStorage.setItem('token', response.data.token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
        setUser(response.data.user);
        setIsLoggedIn(true);
        setShowAuthModal(false);
        resetForm();
      }
    } catch (error) {
      setError(error.response?.data?.error || 'An error occurred');
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
    setIsLoggedIn(false);
    setCart([]);
  };

  // Reset form
  const resetForm = () => {
    setEmail('');
    setPassword('');
    setName('');
    setError('');
  };

  // Checkout
  const handleCheckout = async () => {
    if (!isLoggedIn) {
      alert('Please login to checkout');
      setShowAuthModal(true);
      return;
    }

    try {
      const orderItems = cart.map(item => ({
        productId: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      }));

      await axios.post(`${API_URL}/orders`, {
        items: orderItems,
        total: parseFloat(getTotal())
      });

      alert('Order placed successfully!');
      setCart([]);
      setCurrentPage('home');
    } catch (error) {
      alert('Error placing order. Please try again.');
    }
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="container">
          <h1 onClick={() => setCurrentPage('home')}>E-Shop</h1>
          
          <div className="header-actions">
            <button onClick={() => setCurrentPage('cart')} className="cart-btn">
              🛒 Cart {cart.length > 0 && `(${cart.length})`}
            </button>
            
            {isLoggedIn ? (
              <div className="user-section">
                <span>Hi, {user?.name}</span>
                <button onClick={handleLogout} className="btn-secondary">Logout</button>
              </div>
            ) : (
              <button onClick={() => setShowAuthModal(true)} className="btn-primary">
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container main-content">
        {currentPage === 'home' && (
          <div>
            <h2>Our Products</h2>
            <div className="products-grid">
              {products.map(product => (
                <div key={product.id} className="product-card">
                  <div className="product-image">{product.name[0]}</div>
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                  <div className="product-footer">
                    <span className="price">${product.price}</span>
                    <button onClick={() => addToCart(product)} className="btn-primary">
                      Add to Cart
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {currentPage === 'cart' && (
          <div>
            <h2>Shopping Cart</h2>
            {cart.length === 0 ? (
              <div className="empty-cart">
                <p>Your cart is empty</p>
                <button onClick={() => setCurrentPage('home')} className="btn-primary">
                  Continue Shopping
                </button>
              </div>
            ) : (
              <div className="cart-container">
                {cart.map(item => (
                  <div key={item.id} className="cart-item">
                    <div>
                      <h3>{item.name}</h3>
                      <p>${item.price}</p>
                    </div>
                    <div className="cart-item-actions">
                      <button onClick={() => updateQuantity(item.id, item.quantity - 1)}>-</button>
                      <span>{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, item.quantity + 1)}>+</button>
                      <span className="item-total">${(item.price * item.quantity).toFixed(2)}</span>
                      <button onClick={() => removeFromCart(item.id)} className="remove-btn">✕</button>
                    </div>
                  </div>
                ))}
                <div className="cart-total">
                  <h3>Total: ${getTotal()}</h3>
                  <button onClick={handleCheckout} className="btn-primary">Checkout</button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="modal-overlay" onClick={() => setShowAuthModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{authMode === 'login' ? 'Login' : 'Sign Up'}</h2>
            
            {error && <div className="error">{error}</div>}
            
            <form onSubmit={handleAuth}>
              {authMode === 'signup' && (
                <input
                  type="text"
                  placeholder="Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              )}
              
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              
              <button type="submit" className="btn-primary">
                {authMode === 'login' ? 'Login' : 'Sign Up'}
              </button>
            </form>
            
            <p className="auth-toggle">
              {authMode === 'login' ? "Don't have an account? " : "Already have an account? "}
              <span onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setError(''); }}>
                {authMode === 'login' ? 'Sign Up' : 'Login'}
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;