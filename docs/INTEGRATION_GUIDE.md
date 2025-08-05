# 🔗 ERC20 Escrow Kit - Integration Guide

## 📋 Table of Contents

1. [Integration Overview](#integration-overview)
2. [Quick Start Integration](#quick-start-integration)
3. [React Integration](#react-integration)
4. [Vue.js Integration](#vuejs-integration)
5. [Angular Integration](#angular-integration)
6. [Backend Integration](#backend-integration)
7. [WordPress Integration](#wordpress-integration)
8. [Custom Integration](#custom-integration)
9. [Mobile Integration](#mobile-integration)
10. [Advanced Use Cases](#advanced-use-cases)

---

## 🎯 Integration Overview

The ERC20 Escrow Kit provides multiple integration options:

- **Frontend Libraries**: React, Vue.js, Angular components
- **Backend APIs**: Node.js, Python, PHP integration
- **CMS Plugins**: WordPress, Drupal integration
- **Mobile Apps**: React Native, Flutter support
- **Custom Solutions**: Direct smart contract integration

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Your Application                         │
├─────────────────────────────────────────────────────────────┤
│                ERC20 Escrow Kit Components                  │
├─────────────────────────────────────────────────────────────┤
│                    Ethers.js Layer                          │
├─────────────────────────────────────────────────────────────┤
│                  ERC20Escrow Contract                       │
├─────────────────────────────────────────────────────────────┤
│                   Blockchain Network                        │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start Integration

### 1. Basic HTML Integration

For simple websites without a framework:

```html
<!DOCTYPE html>
<html>
<head>
    <title>ERC20 Escrow Demo</title>
    <script src="https://cdn.ethers.io/lib/ethers-5.7.umd.min.js"></script>
    <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
</head>
<body>
    <div id="escrow-app"></div>
    
    <script type="text/babel">
        // Copy the ERC20OrderForm component here
        // Copy the useERC20Escrow hook here
        
        const App = () => {
            const [account, setAccount] = React.useState(null);
            const [signer, setSigner] = React.useState(null);
            
            const connectWallet = async () => {
                if (window.ethereum) {
                    const provider = new ethers.providers.Web3Provider(window.ethereum);
                    await provider.send("eth_requestAccounts", []);
                    const signer = provider.getSigner();
                    const account = await signer.getAddress();
                    setAccount(account);
                    setSigner(signer);
                }
            };
            
            return (
                <div>
                    <h1>ERC20 Escrow</h1>
                    {!account ? (
                        <button onClick={connectWallet}>Connect Wallet</button>
                    ) : (
                        <ERC20OrderForm
                            contractAddress="0x..."
                            signer={signer}
                        />
                    )}
                </div>
            );
        };
        
        ReactDOM.render(<App />, document.getElementById('escrow-app'));
    </script>
</body>
</html>
```

### 2. CDN Integration

```html
<!-- Include the pre-built escrow kit -->
<script src="https://cdn.jsdelivr.net/npm/erc20-escrow-kit@2.0.0/dist/escrow-kit.min.js"></script>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/erc20-escrow-kit@2.0.0/dist/escrow-kit.css">

<script>
    const escrow = new ERC20EscrowKit({
        contractAddress: '0x...',
        networkId: 11155111,
        provider: window.ethereum
    });
    
    escrow.init('#escrow-container');
</script>
```

---

## ⚛️ React Integration

### 1. Installation

```bash
npm install ethers react
# Copy the components from frontend/ folder to your project
```

### 2. Basic Setup

```jsx
// App.js
import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { EscrowApp } from './components/EscrowApp';
import { WalletConnection } from './components/WalletConnection';

const CONTRACT_ADDRESS = "0x742d35Cc6635C0532925a3b8D362544f49DA8e4d";
const SUPPORTED_NETWORKS = {
    11155111: { name: 'Sepolia Testnet', symbol: 'ETH', color: '#627eea' },
    1: { name: 'Ethereum Mainnet', symbol: 'ETH', color: '#627eea' }
};

function App() {
    const [walletState, setWalletState] = useState({
        account: null,
        isConnected: false,
        networkId: null,
        signer: null
    });

    const handleWalletConnect = async (account) => {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const network = await provider.getNetwork();
        
        setWalletState({
            account,
            isConnected: true,
            networkId: Number(network.chainId),
            signer
        });
    };

    return (
        <div className="App">
            <header>
                <h1>My DApp with Escrow</h1>
                <WalletConnection
                    onConnect={handleWalletConnect}
                    onDisconnect={() => setWalletState({
                        account: null,
                        isConnected: false,
                        networkId: null,
                        signer: null
                    })}
                    account={walletState.account}
                    isConnected={walletState.isConnected}
                    networkId={walletState.networkId}
                    supportedNetworks={SUPPORTED_NETWORKS}
                />
            </header>
            
            <main>
                {walletState.isConnected ? (
                    <EscrowApp
                        contractAddress={CONTRACT_ADDRESS}
                        signer={walletState.signer}
                        account={walletState.account}
                        supportedNetworks={SUPPORTED_NETWORKS}
                    />
                ) : (
                    <div>Please connect your wallet to continue</div>
                )}
            </main>
        </div>
    );
}

export default App;
```

### 3. Advanced React Setup with Context

```jsx
// contexts/EscrowContext.js
import React, { createContext, useContext, useReducer } from 'react';
import { useERC20Escrow } from '../hooks/useERC20Escrow';

const EscrowContext = createContext();

const escrowReducer = (state, action) => {
    switch (action.type) {
        case 'SET_ORDERS':
            return { ...state, orders: action.payload };
        case 'ADD_ORDER':
            return { ...state, orders: [...state.orders, action.payload] };
        case 'UPDATE_ORDER':
            return {
                ...state,
                orders: state.orders.map(order => 
                    order.id === action.payload.id ? action.payload : order
                )
            };
        default:
            return state;
    }
};

export const EscrowProvider = ({ children, contractAddress, signer, contractABI }) => {
    const [state, dispatch] = useReducer(escrowReducer, {
        orders: [],
        selectedOrder: null
    });

    const escrowHook = useERC20Escrow(contractAddress, signer, contractABI);

    const value = {
        ...state,
        ...escrowHook,
        dispatch,
        
        // Enhanced methods
        loadAllOrders: async () => {
            const count = await escrowHook.getOrderCount();
            const orders = [];
            for (let i = 0; i < count; i++) {
                const order = await escrowHook.getOrder(i.toString());
                orders.push({ ...order, id: i.toString() });
            }
            dispatch({ type: 'SET_ORDERS', payload: orders });
            return orders;
        },

        createOrderEnhanced: async (data) => {
            const result = await escrowHook.createOrder(
                data.tokenAddress,
                data.amount,
                data.price
            );
            if (result.success) {
                // Reload orders
                await value.loadAllOrders();
            }
            return result;
        }
    };

    return (
        <EscrowContext.Provider value={value}>
            {children}
        </EscrowContext.Provider>
    );
};

export const useEscrow = () => {
    const context = useContext(EscrowContext);
    if (!context) {
        throw new Error('useEscrow must be used within EscrowProvider');
    }
    return context;
};
```

### 4. Using the Context

```jsx
// components/MyEscrowApp.js
import React, { useEffect } from 'react';
import { EscrowProvider, useEscrow } from '../contexts/EscrowContext';
import { OrderForm } from './OrderForm';
import { OrderList } from './OrderList';

const EscrowContent = () => {
    const { orders, loadAllOrders, createOrderEnhanced, loading } = useEscrow();

    useEffect(() => {
        loadAllOrders();
    }, []);

    return (
        <div>
            <OrderForm onSubmit={createOrderEnhanced} />
            <OrderList orders={orders} loading={loading} />
        </div>
    );
};

const MyEscrowApp = ({ contractAddress, signer, contractABI }) => {
    return (
        <EscrowProvider
            contractAddress={contractAddress}
            signer={signer}
            contractABI={contractABI}
        >
            <EscrowContent />
        </EscrowProvider>
    );
};

export default MyEscrowApp;
```

---

## 🟢 Vue.js Integration

### 1. Vue 3 Composition API

```vue
<!-- EscrowApp.vue -->
<template>
  <div class="escrow-app">
    <wallet-connection
      @connect="handleWalletConnect"
      @disconnect="handleWalletDisconnect"
      :account="walletState.account"
      :is-connected="walletState.isConnected"
    />
    
    <div v-if="walletState.isConnected">
      <order-form
        @submit="handleCreateOrder"
        :fee-info="feeInfo"
        :loading="loading"
        :error="error"
      />
      
      <order-list
        :orders="orders"
        :current-account="walletState.account"
        @complete="handleCompleteOrder"
        @cancel="handleCancelOrder"
      />
    </div>
  </div>
</template>

<script>
import { ref, reactive, onMounted } from 'vue';
import { ethers } from 'ethers';
import { useERC20Escrow } from '../composables/useERC20Escrow';
import WalletConnection from './WalletConnection.vue';
import OrderForm from './OrderForm.vue';
import OrderList from './OrderList.vue';

export default {
  name: 'EscrowApp',
  components: {
    WalletConnection,
    OrderForm,
    OrderList
  },
  props: {
    contractAddress: {
      type: String,
      required: true
    },
    contractABI: {
      type: Array,
      required: true
    }
  },
  setup(props) {
    const walletState = reactive({
      account: null,
      isConnected: false,
      signer: null
    });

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
    } = useERC20Escrow(props.contractAddress, walletState.signer, props.contractABI);

    const handleWalletConnect = async (account) => {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      
      walletState.account = account;
      walletState.isConnected = true;
      walletState.signer = signer;
      
      await loadOrders();
    };

    const handleWalletDisconnect = () => {
      walletState.account = null;
      walletState.isConnected = false;
      walletState.signer = null;
      orders.value = [];
    };

    const loadOrders = async () => {
      try {
        const count = await getOrderCount();
        const orderPromises = [];
        
        for (let i = 0; i < count; i++) {
          orderPromises.push(getOrder(i.toString()));
        }
        
        const orderData = await Promise.all(orderPromises);
        orders.value = orderData.map((order, index) => ({
          ...order,
          id: index.toString()
        }));
      } catch (error) {
        console.error('Failed to load orders:', error);
      }
    };

    const handleCreateOrder = async (data) => {
      try {
        await createOrder(data.tokenAddress, data.amount, data.price);
        await loadOrders(); // Refresh orders
      } catch (error) {
        console.error('Failed to create order:', error);
      }
    };

    const handleCompleteOrder = async (orderId, price) => {
      try {
        await completeOrder(orderId, price);
        await loadOrders(); // Refresh orders
      } catch (error) {
        console.error('Failed to complete order:', error);
      }
    };

    const handleCancelOrder = async (orderId) => {
      try {
        await cancelOrder(orderId);
        await loadOrders(); // Refresh orders
      } catch (error) {
        console.error('Failed to cancel order:', error);
      }
    };

    return {
      walletState,
      orders,
      loading,
      error,
      feeInfo,
      handleWalletConnect,
      handleWalletDisconnect,
      handleCreateOrder,
      handleCompleteOrder,
      handleCancelOrder
    };
  }
};
</script>
```

### 2. Vue Composable

```javascript
// composables/useERC20Escrow.js
import { ref, computed, watch } from 'vue';
import { ethers } from 'ethers';

export function useERC20Escrow(contractAddress, signer, contractABI) {
  const loading = ref(false);
  const error = ref(null);
  const contract = ref(null);
  const feeInfo = ref({ percent: 0, address: '', owner: '' });

  // Initialize contract when signer changes
  watch(signer, async (newSigner) => {
    if (contractAddress && newSigner && contractABI) {
      try {
        contract.value = new ethers.Contract(contractAddress, contractABI, newSigner);
        await loadContractInfo();
      } catch (err) {
        error.value = `Failed to initialize contract: ${err.message}`;
      }
    }
  });

  const loadContractInfo = async () => {
    if (!contract.value) return;
    
    try {
      const [feePercent, feeAddress, owner] = await Promise.all([
        contract.value.feePercent(),
        contract.value.feeAddress(),
        contract.value.owner(),
      ]);
      
      feeInfo.value = {
        percent: Number(feePercent),
        address: feeAddress,
        owner: owner,
      };
    } catch (err) {
      console.error('Failed to load contract info:', err);
    }
  };

  const createOrder = async (tokenAddress, amount, price) => {
    if (!contract.value) throw new Error('Contract not initialized');

    loading.value = true;
    error.value = null;

    try {
      const priceWei = ethers.parseEther(price.toString());
      const amountBigInt = ethers.toBigInt(amount);

      const tx = await contract.value.createOrder(tokenAddress, amountBigInt, priceWei);
      const receipt = await tx.wait();
      
      return {
        success: true,
        hash: receipt.hash,
        gasUsed: receipt.gasUsed?.toString(),
        blockNumber: receipt.blockNumber,
      };
    } catch (err) {
      const errorMessage = err.reason || err.message || 'Transaction failed';
      error.value = errorMessage;
      throw new Error(errorMessage);
    } finally {
      loading.value = false;
    }
  };

  // Other methods...
  const completeOrder = async (orderId, paymentAmount) => { /* ... */ };
  const cancelOrder = async (orderId) => { /* ... */ };
  const getOrder = async (orderId) => { /* ... */ };
  const getOrderCount = async () => { /* ... */ };

  return {
    loading: computed(() => loading.value),
    error: computed(() => error.value),
    feeInfo: computed(() => feeInfo.value),
    contract: computed(() => contract.value),
    createOrder,
    completeOrder,
    cancelOrder,
    getOrder,
    getOrderCount
  };
}
```

---

## 🅰️ Angular Integration

### 1. Angular Service

```typescript
// escrow.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { ethers } from 'ethers';

export interface Order {
  id: string;
  seller: string;
  buyer: string;
  token: string;
  amount: string;
  price: string;
  isCompleted: boolean;
  isCancelled: boolean;
  createdAt: Date;
  expiresAt: Date;
}

@Injectable({
  providedIn: 'root'
})
export class EscrowService {
  private contract: ethers.Contract | null = null;
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private errorSubject = new BehaviorSubject<string | null>(null);
  private ordersSubject = new BehaviorSubject<Order[]>([]);

  public loading$ = this.loadingSubject.asObservable();
  public error$ = this.errorSubject.asObservable();
  public orders$ = this.ordersSubject.asObservable();

  async initializeContract(contractAddress: string, signer: ethers.Signer, contractABI: any[]) {
    try {
      this.contract = new ethers.Contract(contractAddress, contractABI, signer);
      await this.loadOrders();
    } catch (error) {
      this.errorSubject.next(`Failed to initialize contract: ${error.message}`);
    }
  }

  async createOrder(tokenAddress: string, amount: string, price: string): Promise<void> {
    if (!this.contract) throw new Error('Contract not initialized');

    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    try {
      const priceWei = ethers.parseEther(price);
      const amountBigInt = ethers.toBigInt(amount);

      const tx = await this.contract.createOrder(tokenAddress, amountBigInt, priceWei);
      await tx.wait();
      
      await this.loadOrders(); // Refresh orders
    } catch (error) {
      this.errorSubject.next(error.message || 'Transaction failed');
      throw error;
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async completeOrder(orderId: string, paymentAmount: string): Promise<void> {
    if (!this.contract) throw new Error('Contract not initialized');

    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    try {
      const value = ethers.parseEther(paymentAmount);
      const tx = await this.contract.completeOrder(orderId, { value });
      await tx.wait();
      
      await this.loadOrders(); // Refresh orders
    } catch (error) {
      this.errorSubject.next(error.message || 'Transaction failed');
      throw error;
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async cancelOrder(orderId: string): Promise<void> {
    if (!this.contract) throw new Error('Contract not initialized');

    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    try {
      const tx = await this.contract.cancelOrder(orderId);
      await tx.wait();
      
      await this.loadOrders(); // Refresh orders
    } catch (error) {
      this.errorSubject.next(error.message || 'Transaction failed');
      throw error;
    } finally {
      this.loadingSubject.next(false);
    }
  }

  private async loadOrders(): Promise<void> {
    if (!this.contract) return;

    try {
      const count = await this.contract.orderCount();
      const orders: Order[] = [];

      for (let i = 0; i < count; i++) {
        const order = await this.contract.getOrder(i);
        orders.push({
          id: i.toString(),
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
      }

      this.ordersSubject.next(orders);
    } catch (error) {
      this.errorSubject.next(`Failed to load orders: ${error.message}`);
    }
  }
}
```

### 2. Angular Component

```typescript
// escrow.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { EscrowService, Order } from './escrow.service';
import { WalletService } from './wallet.service';

@Component({
  selector: 'app-escrow',
  template: `
    <div class="escrow-container">
      <div class="wallet-section">
        <button 
          *ngIf="!isConnected" 
          (click)="connectWallet()"
          class="connect-btn">
          Connect Wallet
        </button>
        <div *ngIf="isConnected" class="wallet-info">
          Connected: {{account | slice:0:6}}...{{account | slice:-4}}
        </div>
      </div>

      <div *ngIf="isConnected">
        <div class="order-form">
          <h3>Create Order</h3>
          <form (ngSubmit)="onCreateOrder()" #orderForm="ngForm">
            <input 
              [(ngModel)]="formData.tokenAddress" 
              name="tokenAddress"
              placeholder="Token Address" 
              required>
            <input 
              [(ngModel)]="formData.amount" 
              name="amount"
              placeholder="Amount" 
              type="number" 
              required>
            <input 
              [(ngModel)]="formData.price" 
              name="price"
              placeholder="Price (ETH)" 
              type="number" 
              step="0.001" 
              required>
            <button 
              type="submit" 
              [disabled]="loading || !orderForm.form.valid">
              {{loading ? 'Creating...' : 'Create Order'}}
            </button>
          </form>
        </div>

        <div class="orders-section">
          <h3>Orders</h3>
          <div *ngIf="loading" class="loading">Loading...</div>
          <div *ngIf="error" class="error">{{error}}</div>
          
          <div class="orders-list">
            <div 
              *ngFor="let order of orders" 
              class="order-card"
              [class.completed]="order.isCompleted"
              [class.cancelled]="order.isCancelled">
              
              <h4>Order #{{order.id}}</h4>
              <p>Seller: {{order.seller | slice:0:10}}...</p>
              <p>Amount: {{order.amount}}</p>
              <p>Price: {{order.price}} ETH</p>
              <p>Status: {{getOrderStatus(order)}}</p>
              
              <div class="order-actions">
                <button 
                  *ngIf="canComplete(order)"
                  (click)="completeOrder(order.id, order.price)"
                  [disabled]="loading">
                  Buy
                </button>
                <button 
                  *ngIf="canCancel(order)"
                  (click)="cancelOrder(order.id)"
                  [disabled]="loading">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .escrow-container { max-width: 800px; margin: 0 auto; padding: 20px; }
    .order-form { margin: 20px 0; padding: 20px; border: 1px solid #ddd; }
    .order-form input { display: block; width: 100%; margin: 10px 0; padding: 8px; }
    .orders-list { display: grid; gap: 15px; margin-top: 20px; }
    .order-card { padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
    .order-card.completed { background-color: #e8f5e8; }
    .order-card.cancelled { background-color: #f5e8e8; }
    .order-actions { margin-top: 10px; }
    .order-actions button { margin-right: 10px; padding: 5px 15px; }
    .connect-btn { padding: 10px 20px; background: #007bff; color: white; border: none; border-radius: 5px; }
    .loading, .error { padding: 10px; margin: 10px 0; }
    .error { background-color: #f5e8e8; color: #d8000c; }
    .loading { background-color: #e8f4f8; color: #31708f; }
  `]
})
export class EscrowComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  isConnected = false;
  account: string | null = null;
  loading = false;
  error: string | null = null;
  orders: Order[] = [];

  formData = {
    tokenAddress: '',
    amount: '',
    price: ''
  };

  constructor(
    private escrowService: EscrowService,
    private walletService: WalletService
  ) {}

  ngOnInit() {
    // Subscribe to observables
    this.escrowService.loading$
      .pipe(takeUntil(this.destroy$))
      .subscribe(loading => this.loading = loading);

    this.escrowService.error$
      .pipe(takeUntil(this.destroy$))
      .subscribe(error => this.error = error);

    this.escrowService.orders$
      .pipe(takeUntil(this.destroy$))
      .subscribe(orders => this.orders = orders);

    this.walletService.account$
      .pipe(takeUntil(this.destroy$))
      .subscribe(account => {
        this.account = account;
        this.isConnected = !!account;
      });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  async connectWallet() {
    try {
      await this.walletService.connect();
    } catch (error) {
      this.error = error.message;
    }
  }

  async onCreateOrder() {
    try {
      await this.escrowService.createOrder(
        this.formData.tokenAddress,
        this.formData.amount,
        this.formData.price
      );
      
      // Reset form
      this.formData = { tokenAddress: '', amount: '', price: '' };
    } catch (error) {
      // Error is handled by service
    }
  }

  async completeOrder(orderId: string, price: string) {
    try {
      await this.escrowService.completeOrder(orderId, price);
    } catch (error) {
      // Error is handled by service
    }
  }

  async cancelOrder(orderId: string) {
    try {
      await this.escrowService.cancelOrder(orderId);
    } catch (error) {
      // Error is handled by service
    }
  }

  getOrderStatus(order: Order): string {
    if (order.isCompleted) return 'Completed';
    if (order.isCancelled) return 'Cancelled';
    if (new Date() > order.expiresAt) return 'Expired';
    return 'Active';
  }

  canComplete(order: Order): boolean {
    return !order.isCompleted && 
           !order.isCancelled && 
           new Date() <= order.expiresAt &&
           order.seller.toLowerCase() !== this.account?.toLowerCase();
  }

  canCancel(order: Order): boolean {
    return !order.isCompleted && 
           !order.isCancelled && 
           order.seller.toLowerCase() === this.account?.toLowerCase();
  }
}
```

---

## 🖥️ Backend Integration

### 1. Node.js Express Server

```javascript
// server.js
const express = require('express');
const { ethers } = require('ethers');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Configuration
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;
const CONTRACT_ABI = require('./artifacts/contracts/ERC20Escrow.sol/ERC20Escrow.json');
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI.abi, provider);

// In-memory storage (use database in production)
const orders = new Map();
const transactions = new Map();

// API Routes

// Get all orders
app.get('/api/orders', async (req, res) => {
  try {
    const count = await contract.orderCount();
    const orderPromises = [];
    
    for (let i = 0; i < count; i++) {
      orderPromises.push(getOrderDetails(i));
    }
    
    const orderData = await Promise.all(orderPromises);
    res.json(orderData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get specific order
app.get('/api/orders/:id', async (req, res) => {
  try {
    const order = await getOrderDetails(req.params.id);
    res.json(order);
  } catch (error) {
    res.status(404).json({ error: 'Order not found' });
  }
});

// Get orders by seller
app.get('/api/sellers/:address/orders', async (req, res) => {
  try {
    const orderIds = await contract.getSellerOrders(req.params.address);
    const orderPromises = orderIds.map(id => getOrderDetails(id.toString()));
    const orders = await Promise.all(orderPromises);
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get orders by buyer
app.get('/api/buyers/:address/orders', async (req, res) => {
  try {
    const orderIds = await contract.getBuyerOrders(req.params.address);
    const orderPromises = orderIds.map(id => getOrderDetails(id.toString()));
    const orders = await Promise.all(orderPromises);
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get contract stats
app.get('/api/stats', async (req, res) => {
  try {
    const [orderCount, feePercent, feeAddress] = await Promise.all([
      contract.orderCount(),
      contract.feePercent(),
      contract.feeAddress()
    ]);

    res.json({
      totalOrders: orderCount.toString(),
      feePercent: Number(feePercent),
      feeAddress,
      // Add more stats as needed
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Helper function to get order details with token info
async function getOrderDetails(orderId) {
  const order = await contract.getOrder(orderId);
  
  // Get token info
  let tokenInfo = null;
  try {
    const tokenContract = new ethers.Contract(order.token, [
      "function name() view returns (string)",
      "function symbol() view returns (string)",
      "function decimals() view returns (uint8)"
    ], provider);

    const [name, symbol, decimals] = await Promise.all([
      tokenContract.name(),
      tokenContract.symbol(),
      tokenContract.decimals()
    ]);

    tokenInfo = { name, symbol, decimals };
  } catch (error) {
    console.log('Could not fetch token info for', order.token);
  }

  return {
    id: orderId.toString(),
    seller: order.seller,
    buyer: order.buyer,
    token: order.token,
    tokenInfo,
    amount: order.amount.toString(),
    price: ethers.formatEther(order.price),
    isCompleted: order.isCompleted,
    isCancelled: order.isCancelled,
    createdAt: new Date(Number(order.createdAt) * 1000),
    expiresAt: new Date(Number(order.expiresAt) * 1000)
  };
}

// Event listeners for real-time updates
contract.on('OrderCreated', (orderId, seller, token, amount, price, expiresAt) => {
  console.log(`New order ${orderId} created by ${seller}`);
  
  // Store in cache/database
  orders.set(orderId.toString(), {
    id: orderId.toString(),
    seller,
    token,
    amount: amount.toString(),
    price: ethers.formatEther(price),
    createdAt: new Date(),
    expiresAt: new Date(Number(expiresAt) * 1000)
  });

  // Emit to connected clients via WebSocket (if implemented)
  // websocketServer.emit('orderCreated', order);
});

contract.on('OrderCompleted', (orderId, buyer, fee, sellerAmount) => {
  console.log(`Order ${orderId} completed by ${buyer}`);
  
  // Update cache/database
  const order = orders.get(orderId.toString());
  if (order) {
    order.buyer = buyer;
    order.isCompleted = true;
    order.completedAt = new Date();
  }

  // Emit to connected clients
  // websocketServer.emit('orderCompleted', { orderId, buyer });
});

contract.on('OrderCancelled', (orderId, seller) => {
  console.log(`Order ${orderId} cancelled by ${seller}`);
  
  // Update cache/database
  const order = orders.get(orderId.toString());
  if (order) {
    order.isCancelled = true;
    order.cancelledAt = new Date();
  }

  // Emit to connected clients
  // websocketServer.emit('orderCancelled', { orderId, seller });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Escrow API server running on port ${PORT}`);
});
```

### 2. Python Flask Backend

```python
# app.py
from flask import Flask, jsonify, request
from flask_cors import CORS
from web3 import Web3
import json
import os
from datetime import datetime

app = Flask(__name__)
CORS(app)

# Configuration
CONTRACT_ADDRESS = os.getenv('CONTRACT_ADDRESS')
RPC_URL = os.getenv('RPC_URL')
PRIVATE_KEY = os.getenv('PRIVATE_KEY')

# Initialize Web3
w3 = Web3(Web3.HTTPProvider(RPC_URL))

# Load contract ABI
with open('artifacts/contracts/ERC20Escrow.sol/ERC20Escrow.json', 'r') as f:
    contract_data = json.load(f)
    CONTRACT_ABI = contract_data['abi']

contract = w3.eth.contract(address=CONTRACT_ADDRESS, abi=CONTRACT_ABI)

@app.route('/api/orders', methods=['GET'])
def get_orders():
    try:
        order_count = contract.functions.orderCount().call()
        orders = []
        
        for i in range(order_count):
            order = get_order_details(i)
            orders.append(order)
        
        return jsonify(orders)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/orders/<int:order_id>', methods=['GET'])
def get_order(order_id):
    try:
        order = get_order_details(order_id)
        return jsonify(order)
    except Exception as e:
        return jsonify({'error': 'Order not found'}), 404

@app.route('/api/sellers/<address>/orders', methods=['GET'])
def get_seller_orders(address):
    try:
        order_ids = contract.functions.getSellerOrders(address).call()
        orders = []
        
        for order_id in order_ids:
            order = get_order_details(order_id)
            orders.append(order)
        
        return jsonify(orders)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def get_order_details(order_id):
    order_data = contract.functions.getOrder(order_id).call()
    
    return {
        'id': str(order_id),
        'seller': order_data[0],
        'buyer': order_data[1],
        'token': order_data[2],
        'amount': str(order_data[3]),
        'price': w3.from_wei(order_data[4], 'ether'),
        'isCompleted': order_data[5],
        'isCancelled': order_data[6],
        'createdAt': datetime.fromtimestamp(order_data[7]).isoformat(),
        'expiresAt': datetime.fromtimestamp(order_data[8]).isoformat()
    }

@app.route('/api/stats', methods=['GET'])
def get_stats():
    try:
        order_count = contract.functions.orderCount().call()
        fee_percent = contract.functions.feePercent().call()
        fee_address = contract.functions.feeAddress().call()
        
        return jsonify({
            'totalOrders': order_count,
            'feePercent': fee_percent,
            'feeAddress': fee_address
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=3001)
```

---

## 📱 Mobile Integration

### 1. React Native

```jsx
// EscrowApp.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, ScrollView } from 'react-native';
import { ethers } from 'ethers';
import '@ethersproject/shims';

// Custom components
import WalletConnect from './components/WalletConnect';
import OrderForm from './components/OrderForm';
import OrderList from './components/OrderList';

const EscrowApp = () => {
  const [walletState, setWalletState] = useState({
    account: null,
    isConnected: false,
    provider: null,
    signer: null
  });

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  const CONTRACT_ADDRESS = '0x...';
  const CONTRACT_ABI = [...]; // Your contract ABI

  const connectWallet = async () => {
    try {
      // Use WalletConnect or similar for mobile
      const provider = new ethers.providers.InfuraProvider('sepolia', 'your-infura-key');
      // For actual mobile wallets, you'd use WalletConnect
      
      setWalletState({
        account: '0x...', // From wallet connection
        isConnected: true,
        provider,
        signer: null // Will be set from wallet
      });
    } catch (error) {
      Alert.alert('Connection Error', error.message);
    }
  };

  const loadOrders = async () => {
    if (!walletState.provider) return;

    setLoading(true);
    try {
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, walletState.provider);
      const count = await contract.orderCount();
      
      const orderPromises = [];
      for (let i = 0; i < count; i++) {
        orderPromises.push(contract.getOrder(i));
      }
      
      const orderData = await Promise.all(orderPromises);
      setOrders(orderData.map((order, index) => ({
        id: index.toString(),
        seller: order.seller,
        buyer: order.buyer,
        token: order.token,
        amount: order.amount.toString(),
        price: ethers.utils.formatEther(order.price),
        isCompleted: order.isCompleted,
        isCancelled: order.isCancelled,
        createdAt: new Date(order.createdAt.toNumber() * 1000),
        expiresAt: new Date(order.expiresAt.toNumber() * 1000)
      })));
    } catch (error) {
      Alert.alert('Error', 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (walletState.isConnected) {
      loadOrders();
    }
  }, [walletState.isConnected]);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>ERC20 Escrow</Text>
      
      <WalletConnect
        isConnected={walletState.isConnected}
        account={walletState.account}
        onConnect={connectWallet}
        onDisconnect={() => setWalletState({
          account: null,
          isConnected: false,
          provider: null,
          signer: null
        })}
      />

      {walletState.isConnected && (
        <>
          <OrderForm
            signer={walletState.signer}
            contractAddress={CONTRACT_ADDRESS}
            contractABI={CONTRACT_ABI}
            onOrderCreated={loadOrders}
          />
          
          <OrderList
            orders={orders}
            loading={loading}
            currentAccount={walletState.account}
            signer={walletState.signer}
            contractAddress={CONTRACT_ADDRESS}
            contractABI={CONTRACT_ABI}
            onOrderUpdated={loadOrders}
          />
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5'
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20
  }
});

export default EscrowApp;
```

---

This comprehensive integration guide covers all major platforms and frameworks. Each section provides practical, working examples that can be adapted to specific needs. The modular architecture of the ERC20 Escrow Kit makes it easy to integrate into any existing application or build new applications from scratch.
