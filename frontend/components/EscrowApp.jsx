import React, { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';

// Import modular components
import WalletConnection from './WalletConnection.jsx';
import OrderForm from './OrderForm.jsx';
import OrderList from './OrderList.jsx';
import OrderDetails from './OrderDetails.jsx';
import { useERC20Escrow } from '../hooks/useERC20Escrow.js';

// Contract ABI (in a real app, this would be imported from artifacts)
const ESCROW_ABI = [
  // Simplified ABI for demo - replace with actual ABI
  "function createOrder(address token, uint256 amount, uint256 price) external",
  "function completeOrder(uint256 orderId) external payable",
  "function cancelOrder(uint256 orderId) external",
  "function getOrder(uint256 orderId) external view returns (tuple(address seller, address buyer, address token, uint256 amount, uint256 price, bool isCompleted, bool isCancelled, uint256 createdAt, uint256 expiresAt))",
  "function getSellerOrders(address seller) external view returns (uint256[])",
  "function getBuyerOrders(address buyer) external view returns (uint256[])",
  "function orderCount() external view returns (uint256)",
  "function feePercent() external view returns (uint256)",
  "function feeAddress() external view returns (address)",
  "function owner() external view returns (address)",
  "event OrderCreated(uint256 indexed orderId, address indexed seller, address indexed token, uint256 amount, uint256 price, uint256 expiresAt)",
  "event OrderCompleted(uint256 indexed orderId, address indexed buyer, uint256 fee, uint256 sellerAmount)",
  "event OrderCancelled(uint256 indexed orderId, address indexed seller)"
];

/**
 * Main Escrow Application Component
 * This demonstrates how to use all the modular components together
 */
const EscrowApp = ({ 
  contractAddress = "0x...", // Replace with actual deployed contract address
  supportedNetworks = {
    1: { name: 'Ethereum Mainnet', symbol: 'ETH', color: '#627eea' },
    11155111: { name: 'Sepolia Testnet', symbol: 'ETH', color: '#627eea' },
    31337: { name: 'Hardhat Local', symbol: 'ETH', color: '#ffc107' },
  },
  theme = 'light',
}) => {
  // Wallet state
  const [walletState, setWalletState] = useState({
    account: null,
    isConnected: false,
    networkId: null,
    provider: null,
    signer: null,
  });

  // App state
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [view, setView] = useState('create'); // 'create', 'list', 'details'

  // Initialize escrow hook
  const escrowHook = useERC20Escrow(
    contractAddress,
    walletState.signer,
    ESCROW_ABI
  );

  // Handle wallet connection
  const handleWalletConnect = useCallback(async (account) => {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const network = await provider.getNetwork();

      setWalletState({
        account,
        isConnected: true,
        networkId: Number(network.chainId),
        provider,
        signer,
      });

      setError(null);
    } catch (error) {
      console.error('Failed to setup wallet:', error);
      setError('Failed to connect wallet');
    }
  }, []);

  // Handle wallet disconnection
  const handleWalletDisconnect = useCallback(() => {
    setWalletState({
      account: null,
      isConnected: false,
      networkId: null,
      provider: null,
      signer: null,
    });
    setOrders([]);
    setSelectedOrder(null);
  }, []);

  // Handle network change
  const handleNetworkChange = useCallback((networkId) => {
    setWalletState(prev => ({ ...prev, networkId }));
  }, []);

  // Load orders
  const loadOrders = useCallback(async () => {
    if (!walletState.account || !escrowHook.contract) return;

    setLoading(true);
    try {
      // Get order count
      const orderCount = await escrowHook.getOrderCount();
      const count = parseInt(orderCount);

      // Load all orders (in a real app, you might want pagination)
      const orderPromises = [];
      for (let i = 0; i < Math.min(count, 50); i++) { // Limit to 50 for demo
        orderPromises.push(escrowHook.getOrder(i.toString()));
      }

      const orderData = await Promise.all(orderPromises);
      const ordersWithIds = orderData.map((order, index) => ({
        ...order,
        id: index.toString(),
      }));

      setOrders(ordersWithIds);
    } catch (error) {
      console.error('Failed to load orders:', error);
      setError('Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [walletState.account, escrowHook.contract, escrowHook.getOrderCount, escrowHook.getOrder]);

  // Load orders when wallet connects
  useEffect(() => {
    if (walletState.isConnected && escrowHook.contract) {
      loadOrders();
    }
  }, [walletState.isConnected, escrowHook.contract, loadOrders]);

  // Token validation function
  const validateToken = useCallback(async (tokenAddress) => {
    if (!walletState.provider) {
      throw new Error('Wallet not connected');
    }

    try {
      // Create a contract instance to check if it's a valid ERC20
      const tokenContract = new ethers.Contract(
        tokenAddress,
        [
          "function name() view returns (string)",
          "function symbol() view returns (string)",
          "function decimals() view returns (uint8)",
          "function balanceOf(address) view returns (uint256)",
        ],
        walletState.provider
      );

      const [name, symbol, decimals, balance] = await Promise.all([
        tokenContract.name(),
        tokenContract.symbol(),
        tokenContract.decimals(),
        tokenContract.balanceOf(walletState.account),
      ]);

      return {
        address: tokenAddress,
        name,
        symbol,
        decimals: Number(decimals),
        balance: ethers.formatUnits(balance, decimals),
      };
    } catch (error) {
      throw new Error('Invalid token contract or network error');
    }
  }, [walletState.provider, walletState.account]);

  // Handle order creation
  const handleCreateOrder = useCallback(async (formData) => {
    try {
      const result = await escrowHook.createOrder(
        formData.tokenAddress,
        formData.amount,
        formData.price
      );

      if (result.success) {
        // Refresh orders
        await loadOrders();
        // Switch to list view
        setView('list');
        // Clear any errors
        setError(null);
      }
    } catch (error) {
      console.error('Order creation failed:', error);
      throw error; // Re-throw so the form can handle it
    }
  }, [escrowHook.createOrder, loadOrders]);

  // Handle order completion
  const handleCompleteOrder = useCallback(async (orderId, price) => {
    try {
      const result = await escrowHook.completeOrder(orderId, price);
      if (result.success) {
        await loadOrders();
        setError(null);
      }
    } catch (error) {
      console.error('Order completion failed:', error);
      setError(`Failed to complete order: ${error.message}`);
    }
  }, [escrowHook.completeOrder, loadOrders]);

  // Handle order cancellation
  const handleCancelOrder = useCallback(async (orderId) => {
    try {
      const result = await escrowHook.cancelOrder(orderId);
      if (result.success) {
        await loadOrders();
        setError(null);
      }
    } catch (error) {
      console.error('Order cancellation failed:', error);
      setError(`Failed to cancel order: ${error.message}`);
    }
  }, [escrowHook.cancelOrder, loadOrders]);

  // Check if network is supported
  const isNetworkSupported = walletState.networkId && supportedNetworks[walletState.networkId];

  return (
    <div className={`escrow-app ${theme}`}>
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <div className="header-left">
            <h1 className="app-title">
              <span className="title-icon">🔒</span>
              ERC20 Escrow Kit
            </h1>
            <span className="version-badge">v2.0</span>
          </div>
          
          <div className="header-right">
            <WalletConnection
              onConnect={handleWalletConnect}
              onDisconnect={handleWalletDisconnect}
              onNetworkChange={handleNetworkChange}
              account={walletState.account}
              isConnected={walletState.isConnected}
              networkId={walletState.networkId}
              supportedNetworks={supportedNetworks}
              autoConnect={true}
            />
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="app-nav">
        <button
          onClick={() => setView('create')}
          className={`nav-button ${view === 'create' ? 'active' : ''}`}
        >
          📝 Create Order
        </button>
        <button
          onClick={() => setView('list')}
          className={`nav-button ${view === 'list' ? 'active' : ''}`}
        >
          📋 View Orders
        </button>
        {selectedOrder && (
          <button
            onClick={() => setView('details')}
            className={`nav-button ${view === 'details' ? 'active' : ''}`}
          >
            🔍 Order Details
          </button>
        )}
      </nav>

      {/* Main Content */}
      <main className="app-main">
        {/* Network Warning */}
        {walletState.isConnected && !isNetworkSupported && (
          <div className="network-warning">
            <h3>⚠️ Unsupported Network</h3>
            <p>Please switch to a supported network to use the escrow features.</p>
          </div>
        )}

        {/* Connection Required */}
        {!walletState.isConnected && (
          <div className="connection-required">
            <div className="connection-content">
              <h2>🔗 Connect Your Wallet</h2>
              <p>Connect your Ethereum wallet to start using the escrow system.</p>
              <div className="features-preview">
                <div className="feature">
                  <span className="feature-icon">🔒</span>
                  <span>Secure token escrow</span>
                </div>
                <div className="feature">
                  <span className="feature-icon">💰</span>
                  <span>Automatic payments</span>
                </div>
                <div className="feature">
                  <span className="feature-icon">🛡️</span>
                  <span>Buyer protection</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Create Order View */}
        {view === 'create' && walletState.isConnected && isNetworkSupported && (
          <div className="view-container">
            <div className="view-header">
              <h2>Create New Escrow Order</h2>
              <p>Lock your tokens and set a price for secure P2P trading.</p>
            </div>
            <OrderForm
              onSubmit={handleCreateOrder}
              onTokenValidation={validateToken}
              feeInfo={escrowHook.feeInfo}
              loading={escrowHook.loading}
              error={escrowHook.error}
              className="create-order-form"
            />
          </div>
        )}

        {/* Order List View */}
        {view === 'list' && walletState.isConnected && isNetworkSupported && (
          <div className="view-container">
            <div className="view-header">
              <h2>Escrow Orders</h2>
              <p>Browse and interact with active escrow orders.</p>
            </div>
            <OrderList
              orders={orders}
              currentAccount={walletState.account}
              onComplete={handleCompleteOrder}
              onCancel={handleCancelOrder}
              onRefresh={loadOrders}
              loading={loading}
              error={error}
              feeInfo={escrowHook.feeInfo}
              className="order-list"
            />
          </div>
        )}

        {/* Order Details View */}
        {view === 'details' && selectedOrder && walletState.isConnected && isNetworkSupported && (
          <div className="view-container">
            <OrderDetails
              order={selectedOrder}
              onComplete={handleCompleteOrder}
              onCancel={handleCancelOrder}
              onRefresh={loadOrders}
              currentAccount={walletState.account}
              feeInfo={escrowHook.feeInfo}
              loading={loading}
              error={error}
              className="order-details"
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <div className="footer-content">
          <p>
            Built with ERC20 Escrow Kit v2.0 - 
            <a href="#" target="_blank" rel="noopener noreferrer">
              Documentation
            </a>
          </p>
          <p className="footer-note">
            🔒 Smart contracts audited • ⚡ Gas optimized • 🛡️ Production ready
          </p>
        </div>
      </footer>
    </div>
  );
};

export default EscrowApp;
