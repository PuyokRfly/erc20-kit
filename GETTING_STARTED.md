# 🚀 Getting Started - ERC20 Escrow Kit

**Selamat datang! Welcome to the ERC20 Escrow Kit!**

Terima kasih telah membeli ERC20 Escrow Kit. Panduan ini akan membantu Anda setup dan menjalankan kit ini dalam 10 menit.

---

## 📋 Checklist Before You Start / Checklist Sebelum Mulai

✅ **Node.js 16 atau lebih baru terinstall**
   - Download dari: https://nodejs.org/
   - Cek versi: `node --version`

✅ **MetaMask wallet terinstall**
   - Download dari: https://metamask.io/
   - Atau wallet Ethereum lainnya

✅ **Akun Infura atau Alchemy (untuk deploy ke testnet/mainnet)**
   - Infura: https://infura.io/ (gratis)
   - Alchemy: https://alchemy.com/ (gratis)

✅ **Sedikit ETH untuk gas fees (jika deploy ke mainnet)**
   - Untuk testnet gunakan faucet gratis

---

## 🏃‍♂️ Quick Start (5 Menit)

### Step 1: Extract dan Install
```bash
# Extract file zip ke folder project Anda
# Buka terminal/command prompt di folder tersebut

# Install dependencies
npm install
```

### Step 2: Setup Environment
```bash
# Copy file environment template
cp .env.example .env

# Edit file .env dengan text editor Anda
# Isi dengan private key dan API key Anda
```

### Step 3: Test Setup
```bash
# Compile smart contracts
npm run compile

# Jalankan tests untuk memastikan semua berjalan
npm test

# Start demo web interface
npm start
```

### Step 4: Deploy (Opsional)
```bash
# Deploy ke Sepolia testnet
npm run deploy:sepolia

# Atau deploy ke mainnet (hati-hati!)
npm run deploy:mainnet
```

---

## 🔧 Detailed Setup Instructions

### 1. Install Node.js (Jika Belum Ada)

**Windows:**
1. Download dari https://nodejs.org/
2. Pilih "LTS" version
3. Install dengan klik Next-Next
4. Restart computer
5. Test: buka Command Prompt, ketik `node --version`

**Mac:**
1. Download dari https://nodejs.org/
2. Buka .pkg file dan install
3. Test: buka Terminal, ketik `node --version`

**Linux:**
```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Test
node --version
```

### 2. Setup MetaMask

1. Install MetaMask browser extension
2. Create new wallet atau import existing wallet
3. **PENTING**: Backup seed phrase Anda dengan aman!
4. Add Sepolia testnet:
   - Network Name: Sepolia
   - RPC URL: https://sepolia.infura.io/v3/YOUR_API_KEY
   - Chain ID: 11155111
   - Currency Symbol: ETH

### 3. Get API Keys

**Infura (Recommended):**
1. Daftar di https://infura.io/
2. Create new project
3. Pilih "Web3 API"
4. Copy API Key dari dashboard

**Alchemy (Alternative):**
1. Daftar di https://alchemy.com/
2. Create new app
3. Pilih network (Ethereum, Sepolia)
4. Copy API Key

### 4. Setup Environment Variables

Edit file `.env` dengan data Anda:

```env
# WAJIB: Private key wallet Anda (tanpa 0x)
# Cara dapat: MetaMask > Account Details > Export Private Key
PRIVATE_KEY=your_64_character_private_key_here

# WAJIB: Pilih salah satu RPC provider
INFURA_API_KEY=your_infura_project_id
# ATAU
ALCHEMY_API_KEY=your_alchemy_api_key

# OPSIONAL: Untuk verify contract di Etherscan
ETHERSCAN_API_KEY=your_etherscan_api_key

# OPSIONAL: Address penerima fee (default: deployer address)
FEE_ADDRESS=0x...
```

**⚠️ PENTING - Private Key Security:**
- Private key harus 64 karakter hex (0-9, a-f)
- TIDAK ada prefix 0x
- JANGAN share atau commit ke git
- GUNAKAN wallet terpisah untuk development

---

## 🔍 Testing Your Setup

### 1. Compile Test
```bash
npm run compile
```
**Expected output:**
```
Compiled 3 Solidity files successfully
```

### 2. Run Tests
```bash
npm test
```
**Expected output:**
```
✓ Should deploy with correct fee address (62ms)
✓ Should create order successfully (158ms)
✓ Should complete order successfully (201ms)
...
30 passing (2s)
```

### 3. Start Demo
```bash
npm start
```
**Expected output:**
```
🚀 ERC20 Escrow Kit Demo Server running on port 3000
📱 Open http://localhost:3000 to view the demo
```

### 4. Deploy Test (Testnet)
```bash
npm run deploy:sepolia
```
**Expected output:**
```
Deploying contracts with the account: 0x...
Account balance: 0.1 ETH
ERC20Escrow deployed to: 0x...
Deployment completed successfully!
```

---

## 🌐 Network Configuration

### Supported Networks

| Network | Chain ID | RPC URL |
|---------|----------|---------|
| Sepolia Testnet | 11155111 | https://sepolia.infura.io/v3/YOUR_KEY |
| Goerli Testnet | 5 | https://goerli.infura.io/v3/YOUR_KEY |
| Ethereum Mainnet | 1 | https://mainnet.infura.io/v3/YOUR_KEY |
| Polygon | 137 | https://polygon-rpc.com/ |
| Arbitrum | 42161 | https://arb1.arbitrum.io/rpc |

### Getting Testnet ETH

**Sepolia Faucets:**
- https://sepoliafaucet.com/
- https://faucets.chain.link/sepolia
- https://faucet.quicknode.com/ethereum/sepolia

**Goerli Faucets:**
- https://goerlifaucet.com/
- https://faucets.chain.link/goerli

---

## 💰 Fee Structure & Economics

### Default Settings
- **Fee Percentage**: 3% (300 basis points)
- **Max Fee**: 10% (platform protection)
- **Order Expiry**: 7 days
- **Min Order**: 0 (configurable)

### Gas Costs (Estimated)
| Operation | Mainnet | Polygon | Arbitrum |
|-----------|---------|---------|----------|
| Deploy Contract | ~1.2M gas | ~1.2M gas | ~1.2M gas |
| Create Order | ~150K gas | ~150K gas | ~150K gas |
| Complete Order | ~180K gas | ~180K gas | ~180K gas |
| Cancel Order | ~80K gas | ~80K gas | ~80K gas |

### Revenue Calculation
```
Order Price: 1 ETH
Platform Fee (3%): 0.03 ETH
Seller Receives: 0.97 ETH
Your Revenue: 0.03 ETH
```

---

## 🎯 Integration Guide

### 1. Frontend Integration (React)

```jsx
import useERC20Escrow from './frontend/hooks/useERC20Escrow';
import ERC20OrderForm from './frontend/components/ERC20OrderForm';

function MyApp() {
  const contractAddress = "0x..."; // Your deployed contract
  const signer = /* your ethers signer */;
  
  return (
    <ERC20OrderForm
      contractAddress={contractAddress}
      signer={signer}
      onOrderCreated={(result) => {
        console.log("Order created:", result.orderId);
      }}
    />
  );
}
```

### 2. Contract Customization

**Change Fee Percentage:**
```solidity
// In ERC20Escrow.sol constructor
constructor(address _feeAddress) {
    feeAddress = _feeAddress;
    feePercent = 500; // 5% instead of 3%
}
```

**Add Order Limits:**
```solidity
uint256 public constant MIN_ORDER_AMOUNT = 1000; // Minimum 1000 wei
uint256 public constant MAX_ORDER_AMOUNT = 1000 ether; // Maximum 1000 ETH
```

### 3. Backend Integration

```javascript
const { ethers } = require('ethers');
const contractABI = require('./artifacts/contracts/ERC20Escrow.sol/ERC20Escrow.json');

const provider = new ethers.providers.JsonRpcProvider(RPC_URL);
const contract = new ethers.Contract(CONTRACT_ADDRESS, contractABI.abi, provider);

// Listen for new orders
contract.on('OrderCreated', (orderId, seller, token, amount, price, expiresAt) => {
  console.log(`New order ${orderId} created by ${seller}`);
  // Process order in your backend
});
```

---

## 📁 File Structure Explained

```
erc20-escrow-kit/
├── contracts/              # Smart contracts
│   ├── ERC20Escrow.sol     # Main escrow contract
│   ├── IERC20.sol          # ERC20 interface
│   └── MockERC20.sol       # Testing token
├── frontend/               # React components
│   ├── components/
│   │   └── ERC20OrderForm.jsx
│   ├── hooks/
│   │   └── useERC20Escrow.js
│   └── types/
│       └── index.ts
├── scripts/                # Deployment scripts
│   └── deploy.js
├── test/                   # Test files
│   └── ERC20Escrow.test.js
├── guides/                 # Documentation
├── public/                 # Demo website
├── hardhat.config.js       # Hardhat configuration
├── package.json            # Dependencies
├── .env.example           # Environment template
└── README.md              # Main documentation
```

---

## 🎨 Customization Examples

### 1. Change UI Theme
```jsx
// Modify ERC20OrderForm.jsx
const customTheme = {
  primary: 'bg-purple-600 hover:bg-purple-700',
  background: 'bg-gradient-to-br from-purple-50 to-blue-50',
  text: 'text-purple-900'
};
```

### 2. Add Custom Validation
```jsx
// In useERC20Escrow.js
const validateCustomRules = (tokenAddress, amount, price) => {
  if (price > 100) throw new Error("Price too high");
  if (amount < 0.001) throw new Error("Amount too small");
  // Add your custom rules
};
```

### 3. Multi-language Support
```jsx
const translations = {
  en: {
    title: "Create Escrow Order",
    submit: "Create Order"
  },
  id: {
    title: "Buat Order Escrow", 
    submit: "Buat Order"
  }
};
```

---

## 🔐 Security Best Practices

### 1. Private Key Management
- ✅ Use separate wallet for development
- ✅ Never commit .env to git
- ✅ Use hardware wallet for mainnet
- ✅ Regularly rotate keys

### 2. Smart Contract Security
- ✅ Test thoroughly on testnet first
- ✅ Start with small amounts
- ✅ Monitor contract activity
- ✅ Keep fee reasonable (max 10%)

### 3. Frontend Security
- ✅ Validate all inputs
- ✅ Check user's network
- ✅ Verify contract addresses
- ✅ Handle errors gracefully

---

## 📞 Support & Help

### Self-Help Resources
1. **Check this guide first** - Most issues covered here
2. **Run tests** - `npm test` untuk diagnose problems
3. **Check logs** - Error messages biasanya jelas
4. **Search online** - Copy exact error message ke Google

### Getting Help
- **Email**: support@puyok.dev
- **Response Time**: 24 jam (weekdays)
- **Include**:
  - Error message lengkap
  - Node.js version (`node --version`)
  - Operating system
  - Steps to reproduce

### Paid Support
- **Extended Support**: $50/month
- **Custom Development**: $100/hour
- **Priority Support**: 4-hour response
- **Email**: enterprise@puyok.dev

---

## ✅ Success Checklist

Sebelum go-live, pastikan:

- [ ] ✅ Tests pass: `npm test` 
- [ ] ✅ Demo works: `npm start`
- [ ] ✅ Testnet deploy success: `npm run deploy:sepolia`
- [ ] ✅ Contract verified on Etherscan
- [ ] ✅ Frontend integrated correctly
- [ ] ✅ Fee address configured
- [ ] ✅ Security review completed
- [ ] ✅ Documentation updated
- [ ] ✅ Backup plan ready

**Congratulations! 🎉 Your ERC20 Escrow system is ready for production!**

---

*Built with ❤️ by PUYOK Ecosystem - Professional blockchain development tools*
