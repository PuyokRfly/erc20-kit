import { BigNumber } from 'ethers';

export interface Order {
  seller: string;
  buyer: string;
  token: string;
  amount: BigNumber;
  price: BigNumber;
  isCompleted: boolean;
  isCancelled: boolean;
  createdAt: BigNumber;
  expiresAt: BigNumber;
}

export interface OrderFormData {
  tokenAddress: string;
  amount: string;
  price: string;
}

export interface EscrowContractConfig {
  address: string;
  abi: any[];
}

export interface TransactionResult {
  hash: string;
  success: boolean;
  error?: string;
}

export interface UseEscrowReturn {
  // Order operations
  createOrder: (tokenAddress: string, amount: string, price: string) => Promise<TransactionResult>;
  completeOrder: (orderId: number) => Promise<TransactionResult>;
  cancelOrder: (orderId: number) => Promise<TransactionResult>;
  cancelExpiredOrder: (orderId: number) => Promise<TransactionResult>;

  // Data fetching
  getOrder: (orderId: number) => Promise<Order | null>;
  getSellerOrders: (sellerAddress: string) => Promise<number[]>;
  getBuyerOrders: (buyerAddress: string) => Promise<number[]>;

  // Contract info
  getFeePercent: () => Promise<number>;
  getFeeAddress: () => Promise<string>;
  getOrderCount: () => Promise<number>;

  // Loading states
  loading: boolean;
  createOrderLoading: boolean;
  completeOrderLoading: boolean;
  cancelOrderLoading: boolean;
}

export interface EscrowEvent {
  orderId: number;
  seller?: string;
  buyer?: string;
  token?: string;
  amount?: BigNumber;
  price?: BigNumber;
  fee?: BigNumber;
  sellerAmount?: BigNumber;
  expiresAt?: BigNumber;
  blockNumber: number;
  transactionHash: string;
  timestamp: number;
}

export interface OrderListProps {
  orders: Order[];
  loading: boolean;
  onOrderSelect?: (order: Order, orderId: number) => void;
  showActions?: boolean;
  userAddress?: string;
}

export interface OrderCardProps {
  order: Order;
  orderId: number;
  onComplete?: (orderId: number) => void;
  onCancel?: (orderId: number) => void;
  showActions?: boolean;
  userAddress?: string;
}

// Contract ABI for TypeScript
export const ERC20_ESCROW_ABI = [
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
  "function cancelExpiredOrder(uint256 orderId)",

  // Owner functions
  "function updateFeePercent(uint256 newFeePercent)",
  "function updateFeeAddress(address newFeeAddress)",
  "function transferOwnership(address newOwner)",
  "function emergencyWithdraw(address token, uint256 amount)"
] as const;

export const ERC20_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)"
] as const;