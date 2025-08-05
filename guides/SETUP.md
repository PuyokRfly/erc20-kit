# 🚀 ERC20 Escrow Kit - COMPLETE SETUP GUIDE

**⚡ EVERYTHING YOU NEED IN ONE FILE ⚡**

This is the ONLY file you need to read to get everything working!

## 🎯 What You're Getting

✅ **Production-ready smart contracts** with 19 passing tests
✅ **Complete React integration** with hooks and components
✅ **Multi-network deployment** scripts
✅ **Comprehensive documentation** and examples

## ⚡ INSTANT SETUP (30 seconds)

```bash
# 1. Install dependencies
npm install

# 2. Setup environment (use test values)
cp .env.example .env

# 3. Test everything works
npm test
# ✅ Should show: 19 passing tests

# 4. Deploy locally
npm run deploy:localhost
# ✅ Should deploy contract successfully
```

**🎉 DONE! If all 4 steps work, your kit is fully functional!**

## 🔧 What's in .env File

The `.env.example` file contains **WORKING TEST VALUES**:

```env
# These work immediately for testing:
PRIVATE_KEY=ac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
FEE_ADDRESS=0x70997970C51812dc3A010C7d01b50e0d17dc79C8

# For testnet/mainnet, you need:
INFURA_API_KEY=your_infura_project_id_here    # ← Get from infura.io
ETHERSCAN_API_KEY=your_etherscan_key_here     # ← Get from etherscan.io/apis
```

## 🌐 Getting API Keys (For Testnet/Mainnet)

### Infura API Key (FREE)
1. Go to **https://infura.io/**
2. Create free account
3. Create new project
4. Copy the **PROJECT ID** (this is your API key)
5. Paste into `INFURA_API_KEY=` in .env

### Etherscan API Key (FREE - for contract verification)
1. Go to **https://etherscan.io/apis**
2. Create free account
3. Create API key
4. Paste into `ETHERSCAN_API_KEY=` in .env

### MetaMask Private Key (For Production)
1. Open MetaMask
2. Click 3 dots → Account Details
3. Export Private Key
4. Remove "0x" prefix
5. Paste into `PRIVATE_KEY=` in .env

## ���� Deployment Commands

```bash
# Local testing (works immediately)
npm run deploy:localhost

# Testnet deployment (need API key + testnet ETH)
npm run deploy:sepolia

# Mainnet deployment (need API key + real ETH)
npm run deploy:mainnet

# Verify contract (after deployment)
npm run verify:sepolia CONTRACT_ADDRESS "FEE_ADDRESS"
```

## 💧 Getting Testnet ETH (FREE)

For Sepolia testnet:
- **Sepolia Faucet**: https://sepoliafaucet.com/
- **Alchemy Faucet**: https://sepoliafaucet.com/
- **Infura Faucet**: https://www.infura.io/faucet

## ⚛️ React Integration (Copy & Paste Ready)

### Basic Hook Usage
```javascript
import useERC20Escrow from './hooks/useERC20Escrow';

function MyApp() {
  const contractAddress = "0x..."; // Your deployed contract
  const { createOrder, completeOrder, loading } = useERC20Escrow(contractAddress, signer);

  const handleCreateOrder = async () => {
    const result = await createOrder(tokenAddress, amount, price);
    if (result.success) {
      console.log("Order created! ID:", result.orderId);
    }
  };

  return (
    <button onClick={handleCreateOrder} disabled={loading}>
      {loading ? "Creating..." : "Create Order"}
    </button>
  );
}
```

### Complete Order Form Component
```javascript
import ERC20OrderForm from './components/ERC20OrderForm';

function App() {
  return (
    <ERC20OrderForm
      contractAddress="0x..."
      onOrderCreated={(orderId) => alert(`Order ${orderId} created!`)}
      onError={(error) => console.error(error)}
    />
  );
}
```

## 📁 File Structure

```
erc20-kit/
├── contracts/              # Smart contracts
│   ├── ERC20Escrow.sol        # Main escrow contract
│   ├── IERC20.sol             # ERC20 interface
│   └── MockERC20.sol          # Test token
├── test/                   # Test suite (19 tests)
│   └── ERC20Escrow.test.js
├── scripts/                # Deployment
│   └── deploy.js
├── frontend/               # React components
│   ├── hooks/                 # useERC20Escrow hook
│   ├── components/            # Order form component
│   └── types/                 # TypeScript definitions
├── .env.example            # Environment template
├── package.json            # Dependencies & scripts
├── hardhat.config.js       # Hardhat configuration
└── README.md              # Documentation
```

## 🧪 Testing Checklist

Run these commands to verify everything works:

```bash
✅ npm install                # Install dependencies
✅ npm run compile            # Compile contracts
✅ npm test                   # Run 19 tests
✅ npm run deploy:localhost   # Deploy locally
✅ npm run clean              # Clean build files
```

## 🚨 Troubleshooting

### "Private key too short"
- Private key must be exactly 64 hex characters
- Remove "0x" prefix if present
- Check: `echo ${#PRIVATE_KEY}` should output 64

### "Insufficient funds for gas"
- Get testnet ETH from faucets (links above)
- Check balance in MetaMask

### "Network connection failed"
- Check your INFURA_API_KEY is correct
- Try ALCHEMY_API_KEY as alternative

### "Cannot find module"
- Run `npm install` to install dependencies
- Delete node_modules and npm install again

## 🔒 Security Best Practices

✅ **Always test on testnet first**
✅ **Never commit .env to git**
✅ **Use different private keys for test/production**
✅ **Consider security audit for mainnet**
✅ **Monitor contract after deployment**

## 💰 Fee Structure

- **Default fee**: 3% (300 basis points)
- **Fee recipient**: Address in FEE_ADDRESS
- **Maximum fee**: 10% (owner can't set higher)
- **Fee calculation**: Automatic on each completed order

## 📞 Support

**Email**: erc20kit.blockchain@gmail.com
**Response**: 1-3 business days
**Coverage**: Setup, deployment, integration help

## 🎯 Production Deployment Checklist

Before mainnet deployment:

✅ All tests passing (`npm test`)
✅ Deploy to testnet first (`npm run deploy:sepolia`)
✅ Test all functions on testnet
✅ Replace test private key with production key
✅ Update FEE_ADDRESS to your address
✅ Consider security audit
✅ Monitor contract after deployment

## 🚀 Next Steps

1. **✅ Complete setup** using this guide
2. **📖 Read integration docs** in guides/ folder
3. **🧪 Test on local network** thoroughly
4. **🌐 Deploy to testnet** when ready
5. **⚛️ Integrate frontend** components
6. **🔒 Security audit** (recommended for mainnet)
7. **🚀 Deploy to mainnet** and start earning fees!

---

**🎉 You're ready to build secure DeFi marketplaces!**

*Need help? Email: erc20kit.blockchain@gmail.com*