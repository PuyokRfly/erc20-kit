const { ethers, run, network } = require("hardhat");
const fs = require("fs");
const path = require("path");

// Network configurations
const NETWORK_CONFIGS = {
  // Ethereum
  mainnet: {
    name: "Ethereum Mainnet",
    currency: "ETH",
    blockExplorer: "https://etherscan.io",
    minBalance: "0.1",
    gasMultiplier: 1.1,
    maxFeePerGas: "50000000000", // 50 gwei
  },
  sepolia: {
    name: "Sepolia Testnet",
    currency: "SepoliaETH",
    blockExplorer: "https://sepolia.etherscan.io",
    minBalance: "0.01",
    gasMultiplier: 1.2,
    maxFeePerGas: "20000000000", // 20 gwei
  },
  goerli: {
    name: "Goerli Testnet",
    currency: "GoerliETH",
    blockExplorer: "https://goerli.etherscan.io",
    minBalance: "0.01",
    gasMultiplier: 1.2,
    maxFeePerGas: "20000000000", // 20 gwei
  },

  // Polygon
  polygon: {
    name: "Polygon Mainnet",
    currency: "MATIC",
    blockExplorer: "https://polygonscan.com",
    minBalance: "0.5",
    gasMultiplier: 1.2,
    maxFeePerGas: "50000000000", // 50 gwei
  },
  polygonMumbai: {
    name: "Polygon Mumbai",
    currency: "MATIC",
    blockExplorer: "https://mumbai.polygonscan.com",
    minBalance: "0.1",
    gasMultiplier: 1.3,
    maxFeePerGas: "30000000000", // 30 gwei
  },

  // Arbitrum
  arbitrumOne: {
    name: "Arbitrum One",
    currency: "ETH",
    blockExplorer: "https://arbiscan.io",
    minBalance: "0.01",
    gasMultiplier: 1.1,
    maxFeePerGas: "1000000000", // 1 gwei
  },
  arbitrumSepolia: {
    name: "Arbitrum Sepolia",
    currency: "ETH",
    blockExplorer: "https://sepolia.arbiscan.io",
    minBalance: "0.005",
    gasMultiplier: 1.2,
    maxFeePerGas: "1000000000", // 1 gwei
  },

  // Optimism
  optimism: {
    name: "Optimism",
    currency: "ETH",
    blockExplorer: "https://optimistic.etherscan.io",
    minBalance: "0.01",
    gasMultiplier: 1.1,
    maxFeePerGas: "1000000000", // 1 gwei
  },
  optimismSepolia: {
    name: "Optimism Sepolia",
    currency: "ETH",
    blockExplorer: "https://sepolia-optimism.etherscan.io",
    minBalance: "0.005",
    gasMultiplier: 1.2,
    maxFeePerGas: "1000000000", // 1 gwei
  },

  // Base
  base: {
    name: "Base",
    currency: "ETH",
    blockExplorer: "https://basescan.org",
    minBalance: "0.01",
    gasMultiplier: 1.1,
    maxFeePerGas: "1000000000", // 1 gwei
  },
  baseSepolia: {
    name: "Base Sepolia",
    currency: "ETH",
    blockExplorer: "https://sepolia.basescan.org",
    minBalance: "0.005",
    gasMultiplier: 1.2,
    maxFeePerGas: "1000000000", // 1 gwei
  },

  // BSC
  bsc: {
    name: "BSC Mainnet",
    currency: "BNB",
    blockExplorer: "https://bscscan.com",
    minBalance: "0.01",
    gasMultiplier: 1.1,
    maxFeePerGas: "5000000000", // 5 gwei
  },
  bscTestnet: {
    name: "BSC Testnet",
    currency: "tBNB",
    blockExplorer: "https://testnet.bscscan.com",
    minBalance: "0.005",
    gasMultiplier: 1.2,
    maxFeePerGas: "5000000000", // 5 gwei
  },

  // Local
  hardhat: {
    name: "Hardhat Local",
    currency: "ETH",
    blockExplorer: "http://localhost:8545",
    minBalance: "1",
    gasMultiplier: 1.0,
    maxFeePerGas: "875000000", // 0.875 gwei
  },
  localhost: {
    name: "Localhost",
    currency: "ETH",
    blockExplorer: "http://localhost:8545",
    minBalance: "1",
    gasMultiplier: 1.0,
    maxFeePerGas: "875000000", // 0.875 gwei
  },
};

async function main() {
  console.log("\n🚀 Starting ERC20Escrow Deployment");
  console.log("═══════════════════════════════════════════════════════════");
  
  const networkConfig = NETWORK_CONFIGS[network.name];
  if (!networkConfig) {
    throw new Error(`❌ Network ${network.name} is not supported`);
  }

  console.log(`🌐 Network: ${networkConfig.name}`);
  console.log(`💰 Currency: ${networkConfig.currency}`);
  console.log(`🔍 Explorer: ${networkConfig.blockExplorer}`);

  // Validate environment for non-local networks
  if (!["hardhat", "localhost"].includes(network.name)) {
    if (!process.env.PRIVATE_KEY) {
      throw new Error("❌ PRIVATE_KEY environment variable not set");
    }
    console.log("✅ Private key configuration validated");
  }

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  const deployerAddress = await deployer.getAddress();
  console.log(`👤 Deployer address: ${deployerAddress}`);

  // Get account balance
  const balance = await ethers.provider.getBalance(deployerAddress);
  const balanceInEth = ethers.formatEther(balance);
  console.log(`💰 Account balance: ${balanceInEth} ${networkConfig.currency}`);

  // Check minimum balance
  const minimumBalance = ethers.parseEther(networkConfig.minBalance);
  if (balance < minimumBalance) {
    throw new Error(
      `❌ Insufficient balance. Need at least ${networkConfig.minBalance} ${networkConfig.currency}, have ${balanceInEth} ${networkConfig.currency}`
    );
  }
  console.log("✅ Balance check passed");

  // Get network information
  const networkInfo = await ethers.provider.getNetwork();
  console.log(`⛓️  Chain ID: ${networkInfo.chainId}`);

  // Get fee address from environment or use deployer
  const feeAddress = process.env.FEE_ADDRESS || deployerAddress;
  if (!ethers.isAddress(feeAddress)) {
    throw new Error("❌ Invalid fee address");
  }
  console.log(`💼 Fee address: ${feeAddress}`);

  try {
    console.log("\n📦 Deploying Contract...");
    console.log("═══════════════════════════════════════");

    // Get contract factory
    const ERC20Escrow = await ethers.getContractFactory("ERC20Escrow");

    // Estimate gas for deployment
    const deploymentData = ERC20Escrow.interface.encodeDeploy([feeAddress]);
    let estimatedGas;
    
    try {
      estimatedGas = await ethers.provider.estimateGas({
        data: ERC20Escrow.bytecode + deploymentData.slice(2)
      });
      console.log(`⛽ Estimated gas: ${estimatedGas.toString()}`);
    } catch (error) {
      console.log("⚠️  Could not estimate gas, using default");
      estimatedGas = ethers.getBigInt("3000000"); // 3M gas default
    }

    // Calculate gas price
    const feeData = await ethers.provider.getFeeData();
    const gasLimit = estimatedGas * ethers.getBigInt(Math.floor(networkConfig.gasMultiplier * 100)) / 100n;
    
    console.log(`⛽ Gas limit: ${gasLimit.toString()}`);
    console.log(`💨 Max fee per gas: ${ethers.formatUnits(feeData.maxFeePerGas || "0", "gwei")} gwei`);

    // Deploy with appropriate gas settings
    const deploymentOptions = {
      gasLimit: gasLimit,
    };

    // Add gas price settings for networks that support them
    if (feeData.maxFeePerGas) {
      deploymentOptions.maxFeePerGas = feeData.maxFeePerGas;
      deploymentOptions.maxPriorityFeePerGas = feeData.maxPriorityFeePerGas || ethers.parseUnits("2", "gwei");
    } else if (feeData.gasPrice) {
      deploymentOptions.gasPrice = feeData.gasPrice;
    }

    console.log("\n⏳ Deploying contract...");
    const escrow = await ERC20Escrow.deploy(feeAddress, deploymentOptions);

    console.log("⏳ Waiting for deployment confirmation...");
    const deployedContract = await escrow.waitForDeployment();
    const contractAddress = await deployedContract.getAddress();

    // Get deployment transaction
    const deploymentTx = escrow.deploymentTransaction();
    console.log(`📝 Deployment tx: ${deploymentTx.hash}`);

    // Wait for transaction receipt
    const receipt = await deploymentTx.wait();
    console.log(`⛽ Gas used: ${receipt.gasUsed.toString()}`);
    console.log(`🧱 Block number: ${receipt.blockNumber}`);

    console.log("\n✅ CONTRACT DEPLOYED SUCCESSFULLY!");
    console.log("═══════════════════════════════════════");
    console.log(`📍 Contract Address: ${contractAddress}`);

    // Verify deployment by calling contract functions
    console.log("\n🔍 Verifying deployment...");
    try {
      const deployedFeeAddress = await deployedContract.feeAddress();
      const feePercent = await deployedContract.feePercent();
      const owner = await deployedContract.owner();
      const orderCount = await deployedContract.orderCount();

      console.log("✅ Contract verification successful:");
      console.log(`   • Fee Address: ${deployedFeeAddress}`);
      console.log(`   • Fee Percentage: ${feePercent.toString()} basis points (${(Number(feePercent) / 100).toString()}%)`);
      console.log(`   • Owner: ${owner}`);
      console.log(`   • Initial Order Count: ${orderCount.toString()}`);
    } catch (error) {
      console.log("⚠️  Contract verification failed:", error.message);
    }

    // Save deployment information
    const deploymentInfo = {
      network: {
        name: network.name,
        displayName: networkConfig.name,
        chainId: networkInfo.chainId.toString(),
        currency: networkConfig.currency,
        blockExplorer: networkConfig.blockExplorer,
      },
      contract: {
        address: contractAddress,
        deployer: deployerAddress,
        feeAddress: feeAddress,
        deploymentTimestamp: new Date().toISOString(),
        transactionHash: deploymentTx.hash,
        blockNumber: receipt.blockNumber.toString(),
        gasUsed: receipt.gasUsed.toString(),
        gasPrice: deploymentTx.gasPrice?.toString() || "N/A",
      },
      verification: {
        verified: false,
        verificationCommand: `npx hardhat verify --network ${network.name} ${contractAddress} "${feeAddress}"`
      }
    };

    // Create deployments directory if it doesn't exist
    const deploymentsDir = path.join(__dirname, "..", "deployments");
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    // Save deployment info to network-specific file
    const deploymentFile = path.join(deploymentsDir, `${network.name}.json`);
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    console.log(`💾 Deployment info saved to: ${deploymentFile}`);

    // Save to general deployments file
    const allDeploymentsFile = path.join(deploymentsDir, "deployments.json");
    let allDeployments = {};
    if (fs.existsSync(allDeploymentsFile)) {
      allDeployments = JSON.parse(fs.readFileSync(allDeploymentsFile, "utf8"));
    }
    allDeployments[network.name] = deploymentInfo;
    fs.writeFileSync(allDeploymentsFile, JSON.stringify(allDeployments, null, 2));

    // Generate frontend integration code
    console.log("\n📄 Frontend Integration Code:");
    console.log("═══════════════════════════════════════");
    console.log(`const ESCROW_CONTRACT_ADDRESS = "${contractAddress}";`);
    console.log(`const NETWORK_ID = ${networkInfo.chainId};`);
    console.log(`const BLOCK_EXPLORER = "${networkConfig.blockExplorer}";`);
    console.log("\n// Usage in React:");
    console.log(`const escrow = useERC20Escrow(ESCROW_CONTRACT_ADDRESS, signer, ERC20_ESCROW_ABI);`);

    // Auto-verify on block explorers if API key is provided
    if (shouldVerifyContract(network.name)) {
      console.log("\n🔍 Verifying contract on block explorer...");
      try {
        // Wait for block explorer to index the contract
        console.log("⏳ Waiting 30 seconds for block explorer indexing...");
        await new Promise(resolve => setTimeout(resolve, 30000));

        await run("verify:verify", {
          address: contractAddress,
          constructorArguments: [feeAddress],
        });
        
        console.log("✅ Contract verified on block explorer");
        
        // Update deployment info with verification status
        deploymentInfo.verification.verified = true;
        deploymentInfo.verification.verifiedAt = new Date().toISOString();
        fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
        
        allDeployments[network.name] = deploymentInfo;
        fs.writeFileSync(allDeploymentsFile, JSON.stringify(allDeployments, null, 2));
        
      } catch (error) {
        console.log("❌ Verification failed:", error.message);
        console.log("💡 You can verify manually later with:");
        console.log(`   npx hardhat verify --network ${network.name} ${contractAddress} "${feeAddress}"`);
      }
    }

    // Print summary
    console.log("\n🎉 DEPLOYMENT COMPLETED SUCCESSFULLY!");
    console.log("═══════════════════════════════════════");
    console.log(`🌐 Network: ${networkConfig.name}`);
    console.log(`📍 Contract: ${contractAddress}`);
    console.log(`🔍 Explorer: ${networkConfig.blockExplorer}/address/${contractAddress}`);
    console.log(`💰 Fee Address: ${feeAddress}`);
    console.log(`⛽ Gas Used: ${receipt.gasUsed.toString()}`);

    // Print next steps
    console.log("\n📋 Next Steps:");
    console.log("═══════════════════════════════════════");
    console.log("1. 💾 Save the contract address for your frontend");
    console.log("2. 🧪 Test the contract on the network");
    console.log("3. 🔧 Update your frontend configuration");
    console.log("4. 📚 Update your documentation");
    
    if (!deploymentInfo.verification.verified) {
      console.log("5. ✅ Verify the contract manually if auto-verification failed");
    }
    
    if (["mainnet", "polygon", "arbitrumOne", "optimism", "base", "bsc"].includes(network.name)) {
      console.log("6. 🔒 Consider getting a security audit before handling significant value");
    }

    console.log("\n🔗 Useful Links:");
    console.log("═══════════════════════════════════════");
    console.log(`📊 Contract: ${networkConfig.blockExplorer}/address/${contractAddress}`);
    console.log(`📝 Transaction: ${networkConfig.blockExplorer}/tx/${deploymentTx.hash}`);
    
    return {
      contractAddress,
      deploymentTx: deploymentTx.hash,
      network: network.name,
      gasUsed: receipt.gasUsed.toString(),
    };

  } catch (error) {
    console.error("\n❌ DEPLOYMENT FAILED");
    console.error("═══════════════════════════════════════");
    console.error("Error:", error.message);

    // Provide helpful error solutions
    if (error.message.includes("insufficient funds")) {
      console.log("\n💡 Solution: Add more funds to your deployer account");
      console.log(`   Required: At least ${networkConfig.minBalance} ${networkConfig.currency}`);
      console.log(`   Current: ${balanceInEth} ${networkConfig.currency}`);
    } else if (error.message.includes("nonce")) {
      console.log("\n💡 Solution: Reset your account nonce in MetaMask");
      console.log("   Settings → Advanced → Reset Account");
    } else if (error.message.includes("gas")) {
      console.log("\n💡 Solution: Try increasing gas limit or check network congestion");
      console.log("   You can set custom gas in your environment variables");
    } else if (error.message.includes("replacement fee")) {
      console.log("\n💡 Solution: Previous transaction pending. Wait or increase gas price");
    }

    process.exit(1);
  }
}

// Helper function to determine if contract should be auto-verified
function shouldVerifyContract(networkName) {
  const verifiableNetworks = [
    "mainnet", "sepolia", "goerli",
    "polygon", "polygonMumbai", 
    "arbitrumOne", "arbitrumSepolia",
    "optimism", "optimismSepolia",
    "base", "baseSepolia",
    "bsc", "bscTestnet"
  ];
  
  const hasApiKey = process.env.ETHERSCAN_API_KEY || 
                   process.env.POLYGONSCAN_API_KEY || 
                   process.env.ARBISCAN_API_KEY || 
                   process.env.OPTIMISTIC_ETHERSCAN_API_KEY ||
                   process.env.BSCSCAN_API_KEY;
                   
  return verifiableNetworks.includes(networkName) && hasApiKey;
}

// Execute deployment
if (require.main === module) {
  main()
    .then((result) => {
      console.log("\n✅ Deployment script completed successfully");
      if (result) {
        console.log(`📍 Contract deployed at: ${result.contractAddress}`);
      }
      process.exit(0);
    })
    .catch((error) => {
      console.error("\n❌ Deployment script failed:");
      console.error(error);
      process.exit(1);
    });
}

module.exports = { main, NETWORK_CONFIGS };
