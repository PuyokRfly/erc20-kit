import { useState, useCallback, useEffect } from 'react';
import { ethers } from 'ethers';

/**
 * Custom hook for interacting with ERC20 Escrow contracts
 * @param {string} contractAddress - The deployed escrow contract address
 * @param {object} signer - Ethers.js signer instance
 * @param {Array} contractABI - Contract ABI array
 * @returns {object} Hook methods and state
 */
export const useERC20Escrow = (contractAddress, signer, contractABI) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [contract, setContract] = useState(null);
  const [feeInfo, setFeeInfo] = useState({ percent: 0, address: '', owner: '' });

  // Initialize contract instance
  useEffect(() => {
    if (contractAddress && signer && contractABI) {
      try {
        const contractInstance = new ethers.Contract(contractAddress, contractABI, signer);
        setContract(contractInstance);
        loadContractInfo(contractInstance);
      } catch (err) {
        setError(`Failed to initialize contract: ${err.message}`);
      }
    }
  }, [contractAddress, signer, contractABI]);

  // Load contract information
  const loadContractInfo = async (contractInstance) => {
    try {
      const [feePercent, feeAddress, owner] = await Promise.all([
        contractInstance.feePercent(),
        contractInstance.feeAddress(),
        contractInstance.owner(),
      ]);
      
      setFeeInfo({
        percent: Number(feePercent),
        address: feeAddress,
        owner: owner,
      });
    } catch (err) {
      console.error('Failed to load contract info:', err);
    }
  };

  // Create a new escrow order
  const createOrder = useCallback(async (tokenAddress, amount, price) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    setLoading(true);
    setError(null);

    try {
      // Validate inputs
      if (!ethers.isAddress(tokenAddress)) {
        throw new Error('Invalid token address');
      }
      
      if (!amount || ethers.toBigInt(amount) <= 0) {
        throw new Error('Amount must be greater than 0');
      }
      
      if (!price || ethers.parseEther(price.toString()) <= 0) {
        throw new Error('Price must be greater than 0');
      }

      const priceWei = ethers.parseEther(price.toString());
      const amountBigInt = ethers.toBigInt(amount);

      // Estimate gas
      const gasEstimate = await contract.createOrder.estimateGas(
        tokenAddress,
        amountBigInt,
        priceWei
      );

      // Add 20% buffer to gas estimate
      const gasLimit = gasEstimate * 120n / 100n;

      // Execute transaction
      const tx = await contract.createOrder(tokenAddress, amountBigInt, priceWei, {
        gasLimit,
      });

      const receipt = await tx.wait();
      
      // Parse OrderCreated event
      const orderCreatedEvent = receipt.logs.find(log => {
        try {
          const parsed = contract.interface.parseLog(log);
          return parsed.name === 'OrderCreated';
        } catch {
          return false;
        }
      });

      let orderId = null;
      if (orderCreatedEvent) {
        const parsed = contract.interface.parseLog(orderCreatedEvent);
        orderId = parsed.args.orderId;
      }

      return {
        success: true,
        hash: receipt.hash,
        orderId: orderId?.toString(),
        gasUsed: receipt.gasUsed?.toString(),
        blockNumber: receipt.blockNumber,
      };
    } catch (err) {
      const errorMessage = err.reason || err.message || 'Transaction failed';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [contract]);

  // Complete an escrow order
  const completeOrder = useCallback(async (orderId, paymentAmount) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    setLoading(true);
    setError(null);

    try {
      const value = ethers.parseEther(paymentAmount.toString());
      
      const gasEstimate = await contract.completeOrder.estimateGas(orderId, { value });
      const gasLimit = gasEstimate * 120n / 100n;

      const tx = await contract.completeOrder(orderId, {
        value,
        gasLimit,
      });

      const receipt = await tx.wait();
      return {
        success: true,
        hash: receipt.hash,
        gasUsed: receipt.gasUsed?.toString(),
        blockNumber: receipt.blockNumber,
      };
    } catch (err) {
      const errorMessage = err.reason || err.message || 'Transaction failed';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [contract]);

  // Cancel an escrow order
  const cancelOrder = useCallback(async (orderId) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    setLoading(true);
    setError(null);

    try {
      const gasEstimate = await contract.cancelOrder.estimateGas(orderId);
      const gasLimit = gasEstimate * 120n / 100n;

      const tx = await contract.cancelOrder(orderId, { gasLimit });
      const receipt = await tx.wait();
      
      return {
        success: true,
        hash: receipt.hash,
        gasUsed: receipt.gasUsed?.toString(),
        blockNumber: receipt.blockNumber,
      };
    } catch (err) {
      const errorMessage = err.reason || err.message || 'Transaction failed';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [contract]);

  // Get order details
  const getOrder = useCallback(async (orderId) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    try {
      const order = await contract.getOrder(orderId);
      return {
        seller: order.seller,
        buyer: order.buyer,
        token: order.token,
        amount: order.amount.toString(),
        price: ethers.formatEther(order.price),
        isCompleted: order.isCompleted,
        isCancelled: order.isCancelled,
        createdAt: new Date(Number(order.createdAt) * 1000),
        expiresAt: new Date(Number(order.expiresAt) * 1000),
      };
    } catch (err) {
      throw new Error(`Failed to get order: ${err.message}`);
    }
  }, [contract]);

  // Get orders by seller
  const getSellerOrders = useCallback(async (sellerAddress) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    try {
      const orderIds = await contract.getSellerOrders(sellerAddress);
      return orderIds.map(id => id.toString());
    } catch (err) {
      throw new Error(`Failed to get seller orders: ${err.message}`);
    }
  }, [contract]);

  // Get orders by buyer
  const getBuyerOrders = useCallback(async (buyerAddress) => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    try {
      const orderIds = await contract.getBuyerOrders(buyerAddress);
      return orderIds.map(id => id.toString());
    } catch (err) {
      throw new Error(`Failed to get buyer orders: ${err.message}`);
    }
  }, [contract]);

  // Calculate fee for a given price
  const calculateFee = useCallback((price) => {
    if (!price || !feeInfo.percent) return '0';
    const priceFloat = parseFloat(price);
    const fee = (priceFloat * feeInfo.percent) / 10000;
    return fee.toFixed(6);
  }, [feeInfo.percent]);

  // Calculate seller amount after fee
  const calculateSellerAmount = useCallback((price) => {
    if (!price || !feeInfo.percent) return price || '0';
    const priceFloat = parseFloat(price);
    const fee = (priceFloat * feeInfo.percent) / 10000;
    return (priceFloat - fee).toFixed(6);
  }, [feeInfo.percent]);

  // Get current order count
  const getOrderCount = useCallback(async () => {
    if (!contract) {
      throw new Error('Contract not initialized');
    }

    try {
      const count = await contract.orderCount();
      return count.toString();
    } catch (err) {
      throw new Error(`Failed to get order count: ${err.message}`);
    }
  }, [contract]);

  return {
    // State
    loading,
    error,
    feeInfo,
    contract,
    
    // Actions
    createOrder,
    completeOrder,
    cancelOrder,
    
    // Queries
    getOrder,
    getSellerOrders,
    getBuyerOrders,
    getOrderCount,
    
    // Utilities
    calculateFee,
    calculateSellerAmount,
    
    // Contract info
    getFeePercent: () => feeInfo.percent,
    getFeeAddress: () => feeInfo.address,
    getOwner: () => feeInfo.owner,
  };
};

export default useERC20Escrow;
