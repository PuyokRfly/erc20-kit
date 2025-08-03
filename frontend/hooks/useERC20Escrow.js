import { useState, useCallback } from 'react';
import { ethers } from 'ethers';

// ERC20 Escrow ABI
const ERC20_ESCROW_ABI = [
  // Events
  "event OrderCreated(uint256 indexed orderId, address indexed seller, address indexed token, uint256 amount, uint256 price, uint256 expiresAt)",
  "event OrderCompleted(uint256 indexed orderId, address indexed buyer, uint256 fee, uint256 sellerAmount)",
  "event OrderCancelled(uint256 indexed orderId, address indexed seller)",

  // Read functions
  "function orders(uint256) view returns (address seller, address buyer, address token, uint256 amount, uint256 price, bool isCompleted, bool isCancelled, uint256 createdAt, uint256 expiresAt)",
  "function orderCount() view returns (uint256)",
  "function feePercent() view returns (uint256)",
  "function feeAddress() view returns (address)",
  "function getOrder(uint256 orderId) view returns (tuple(address seller, address buyer, address token, uint256 amount, uint256 price, bool isCompleted, bool isCancelled, uint256 createdAt, uint256 expiresAt))",
  "function getSellerOrders(address seller) view returns (uint256[])",
  "function getBuyerOrders(address buyer) view returns (uint256[])",

  // Write functions
  "function createOrder(address token, uint256 amount, uint256 price)",
  "function completeOrder(uint256 orderId) payable",
  "function cancelOrder(uint256 orderId)",
  "function cancelExpiredOrder(uint256 orderId)"
];

// ERC20 Token ABI
const ERC20_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transfer(address to, uint256 amount) returns (bool)"
];

/**
 * React hook for interacting with ERC20Escrow contract
 * @param {string} contractAddress - Address of the deployed ERC20Escrow contract
 * @param {ethers.Signer} signer - Ethereum signer object
 * @returns {Object} Hook methods and state
 */
export default function useERC20Escrow(contractAddress, signer) {
  const [loading, setLoading] = useState(false);
  const [createOrderLoading, setCreateOrderLoading] = useState(false);
  const [completeOrderLoading, setCompleteOrderLoading] = useState(false);
  const [cancelOrderLoading, setCancelOrderLoading] = useState(false);

  // Get contract instance
  const getContract = useCallback(() => {
    if (!contractAddress || !signer) return null;
    return new ethers.Contract(contractAddress, ERC20_ESCROW_ABI, signer);
  }, [contractAddress, signer]);

  // Get ERC20 token contract
  const getTokenContract = useCallback((tokenAddress) => {
    if (!tokenAddress || !signer) return null;
    return new ethers.Contract(tokenAddress, ERC20_ABI, signer);
  }, [signer]);

  /**
   * Create a new escrow order
   * @param {string} tokenAddress - ERC20 token contract address
   * @param {string} amount - Amount of tokens (in token units)
   * @param {string} price - Price in ETH
   * @returns {Promise<Object>} Transaction result
   */
  const createOrder = useCallback(async (tokenAddress, amount, price) => {
    setCreateOrderLoading(true);
    try {
      const contract = getContract();
      const tokenContract = getTokenContract(tokenAddress);

      if (!contract || !tokenContract) {
        throw new Error("Contract not initialized");
      }

      // Get token decimals for proper amount formatting
      const decimals = await tokenContract.decimals();
      const formattedAmount = ethers.parseUnits(amount.toString(), decimals);
      const formattedPrice = ethers.parseEther(price.toString());

      // Check token balance
      const balance = await tokenContract.balanceOf(await signer.getAddress());
      if (balance < formattedAmount) {
        throw new Error("Insufficient token balance");
      }

      // Check allowance
      const allowance = await tokenContract.allowance(await signer.getAddress(), contractAddress);
      if (allowance < formattedAmount) {
        // Request approval first
        console.log("Requesting token approval...");
        const approveTx = await tokenContract.approve(contractAddress, formattedAmount);
        await approveTx.wait();
        console.log("Token approval confirmed");
      }

      // Create the escrow order
      const tx = await contract.createOrder(tokenAddress, formattedAmount, formattedPrice);
      const receipt = await tx.wait();

      // Extract order ID from event logs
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
        orderId = parsed.args.orderId.toString();
      }

      return {
        hash: tx.hash,
        success: true,
        orderId: orderId,
        receipt: receipt
      };
    } catch (error) {
      console.error("Create order failed:", error);
      return {
        hash: null,
        success: false,
        error: error.message
      };
    } finally {
      setCreateOrderLoading(false);
    }
  }, [contractAddress, signer, getContract, getTokenContract]);

  /**
   * Complete an existing escrow order
   * @param {number} orderId - ID of the order to complete
   * @returns {Promise<Object>} Transaction result
   */
  const completeOrder = useCallback(async (orderId) => {
    setCompleteOrderLoading(true);
    try {
      const contract = getContract();
      if (!contract) {
        throw new Error("Contract not initialized");
      }

      // Get order details to determine price
      const order = await contract.getOrder(orderId);
      const price = order.price;

      // Complete the order with payment
      const tx = await contract.completeOrder(orderId, { value: price });
      const receipt = await tx.wait();

      return {
        hash: tx.hash,
        success: true,
        receipt: receipt
      };
    } catch (error) {
      console.error("Complete order failed:", error);
      return {
        hash: null,
        success: false,
        error: error.message
      };
    } finally {
      setCompleteOrderLoading(false);
    }
  }, [getContract]);

  /**
   * Cancel an escrow order
   * @param {number} orderId - ID of the order to cancel
   * @returns {Promise<Object>} Transaction result
   */
  const cancelOrder = useCallback(async (orderId) => {
    setCancelOrderLoading(true);
    try {
      const contract = getContract();
      if (!contract) {
        throw new Error("Contract not initialized");
      }

      const tx = await contract.cancelOrder(orderId);
      const receipt = await tx.wait();

      return {
        hash: tx.hash,
        success: true,
        receipt: receipt
      };
    } catch (error) {
      console.error("Cancel order failed:", error);
      return {
        hash: null,
        success: false,
        error: error.message
      };
    } finally {
      setCancelOrderLoading(false);
    }
  }, [getContract]);

  /**
   * Cancel an expired order
   * @param {number} orderId - ID of the expired order to cancel
   * @returns {Promise<Object>} Transaction result
   */
  const cancelExpiredOrder = useCallback(async (orderId) => {
    setCancelOrderLoading(true);
    try {
      const contract = getContract();
      if (!contract) {
        throw new Error("Contract not initialized");
      }

      const tx = await contract.cancelExpiredOrder(orderId);
      const receipt = await tx.wait();

      return {
        hash: tx.hash,
        success: true,
        receipt: receipt
      };
    } catch (error) {
      console.error("Cancel expired order failed:", error);
      return {
        hash: null,
        success: false,
        error: error.message
      };
    } finally {
      setCancelOrderLoading(false);
    }
  }, [getContract]);

  /**
   * Get order details by ID
   * @param {number} orderId - Order ID
   * @returns {Promise<Object|null>} Order details or null
   */
  const getOrder = useCallback(async (orderId) => {
    setLoading(true);
    try {
      const contract = getContract();
      if (!contract) return null;

      const order = await contract.getOrder(orderId);
      return {
        seller: order.seller,
        buyer: order.buyer,
        token: order.token,
        amount: order.amount,
        price: order.price,
        isCompleted: order.isCompleted,
        isCancelled: order.isCancelled,
        createdAt: order.createdAt,
        expiresAt: order.expiresAt
      };
    } catch (error) {
      console.error("Get order failed:", error);
      return null;
    } finally {
      setLoading(false);
    }
  }, [getContract]);

  /**
   * Get all orders by seller address
   * @param {string} sellerAddress - Seller's address
   * @returns {Promise<number[]>} Array of order IDs
   */
  const getSellerOrders = useCallback(async (sellerAddress) => {
    setLoading(true);
    try {
      const contract = getContract();
      if (!contract) return [];

      const orderIds = await contract.getSellerOrders(sellerAddress);
      return orderIds.map(id => parseInt(id.toString()));
    } catch (error) {
      console.error("Get seller orders failed:", error);
      return [];
    } finally {
      setLoading(false);
    }
  }, [getContract]);

  /**
   * Get all orders by buyer address
   * @param {string} buyerAddress - Buyer's address
   * @returns {Promise<number[]>} Array of order IDs
   */
  const getBuyerOrders = useCallback(async (buyerAddress) => {
    setLoading(true);
    try {
      const contract = getContract();
      if (!contract) return [];

      const orderIds = await contract.getBuyerOrders(buyerAddress);
      return orderIds.map(id => parseInt(id.toString()));
    } catch (error) {
      console.error("Get buyer orders failed:", error);
      return [];
    } finally {
      setLoading(false);
    }
  }, [getContract]);

  /**
   * Get current fee percentage
   * @returns {Promise<number>} Fee percentage in basis points
   */
  const getFeePercent = useCallback(async () => {
    try {
      const contract = getContract();
      if (!contract) return 0;

      const feePercent = await contract.feePercent();
      return parseInt(feePercent.toString());
    } catch (error) {
      console.error("Get fee percent failed:", error);
      return 0;
    }
  }, [getContract]);

  /**
   * Get fee recipient address
   * @returns {Promise<string>} Fee address
   */
  const getFeeAddress = useCallback(async () => {
    try {
      const contract = getContract();
      if (!contract) return "";

      return await contract.feeAddress();
    } catch (error) {
      console.error("Get fee address failed:", error);
      return "";
    }
  }, [getContract]);

  /**
   * Get total number of orders created
   * @returns {Promise<number>} Order count
   */
  const getOrderCount = useCallback(async () => {
    try {
      const contract = getContract();
      if (!contract) return 0;

      const count = await contract.orderCount();
      return parseInt(count.toString());
    } catch (error) {
      console.error("Get order count failed:", error);
      return 0;
    }
  }, [getContract]);

  return {
    // Order operations
    createOrder,
    completeOrder,
    cancelOrder,
    cancelExpiredOrder,

    // Data fetching
    getOrder,
    getSellerOrders,
    getBuyerOrders,

    // Contract info
    getFeePercent,
    getFeeAddress,
    getOrderCount,

    // Loading states
    loading,
    createOrderLoading,
    completeOrderLoading,
    cancelOrderLoading
  };
}