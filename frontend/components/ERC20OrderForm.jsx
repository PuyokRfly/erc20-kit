import React, { useState, useEffect } from 'react';
import useERC20Escrow from '../hooks/useERC20Escrow';

/**
 * ERC20OrderForm Component
 * Form for creating new escrow orders
 *
 * @param {Object} props
 * @param {string} props.contractAddress - ERC20Escrow contract address
 * @param {ethers.Signer} props.signer - Ethereum signer
 * @param {Function} props.onOrderCreated - Callback when order is created
 * @param {string} props.className - Additional CSS classes
 */
export default function ERC20OrderForm({
  contractAddress,
  signer,
  onOrderCreated,
  className = ""
}) {
  const [formData, setFormData] = useState({
    tokenAddress: '',
    amount: '',
    price: ''
  });
  const [tokenInfo, setTokenInfo] = useState(null);
  const [errors, setErrors] = useState({});
  const [feeInfo, setFeeInfo] = useState({ percent: 0, address: '' });

  const {
    createOrder,
    createOrderLoading,
    getFeePercent,
    getFeeAddress
  } = useERC20Escrow(contractAddress, signer);

  // Load fee information on component mount
  useEffect(() => {
    const loadFeeInfo = async () => {
      try {
        const [percent, address] = await Promise.all([
          getFeePercent(),
          getFeeAddress()
        ]);
        setFeeInfo({ percent, address });
      } catch (error) {
        console.error('Failed to load fee info:', error);
      }
    };

    if (contractAddress && signer) {
      loadFeeInfo();
    }
  }, [contractAddress, signer, getFeePercent, getFeeAddress]);

  // Load token information when token address changes
  useEffect(() => {
    const loadTokenInfo = async () => {
      if (!formData.tokenAddress || !signer) {
        setTokenInfo(null);
        return;
      }

      try {
        const tokenContract = new (await import('ethers')).ethers.Contract(
          formData.tokenAddress,
          [
            "function name() view returns (string)",
            "function symbol() view returns (string)",
            "function decimals() view returns (uint8)",
            "function balanceOf(address) view returns (uint256)"
          ],
          signer
        );

        const [name, symbol, decimals, balance] = await Promise.all([
          tokenContract.name(),
          tokenContract.symbol(),
          tokenContract.decimals(),
          tokenContract.balanceOf(await signer.getAddress())
        ]);

        setTokenInfo({
          name,
          symbol,
          decimals: parseInt(decimals.toString()),
          balance: balance.toString()
        });

        // Clear token address error if token is valid
        if (errors.tokenAddress) {
          setErrors(prev => ({ ...prev, tokenAddress: '' }));
        }
      } catch (error) {
        console.error('Failed to load token info:', error);
        setTokenInfo(null);
        setErrors(prev => ({
          ...prev,
          tokenAddress: 'Invalid token address or network error'
        }));
      }
    };

    // Debounce token loading
    const timeoutId = setTimeout(loadTokenInfo, 500);
    return () => clearTimeout(timeoutId);
  }, [formData.tokenAddress, signer, errors.tokenAddress]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Validate token address
    if (!formData.tokenAddress) {
      newErrors.tokenAddress = 'Token address is required';
    } else if (!/^0x[a-fA-F0-9]{40}$/.test(formData.tokenAddress)) {
      newErrors.tokenAddress = 'Invalid Ethereum address format';
    }

    // Validate amount
    if (!formData.amount) {
      newErrors.amount = 'Amount is required';
    } else if (isNaN(formData.amount) || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Amount must be a positive number';
    }

    // Validate price
    if (!formData.price) {
      newErrors.price = 'Price is required';
    } else if (isNaN(formData.price) || parseFloat(formData.price) <= 0) {
      newErrors.price = 'Price must be a positive number';
    }

    // Check token balance if token info is available
    if (tokenInfo && formData.amount) {
      try {
        const ethers = require('ethers');
        const requiredAmount = ethers.parseUnits(formData.amount, tokenInfo.decimals);
        const balance = ethers.BigNumber.from(tokenInfo.balance);

        if (balance.lt(requiredAmount)) {
          newErrors.amount = 'Insufficient token balance';
        }
      } catch (error) {
        newErrors.amount = 'Invalid amount format';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      const result = await createOrder(
        formData.tokenAddress,
        formData.amount,
        formData.price
      );

      if (result.success) {
        // Reset form on success
        setFormData({
          tokenAddress: '',
          amount: '',
          price: ''
        });
        setTokenInfo(null);

        // Call success callback
        if (onOrderCreated) {
          onOrderCreated(result);
        }

        alert(`✅ Order created successfully!\nTransaction: ${result.hash}\nOrder ID: ${result.orderId || 'Check transaction logs'}`);
      } else {
        alert(`❌ Failed to create order: ${result.error}`);
      }
    } catch (error) {
      console.error('Submit error:', error);
      alert(`❌ Unexpected error: ${error.message}`);
    }
  };

  const calculateFee = () => {
    if (!formData.price || !feeInfo.percent) return '0';
    const price = parseFloat(formData.price);
    const fee = (price * feeInfo.percent) / 10000;
    return fee.toFixed(6);
  };

  const calculateSellerAmount = () => {
    if (!formData.price || !feeInfo.percent) return formData.price || '0';
    const price = parseFloat(formData.price);
    const fee = (price * feeInfo.percent) / 10000;
    return (price - fee).toFixed(6);
  };

  return (
    <div className={`max-w-md mx-auto p-6 bg-white rounded-lg shadow-lg border border-gray-200 ${className}`}>
      <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
        Create Escrow Order
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Token Address Input */}
        <div>
          <label htmlFor="tokenAddress" className="block text-sm font-medium text-gray-700 mb-2">
            Token Address
          </label>
          <input
            type="text"
            id="tokenAddress"
            name="tokenAddress"
            value={formData.tokenAddress}
            onChange={handleInputChange}
            placeholder="0x..."
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.tokenAddress ? 'border-red-500' : 'border-gray-300'
            }`}
            required
          />
          {errors.tokenAddress && (
            <p className="text-red-500 text-sm mt-1">{errors.tokenAddress}</p>
          )}
          {tokenInfo && (
            <div className="mt-2 p-2 bg-green-50 rounded text-sm">
              <p className="text-green-700">
                ✅ {tokenInfo.name} ({tokenInfo.symbol})
              </p>
              <p className="text-green-600">
                Balance: {(parseFloat(tokenInfo.balance) / Math.pow(10, tokenInfo.decimals)).toFixed(4)} {tokenInfo.symbol}
              </p>
            </div>
          )}
        </div>

        {/* Amount Input */}
        <div>
          <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-2">
            Amount {tokenInfo && `(${tokenInfo.symbol})`}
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
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.amount ? 'border-red-500' : 'border-gray-300'
            }`}
            required
          />
          {errors.amount && (
            <p className="text-red-500 text-sm mt-1">{errors.amount}</p>
          )}
        </div>

        {/* Price Input */}
        <div>
          <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-2">
            Price (ETH)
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
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.price ? 'border-red-500' : 'border-gray-300'
            }`}
            required
          />
          {errors.price && (
            <p className="text-red-500 text-sm mt-1">{errors.price}</p>
          )}
        </div>

        {/* Fee Information */}
        {formData.price && feeInfo.percent > 0 && (
          <div className="bg-blue-50 p-3 rounded-md">
            <h4 className="text-sm font-medium text-blue-900 mb-2">Transaction Breakdown:</h4>
            <div className="space-y-1 text-sm text-blue-800">
              <div className="flex justify-between">
                <span>Total Price:</span>
                <span>{formData.price} ETH</span>
              </div>
              <div className="flex justify-between">
                <span>Platform Fee ({(feeInfo.percent / 100).toFixed(1)}%):</span>
                <span>{calculateFee()} ETH</span>
              </div>
              <div className="flex justify-between font-medium border-t border-blue-200 pt-1">
                <span>You Receive:</span>
                <span>{calculateSellerAmount()} ETH</span>
              </div>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={createOrderLoading || !signer}
          className={`w-full py-3 px-4 rounded-md font-medium text-white transition-colors ${
            createOrderLoading || !signer
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500'
          }`}
        >
          {createOrderLoading ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Creating Order...
            </span>
          ) : (
            'Create Escrow Order'
          )}
        </button>

        {!signer && (
          <p className="text-center text-sm text-red-600">
            Please connect your wallet to create orders
          </p>
        )}
      </form>

      {/* Help Text */}
      <div className="mt-6 text-xs text-gray-500">
        <p className="mb-2">
          <strong>How it works:</strong>
        </p>
        <ol className="list-decimal list-inside space-y-1">
          <li>Your tokens will be locked in the escrow contract</li>
          <li>Buyers can purchase your tokens by paying the specified price</li>
          <li>Payment is automatically distributed to you minus platform fee</li>
          <li>You can cancel the order anytime before it's completed</li>
        </ol>
      </div>
    </div>
  );
}