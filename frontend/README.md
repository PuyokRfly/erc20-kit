# ERC20 Escrow Kit - Frontend Components Library

## 🚀 Overview

This is a comprehensive, modular frontend library for the ERC20 Escrow smart contract system. The library provides production-ready React components that can be easily integrated into any DApp to enable secure peer-to-peer ERC20 token trading.

## 📦 Components

### 1. Core Hook

#### `useERC20Escrow`
A powerful custom React hook that handles all smart contract interactions.

**Features:**
- Complete contract interaction (create, complete, cancel orders)
- Automatic gas estimation and error handling
- Fee calculations and contract information
- TypeScript support

**Usage:**
```javascript
import { useERC20Escrow } from './hooks/useERC20Escrow';

const escrowHook = useERC20Escrow(contractAddress, signer, contractABI);
```

### 2. UI Components

#### `OrderForm`
Modular order creation form with comprehensive validation.

**Features:**
- Real-time token validation
- Balance checking
- Fee calculation preview
- Customizable validation rules
- Error handling and loading states

**Props:**
```javascript
<OrderForm
  onSubmit={handleCreateOrder}
  onTokenValidation={validateToken}
  feeInfo={feeInfo}
  loading={loading}
  error={error}
  validation={{ minPrice: '0.001', maxPrice: '100' }}
  className="custom-form"
  buttonText="Create Escrow Order"
  showAdvanced={true}
/>
```

#### `OrderList`
Comprehensive order listing with filtering and pagination.

**Features:**
- Advanced filtering (status, type, sorting)
- Pagination support
- User role detection
- Action buttons (buy, cancel)
- Responsive design

**Props:**
```javascript
<OrderList
  orders={orders}
  currentAccount={account}
  onComplete={handleComplete}
  onCancel={handleCancel}
  onRefresh={loadOrders}
  loading={loading}
  showFilters={true}
  showPagination={true}
  pageSize={10}
  feeInfo={feeInfo}
/>
```

#### `OrderDetails`
Detailed order view with complete information and actions.

**Features:**
- Complete order information
- Time remaining countdown
- Transaction history
- Fee breakdown
- Copy addresses functionality
- Role-based action buttons

**Props:**
```javascript
<OrderDetails
  order={selectedOrder}
  onComplete={handleComplete}
  onCancel={handleCancel}
  onRefresh={loadOrders}
  currentAccount={account}
  feeInfo={feeInfo}
  showTransactionHistory={true}
/>
```

#### `WalletConnection`
Comprehensive wallet connection and management component.

**Features:**
- MetaMask integration
- Multi-network support
- Balance display
- Network switching
- Auto-reconnection
- Error handling

**Props:**
```javascript
<WalletConnection
  onConnect={handleConnect}
  onDisconnect={handleDisconnect}
  onNetworkChange={handleNetworkChange}
  account={account}
  isConnected={isConnected}
  networkId={networkId}
  supportedNetworks={supportedNetworks}
  showNetworkInfo={true}
  showBalance={true}
  autoConnect={true}
/>
```

#### `EscrowApp`
Complete example application demonstrating integration of all components.

**Features:**
- Full application flow
- State management examples
- Error handling patterns
- Navigation between views
- Theme support

## 🎯 Quick Start

### 1. Installation

```bash
npm install ethers react
```

### 2. Basic Integration

```javascript
import React from 'react';
import { EscrowApp } from './components/EscrowApp';

const App = () => {
  return (
    <EscrowApp
      contractAddress="0x742d35Cc6635C0532925a3b8D362544f49DA8e4d"
      supportedNetworks={{
        1: { name: 'Ethereum Mainnet', symbol: 'ETH', color: '#627eea' },
        11155111: { name: 'Sepolia Testnet', symbol: 'ETH', color: '#627eea' }
      }}
      theme="light"
    />
  );
};

export default App;
```

### 3. Custom Integration

```javascript
import React, { useState } from 'react';
import { useERC20Escrow } from './hooks/useERC20Escrow';
import { OrderForm, OrderList, WalletConnection } from './components';

const CustomEscrowApp = () => {
  const [account, setAccount] = useState(null);
  const [signer, setSigner] = useState(null);
  
  const escrowHook = useERC20Escrow(CONTRACT_ADDRESS, signer, CONTRACT_ABI);

  return (
    <div>
      <WalletConnection
        onConnect={setAccount}
        onSigner={setSigner}
      />
      
      <OrderForm
        onSubmit={escrowHook.createOrder}
        feeInfo={escrowHook.feeInfo}
        loading={escrowHook.loading}
      />
      
      <OrderList
        orders={orders}
        onComplete={escrowHook.completeOrder}
        onCancel={escrowHook.cancelOrder}
      />
    </div>
  );
};
```

## 🔧 Configuration

### Contract Configuration

```javascript
const escrowConfig = {
  contractAddress: "0x...",
  contractABI: [...], // Import from artifacts
  supportedNetworks: {
    1: { name: 'Mainnet', symbol: 'ETH', color: '#627eea' },
    11155111: { name: 'Sepolia', symbol: 'ETH', color: '#627eea' }
  },
  defaultNetwork: 11155111,
  feePercent: 300, // 3%
  orderDuration: 7 * 24 * 60 * 60 // 7 days
};
```

### Validation Configuration

```javascript
const validationConfig = {
  minPrice: '0.001',    // Minimum price in ETH
  maxPrice: '100',      // Maximum price in ETH
  minAmount: '1',       // Minimum token amount
  maxAmount: '1000000', // Maximum token amount
};
```

### Theme Configuration

```javascript
const themeConfig = {
  primaryColor: '#3b82f6',
  successColor: '#10b981',
  errorColor: '#ef4444',
  warningColor: '#f59e0b',
  borderRadius: '8px',
  fontFamily: 'Inter, sans-serif'
};
```

## 🎨 Styling

The components use semantic CSS classes that can be easily customized:

```css
/* Main containers */
.order-form-container { }
.order-list-container { }
.order-details-container { }
.wallet-connection { }

/* Form elements */
.form-group { }
.form-label { }
.form-input { }
.form-input.error { }
.error-message { }

/* Buttons */
.submit-button { }
.action-button { }
.action-button.complete { }
.action-button.cancel { }

/* Order cards */
.order-card { }
.order-header { }
.order-details { }
.order-actions { }

/* Status indicators */
.status-badge.green { }
.status-badge.red { }
.status-badge.blue { }
.status-badge.orange { }
```

## 📱 Responsive Design

All components are built with responsive design in mind:

- Mobile-first approach
- Flexible grid layouts
- Touch-friendly buttons
- Readable typography on all devices

## ⚡ Performance

- Optimized re-renders with React.memo
- Efficient state management
- Lazy loading for large order lists
- Debounced input validation
- Minimal bundle size

## 🔒 Security

- Input validation and sanitization
- Address format validation
- Network verification
- Error boundary protection
- Safe contract interactions

## 🛠️ TypeScript Support

Complete TypeScript definitions are provided:

```typescript
import { EscrowTypes } from './types';

const order: EscrowTypes.Order = {
  id: '1',
  seller: '0x...',
  buyer: '0x...',
  // ... other properties
};
```

## 📖 API Reference

### Hook Methods

```javascript
const {
  // State
  loading,           // boolean
  error,            // string | null
  feeInfo,          // FeeInfo object
  contract,         // Contract instance
  
  // Actions
  createOrder,      // (token, amount, price) => Promise
  completeOrder,    // (orderId, payment) => Promise
  cancelOrder,      // (orderId) => Promise
  
  // Queries
  getOrder,         // (orderId) => Promise
  getSellerOrders,  // (address) => Promise
  getBuyerOrders,   // (address) => Promise
  
  // Utilities
  calculateFee,     // (price) => string
  calculateSellerAmount, // (price) => string
} = useERC20Escrow(contractAddress, signer, abi);
```

### Event Handling

```javascript
// Listen to contract events
useEffect(() => {
  if (contract) {
    const handleOrderCreated = (orderId, seller, token, amount, price) => {
      console.log('New order created:', { orderId, seller, token, amount, price });
    };

    contract.on('OrderCreated', handleOrderCreated);
    return () => contract.off('OrderCreated', handleOrderCreated);
  }
}, [contract]);
```

## 🧪 Testing

### Component Testing

```javascript
import { render, screen, fireEvent } from '@testing-library/react';
import { OrderForm } from './components/OrderForm';

test('renders order form', () => {
  render(
    <OrderForm
      onSubmit={jest.fn()}
      feeInfo={{ percent: 300, address: '0x...' }}
    />
  );
  expect(screen.getByText('Create Escrow Order')).toBeInTheDocument();
});
```

### Hook Testing

```javascript
import { renderHook } from '@testing-library/react';
import { useERC20Escrow } from './hooks/useERC20Escrow';

test('initializes with correct state', () => {
  const { result } = renderHook(() => 
    useERC20Escrow(contractAddress, signer, abi)
  );
  
  expect(result.current.loading).toBe(false);
  expect(result.current.error).toBe(null);
});
```

## 🚀 Deployment

### Production Build

```bash
npm run build
```

### Environment Variables

```bash
REACT_APP_CONTRACT_ADDRESS=0x...
REACT_APP_NETWORK_ID=1
REACT_APP_INFURA_PROJECT_ID=...
```

## 📈 Examples

### Complete DApp Example

See `EscrowApp.jsx` for a complete example application that demonstrates:
- Wallet connection flow
- Order creation and management
- Error handling
- State management
- Navigation between views

### Custom Hook Usage

```javascript
const MyEscrowComponent = () => {
  const escrow = useERC20Escrow(contractAddress, signer, abi);
  
  const handleCreateOrder = async () => {
    try {
      const result = await escrow.createOrder(tokenAddress, amount, price);
      if (result.success) {
        console.log('Order created:', result.orderId);
      }
    } catch (error) {
      console.error('Failed to create order:', error);
    }
  };

  return (
    <button onClick={handleCreateOrder} disabled={escrow.loading}>
      {escrow.loading ? 'Creating...' : 'Create Order'}
    </button>
  );
};
```

## 🤝 Contributing

1. Follow the existing code style
2. Add TypeScript types for new components
3. Include comprehensive prop validation
4. Write tests for new functionality
5. Update documentation

## 📄 License

This frontend library is part of the ERC20 Escrow Kit and follows the same commercial license terms.

## 🔗 Links

- [Smart Contract Documentation](../contracts/)
- [Deployment Guide](../scripts/)
- [API Reference](../docs/)
- [Live Demo](https://demo.erc20escrow.com)
