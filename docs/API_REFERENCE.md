# 📚 ERC20 Escrow Kit - API Reference

## 📋 Table of Contents

1. [Smart Contract API](#smart-contract-api)
2. [Frontend Hook API](#frontend-hook-api)
3. [Component API](#component-api)
4. [Event Reference](#event-reference)
5. [Error Codes](#error-codes)
6. [Type Definitions](#type-definitions)
7. [Integration Examples](#integration-examples)

---

## 🔗 Smart Contract API

### Contract Address
The ERC20Escrow contract implements a secure escrow system for ERC20 tokens with automated fee distribution.

### Constructor

```solidity
constructor(address _feeAddress)
```

**Parameters:**
- `_feeAddress`: Address that will receive platform fees

**Requirements:**
- `_feeAddress` must not be zero address
- Deployer becomes contract owner

---

### State Variables

#### Public Variables

```solidity
uint256 public orderCount;              // Total number of orders created
uint256 public feePercent;              // Fee percentage in basis points (300 = 3%)
address public feeAddress;              // Address receiving fees
uint256 public minOrderValue;           // Minimum order value in wei
uint256 public maxOrderValue;           // Maximum order value in wei
```

#### Constants

```solidity
uint256 public constant MAX_FEE = 1000;        // Maximum 10% fee
uint256 public constant ORDER_DURATION = 7 days; // Default order expiration
uint256 public constant MIN_ESCROW_AMOUNT = 1;   // Minimum token amount
```

#### Mappings

```solidity
mapping(uint256 => Order) public orders;           // Order ID to Order struct
mapping(address => uint256[]) public sellerOrders; // Seller to order IDs
mapping(address => uint256[]) public buyerOrders;  // Buyer to order IDs
mapping(address => bool) public blacklistedTokens; // Token blacklist
```

---

### Structs

#### Order Struct

```solidity
struct Order {
    address seller;        // Address of token seller
    address buyer;         // Address of token buyer (zero until completed)
    address token;         // ERC20 token contract address
    uint256 amount;        // Amount of tokens in escrow
    uint256 price;         // Price in wei (ETH)
    bool isCompleted;      // Order completion status
    bool isCancelled;      // Order cancellation status
    uint256 createdAt;     // Creation timestamp
    uint256 expiresAt;     // Expiration timestamp
}
```

---

### Write Functions

#### createOrder

```solidity
function createOrder(
    address _token,
    uint256 _amount,
    uint256 _price
) external nonReentrant whenNotPaused notBlacklisted(_token)
```

Creates a new escrow order with the specified parameters.

**Parameters:**
- `_token`: ERC20 token contract address
- `_amount`: Amount of tokens to escrow
- `_price`: Price in wei (ETH) for the tokens

**Requirements:**
- Contract must not be paused
- Token must not be blacklisted
- Caller must have sufficient token balance
- Caller must have approved sufficient token allowance
- Price must be within min/max order value limits
- Amount must be greater than MIN_ESCROW_AMOUNT

**Events Emitted:**
- `OrderCreated(orderId, seller, token, amount, price, expiresAt)`

**Gas Cost:** ~250,000 gas

**Example:**
```javascript
// Create order for 100 tokens at 0.1 ETH
await escrow.createOrder(
    "0x...", // token address
    ethers.parseUnits("100", 18), // 100 tokens
    ethers.parseEther("0.1") // 0.1 ETH
);
```

#### completeOrder

```solidity
function completeOrder(uint256 _orderId) 
    external payable 
    validOrderId(_orderId) 
    orderExists(_orderId)
```

Completes an escrow order by paying the required price.

**Parameters:**
- `_orderId`: ID of the order to complete

**Requirements:**
- Order must exist and not be completed or cancelled
- Order must not be expired
- Caller cannot be the seller
- Must send sufficient ETH (>= order price)

**Effects:**
- Transfers tokens to buyer
- Transfers ETH to seller (minus fees)
- Transfers fees to fee recipient
- Refunds excess payment if any
- Marks order as completed

**Events Emitted:**
- `OrderCompleted(orderId, buyer, fee, sellerAmount)`

**Gas Cost:** ~180,000 gas

**Example:**
```javascript
// Complete order with ID 0
await escrow.completeOrder(0, { 
    value: ethers.parseEther("0.1") 
});
```

#### cancelOrder

```solidity
function cancelOrder(uint256 _orderId) 
    external 
    validOrderId(_orderId) 
    orderExists(_orderId)
```

Cancels an order and returns tokens to seller.

**Parameters:**
- `_orderId`: ID of the order to cancel

**Requirements:**
- Only the order seller can cancel
- Order must not be completed or already cancelled

**Effects:**
- Transfers escrowed tokens back to seller
- Marks order as cancelled

**Events Emitted:**
- `OrderCancelled(orderId, seller)`

**Gas Cost:** ~80,000 gas

#### cancelExpiredOrder

```solidity
function cancelExpiredOrder(uint256 _orderId) 
    external 
    validOrderId(_orderId) 
    orderExists(_orderId)
```

Cancels expired orders (can be called by anyone).

**Parameters:**
- `_orderId`: ID of the expired order

**Requirements:**
- Order must exist and not be completed or cancelled
- Current timestamp must be greater than order expiration time

**Gas Cost:** ~85,000 gas

---

### View Functions

#### getOrder

```solidity
function getOrder(uint256 _orderId) 
    external view 
    validOrderId(_orderId) 
    returns (Order memory)
```

Returns complete order details.

**Parameters:**
- `_orderId`: ID of the order to retrieve

**Returns:**
- `Order`: Complete order struct

#### getSellerOrders

```solidity
function getSellerOrders(address _seller) 
    external view 
    returns (uint256[] memory)
```

Returns array of order IDs created by a seller.

**Parameters:**
- `_seller`: Address of the seller

**Returns:**
- `uint256[]`: Array of order IDs

#### getBuyerOrders

```solidity
function getBuyerOrders(address _buyer) 
    external view 
    returns (uint256[] memory)
```

Returns array of order IDs completed by a buyer.

**Parameters:**
- `_buyer`: Address of the buyer

**Returns:**
- `uint256[]`: Array of order IDs

---

### Admin Functions (Owner Only)

#### updateFeePercent

```solidity
function updateFeePercent(uint256 _newFeePercent) external onlyOwner
```

Updates the platform fee percentage.

**Parameters:**
- `_newFeePercent`: New fee percentage in basis points (e.g., 300 = 3%)

**Requirements:**
- Fee cannot exceed MAX_FEE (10%)

#### updateFeeAddress

```solidity
function updateFeeAddress(address _newFeeAddress) external onlyOwner
```

Updates the fee recipient address.

**Parameters:**
- `_newFeeAddress`: New fee recipient address

**Requirements:**
- Address cannot be zero

#### setTokenBlacklist

```solidity
function setTokenBlacklist(address _token, bool _status) external onlyOwner
```

Sets token blacklist status.

**Parameters:**
- `_token`: Token contract address
- `_status`: True to blacklist, false to whitelist

#### updateOrderLimits

```solidity
function updateOrderLimits(uint256 _minValue, uint256 _maxValue) external onlyOwner
```

Updates order value limits.

**Parameters:**
- `_minValue`: New minimum order value
- `_maxValue`: New maximum order value

#### emergencyWithdraw

```solidity
function emergencyWithdraw(address _token, uint256 _amount) external onlyOwner
```

Emergency withdrawal function for stuck tokens.

**Parameters:**
- `_token`: Token contract address
- `_amount`: Amount to withdraw

#### pause / unpause

```solidity
function pause() external onlyOwner
function unpause() external onlyOwner
```

Pause/unpause contract functionality.

---

## ⚛️ Frontend Hook API

### useERC20Escrow Hook

The primary React hook for interacting with the escrow contract.

#### Hook Signature

```javascript
const escrowHook = useERC20Escrow(contractAddress, signer, contractABI);
```

**Parameters:**
- `contractAddress`: String - Deployed contract address
- `signer`: Object - Ethers.js signer instance
- `contractABI`: Array - Contract ABI

#### Returned Object

```javascript
{
  // State
  loading: boolean,
  error: string | null,
  feeInfo: {
    percent: number,
    address: string,
    owner: string
  },
  contract: Contract | null,
  
  // Actions
  createOrder: (tokenAddress, amount, price) => Promise<TransactionResult>,
  completeOrder: (orderId, paymentAmount) => Promise<TransactionResult>,
  cancelOrder: (orderId) => Promise<TransactionResult>,
  
  // Queries
  getOrder: (orderId) => Promise<Order>,
  getSellerOrders: (sellerAddress) => Promise<string[]>,
  getBuyerOrders: (buyerAddress) => Promise<string[]>,
  getOrderCount: () => Promise<string>,
  
  // Utilities
  calculateFee: (price) => string,
  calculateSellerAmount: (price) => string,
  
  // Contract info
  getFeePercent: () => number,
  getFeeAddress: () => string,
  getOwner: () => string
}
```

#### Action Methods

##### createOrder

```javascript
const result = await createOrder(tokenAddress, amount, price);
```

**Parameters:**
- `tokenAddress`: String - ERC20 token contract address
- `amount`: String - Amount of tokens (in token units)
- `price`: String - Price in ETH

**Returns:**
```javascript
{
  success: boolean,
  hash: string,
  orderId?: string,
  gasUsed?: string,
  blockNumber?: number
}
```

**Example:**
```javascript
try {
  const result = await createOrder(
    "0x...", // USDC address
    "1000", // 1000 USDC
    "0.1"   // 0.1 ETH
  );
  console.log("Order created:", result.orderId);
} catch (error) {
  console.error("Failed:", error.message);
}
```

##### completeOrder

```javascript
const result = await completeOrder(orderId, paymentAmount);
```

**Parameters:**
- `orderId`: String - Order ID to complete
- `paymentAmount`: String - Payment amount in ETH

**Returns:**
```javascript
{
  success: boolean,
  hash: string,
  gasUsed?: string,
  blockNumber?: number
}
```

##### cancelOrder

```javascript
const result = await cancelOrder(orderId);
```

**Parameters:**
- `orderId`: String - Order ID to cancel

#### Query Methods

##### getOrder

```javascript
const order = await getOrder(orderId);
```

**Returns:**
```javascript
{
  seller: string,
  buyer: string,
  token: string,
  amount: string,
  price: string, // in ETH
  isCompleted: boolean,
  isCancelled: boolean,
  createdAt: Date,
  expiresAt: Date
}
```

#### Utility Methods

##### calculateFee

```javascript
const fee = calculateFee(price);
```

**Parameters:**
- `price`: String - Price in ETH

**Returns:**
- String - Fee amount in ETH

##### calculateSellerAmount

```javascript
const sellerAmount = calculateSellerAmount(price);
```

**Parameters:**
- `price`: String - Price in ETH

**Returns:**
- String - Amount seller receives after fees

---

## 🎨 Component API

### OrderForm Component

Creates a form for order creation with validation and token verification.

#### Props

```javascript
<OrderForm
  onSubmit={(data) => Promise<void>}
  onTokenValidation={(tokenAddress) => Promise<TokenInfo>}
  feeInfo={{ percent: number, address: string }}
  loading={boolean}
  error={string | null}
  validation={{
    minPrice?: string,
    maxPrice?: string,
    minAmount?: string,
    maxAmount?: string
  }}
  className={string}
  buttonText={string}
  showAdvanced={boolean}
/>
```

#### onSubmit Data Format

```javascript
{
  tokenAddress: string,
  amount: string,
  price: string,
  duration?: number // in days
}
```

#### TokenInfo Format

```javascript
{
  address: string,
  name: string,
  symbol: string,
  decimals: number,
  balance: string
}
```

### OrderList Component

Displays a list of orders with filtering and pagination.

#### Props

```javascript
<OrderList
  orders={Order[]}
  currentAccount={string}
  onComplete={(orderId, price) => Promise<void>}
  onCancel={(orderId) => Promise<void>}
  onRefresh={() => Promise<void>}
  loading={boolean}
  error={string | null}
  className={string}
  showFilters={boolean}
  showPagination={boolean}
  pageSize={number}
  feeInfo={{ percent: number, address: string }}
/>
```

### OrderDetails Component

Shows detailed view of a single order.

#### Props

```javascript
<OrderDetails
  order={Order}
  onComplete={(orderId, price) => Promise<void>}
  onCancel={(orderId) => Promise<void>}
  onRefresh={() => Promise<void>}
  currentAccount={string}
  feeInfo={{ percent: number, address: string }}
  loading={boolean}
  error={string | null}
  className={string}
  showTransactionHistory={boolean}
/>
```

### WalletConnection Component

Handles wallet connection and network management.

#### Props

```javascript
<WalletConnection
  onConnect={(account) => void}
  onDisconnect={() => void}
  onNetworkChange={(networkId) => void}
  account={string | null}
  isConnected={boolean}
  networkId={number | null}
  supportedNetworks={{
    [networkId]: {
      name: string,
      symbol: string,
      color: string
    }
  }}
  showNetworkInfo={boolean}
  showBalance={boolean}
  className={string}
  autoConnect={boolean}
/>
```

---

## 📡 Event Reference

### OrderCreated

Emitted when a new order is created.

```solidity
event OrderCreated(
    uint256 indexed orderId,
    address indexed seller,
    address indexed token,
    uint256 amount,
    uint256 price,
    uint256 expiresAt
);
```

**JavaScript Example:**
```javascript
contract.on('OrderCreated', (orderId, seller, token, amount, price, expiresAt) => {
  console.log(`New order ${orderId} created by ${seller}`);
});
```

### OrderCompleted

Emitted when an order is completed.

```solidity
event OrderCompleted(
    uint256 indexed orderId,
    address indexed buyer,
    uint256 fee,
    uint256 sellerAmount
);
```

### OrderCancelled

Emitted when an order is cancelled.

```solidity
event OrderCancelled(
    uint256 indexed orderId,
    address indexed seller
);
```

### FeeUpdated

Emitted when fee percentage is updated.

```solidity
event FeeUpdated(uint256 oldFee, uint256 newFee);
```

### FeeAddressUpdated

Emitted when fee address is updated.

```solidity
event FeeAddressUpdated(address oldAddress, address newAddress);
```

### TokenBlacklistUpdated

Emitted when token blacklist status changes.

```solidity
event TokenBlacklistUpdated(address indexed token, bool status);
```

---

## ⚠️ Error Codes

### Custom Errors

#### InvalidFeeAddress
Thrown when zero address is provided for fee address.

#### InvalidFeePercent
Thrown when fee percentage exceeds maximum allowed.

#### InvalidOrderValue
Thrown when order value is outside allowed range.

#### TokenIsBlacklisted
Thrown when attempting to use a blacklisted token.

#### InsufficientBalance
Thrown when seller doesn't have enough tokens.

#### InsufficientAllowance
Thrown when contract doesn't have sufficient token allowance.

#### OrderNotFound
Thrown when order ID doesn't exist.

#### OrderAlreadyCompleted
Thrown when trying to interact with completed order.

#### OrderAlreadyCancelled
Thrown when trying to interact with cancelled order.

#### OrderExpired
Thrown when trying to complete expired order.

#### OrderNotExpired
Thrown when trying to cancel non-expired order with cancelExpiredOrder.

#### UnauthorizedCaller
Thrown when caller doesn't have permission for action.

#### PaymentFailed
Thrown when payment transfer fails.

### Standard Errors

#### "Pausable: paused"
Contract is paused and functionality is disabled.

#### "Ownable: caller is not the owner"
Only owner can call this function.

#### "ReentrancyGuard: reentrant call"
Reentrancy attack prevented.

---

## 📊 Type Definitions

### TypeScript Types

```typescript
interface EscrowOrder {
  id: string;
  seller: string;
  buyer: string;
  token: string;
  tokenSymbol?: string;
  amount: string;
  price: string;
  isCompleted: boolean;
  isCancelled: boolean;
  createdAt: Date | string;
  expiresAt: Date | string;
}

interface TokenInfo {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  balance: string;
}

interface FeeInfo {
  percent: number;
  address: string;
  owner?: string;
}

interface TransactionResult {
  success: boolean;
  hash: string;
  orderId?: string;
  gasUsed?: string;
  blockNumber?: number;
}
```

---

## 🔧 Integration Examples

### React Integration

```jsx
import React, { useState, useEffect } from 'react';
import { useERC20Escrow } from './hooks/useERC20Escrow';
import { OrderForm, OrderList } from './components';

function EscrowApp() {
  const [account, setAccount] = useState(null);
  const [signer, setSigner] = useState(null);
  const [orders, setOrders] = useState([]);

  const escrow = useERC20Escrow(CONTRACT_ADDRESS, signer, CONTRACT_ABI);

  // Load orders
  useEffect(() => {
    async function loadOrders() {
      if (!escrow.contract) return;
      
      const count = await escrow.getOrderCount();
      const orderPromises = [];
      
      for (let i = 0; i < count; i++) {
        orderPromises.push(escrow.getOrder(i.toString()));
      }
      
      const orderData = await Promise.all(orderPromises);
      setOrders(orderData);
    }
    
    loadOrders();
  }, [escrow.contract]);

  return (
    <div>
      <OrderForm
        onSubmit={async (data) => {
          const result = await escrow.createOrder(
            data.tokenAddress,
            data.amount,
            data.price
          );
          console.log('Order created:', result.orderId);
        }}
        feeInfo={escrow.feeInfo}
        loading={escrow.loading}
        error={escrow.error}
      />
      
      <OrderList
        orders={orders}
        currentAccount={account}
        onComplete={escrow.completeOrder}
        onCancel={escrow.cancelOrder}
        feeInfo={escrow.feeInfo}
      />
    </div>
  );
}
```

### Backend Integration

```javascript
const express = require('express');
const { ethers } = require('ethers');

const app = express();
const provider = new ethers.JsonRpcProvider(RPC_URL);
const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

// API endpoint to get order
app.get('/api/orders/:id', async (req, res) => {
  try {
    const order = await contract.getOrder(req.params.id);
    res.json({
      id: req.params.id,
      seller: order.seller,
      buyer: order.buyer,
      token: order.token,
      amount: order.amount.toString(),
      price: ethers.formatEther(order.price),
      isCompleted: order.isCompleted,
      isCancelled: order.isCancelled,
      createdAt: new Date(Number(order.createdAt) * 1000),
      expiresAt: new Date(Number(order.expiresAt) * 1000)
    });
  } catch (error) {
    res.status(404).json({ error: 'Order not found' });
  }
});

// Listen for events
contract.on('OrderCreated', (orderId, seller, token, amount, price, expiresAt) => {
  console.log(`New order ${orderId} created`);
  // Store in database, send notifications, etc.
});

app.listen(3000);
```

### Vue.js Integration

```vue
<template>
  <div>
    <OrderForm
      @submit="handleCreateOrder"
      :fee-info="feeInfo"
      :loading="loading"
    />
    
    <OrderList
      :orders="orders"
      :current-account="account"
      @complete="handleCompleteOrder"
      @cancel="handleCancelOrder"
    />
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import { useERC20Escrow } from './composables/useERC20Escrow';

export default {
  setup() {
    const account = ref(null);
    const signer = ref(null);
    const orders = ref([]);
    
    const {
      loading,
      error,
      feeInfo,
      createOrder,
      completeOrder,
      cancelOrder,
      getOrderCount,
      getOrder
    } = useERC20Escrow(CONTRACT_ADDRESS, signer, CONTRACT_ABI);

    const handleCreateOrder = async (data) => {
      const result = await createOrder(
        data.tokenAddress,
        data.amount,
        data.price
      );
      // Refresh orders
      await loadOrders();
    };

    const loadOrders = async () => {
      const count = await getOrderCount();
      const orderPromises = [];
      
      for (let i = 0; i < count; i++) {
        orderPromises.push(getOrder(i.toString()));
      }
      
      orders.value = await Promise.all(orderPromises);
    };

    onMounted(() => {
      loadOrders();
    });

    return {
      account,
      orders,
      loading,
      feeInfo,
      handleCreateOrder,
      handleCompleteOrder: completeOrder,
      handleCancelOrder: cancelOrder
    };
  }
};
</script>
```

---

## 📈 Performance Guidelines

### Gas Optimization Tips

1. **Batch Operations**: Group multiple calls into single transaction when possible
2. **Estimate Gas**: Always estimate gas before transactions
3. **Monitor Gas Prices**: Use gas trackers to find optimal times
4. **Use Events**: Listen to events instead of polling for updates

### Frontend Performance

1. **Lazy Loading**: Load orders on demand
2. **Caching**: Cache order data and invalidate when needed
3. **Pagination**: Implement pagination for large order lists
4. **Debouncing**: Debounce user inputs to reduce API calls

### Error Handling Best Practices

```javascript
try {
  const result = await escrow.createOrder(tokenAddress, amount, price);
  // Success handling
} catch (error) {
  if (error.code === 'INSUFFICIENT_FUNDS') {
    // Handle insufficient funds
  } else if (error.reason?.includes('InsufficientBalance')) {
    // Handle token balance issues
  } else {
    // Generic error handling
  }
}
```

---

This comprehensive API reference provides all the information needed to integrate and use the ERC20 Escrow Kit effectively. For additional examples and advanced usage patterns, see the integration guides and example applications.
