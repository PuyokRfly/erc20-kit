# 🚀 ERC20 Escrow Integration Guide

Complete guide for integrating the ERC20 Escrow Kit into your DApp.

## Table of Contents

1. [Quick Start](#quick-start)
2. [Smart Contract Deployment](#smart-contract-deployment)
3. [Frontend Integration](#frontend-integration)
4. [Complete Example](#complete-example)
5. [Security Considerations](#security-considerations)
6. [Testing](#testing)
7. [Troubleshooting](#troubleshooting)

## Quick Start

### Prerequisites

- Node.js 16+ and npm/yarn
- Hardhat development environment
- MetaMask or other Ethereum wallet
- Access to Ethereum testnet (Sepolia recommended)

### Installation

1. **Set up Hardhat project:**
```bash
npm init -y
npm install --save-dev hardhat @nomiclabs/hardhat-ethers ethers
npx hardhat init
```

2. **Install dependencies:**
```bash
npm install ethers react react-dom
# For TypeScript projects
npm install --save-dev @types/react @types/react-dom typescript
```

## Smart Contract Deployment

### 1. Configure Hardhat

Create `hardhat.config.js`:

```javascript
require("@nomiclabs/hardhat-ethers");

const PRIVATE_KEY = process.env.PRIVATE_KEY || "";
const INFURA_KEY = process.env.INFURA_KEY || "";

module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    sepolia: {
      url: `https://sepolia.infura.io/v3/${INFURA_KEY}`,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : []
    },
    mainnet: {
      url: `https://mainnet.infura.io/v3/${INFURA_KEY}`,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : []
    }
  }
};
```

### 2. Deploy Contract

Copy the contract files to your `contracts/` directory, then:

```bash
# Deploy to Sepolia testnet
npx hardhat run scripts/deploy.js --network sepolia

# Deploy to mainnet (production)
npx hardhat run scripts/deploy.js --network mainnet
```

### 3. Verify on Etherscan (Optional)

```bash
npm install --save-dev @nomiclabs/hardhat-etherscan
npx hardhat verify --network sepolia CONTRACT_ADDRESS "FEE_ADDRESS"
```

## Frontend Integration

### 1. Basic Setup

Create a React component with wallet connection:

```jsx
import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import useERC20Escrow from './hooks/useERC20Escrow';
import ERC20OrderForm from './components/ERC20OrderForm';

const ESCROW_CONTRACT_ADDRESS = "0x..."; // Your deployed contract address

function App() {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [account, setAccount] = useState('');

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await provider.send("eth_requestAccounts", []);
        const signer = await provider.getSigner();

        setProvider(provider);
        setSigner(signer);
        setAccount(accounts[0]);
      } catch (error) {
        console.error("Failed to connect wallet:", error);
      }
    } else {
      alert("Please install MetaMask!");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-center mb-8">
          ERC20 Escrow DApp
        </h1>

        {!account ? (
          <div className="text-center">
            <button
              onClick={connectWallet}
              className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
            >
              Connect Wallet
            </button>
          </div>
        ) : (
          <div>
            <p className="text-center mb-4">
              Connected: {account.slice(0, 6)}...{account.slice(-4)}
            </p>

            <ERC20OrderForm
              contractAddress={ESCROW_CONTRACT_ADDRESS}
              signer={signer}
              onOrderCreated={(result) => {
                console.log("Order created:", result);
                // Handle success (e.g., refresh order list)
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
```

### 2. Advanced Integration

For a complete marketplace, add order listing and management:

```jsx
import React, { useState, useEffect } from 'react';
import useERC20Escrow from './hooks/useERC20Escrow';

function OrderList({ contractAddress, signer, userAddress }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const {
    getOrderCount,
    getOrder,
    completeOrder,
    cancelOrder,
    completeOrderLoading,
    cancelOrderLoading
  } = useERC20Escrow(contractAddress, signer);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const count = await getOrderCount();
      const orderPromises = [];

      for (let i = 0; i < count; i++) {
        orderPromises.push(getOrder(i));
      }

      const orderResults = await Promise.all(orderPromises);
      const validOrders = orderResults
        .map((order, index) => ({ ...order, id: index }))
        .filter(order => order && !order.isCompleted && !order.isCancelled);

      setOrders(validOrders);
    } catch (error) {
      console.error("Failed to load orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteOrder = async (orderId) => {
    const result = await completeOrder(orderId);
    if (result.success) {
      alert("Order completed successfully!");
      loadOrders(); // Refresh list
    } else {
      alert(`Failed to complete order: ${result.error}`);
    }
  };

  const handleCancelOrder = async (orderId) => {
    const result = await cancelOrder(orderId);
    if (result.success) {
      alert("Order cancelled successfully!");
      loadOrders(); // Refresh list
    } else {
      alert(`Failed to cancel order: ${result.error}`);
    }
  };

  if (loading) {
    return <div className="text-center">Loading orders...</div>;
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Available Orders</h2>

      {orders.length === 0 ? (
        <p className="text-gray-500">No active orders found.</p>
      ) : (
        orders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            orderId={order.id}
            userAddress={userAddress}
            onComplete={() => handleCompleteOrder(order.id)}
            onCancel={() => handleCancelOrder(order.id)}
            completeLoading={completeOrderLoading}
            cancelLoading={cancelOrderLoading}
          />
        ))
      )}
    </div>
  );
}

function OrderCard({ order, orderId, userAddress, onComplete, onCancel, completeLoading, cancelLoading }) {
  const isOwner = order.seller.toLowerCase() === userAddress.toLowerCase();
  const isExpired = Date.now() / 1000 > parseInt(order.expiresAt.toString());

  return (
    <div className="border rounded-lg p-4 bg-white shadow">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-semibold">Order #{orderId}</h3>
          <p className="text-sm text-gray-600">
            Seller: {order.seller.slice(0, 6)}...{order.seller.slice(-4)}
          </p>
        </div>
        <div className="text-right">
          <p className="font-semibold">{ethers.formatEther(order.price)} ETH</p>
          <p className="text-sm text-gray-600">
            {ethers.formatUnits(order.amount, 18)} tokens
          </p>
        </div>
      </div>

      <div className="flex space-x-2">
        {!isOwner && !isExpired && (
          <button
            onClick={onComplete}
            disabled={completeLoading}
            className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50"
          >
            {completeLoading ? "Processing..." : "Buy Now"}
          </button>
        )}

        {isOwner && !isExpired && (
          <button
            onClick={onCancel}
            disabled={cancelLoading}
            className="bg-red-500 hover:bg-red-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50"
          >
            {cancelLoading ? "Processing..." : "Cancel Order"}
          </button>
        )}

        {isExpired && (
          <span className="bg-gray-500 text-white font-bold py-2 px-4 rounded">
            Expired
          </span>
        )}
      </div>
    </div>
  );
}
```

## Complete Example

Here's a full working example that demonstrates all features:

```jsx
// App.jsx
import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import ERC20OrderForm from './components/ERC20OrderForm';
import useERC20Escrow from './hooks/useERC20Escrow';

const ESCROW_CONTRACT_ADDRESS = process.env.REACT_APP_ESCROW_CONTRACT || "";

function App() {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [account, setAccount] = useState('');
  const [chainId, setChainId] = useState(null);
  const [orders, setOrders] = useState([]);

  const { getOrderCount, getOrder } = useERC20Escrow(ESCROW_CONTRACT_ADDRESS, signer);

  useEffect(() => {
    // Check if wallet is already connected
    checkConnection();

    // Listen for account changes
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, []);

  const checkConnection = async () => {
    if (window.ethereum) {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await provider.listAccounts();

        if (accounts.length > 0) {
          const signer = await provider.getSigner();
          const network = await provider.getNetwork();

          setProvider(provider);
          setSigner(signer);
          setAccount(accounts[0].address);
          setChainId(Number(network.chainId));
        }
      } catch (error) {
        console.error("Failed to check connection:", error);
      }
    }
  };

  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("Please install MetaMask!");
      return;
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer = await provider.getSigner();
      const network = await provider.getNetwork();
      const address = await signer.getAddress();

      setProvider(provider);
      setSigner(signer);
      setAccount(address);
      setChainId(Number(network.chainId));
    } catch (error) {
      console.error("Failed to connect wallet:", error);
    }
  };

  const handleAccountsChanged = (accounts) => {
    if (accounts.length === 0) {
      // User disconnected
      setProvider(null);
      setSigner(null);
      setAccount('');
      setChainId(null);
    } else {
      // Account changed
      checkConnection();
    }
  };

  const handleChainChanged = (chainId) => {
    // Reload the page to avoid stale state
    window.location.reload();
  };

  const loadOrders = async () => {
    if (!signer) return;

    try {
      const count = await getOrderCount();
      const orderPromises = [];

      for (let i = 0; i < count; i++) {
        orderPromises.push(getOrder(i));
      }

      const orderResults = await Promise.all(orderPromises);
      const validOrders = orderResults
        .map((order, index) => ({ ...order, id: index }))
        .filter(order => order && !order.isCompleted && !order.isCancelled);

      setOrders(validOrders);
    } catch (error) {
      console.error("Failed to load orders:", error);
    }
  };

  useEffect(() => {
    if (signer) {
      loadOrders();
    }
  }, [signer]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            ERC20 Escrow Marketplace
          </h1>
          <p className="text-gray-600">
            Secure P2P trading of ERC20 tokens
          </p>
        </header>

        {/* Connection Status */}
        <div className="text-center mb-8">
          {!account ? (
            <button
              onClick={connectWallet}
              className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg"
            >
              Connect Wallet
            </button>
          ) : (
            <div className="inline-flex items-center space-x-4 bg-white px-4 py-2 rounded-lg shadow">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-sm">
                {account.slice(0, 6)}...{account.slice(-4)}
              </span>
              <span className="text-xs text-gray-500">
                Chain: {chainId}
              </span>
            </div>
          )}
        </div>

        {account && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Create Order Form */}
            <div>
              <ERC20OrderForm
                contractAddress={ESCROW_CONTRACT_ADDRESS}
                signer={signer}
                onOrderCreated={(result) => {
                  console.log("Order created:", result);
                  loadOrders(); // Refresh order list
                }}
              />
            </div>

            {/* Order List */}
            <div>
              <h2 className="text-2xl font-bold mb-4">Active Orders</h2>
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">
                    No active orders found
                  </p>
                ) : (
                  orders.map((order) => (
                    <div key={order.id} className="border rounded-lg p-4 bg-white shadow">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold">Order #{order.id}</h3>
                          <p className="text-sm text-gray-600">
                            Token: {order.token.slice(0, 6)}...{order.token.slice(-4)}
                          </p>
                          <p className="text-sm text-gray-600">
                            Seller: {order.seller.slice(0, 6)}...{order.seller.slice(-4)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-lg">
                            {ethers.formatEther(order.price)} ETH
                          </p>
                          <p className="text-sm text-gray-600">
                            {ethers.formatUnits(order.amount, 18)} tokens
                          </p>
                          <p className="text-xs text-gray-500">
                            Expires: {new Date(Number(order.expiresAt) * 1000).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
```

## Security Considerations

### 1. Smart Contract Security

- **Reentrancy Protection**: The contract uses proper state updates before external calls
- **Access Control**: Only sellers can cancel their orders
- **Expiration Handling**: Orders automatically expire after 7 days
- **Fee Validation**: Maximum fee is capped at 10%

### 2. Frontend Security

- **Input Validation**: Always validate user inputs before sending transactions
- **Amount Checking**: Verify token balances and allowances
- **Network Verification**: Ensure you're on the correct network

```jsx
// Example validation
const validateTransaction = async (tokenAddress, amount, price) => {
  // Check if on correct network
  const network = await provider.getNetwork();
  if (network.chainId !== EXPECTED_CHAIN_ID) {
    throw new Error("Please switch to the correct network");
  }

  // Validate addresses
  if (!ethers.isAddress(tokenAddress)) {
    throw new Error("Invalid token address");
  }

  // Check balances
  const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);
  const balance = await tokenContract.balanceOf(userAddress);
  const decimals = await tokenContract.decimals();
  const requiredAmount = ethers.parseUnits(amount, decimals);

  if (balance < requiredAmount) {
    throw new Error("Insufficient token balance");
  }
};
```

## Testing

### 1. Local Testing with Hardhat

```bash
# Start local blockchain
npx hardhat node

# Deploy to local network
npx hardhat run scripts/deploy.js --network localhost

# Run tests
npx hardhat test
```

### 2. Testnet Testing

Test on Sepolia testnet before mainnet deployment:

1. Get Sepolia ETH from faucet
2. Deploy contract to Sepolia
3. Test all functionality with your frontend
4. Monitor gas usage and optimize if needed

## Troubleshooting

### Common Issues

1. **"Transaction failed"**
   - Check gas limits
   - Verify contract address
   - Ensure wallet has sufficient ETH for gas

2. **"Insufficient allowance"**
   - User needs to approve token spending
   - The hook handles this automatically

3. **"Order not found"**
   - Verify order ID exists
   - Check if order was already completed/cancelled

4. **MetaMask issues**
   - Clear cache and reload
   - Check if on correct network
   - Verify contract address

### Gas Optimization Tips

- Use `estimate` functions to calculate gas before transactions
- Batch multiple operations when possible
- Consider layer 2 solutions for lower fees

```jsx
// Estimate gas before transaction
const estimateGas = async (tokenAddress, amount, price) => {
  try {
    const contract = getContract();
    const gasEstimate = await contract.createOrder.estimateGas(
      tokenAddress,
      ethers.parseUnits(amount, 18),
      ethers.parseEther(price)
    );

    console.log("Estimated gas:", gasEstimate.toString());
    return gasEstimate;
  } catch (error) {
    console.error("Gas estimation failed:", error);
    throw error;
  }
};
```

## Support

For technical support and questions:

- **Email**: support@puyok.dev
- **Response Time**: 24 hours
- **Support Period**: 30 days from purchase

## License

This kit is provided under a commercial license. You may use it in one commercial project with modifications allowed but redistribution prohibited.

---

*Happy building! 🚀*