/**
 * TypeScript type definitions for ERC20 Escrow Kit
 */

export interface EscrowOrder {
  id: string;
  seller: string;
  buyer: string;
  token: string;
  tokenSymbol?: string;
  tokenName?: string;
  amount: string;
  price: string;
  isCompleted: boolean;
  isCancelled: boolean;
  createdAt: Date | string;
  expiresAt: Date | string;
  transactionHistory?: TransactionHistoryItem[];
}

export interface TransactionHistoryItem {
  type: 'created' | 'completed' | 'cancelled';
  hash: string;
  timestamp: Date | string;
  blockNumber?: number;
}

export interface TokenInfo {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  balance: string;
  totalSupply?: string;
}

export interface FeeInfo {
  percent: number;
  address: string;
  owner?: string;
}

export interface NetworkInfo {
  id: number;
  name: string;
  symbol: string;
  color: string;
  isSupported?: boolean;
}

export interface WalletState {
  account: string | null;
  isConnected: boolean;
  networkId: number | null;
  balance: string | null;
  provider: any | null;
  signer: any | null;
}

export interface EscrowHookReturn {
  // State
  loading: boolean;
  error: string | null;
  feeInfo: FeeInfo;
  contract: any | null;
  
  // Actions
  createOrder: (tokenAddress: string, amount: string, price: string) => Promise<TransactionResult>;
  completeOrder: (orderId: string, paymentAmount: string) => Promise<TransactionResult>;
  cancelOrder: (orderId: string) => Promise<TransactionResult>;
  
  // Queries
  getOrder: (orderId: string) => Promise<EscrowOrder>;
  getSellerOrders: (sellerAddress: string) => Promise<string[]>;
  getBuyerOrders: (buyerAddress: string) => Promise<string[]>;
  getOrderCount: () => Promise<string>;
  
  // Utilities
  calculateFee: (price: string) => string;
  calculateSellerAmount: (price: string) => string;
  
  // Contract info
  getFeePercent: () => number;
  getFeeAddress: () => string;
  getOwner: () => string;
}

export interface TransactionResult {
  success: boolean;
  hash: string;
  orderId?: string;
  gasUsed?: string;
  blockNumber?: number;
  error?: string;
}

export interface OrderFormData {
  tokenAddress: string;
  amount: string;
  price: string;
  duration?: number;
}

export interface OrderValidationConfig {
  minPrice?: string;
  maxPrice?: string;
  minAmount?: string;
  maxAmount?: string;
}

export interface OrderFilters {
  status: 'all' | 'active' | 'completed' | 'cancelled' | 'expired';
  type: 'all' | 'selling' | 'buying';
  sortBy: 'newest' | 'oldest' | 'price_high' | 'price_low';
}

export interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
}

// Component Props Types
export interface OrderFormProps {
  onSubmit: (data: OrderFormData) => Promise<void>;
  onTokenValidation?: (tokenAddress: string) => Promise<TokenInfo>;
  feeInfo?: FeeInfo;
  loading?: boolean;
  error?: string | null;
  validation?: OrderValidationConfig;
  className?: string;
  buttonText?: string;
  showAdvanced?: boolean;
}

export interface OrderListProps {
  orders?: EscrowOrder[];
  currentAccount?: string;
  onComplete?: (orderId: string, price: string) => Promise<void>;
  onCancel?: (orderId: string) => Promise<void>;
  onRefresh?: () => Promise<void>;
  loading?: boolean;
  error?: string | null;
  className?: string;
  showFilters?: boolean;
  showPagination?: boolean;
  pageSize?: number;
  feeInfo?: FeeInfo;
}

export interface OrderDetailsProps {
  order?: EscrowOrder;
  onComplete?: (orderId: string, price: string) => Promise<void>;
  onCancel?: (orderId: string) => Promise<void>;
  onRefresh?: () => Promise<void>;
  currentAccount?: string;
  feeInfo?: FeeInfo;
  loading?: boolean;
  error?: string | null;
  className?: string;
  showTransactionHistory?: boolean;
}

export interface WalletConnectionProps {
  onConnect?: (account: string) => void;
  onDisconnect?: () => void;
  onNetworkChange?: (networkId: number) => void;
  account?: string | null;
  isConnected?: boolean;
  networkId?: number | null;
  supportedNetworks?: Record<number, NetworkInfo>;
  showNetworkInfo?: boolean;
  showBalance?: boolean;
  className?: string;
  autoConnect?: boolean;
}

// Error Types
export interface EscrowError {
  code: string;
  message: string;
  details?: any;
}

export interface ValidationError {
  field: string;
  message: string;
}

// Contract Event Types
export interface OrderCreatedEvent {
  orderId: string;
  seller: string;
  token: string;
  amount: string;
  price: string;
  expiresAt: string;
}

export interface OrderCompletedEvent {
  orderId: string;
  buyer: string;
  fee: string;
  sellerAmount: string;
}

export interface OrderCancelledEvent {
  orderId: string;
  seller: string;
}

// Configuration Types
export interface EscrowConfig {
  contractAddress: string;
  contractABI: any[];
  supportedNetworks: Record<number, NetworkInfo>;
  defaultNetwork?: number;
  feePercent?: number;
  orderDuration?: number;
}

// Utility Types
export type OrderStatus = 'active' | 'completed' | 'cancelled' | 'expired';
export type UserRole = 'seller' | 'buyer' | 'observer';
export type LoadingState = Record<string, boolean>;

// Constants
export const ORDER_STATUS = {
  ACTIVE: 'active' as const,
  COMPLETED: 'completed' as const,
  CANCELLED: 'cancelled' as const,
  EXPIRED: 'expired' as const,
} as const;

export const USER_ROLE = {
  SELLER: 'seller' as const,
  BUYER: 'buyer' as const,
  OBSERVER: 'observer' as const,
} as const;

export const TRANSACTION_TYPE = {
  CREATED: 'created' as const,
  COMPLETED: 'completed' as const,
  CANCELLED: 'cancelled' as const,
} as const;

// Event Handler Types
export type TokenValidationHandler = (tokenAddress: string) => Promise<TokenInfo>;
export type OrderSubmitHandler = (data: OrderFormData) => Promise<void>;
export type OrderActionHandler = (orderId: string, ...args: any[]) => Promise<void>;
export type WalletEventHandler = (account?: string) => void;
export type NetworkChangeHandler = (networkId: number) => void;

// Export all types as a namespace for easy importing
export namespace EscrowTypes {
  export type Order = EscrowOrder;
  export type Token = TokenInfo;
  export type Fee = FeeInfo;
  export type Network = NetworkInfo;
  export type Wallet = WalletState;
  export type Hook = EscrowHookReturn;
  export type Transaction = TransactionResult;
  export type FormData = OrderFormData;
  export type Validation = OrderValidationConfig;
  export type Filters = OrderFilters;
  export type Pagination = PaginationInfo;
  export type Config = EscrowConfig;
  export type Status = OrderStatus;
  export type Role = UserRole;
  export type Error = EscrowError;
}
