# 🔧 Troubleshooting Guide - ERC20 Escrow Kit

**Panduan ini akan membantu Anda mengatasi masalah umum yang mungkin terjadi saat setup dan deployment.**

---

## 🚨 Common Errors & Solutions / Error Umum & Solusi

### 1. Installation & Setup Errors

#### ❌ Error: "npm command not found"
**Penyebab**: Node.js belum terinstall
**Solusi**:
```bash
# Install Node.js dari https://nodejs.org/
# Setelah install, restart terminal dan coba lagi
node --version
npm --version
```

#### ❌ Error: "Permission denied" (macOS/Linux)
**Penyebab**: Permission issue untuk npm
**Solusi**:
```bash
# Fix npm permissions
sudo chown -R $(whoami) ~/.npm
sudo chown -R $(whoami) /usr/local/lib/node_modules

# Atau gunakan nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install node
```

#### ❌ Error: "Cannot find module 'hardhat'"
**Penyebab**: Dependencies belum terinstall
**Solusi**:
```bash
# Pastikan Anda di folder project yang benar
cd erc20-escrow-kit

# Install ulang dependencies
rm -rf node_modules package-lock.json
npm install

# Cek apakah hardhat terinstall
npx hardhat --version
```

---

### 2. Environment Configuration Errors

#### ❌ Error: "Invalid private key" atau "Private key too short"
**Penyebab**: Format private key salah
**Solusi**:
```bash
# Private key harus:
# - Exactly 64 characters
# - Hex characters only (0-9, a-f)
# - NO 0x prefix

# ✅ BENAR:
PRIVATE_KEY=ac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

# ❌ SALAH:
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
PRIVATE_KEY=ac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f

# Cara mendapat private key dari MetaMask:
# 1. Buka MetaMask
# 2. Klik 3 dots di account
# 3. Account details
# 4. Export Private Key
# 5. Copy tanpa 0x prefix
```

#### ❌ Error: "Invalid API key" atau "Unauthorized"
**Penyebab**: API key RPC provider salah atau expired
**Solusi**:
```bash
# Test API key Infura
curl "https://sepolia.infura.io/v3/YOUR_API_KEY" \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'

# Test API key Alchemy
curl "https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY" \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'

# Jika error, buat API key baru:
# Infura: https://infura.io/dashboard
# Alchemy: https://dashboard.alchemy.com/
```

#### ❌ Error: "Missing .env file"
**Penyebab**: File .env belum dibuat
**Solusi**:
```bash
# Copy template .env
cp .env.example .env

# Edit dengan text editor
nano .env
# atau
code .env
# atau buka dengan notepad di Windows
```

---

### 3. Compilation Errors

#### ❌ Error: "Solidity compiler not found"
**Penyebab**: Hardhat belum tersetup dengan benar
**Solusi**:
```bash
# Install ulang hardhat
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox

# Compile ulang
npx hardhat clean
npx hardhat compile
```

#### ❌ Error: "ParserError: Source file requires different compiler version"
**Penyebab**: Versi Solidity compiler tidak match
**Solusi**:
```bash
# Cek versi di hardhat.config.js
# Pastikan sama dengan yang di contract:
# pragma solidity ^0.8.9;

# Edit hardhat.config.js:
solidity: "0.8.9",

# Compile ulang
npx hardhat clean
npx hardhat compile
```

---

### 4. Test Errors

#### ❌ Error: "Test timeout" atau "Tests hanging"
**Penyebab**: Network connection issue atau gas limit
**Solusi**:
```bash
# Jalankan hardhat node di terminal terpisah
npx hardhat node

# Di terminal lain, jalankan test
npx hardhat test --network localhost

# Atau gunakan timeout lebih lama
npx hardhat test --timeout 60000
```

#### ❌ Error: "Insufficient funds for gas"
**Penyebab**: Account test tidak punya ETH
**Solusi**:
```bash
# Untuk localhost, gunakan account hardhat default
# Untuk testnet, dapatkan ETH dari faucet:

# Sepolia faucets:
# https://sepoliafaucet.com/
# https://faucets.chain.link/sepolia

# Cek balance account
npx hardhat run scripts/check-balance.js --network sepolia
```

---

### 5. Deployment Errors

#### ❌ Error: "Nonce too high" atau "Replacement transaction underpriced"
**Penyebab**: MetaMask nonce out of sync
**Solusi**:
```bash
# Reset MetaMask account:
# 1. Buka MetaMask
# 2. Settings > Advanced > Reset Account
# 3. Confirm reset
# 4. Coba deploy ulang

# Atau gunakan manual nonce
npx hardhat run scripts/deploy.js --network sepolia --verbose
```

#### ❌ Error: "Transaction failed" dengan revert message
**Penyebab**: Contract logic error atau gas limit
**Solusi**:
```bash
# Increase gas limit di hardhat.config.js
networks: {
  sepolia: {
    gas: 3000000,
    gasPrice: 20000000000
  }
}

# Debug dengan ganache untuk detail error
npm install -g ganache-cli
ganache-cli
npx hardhat run scripts/deploy.js --network localhost
```

#### ❌ Error: "Network not found" atau "Could not detect network"
**Penyebab**: RPC URL salah atau network down
**Solusi**:
```bash
# Test RPC endpoint
curl -X POST YOUR_RPC_URL \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"net_version","params":[],"id":1}'

# Coba RPC alternatif:
# Infura: https://sepolia.infura.io/v3/YOUR_KEY
# Alchemy: https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
# Public: https://rpc.sepolia.org/
```

---

### 6. Frontend Integration Errors

#### ❌ Error: "Cannot read properties of undefined" (React)
**Penyebab**: Contract atau signer belum diinisialisasi
**Solusi**:
```javascript
// Pastikan contract address valid
const CONTRACT_ADDRESS = "0x..."; // Address yang sudah deploy

// Cek network connection
const network = await provider.getNetwork();
console.log("Connected to:", network.name);

// Pastikan signer tersedia
if (!signer) {
  throw new Error("Please connect wallet first");
}

// Initialize contract dengan error handling
try {
  const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
  const network = await contract.provider.getNetwork();
  console.log("Contract initialized on", network.name);
} catch (error) {
  console.error("Contract initialization failed:", error);
}
```

#### ❌ Error: "User rejected transaction" atau "MetaMask error"
**Penyebab**: User cancel atau MetaMask issue
**Solusi**:
```javascript
// Add proper error handling
try {
  const tx = await contract.createOrder(token, amount, price);
  await tx.wait();
} catch (error) {
  if (error.code === 4001) {
    console.log("User cancelled transaction");
  } else if (error.code === -32603) {
    console.log("Internal RPC error, try again");
  } else {
    console.error("Transaction failed:", error.message);
  }
}
```

#### ❌ Error: "Wrong network" atau "Switch to Ethereum"
**Penyebab**: MetaMask di network yang salah
**Solusi**:
```javascript
// Auto switch network
const targetChainId = '0xaa36a7'; // Sepolia

try {
  await window.ethereum.request({
    method: 'wallet_switchEthereumChain',
    params: [{ chainId: targetChainId }],
  });
} catch (error) {
  if (error.code === 4902) {
    // Network not added, add it
    await window.ethereum.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: targetChainId,
        chainName: 'Sepolia Testnet',
        rpcUrls: ['https://sepolia.infura.io/v3/YOUR_KEY'],
        blockExplorerUrls: ['https://sepolia.etherscan.io/']
      }],
    });
  }
}
```

---

### 7. Contract Verification Errors

#### ❌ Error: "Contract verification failed"
**Penyebab**: Constructor arguments atau timing issue
**Solusi**:
```bash
# Tunggu 1-2 menit setelah deployment
sleep 120

# Manual verification dengan constructor args
npx hardhat verify --network sepolia CONTRACT_ADDRESS "CONSTRUCTOR_ARG"

# Jika masih gagal, cek constructor args di Etherscan:
# 1. Buka contract di Etherscan
# 2. Klik "Contract" tab
# 3. Scroll ke "Constructor Arguments"
# 4. Copy exact values yang tertera

# Verify dengan args yang benar
npx hardhat verify --network sepolia 0x... "0x742d35Cc6635C0532925a3b8D362544f49DA8e4d"
```

---

### 8. Performance & Gas Issues

#### ❌ Error: "Transaction too expensive" atau "Gas limit exceeded"
**Penyebab**: Gas price tinggi atau operation kompleks
**Solusi**:
```bash
# 1. Deploy di Layer 2 (cheaper)
npm run deploy:polygon   # 99% cheaper
npm run deploy:arbitrum  # 95% cheaper

# 2. Optimize gas settings
# Edit hardhat.config.js:
networks: {
  sepolia: {
    gasPrice: 20000000000, // 20 gwei
    gas: 2000000
  }
}

# 3. Check gas estimation
npx hardhat run scripts/estimate-gas.js

# 4. Use gas reporter
npm run test:gas
```

#### ❌ Error: "Slow transaction confirmation"
**Penyebab**: Gas price terlalu rendah
**Solusi**:
```javascript
// Increase gas price untuk faster confirmation
const tx = await contract.createOrder(token, amount, price, {
  gasPrice: ethers.parseUnits("50", "gwei") // 50 gwei
});

// Atau gunakan EIP-1559
const tx = await contract.createOrder(token, amount, price, {
  maxFeePerGas: ethers.parseUnits("100", "gwei"),
  maxPriorityFeePerGas: ethers.parseUnits("2", "gwei")
});
```

---

### 9. Platform-Specific Issues

#### 🍎 macOS Issues

```bash
# Xcode command line tools required
xcode-select --install

# Python issues dengan node-gyp
brew install python3
npm config set python python3
```

#### 🪟 Windows Issues

```bash
# Install build tools
npm install --global windows-build-tools

# PowerShell execution policy
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser

# Use Git Bash instead of CMD for better compatibility
```

#### 🐧 Linux Issues

```bash
# Install build essentials
sudo apt-get install build-essential

# Fix permissions
sudo chown -R $(whoami) ~/.npm
sudo chown -R $(whoami) /usr/local

# Install latest Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

---

## 🆘 Emergency Recovery

### Reset Everything
```bash
# Complete reset (nuclear option)
rm -rf node_modules package-lock.json
rm -rf artifacts cache
npm install
npx hardhat clean
npx hardhat compile
npx hardhat test
```

### Backup Important Files
```bash
# Before major changes, backup these:
cp .env .env.backup
cp hardhat.config.js hardhat.config.js.backup
cp package.json package.json.backup

# If something breaks, restore:
cp .env.backup .env
```

---

## 📊 Diagnostic Commands

### Check System Status
```bash
# Node.js version
node --version

# NPM version  
npm --version

# Hardhat version
npx hardhat --version

# Check package integrity
npm doctor

# List installed packages
npm list --depth=0
```

### Check Network Status
```bash
# Test RPC connection
curl -X POST https://sepolia.infura.io/v3/YOUR_KEY \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'

# Check account balance
npx hardhat run scripts/check-balance.js --network sepolia

# Check contract status
npx hardhat run scripts/contract-status.js --network sepolia
```

---

## 🔍 Debug Mode

### Enable Verbose Logging
```bash
# Add to hardhat.config.js
module.exports = {
  // ... other config
  solidity: {
    version: "0.8.9",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    hardhat: {
      loggingEnabled: true
    }
  }
};

# Run with debug
DEBUG=hardhat* npx hardhat test
```

### Contract Debug
```javascript
// Add console.log to contract (for testing)
import "hardhat/console.sol";

contract ERC20Escrow {
    function createOrder(...) external {
        console.log("Creating order with amount:", _amount);
        // ... rest of function
    }
}
```

---

## 📞 When to Contact Support

Contact support jika:
- ✅ Sudah coba semua solusi di guide ini
- ✅ Error masih persist setelah reset
- ✅ Ada bug di smart contract code
- ✅ Butuh custom modification

**Email**: support@puyok.dev

**Include informasi berikut**:
- Operating system & version
- Node.js version (`node --version`)
- Full error message (copy-paste)
- Steps to reproduce
- What you've tried already

**Response time**: 24 jam (weekdays)

---

## 💡 Pro Tips

### Development Best Practices
```bash
# Always test on localhost first
npx hardhat node
npx hardhat test --network localhost

# Then test on testnet
npm run deploy:sepolia

# Finally deploy to mainnet
npm run deploy:mainnet
```

### Git Best Practices
```bash
# Add to .gitignore
echo ".env" >> .gitignore
echo "artifacts/" >> .gitignore
echo "cache/" >> .gitignore
echo "node_modules/" >> .gitignore

# Commit regularly
git add .
git commit -m "Setup complete"
```

### Security Checklist
- [ ] Never commit .env file
- [ ] Use separate wallet for testing
- [ ] Test with small amounts first
- [ ] Verify contract on Etherscan
- [ ] Monitor deployed contract

---

**🎯 Remember: Most issues are environment-related. Double-check your .env file and API keys first!**

*Need more help? Check GETTING_STARTED.md or contact support@puyok.dev*
