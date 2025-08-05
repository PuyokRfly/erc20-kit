import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { ethers } from 'ethers';

/**
 * Detailed Order View Component
 * @param {Object} props - Component props
 */
const OrderDetails = ({
  order,
  onComplete,
  onCancel,
  onRefresh,
  currentAccount,
  feeInfo = {},
  loading = false,
  error = null,
  className = '',
  showTransactionHistory = true,
}) => {
  const [actionLoading, setActionLoading] = useState({});
  const [showFullAddresses, setShowFullAddresses] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState('');

  // Update time remaining
  useEffect(() => {
    if (!order) return;

    const updateTimeRemaining = () => {
      const now = new Date();
      const expiry = new Date(order.expiresAt);
      const diff = expiry - now;

      if (diff <= 0) {
        setTimeRemaining('Expired');
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (days > 0) {
        setTimeRemaining(`${days}d ${hours}h ${minutes}m`);
      } else if (hours > 0) {
        setTimeRemaining(`${hours}h ${minutes}m`);
      } else {
        setTimeRemaining(`${minutes}m`);
      }
    };

    updateTimeRemaining();
    const interval = setInterval(updateTimeRemaining, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [order]);

  if (!order) {
    return (
      <div className={`order-details-container ${className}`}>
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h4>No order selected</h4>
          <p>Select an order to view its details.</p>
        </div>
      </div>
    );
  }

  // Get order status
  const getOrderStatus = () => {
    const now = new Date();
    const isExpired = new Date(order.expiresAt) < now;
    
    if (order.isCompleted) return { status: 'completed', color: 'green', icon: '✅' };
    if (order.isCancelled) return { status: 'cancelled', color: 'red', icon: '❌' };
    if (isExpired) return { status: 'expired', color: 'orange', icon: '⏰' };
    return { status: 'active', color: 'blue', icon: '🔄' };
  };

  // Get user role
  const getUserRole = () => {
    if (!currentAccount) return null;
    const account = currentAccount.toLowerCase();
    if (order.seller.toLowerCase() === account) return 'seller';
    if (order.buyer.toLowerCase() === account) return 'buyer';
    return 'observer';
  };

  // Calculate amounts
  const calculateFee = () => {
    if (!order.price || !feeInfo.percent) return '0';
    const priceFloat = parseFloat(order.price);
    const fee = (priceFloat * feeInfo.percent) / 10000;
    return fee.toFixed(6);
  };

  const calculateSellerAmount = () => {
    if (!order.price || !feeInfo.percent) return order.price || '0';
    const priceFloat = parseFloat(order.price);
    const fee = (priceFloat * feeInfo.percent) / 10000;
    return (priceFloat - fee).toFixed(6);
  };

  // Handle actions
  const handleAction = async (action, ...args) => {
    setActionLoading(prev => ({ ...prev, [action]: true }));
    
    try {
      if (action === 'complete' && onComplete) {
        await onComplete(order.id, ...args);
      } else if (action === 'cancel' && onCancel) {
        await onCancel(order.id);
      }
      
      if (onRefresh) {
        await onRefresh();
      }
    } catch (error) {
      console.error(`Failed to ${action} order:`, error);
    } finally {
      setActionLoading(prev => ({ ...prev, [action]: false }));
    }
  };

  // Format address
  const formatAddress = (address, full = false) => {
    if (!address) return '';
    if (full || showFullAddresses) return address;
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  // Format date
  const formatDate = (date, includeTime = true) => {
    const options = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    };
    
    if (includeTime) {
      options.hour = '2-digit';
      options.minute = '2-digit';
      options.second = '2-digit';
    }
    
    return new Date(date).toLocaleDateString('en-US', options);
  };

  const { status, color, icon } = getOrderStatus();
  const userRole = getUserRole();
  const canComplete = userRole !== 'seller' && status === 'active';
  const canCancel = userRole === 'seller' && status === 'active';

  return (
    <div className={`order-details-container ${className}`}>
      {/* Header */}
      <div className="order-header">
        <div className="header-left">
          <h2 className="order-title">
            Order #{order.id}
            <span className={`status-badge ${color}`}>
              {icon} {status}
            </span>
          </h2>
        </div>
        <div className="header-right">
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={loading}
              className="refresh-button"
              title="Refresh order data"
            >
              {loading ? <div className="spinner small"></div> : '🔄'}
            </button>
          )}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="error-banner">
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* Main Content */}
      <div className="order-content">
        {/* Basic Information */}
        <div className="info-section">
          <h3 className="section-title">Order Information</h3>
          <div className="info-grid">
            <div className="info-item">
              <label>Token Contract:</label>
              <div className="value">
                <span className="address-value">
                  {formatAddress(order.token)}
                </span>
                <button
                  onClick={() => navigator.clipboard.writeText(order.token)}
                  className="copy-button"
                  title="Copy token address"
                >
                  📋
                </button>
              </div>
            </div>

            <div className="info-item">
              <label>Token Amount:</label>
              <div className="value amount">
                {parseFloat(order.amount).toLocaleString()}
                {order.tokenSymbol && ` ${order.tokenSymbol}`}
              </div>
            </div>

            <div className="info-item">
              <label>Price:</label>
              <div className="value price">
                {order.price} ETH
              </div>
            </div>

            <div className="info-item">
              <label>Created:</label>
              <div className="value">
                {formatDate(order.createdAt)}
              </div>
            </div>

            <div className="info-item">
              <label>Expires:</label>
              <div className="value">
                {formatDate(order.expiresAt)}
                {status === 'active' && (
                  <span className="time-remaining">
                    ({timeRemaining} remaining)
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Participants */}
        <div className="info-section">
          <h3 className="section-title">Participants</h3>
          <div className="participants">
            <div className="participant">
              <div className="participant-header">
                <span className="role-badge seller">🏷️ Seller</span>
                {userRole === 'seller' && <span className="you-badge">You</span>}
              </div>
              <div className="participant-address">
                <span className="address-value">
                  {formatAddress(order.seller)}
                </span>
                <button
                  onClick={() => navigator.clipboard.writeText(order.seller)}
                  className="copy-button"
                  title="Copy seller address"
                >
                  📋
                </button>
              </div>
            </div>

            {order.buyer !== ethers.ZeroAddress && (
              <div className="participant">
                <div className="participant-header">
                  <span className="role-badge buyer">🛒 Buyer</span>
                  {userRole === 'buyer' && <span className="you-badge">You</span>}
                </div>
                <div className="participant-address">
                  <span className="address-value">
                    {formatAddress(order.buyer)}
                  </span>
                  <button
                    onClick={() => navigator.clipboard.writeText(order.buyer)}
                    className="copy-button"
                    title="Copy buyer address"
                  >
                    📋
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="address-toggle">
            <label>
              <input
                type="checkbox"
                checked={showFullAddresses}
                onChange={(e) => setShowFullAddresses(e.target.checked)}
              />
              Show full addresses
            </label>
          </div>
        </div>

        {/* Financial Breakdown */}
        {(feeInfo.percent > 0 || userRole === 'seller') && (
          <div className="info-section">
            <h3 className="section-title">Financial Breakdown</h3>
            <div className="breakdown">
              <div className="breakdown-row">
                <span>Total Price:</span>
                <span className="amount">{order.price} ETH</span>
              </div>
              
              {feeInfo.percent > 0 && (
                <div className="breakdown-row">
                  <span>Platform Fee ({(feeInfo.percent / 100).toFixed(1)}%):</span>
                  <span className="amount fee">-{calculateFee()} ETH</span>
                </div>
              )}
              
              <div className="breakdown-row total">
                <span>Seller Receives:</span>
                <span className="amount">{calculateSellerAmount()} ETH</span>
              </div>

              {userRole === 'buyer' && (
                <div className="breakdown-note">
                  <small>💡 You will pay exactly {order.price} ETH</small>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="actions-section">
          <h3 className="section-title">Actions</h3>
          <div className="actions">
            {canComplete && (
              <button
                onClick={() => handleAction('complete', order.price)}
                disabled={actionLoading.complete}
                className="action-button complete"
              >
                {actionLoading.complete ? (
                  <div className="spinner"></div>
                ) : (
                  <>💰 Buy for {order.price} ETH</>
                )}
              </button>
            )}

            {canCancel && (
              <button
                onClick={() => handleAction('cancel')}
                disabled={actionLoading.cancel}
                className="action-button cancel"
              >
                {actionLoading.cancel ? (
                  <div className="spinner"></div>
                ) : (
                  <>❌ Cancel Order</>
                )}
              </button>
            )}

            {!canComplete && !canCancel && (
              <div className="no-actions">
                <p>
                  {status === 'completed' && '✅ This order has been completed'}
                  {status === 'cancelled' && '❌ This order has been cancelled'}
                  {status === 'expired' && '⏰ This order has expired'}
                  {status === 'active' && userRole === 'seller' && '👁️ You are viewing your own order'}
                  {status === 'active' && !userRole && '👁️ Connect your wallet to interact with this order'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Transaction History */}
        {showTransactionHistory && order.transactionHistory && (
          <div className="info-section">
            <h3 className="section-title">Transaction History</h3>
            <div className="transaction-history">
              {order.transactionHistory.map((tx, index) => (
                <div key={index} className="transaction-item">
                  <div className="transaction-header">
                    <span className="transaction-type">{tx.type}</span>
                    <span className="transaction-date">{formatDate(tx.timestamp)}</span>
                  </div>
                  <div className="transaction-details">
                    <span className="transaction-hash">
                      {formatAddress(tx.hash)}
                      <button
                        onClick={() => navigator.clipboard.writeText(tx.hash)}
                        className="copy-button small"
                      >
                        📋
                      </button>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

OrderDetails.propTypes = {
  order: PropTypes.object,
  onComplete: PropTypes.func,
  onCancel: PropTypes.func,
  onRefresh: PropTypes.func,
  currentAccount: PropTypes.string,
  feeInfo: PropTypes.object,
  loading: PropTypes.bool,
  error: PropTypes.string,
  className: PropTypes.string,
  showTransactionHistory: PropTypes.bool,
};

export default OrderDetails;
