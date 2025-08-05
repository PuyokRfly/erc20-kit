import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { ethers } from 'ethers';

/**
 * Modular Order List Component
 * @param {Object} props - Component props
 */
const OrderList = ({
  orders = [],
  currentAccount,
  onComplete,
  onCancel,
  onRefresh,
  loading = false,
  error = null,
  className = '',
  showFilters = true,
  showPagination = true,
  pageSize = 10,
  feeInfo = {},
}) => {
  const [filters, setFilters] = useState({
    status: 'all', // all, active, completed, cancelled, expired
    type: 'all', // all, selling, buying
    sortBy: 'newest', // newest, oldest, price_high, price_low
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [actionLoading, setActionLoading] = useState({});

  // Filter and sort orders
  const filteredOrders = orders
    .filter(order => {
      // Status filter
      if (filters.status !== 'all') {
        const now = new Date();
        const isExpired = new Date(order.expiresAt) < now;
        
        switch (filters.status) {
          case 'active':
            return !order.isCompleted && !order.isCancelled && !isExpired;
          case 'completed':
            return order.isCompleted;
          case 'cancelled':
            return order.isCancelled;
          case 'expired':
            return isExpired && !order.isCompleted && !order.isCancelled;
          default:
            break;
        }
      }

      // Type filter (based on current user's role)
      if (filters.type !== 'all' && currentAccount) {
        switch (filters.type) {
          case 'selling':
            return order.seller.toLowerCase() === currentAccount.toLowerCase();
          case 'buying':
            return order.buyer.toLowerCase() === currentAccount.toLowerCase();
          default:
            break;
        }
      }

      return true;
    })
    .sort((a, b) => {
      switch (filters.sortBy) {
        case 'oldest':
          return new Date(a.createdAt) - new Date(b.createdAt);
        case 'price_high':
          return parseFloat(b.price) - parseFloat(a.price);
        case 'price_low':
          return parseFloat(a.price) - parseFloat(b.price);
        case 'newest':
        default:
          return new Date(b.createdAt) - new Date(a.createdAt);
      }
    });

  // Pagination
  const totalPages = Math.ceil(filteredOrders.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedOrders = showPagination 
    ? filteredOrders.slice(startIndex, startIndex + pageSize)
    : filteredOrders;

  // Handle filter changes
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1); // Reset to first page
  };

  // Handle order actions
  const handleOrderAction = async (action, orderId, ...args) => {
    setActionLoading(prev => ({ ...prev, [orderId]: true }));
    
    try {
      if (action === 'complete' && onComplete) {
        await onComplete(orderId, ...args);
      } else if (action === 'cancel' && onCancel) {
        await onCancel(orderId);
      }
      
      // Refresh orders after successful action
      if (onRefresh) {
        await onRefresh();
      }
    } catch (error) {
      console.error(`Failed to ${action} order:`, error);
    } finally {
      setActionLoading(prev => ({ ...prev, [orderId]: false }));
    }
  };

  // Format date
  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Get order status
  const getOrderStatus = (order) => {
    const now = new Date();
    const isExpired = new Date(order.expiresAt) < now;
    
    if (order.isCompleted) return { status: 'completed', color: 'green' };
    if (order.isCancelled) return { status: 'cancelled', color: 'red' };
    if (isExpired) return { status: 'expired', color: 'orange' };
    return { status: 'active', color: 'blue' };
  };

  // Calculate fee
  const calculateFee = (price) => {
    if (!price || !feeInfo.percent) return '0';
    const priceFloat = parseFloat(price);
    const fee = (priceFloat * feeInfo.percent) / 10000;
    return fee.toFixed(6);
  };

  // Get user role for order
  const getUserRole = (order) => {
    if (!currentAccount) return null;
    const account = currentAccount.toLowerCase();
    if (order.seller.toLowerCase() === account) return 'seller';
    if (order.buyer.toLowerCase() === account) return 'buyer';
    return 'observer';
  };

  return (
    <div className={`order-list-container ${className}`}>
      {/* Header */}
      <div className="order-list-header">
        <div className="header-left">
          <h3 className="order-list-title">Escrow Orders</h3>
          <span className="order-count">
            {filteredOrders.length} order{filteredOrders.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="header-right">
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={loading}
              className="refresh-button"
            >
              {loading ? (
                <div className="spinner small"></div>
              ) : (
                '🔄'
              )}
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="order-filters">
          <div className="filter-group">
            <label>Status:</label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="filter-select"
            >
              <option value="all">All Orders</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          {currentAccount && (
            <div className="filter-group">
              <label>Type:</label>
              <select
                value={filters.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
                className="filter-select"
              >
                <option value="all">All</option>
                <option value="selling">My Sales</option>
                <option value="buying">My Purchases</option>
              </select>
            </div>
          )}

          <div className="filter-group">
            <label>Sort by:</label>
            <select
              value={filters.sortBy}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
              className="filter-select"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="price_high">Price: High to Low</option>
              <option value="price_low">Price: Low to High</option>
            </select>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="error-banner">
          <p>{error}</p>
        </div>
      )}

      {/* Orders List */}
      {paginatedOrders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h4>No orders found</h4>
          <p>
            {filters.status === 'all' 
              ? 'No orders have been created yet.'
              : `No ${filters.status} orders found.`
            }
          </p>
        </div>
      ) : (
        <div className="orders-grid">
          {paginatedOrders.map((order, index) => {
            const { status, color } = getOrderStatus(order);
            const userRole = getUserRole(order);
            const isActionLoading = actionLoading[order.id];
            const canComplete = userRole !== 'seller' && status === 'active';
            const canCancel = userRole === 'seller' && status === 'active';

            return (
              <div key={order.id || index} className="order-card">
                {/* Order Header */}
                <div className="order-header">
                  <div className="order-id">
                    Order #{order.id || index}
                  </div>
                  <div className={`order-status ${color}`}>
                    {status}
                  </div>
                </div>

                {/* Order Details */}
                <div className="order-details">
                  <div className="detail-row">
                    <span className="label">Token:</span>
                    <span className="value">
                      {order.tokenSymbol || order.token?.slice(0, 6) + '...'}
                    </span>
                  </div>
                  
                  <div className="detail-row">
                    <span className="label">Amount:</span>
                    <span className="value">
                      {parseFloat(order.amount).toLocaleString()} 
                      {order.tokenSymbol && ` ${order.tokenSymbol}`}
                    </span>
                  </div>
                  
                  <div className="detail-row">
                    <span className="label">Price:</span>
                    <span className="value price">
                      {order.price} ETH
                    </span>
                  </div>

                  {feeInfo.percent > 0 && (
                    <div className="detail-row">
                      <span className="label">Platform Fee:</span>
                      <span className="value">
                        {calculateFee(order.price)} ETH
                      </span>
                    </div>
                  )}
                  
                  <div className="detail-row">
                    <span className="label">Seller:</span>
                    <span className="value address">
                      {order.seller.slice(0, 6)}...{order.seller.slice(-4)}
                    </span>
                  </div>

                  {order.buyer !== ethers.ZeroAddress && (
                    <div className="detail-row">
                      <span className="label">Buyer:</span>
                      <span className="value address">
                        {order.buyer.slice(0, 6)}...{order.buyer.slice(-4)}
                      </span>
                    </div>
                  )}
                  
                  <div className="detail-row">
                    <span className="label">Created:</span>
                    <span className="value">
                      {formatDate(order.createdAt)}
                    </span>
                  </div>
                  
                  <div className="detail-row">
                    <span className="label">Expires:</span>
                    <span className="value">
                      {formatDate(order.expiresAt)}
                    </span>
                  </div>
                </div>

                {/* Order Actions */}
                <div className="order-actions">
                  {canComplete && (
                    <button
                      onClick={() => handleOrderAction('complete', order.id, order.price)}
                      disabled={isActionLoading}
                      className="action-button complete"
                    >
                      {isActionLoading ? (
                        <div className="spinner small"></div>
                      ) : (
                        '💰'
                      )}
                      Buy Now
                    </button>
                  )}
                  
                  {canCancel && (
                    <button
                      onClick={() => handleOrderAction('cancel', order.id)}
                      disabled={isActionLoading}
                      className="action-button cancel"
                    >
                      {isActionLoading ? (
                        <div className="spinner small"></div>
                      ) : (
                        '❌'
                      )}
                      Cancel
                    </button>
                  )}

                  {userRole && (
                    <div className="role-badge">
                      {userRole === 'seller' ? '🏷️ Selling' : 
                       userRole === 'buyer' ? '🛒 Purchased' : '👁️ Viewing'}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {showPagination && totalPages > 1 && (
        <div className="pagination">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="pagination-button"
          >
            ← Previous
          </button>
          
          <span className="pagination-info">
            Page {currentPage} of {totalPages}
          </span>
          
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="pagination-button"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
};

OrderList.propTypes = {
  orders: PropTypes.array,
  currentAccount: PropTypes.string,
  onComplete: PropTypes.func,
  onCancel: PropTypes.func,
  onRefresh: PropTypes.func,
  loading: PropTypes.bool,
  error: PropTypes.string,
  className: PropTypes.string,
  showFilters: PropTypes.bool,
  showPagination: PropTypes.bool,
  pageSize: PropTypes.number,
  feeInfo: PropTypes.object,
};

export default OrderList;
