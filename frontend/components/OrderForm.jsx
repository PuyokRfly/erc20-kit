import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { ethers } from 'ethers';

/**
 * Modular Order Creation Form Component
 * @param {Object} props - Component props
 * @param {Function} props.onSubmit - Callback when form is submitted
 * @param {Function} props.onTokenValidation - Callback for token validation
 * @param {Object} props.feeInfo - Fee information object
 * @param {boolean} props.loading - Loading state
 * @param {string} props.error - Error message
 * @param {Object} props.validation - Validation configuration
 * @param {string} props.className - Additional CSS classes
 */
const OrderForm = ({
  onSubmit,
  onTokenValidation,
  feeInfo,
  loading = false,
  error = null,
  validation = {},
  className = '',
  buttonText = 'Create Escrow Order',
  showAdvanced = true,
}) => {
  const [formData, setFormData] = useState({
    tokenAddress: '',
    amount: '',
    price: '',
    duration: '7', // days
  });

  const [tokenInfo, setTokenInfo] = useState(null);
  const [errors, setErrors] = useState({});
  const [isValidating, setIsValidating] = useState(false);

  // Validation configuration with defaults
  const config = {
    minPrice: validation.minPrice || '0.001',
    maxPrice: validation.maxPrice || '100',
    minAmount: validation.minAmount || '1',
    maxAmount: validation.maxAmount || '1000000',
    ...validation,
  };

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }

    // Validate token address on change
    if (name === 'tokenAddress' && value && ethers.isAddress(value)) {
      validateToken(value);
    } else if (name === 'tokenAddress') {
      setTokenInfo(null);
    }
  };

  // Validate token contract
  const validateToken = async (tokenAddress) => {
    if (!onTokenValidation || !ethers.isAddress(tokenAddress)) {
      return;
    }

    setIsValidating(true);
    try {
      const info = await onTokenValidation(tokenAddress);
      setTokenInfo(info);
    } catch (error) {
      setTokenInfo(null);
      setErrors(prev => ({ 
        ...prev, 
        tokenAddress: 'Invalid token contract or network error' 
      }));
    } finally {
      setIsValidating(false);
    }
  };

  // Validate form inputs
  const validateForm = () => {
    const newErrors = {};

    // Token address validation
    if (!formData.tokenAddress) {
      newErrors.tokenAddress = 'Token address is required';
    } else if (!ethers.isAddress(formData.tokenAddress)) {
      newErrors.tokenAddress = 'Invalid Ethereum address format';
    }

    // Amount validation
    if (!formData.amount) {
      newErrors.amount = 'Amount is required';
    } else {
      const amount = parseFloat(formData.amount);
      if (isNaN(amount) || amount <= 0) {
        newErrors.amount = 'Amount must be a positive number';
      } else if (amount < parseFloat(config.minAmount)) {
        newErrors.amount = `Minimum amount is ${config.minAmount}`;
      } else if (amount > parseFloat(config.maxAmount)) {
        newErrors.amount = `Maximum amount is ${config.maxAmount}`;
      }
    }

    // Price validation
    if (!formData.price) {
      newErrors.price = 'Price is required';
    } else {
      const price = parseFloat(formData.price);
      if (isNaN(price) || price <= 0) {
        newErrors.price = 'Price must be a positive number';
      } else if (price < parseFloat(config.minPrice)) {
        newErrors.price = `Minimum price is ${config.minPrice} ETH`;
      } else if (price > parseFloat(config.maxPrice)) {
        newErrors.price = `Maximum price is ${config.maxPrice} ETH`;
      }
    }

    // Token balance validation
    if (tokenInfo && formData.amount) {
      const amount = parseFloat(formData.amount);
      const balance = parseFloat(tokenInfo.balance);
      if (amount > balance) {
        newErrors.amount = `Insufficient balance. Available: ${balance.toFixed(4)} ${tokenInfo.symbol}`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit({
        tokenAddress: formData.tokenAddress,
        amount: formData.amount,
        price: formData.price,
        duration: showAdvanced ? parseInt(formData.duration) : 7,
      });

      // Reset form on success
      setFormData({
        tokenAddress: '',
        amount: '',
        price: '',
        duration: '7',
      });
      setTokenInfo(null);
      setErrors({});
    } catch (error) {
      // Error is handled by parent component
      console.error('Form submission error:', error);
    }
  };

  // Calculate fee
  const calculateFee = () => {
    if (!formData.price || !feeInfo?.percent) return '0';
    const price = parseFloat(formData.price);
    const fee = (price * feeInfo.percent) / 10000;
    return fee.toFixed(6);
  };

  // Calculate seller amount
  const calculateSellerAmount = () => {
    if (!formData.price || !feeInfo?.percent) return formData.price || '0';
    const price = parseFloat(formData.price);
    const fee = (price * feeInfo.percent) / 10000;
    return (price - fee).toFixed(6);
  };

  return (
    <div className={`order-form-container ${className}`}>
      <form onSubmit={handleSubmit} className="order-form">
        {/* Token Address Input */}
        <div className="form-group">
          <label htmlFor="tokenAddress" className="form-label">
            Token Address *
          </label>
          <div className="input-wrapper">
            <input
              type="text"
              id="tokenAddress"
              name="tokenAddress"
              value={formData.tokenAddress}
              onChange={handleInputChange}
              placeholder="0x..."
              className={`form-input ${errors.tokenAddress ? 'error' : ''}`}
              required
            />
            {isValidating && (
              <div className="validation-spinner">
                <div className="spinner"></div>
              </div>
            )}
          </div>
          {errors.tokenAddress && (
            <p className="error-message">{errors.tokenAddress}</p>
          )}
          {tokenInfo && (
            <div className="token-info success">
              <p className="token-details">
                ✅ {tokenInfo.name} ({tokenInfo.symbol})
              </p>
              <p className="token-balance">
                Balance: {parseFloat(tokenInfo.balance).toFixed(4)} {tokenInfo.symbol}
              </p>
            </div>
          )}
        </div>

        {/* Amount Input */}
        <div className="form-group">
          <label htmlFor="amount" className="form-label">
            Amount {tokenInfo && `(${tokenInfo.symbol})`} *
          </label>
          <input
            type="number"
            id="amount"
            name="amount"
            value={formData.amount}
            onChange={handleInputChange}
            placeholder="100"
            step="any"
            min="0"
            className={`form-input ${errors.amount ? 'error' : ''}`}
            required
          />
          {errors.amount && (
            <p className="error-message">{errors.amount}</p>
          )}
        </div>

        {/* Price Input */}
        <div className="form-group">
          <label htmlFor="price" className="form-label">
            Price (ETH) *
          </label>
          <input
            type="number"
            id="price"
            name="price"
            value={formData.price}
            onChange={handleInputChange}
            placeholder="0.1"
            step="0.0001"
            min="0"
            className={`form-input ${errors.price ? 'error' : ''}`}
            required
          />
          {errors.price && (
            <p className="error-message">{errors.price}</p>
          )}
        </div>

        {/* Advanced Options */}
        {showAdvanced && (
          <div className="form-group">
            <label htmlFor="duration" className="form-label">
              Order Duration (days)
            </label>
            <select
              id="duration"
              name="duration"
              value={formData.duration}
              onChange={handleInputChange}
              className="form-select"
            >
              <option value="1">1 day</option>
              <option value="3">3 days</option>
              <option value="7">7 days (default)</option>
              <option value="14">14 days</option>
              <option value="30">30 days</option>
            </select>
          </div>
        )}

        {/* Fee Information */}
        {formData.price && feeInfo?.percent > 0 && (
          <div className="fee-breakdown">
            <h4 className="breakdown-title">Transaction Breakdown:</h4>
            <div className="breakdown-content">
              <div className="breakdown-row">
                <span>Total Price:</span>
                <span>{formData.price} ETH</span>
              </div>
              <div className="breakdown-row">
                <span>Platform Fee ({(feeInfo.percent / 100).toFixed(1)}%):</span>
                <span>{calculateFee()} ETH</span>
              </div>
              <div className="breakdown-row total">
                <span>You Receive:</span>
                <span>{calculateSellerAmount()} ETH</span>
              </div>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="error-banner">
            <p>{error}</p>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || isValidating}
          className={`submit-button ${loading ? 'loading' : ''}`}
        >
          {loading ? (
            <span className="button-loading">
              <div className="button-spinner"></div>
              Creating Order...
            </span>
          ) : (
            buttonText
          )}
        </button>
      </form>

      {/* Help Text */}
      <div className="help-section">
        <h4 className="help-title">How it works:</h4>
        <ol className="help-list">
          <li>Your tokens will be locked in the escrow contract</li>
          <li>Buyers can purchase your tokens by paying the specified price</li>
          <li>Payment is automatically distributed to you minus platform fee</li>
          <li>You can cancel the order anytime before it's completed</li>
        </ol>
      </div>
    </div>
  );
};

OrderForm.propTypes = {
  onSubmit: PropTypes.func.isRequired,
  onTokenValidation: PropTypes.func,
  feeInfo: PropTypes.shape({
    percent: PropTypes.number,
    address: PropTypes.string,
  }),
  loading: PropTypes.bool,
  error: PropTypes.string,
  validation: PropTypes.object,
  className: PropTypes.string,
  buttonText: PropTypes.string,
  showAdvanced: PropTypes.bool,
};

export default OrderForm;
