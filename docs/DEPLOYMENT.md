# 🚀 ERC20 Escrow Kit - Multi-Network Deployment Guide

## 📋 Overview

This guide covers deploying the ERC20 Escrow contract across multiple blockchain networks. The deployment system supports all major EVM-compatible networks with automatic verification and comprehensive configuration.

## 🌐 Supported Networks

### Ethereum Networks
- **Mainnet** (`mainnet`) - Production Ethereum
- **Sepolia** (`sepolia`) - Ethereum testnet (recommended for testing)
- **Goerli** (`goerli`) - Ethereum testnet (deprecated but supported)

### Layer 2 Networks
- **Polygon** (`polygon`) - Polygon mainnet
- **Polygon Mumbai** (`polygonMumbai`) - Polygon testnet
- **Arbitrum One** (`arbitrumOne`) - Arbitrum mainnet
- **Arbitrum Sepolia** (`arbitrumSepolia`) - Arbitrum testnet
- **Optimism** (`optimism`) - Optimism mainnet
- **Optimism Sepolia** (`optimismSepolia`) - Optimism testnet
- **Base** (`base`) - Base mainnet
- **Base Sepolia** (`baseSepolia`) - Base testnet

### Alternative Networks
- **BSC** (`bsc`) - Binance Smart Chain mainnet
- **BSC Testnet** (`bscTestnet`) - Binance Smart Chain testnet

### Local Development
- **Hardhat** (`hardhat`) - Local Hardhat network
- **Localhost** (`localhost`) - Local node at http://127.0.0.1:8545

## 🔧 Quick Setup

### 1. Environment Configuration

Copy the environment template:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```bash
# Required for deployment
PRIVATE_KEY=your_private_key_without_0x_prefix
INFURA_API_KEY=your_infura_project_id
ETHERSCAN_API_KEY=your_etherscan_api_key

# Optional: Custom fee recipient
FEE_ADDRESS=0x742d35Cc6635C0532925a3b8D362544f49DA8e4d
```

### 2. Quick Deployment Commands

Deploy to testnet (recommended first):
```bash
npm run deploy:sepolia
```

Deploy to mainnet:
```bash
npm run deploy:mainnet
```

Deploy to Layer 2 networks:
```bash
npm run deploy:polygon
npm run deploy:arbitrum
npm run deploy:optimism
npm run deploy:base
```

## 📝 Detailed Setup Guide

### Step 1: Prerequisites

Install dependencies:
```bash
npm install
```

Compile contracts:
```bash
npm run compile
```

Run tests:
```bash
npm test
```

### Step 2: API Keys Setup

#### Infura Setup
1. Visit [Infura](https://infura.io/)
2. Create a new project
3. Copy your project ID
4. Add to `.env`: `INFURA_API_KEY=your_project_id`

#### Alchemy Setup (Alternative)
1. Visit [Alchemy](https://www.alchemy.com/)
2. Create a new app
3. Copy your API key
4. Add to `.env`: `ALCHEMY_API_KEY=your_api_key`

#### Block Explorer APIs
For contract verification, get API keys from:

- **Etherscan**: https://etherscan.io/apis
- **Polygonscan**: https://polygonscan.com/apis
- **Arbiscan**: https://arbiscan.io/apis
- **Optimistic Etherscan**: https://optimistic.etherscan.io/apis
- **BSCScan**: https://bscscan.com/apis

### Step 3: Private Key Setup

#### From MetaMask
1. Open MetaMask
2. Go to Account Details
3. Export Private Key
4. Copy the key (without 0x prefix)
5. Add to `.env`: `PRIVATE_KEY=your_private_key`

#### Security Best Practices
- **Never commit** `.env` files
- Use **hardware wallets** for mainnet
- Test on **testnets first**
- Keep private keys **backed up securely**

### Step 4: Network-Specific Deployment

#### Ethereum Sepolia (Recommended Testnet)
```bash
# Deploy to Sepolia
npm run deploy:sepolia

# Verify deployment
npx hardhat verify --network sepolia DEPLOYED_ADDRESS "FEE_ADDRESS"
```

#### Ethereum Mainnet
```bash
# Ensure sufficient ETH balance (>0.1 ETH recommended)
npm run deploy:mainnet
```

#### Polygon Networks
```bash
# Polygon Mumbai (testnet)
npm run deploy:mumbai

# Polygon Mainnet
npm run deploy:polygon
```

#### Arbitrum Networks
```bash
# Arbitrum Sepolia (testnet)
npx hardhat run scripts/deploy.js --network arbitrumSepolia

# Arbitrum One (mainnet)
npx hardhat run scripts/deploy.js --network arbitrumOne
```

#### Optimism Networks
```bash
# Optimism Sepolia (testnet)
npx hardhat run scripts/deploy.js --network optimismSepolia

# Optimism Mainnet
npx hardhat run scripts/deploy.js --network optimism
```

#### Base Networks
```bash
# Base Sepolia (testnet)
npx hardhat run scripts/deploy.js --network baseSepolia

# Base Mainnet
npx hardhat run scripts/deploy.js --network base
```

## 💰 Gas Requirements

### Estimated Gas Costs

| Network | Gas Units | Estimated Cost* |
|---------|-----------|----------------|
| Ethereum | ~250,000 | $20-60 |
| Polygon | ~250,000 | $0.01-0.10 |
| Arbitrum | ~250,000 | $0.50-2.00 |
| Optimism | ~250,000 | $0.50-2.00 |
| Base | ~250,000 | $0.50-2.00 |
| BSC | ~250,000 | $0.50-1.50 |

*Costs vary with gas prices and network congestion

### Minimum Balance Requirements

| Network | Min Balance | Currency |
|---------|-------------|----------|
| Ethereum Mainnet | 0.1 ETH | ETH |
| Ethereum Sepolia | 0.01 ETH | SepoliaETH |
| Polygon | 0.5 MATIC | MATIC |
| Arbitrum | 0.01 ETH | ETH |
| Optimism | 0.01 ETH | ETH |
| Base | 0.01 ETH | ETH |
| BSC | 0.01 BNB | BNB |

## 🔍 Verification

### Automatic Verification
The deployment script automatically verifies contracts when:
- Appropriate API keys are configured
- Network supports verification
- Deployment completes successfully

### Manual Verification
If automatic verification fails:

```bash
# Ethereum networks
npx hardhat verify --network sepolia CONTRACT_ADDRESS "FEE_ADDRESS"

# Polygon networks
npx hardhat verify --network polygon CONTRACT_ADDRESS "FEE_ADDRESS"

# Arbitrum networks
npx hardhat verify --network arbitrumOne CONTRACT_ADDRESS "FEE_ADDRESS"

# Other networks
npx hardhat verify --network NETWORK_NAME CONTRACT_ADDRESS "FEE_ADDRESS"
```

## 📊 Deployment Output

### Successful Deployment
Upon successful deployment, you'll see:

```
✅ CONTRACT DEPLOYED SUCCESSFULLY!
═══════════════════════════════════════
📍 Contract Address: 0x742d35Cc6635C0532925a3b8D362544f49DA8e4d
🌐 Network: Sepolia Testnet
⛽ Gas Used: 2,456,789
🔍 Explorer: https://sepolia.etherscan.io/address/0x742d35...
```

### Generated Files
- `deployments/sepolia.json` - Network-specific deployment info
- `deployments/deployments.json` - All deployments summary

### Frontend Integration Code
The script generates ready-to-use frontend code:
```javascript
const ESCROW_CONTRACT_ADDRESS = "0x742d35Cc6635C0532925a3b8D362544f49DA8e4d";
const NETWORK_ID = 11155111;
const BLOCK_EXPLORER = "https://sepolia.etherscan.io";
```

## 🛠️ Advanced Configuration

### Custom Gas Settings
Set custom gas prices in `.env`:
```bash
CUSTOM_GAS_PRICE_MAINNET=25
CUSTOM_GAS_PRICE_POLYGON=30
CUSTOM_GAS_PRICE_ARBITRUM=0.1
```

### Forking Mainnet
Test with mainnet state:
```bash
FORK_MAINNET=true
FORK_BLOCK_NUMBER=18500000
npm run node
```

### Custom RPC Endpoints
Use custom RPC in environment:
```bash
CUSTOM_RPC_MAINNET=https://your-custom-rpc-url
```

## 🚨 Troubleshooting

### Common Issues

#### "Insufficient funds"
**Solution**: Add more native tokens to deployer account
- Check minimum balance requirements
- Account for gas price fluctuations

#### "Nonce too high/low"
**Solution**: Reset account in MetaMask
- Settings → Advanced → Reset Account

#### "Contract verification failed"
**Solutions**:
1. Check API key is valid
2. Wait longer for block explorer indexing
3. Verify manually with correct constructor arguments

#### "Gas estimation failed"
**Solutions**:
1. Check contract compiles successfully
2. Ensure sufficient balance
3. Try different RPC endpoint

#### "Network not supported"
**Solution**: Check network name matches hardhat.config.js

### Gas Optimization

If deployment is too expensive:
1. **Wait for lower gas prices**
2. **Use Layer 2 networks** (Polygon, Arbitrum, Optimism)
3. **Deploy during off-peak hours**
4. **Set lower gas price** (slower confirmation)

### RPC Issues

If RPC calls fail:
1. **Check API key limits**
2. **Try alternative provider** (Infura → Alchemy)
3. **Use public RPCs** (slower but free)

## 📋 Deployment Checklist

### Pre-Deployment
- [ ] Contracts compile successfully
- [ ] All tests pass
- [ ] Environment variables configured
- [ ] Sufficient balance in deployer account
- [ ] API keys configured for target network

### Testnet Deployment
- [ ] Deploy to testnet first
- [ ] Verify contract source code
- [ ] Test all contract functions
- [ ] Test frontend integration
- [ ] Monitor for any issues

### Mainnet Deployment
- [ ] Testnet thoroughly tested
- [ ] Security audit completed (for significant value)
- [ ] Deployment parameters finalized
- [ ] Team notified of deployment
- [ ] Monitoring systems ready

### Post-Deployment
- [ ] Contract verified on block explorer
- [ ] Deployment info saved and backed up
- [ ] Frontend configuration updated
- [ ] Documentation updated
- [ ] Team notified of successful deployment

## 🔐 Security Considerations

### For Testnets
- Use dedicated testnet accounts
- Never use mainnet private keys
- Get testnet tokens from faucets

### For Mainnet
- **Use hardware wallets** for deployment
- **Conduct security audits** before handling significant value
- **Start with small amounts** to test functionality
- **Monitor contract activity** after deployment
- **Have emergency procedures** ready

### Private Key Security
- **Never commit** private keys to git
- **Use environment variables** only
- **Rotate keys** regularly
- **Use multisig** for critical operations

## 🔗 Network Resources

### Faucets (Testnet Tokens)
- **Sepolia**: https://sepoliafaucet.com/
- **Polygon Mumbai**: https://faucet.polygon.technology/
- **Arbitrum Sepolia**: https://bridge.arbitrum.io/
- **Optimism Sepolia**: https://app.optimism.io/bridge
- **Base Sepolia**: https://bridge.base.org/

### Block Explorers
- **Ethereum**: https://etherscan.io/
- **Polygon**: https://polygonscan.com/
- **Arbitrum**: https://arbiscan.io/
- **Optimism**: https://optimistic.etherscan.io/
- **Base**: https://basescan.org/
- **BSC**: https://bscscan.com/

### Bridge Services
- **Polygon**: https://wallet.polygon.technology/
- **Arbitrum**: https://bridge.arbitrum.io/
- **Optimism**: https://app.optimism.io/bridge
- **Base**: https://bridge.base.org/

## 📞 Support

For deployment issues:
1. Check this documentation
2. Review error messages carefully
3. Test on testnets first
4. Contact support: erc20kit.blockchain@gmail.com

For network-specific help:
- **Ethereum**: https://ethereum.org/developers/
- **Polygon**: https://docs.polygon.technology/
- **Arbitrum**: https://docs.arbitrum.io/
- **Optimism**: https://docs.optimism.io/
- **Base**: https://docs.base.org/
