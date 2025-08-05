require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

const PRIVATE_KEY = process.env.PRIVATE_KEY || "";
const INFURA_API_KEY = process.env.INFURA_API_KEY || "";
const ALCHEMY_API_KEY = process.env.ALCHEMY_API_KEY || "";
const ETHERSCAN_API_KEY = process.env.ETHERSCAN_API_KEY || "";
const POLYGONSCAN_API_KEY = process.env.POLYGONSCAN_API_KEY || "";
const ARBISCAN_API_KEY = process.env.ARBISCAN_API_KEY || "";
const OPTIMISTIC_ETHERSCAN_API_KEY = process.env.OPTIMISTIC_ETHERSCAN_API_KEY || "";
const BSCSCAN_API_KEY = process.env.BSCSCAN_API_KEY || "";

// Validate private key if provided
function getValidatedAccounts() {
  if (!PRIVATE_KEY) {
    console.warn('⚠️  Warning: PRIVATE_KEY not set. Deployment will not work on live networks.');
    return [];
  }

  // Remove 0x prefix if present
  const cleanKey = PRIVATE_KEY.startsWith('0x') ? PRIVATE_KEY.slice(2) : PRIVATE_KEY;

  // Check if private key is valid (64 hex characters)
  if (cleanKey.length !== 64 || !/^[a-fA-F0-9]+$/.test(cleanKey)) {
    console.warn(`⚠️  Warning: Invalid private key format. Expected 64 hex characters, got ${cleanKey.length}.`);
    console.warn('   Using empty accounts array for network deployment.');
    console.warn('   Please check your PRIVATE_KEY in .env file.');
    return [];
  }

  return [`0x${cleanKey}`];
}

// Get RPC URL with fallback
function getRpcUrl(primary, fallback, apiKey) {
  if (apiKey && primary) {
    return primary.replace('${API_KEY}', apiKey);
  }
  return fallback || primary;
}

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      metadata: {
        bytecodeHash: "none",
      },
      viaIR: false, // Disable via-IR for better compatibility
    },
  },

  networks: {
    // Local development
    hardhat: {
      chainId: 31337,
      accounts: {
        mnemonic: "test test test test test test test test test test test junk",
        count: 20,
        accountsBalance: "10000000000000000000000", // 10000 ETH
      },
      forking: process.env.FORK_MAINNET === "true" ? {
        url: getRpcUrl(
          `https://mainnet.infura.io/v3/${INFURA_API_KEY}`,
          `https://eth-mainnet.g.alchemy.com/v2/${ALCHEMY_API_KEY}`,
          INFURA_API_KEY || ALCHEMY_API_KEY
        ),
        blockNumber: process.env.FORK_BLOCK_NUMBER ? parseInt(process.env.FORK_BLOCK_NUMBER) : undefined,
      } : undefined,
    },

    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337,
      timeout: 60000,
    },

    // Ethereum Networks
    mainnet: {
      url: getRpcUrl(
        `https://mainnet.infura.io/v3/${INFURA_API_KEY}`,
        `https://eth-mainnet.g.alchemy.com/v2/${ALCHEMY_API_KEY}`,
        INFURA_API_KEY || ALCHEMY_API_KEY
      ),
      accounts: getValidatedAccounts(),
      chainId: 1,
      gasPrice: "auto",
      verify: {
        etherscan: {
          apiKey: ETHERSCAN_API_KEY,
        },
      },
    },

    sepolia: {
      url: getRpcUrl(
        `https://sepolia.infura.io/v3/${INFURA_API_KEY}`,
        `https://eth-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}`,
        INFURA_API_KEY || ALCHEMY_API_KEY
      ),
      accounts: getValidatedAccounts(),
      chainId: 11155111,
      gasPrice: "auto",
      verify: {
        etherscan: {
          apiKey: ETHERSCAN_API_KEY,
        },
      },
    },

    goerli: {
      url: getRpcUrl(
        `https://goerli.infura.io/v3/${INFURA_API_KEY}`,
        `https://eth-goerli.g.alchemy.com/v2/${ALCHEMY_API_KEY}`,
        INFURA_API_KEY || ALCHEMY_API_KEY
      ),
      accounts: getValidatedAccounts(),
      chainId: 5,
      gasPrice: "auto",
      verify: {
        etherscan: {
          apiKey: ETHERSCAN_API_KEY,
        },
      },
    },

    // Polygon Networks
    polygon: {
      url: getRpcUrl(
        `https://polygon-mainnet.g.alchemy.com/v2/${ALCHEMY_API_KEY}`,
        "https://polygon-rpc.com",
        ALCHEMY_API_KEY
      ),
      accounts: getValidatedAccounts(),
      chainId: 137,
      gasPrice: "auto",
      verify: {
        etherscan: {
          apiKey: POLYGONSCAN_API_KEY,
        },
      },
    },

    polygonMumbai: {
      url: getRpcUrl(
        `https://polygon-mumbai.g.alchemy.com/v2/${ALCHEMY_API_KEY}`,
        "https://rpc-mumbai.maticvigil.com",
        ALCHEMY_API_KEY
      ),
      accounts: getValidatedAccounts(),
      chainId: 80001,
      gasPrice: "auto",
      verify: {
        etherscan: {
          apiKey: POLYGONSCAN_API_KEY,
        },
      },
    },

    // Arbitrum Networks
    arbitrumOne: {
      url: getRpcUrl(
        `https://arb-mainnet.g.alchemy.com/v2/${ALCHEMY_API_KEY}`,
        "https://arb1.arbitrum.io/rpc",
        ALCHEMY_API_KEY
      ),
      accounts: getValidatedAccounts(),
      chainId: 42161,
      gasPrice: "auto",
      verify: {
        etherscan: {
          apiKey: ARBISCAN_API_KEY,
        },
      },
    },

    arbitrumSepolia: {
      url: getRpcUrl(
        `https://arb-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}`,
        "https://sepolia-rollup.arbitrum.io/rpc",
        ALCHEMY_API_KEY
      ),
      accounts: getValidatedAccounts(),
      chainId: 421614,
      gasPrice: "auto",
      verify: {
        etherscan: {
          apiKey: ARBISCAN_API_KEY,
        },
      },
    },

    // Optimism Networks
    optimism: {
      url: getRpcUrl(
        `https://opt-mainnet.g.alchemy.com/v2/${ALCHEMY_API_KEY}`,
        "https://mainnet.optimism.io",
        ALCHEMY_API_KEY
      ),
      accounts: getValidatedAccounts(),
      chainId: 10,
      gasPrice: "auto",
      verify: {
        etherscan: {
          apiKey: OPTIMISTIC_ETHERSCAN_API_KEY,
        },
      },
    },

    optimismSepolia: {
      url: getRpcUrl(
        `https://opt-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}`,
        "https://sepolia.optimism.io",
        ALCHEMY_API_KEY
      ),
      accounts: getValidatedAccounts(),
      chainId: 11155420,
      gasPrice: "auto",
      verify: {
        etherscan: {
          apiKey: OPTIMISTIC_ETHERSCAN_API_KEY,
        },
      },
    },

    // Base Networks
    base: {
      url: getRpcUrl(
        `https://base-mainnet.g.alchemy.com/v2/${ALCHEMY_API_KEY}`,
        "https://mainnet.base.org",
        ALCHEMY_API_KEY
      ),
      accounts: getValidatedAccounts(),
      chainId: 8453,
      gasPrice: "auto",
      verify: {
        etherscan: {
          apiKey: ETHERSCAN_API_KEY, // Base uses Etherscan
        },
      },
    },

    baseSepolia: {
      url: getRpcUrl(
        `https://base-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}`,
        "https://sepolia.base.org",
        ALCHEMY_API_KEY
      ),
      accounts: getValidatedAccounts(),
      chainId: 84532,
      gasPrice: "auto",
      verify: {
        etherscan: {
          apiKey: ETHERSCAN_API_KEY,
        },
      },
    },

    // BSC Networks
    bsc: {
      url: "https://bsc-dataseed.binance.org",
      accounts: getValidatedAccounts(),
      chainId: 56,
      gasPrice: "auto",
      verify: {
        etherscan: {
          apiKey: BSCSCAN_API_KEY,
        },
      },
    },

    bscTestnet: {
      url: "https://data-seed-prebsc-1-s1.binance.org:8545",
      accounts: getValidatedAccounts(),
      chainId: 97,
      gasPrice: "auto",
      verify: {
        etherscan: {
          apiKey: BSCSCAN_API_KEY,
        },
      },
    },

    // Avalanche Networks
    avalanche: {
      url: "https://api.avax.network/ext/bc/C/rpc",
      accounts: getValidatedAccounts(),
      chainId: 43114,
      gasPrice: "auto",
    },

    avalancheFuji: {
      url: "https://api.avax-test.network/ext/bc/C/rpc",
      accounts: getValidatedAccounts(),
      chainId: 43113,
      gasPrice: "auto",
    },
  },

  etherscan: {
    apiKey: {
      // Ethereum
      mainnet: ETHERSCAN_API_KEY,
      goerli: ETHERSCAN_API_KEY,
      sepolia: ETHERSCAN_API_KEY,
      
      // Polygon
      polygon: POLYGONSCAN_API_KEY,
      polygonMumbai: POLYGONSCAN_API_KEY,
      
      // Arbitrum
      arbitrumOne: ARBISCAN_API_KEY,
      arbitrumSepolia: ARBISCAN_API_KEY,
      
      // Optimism
      optimisticEthereum: OPTIMISTIC_ETHERSCAN_API_KEY,
      optimismSepolia: OPTIMISTIC_ETHERSCAN_API_KEY,
      
      // Base
      base: ETHERSCAN_API_KEY,
      baseSepolia: ETHERSCAN_API_KEY,
      
      // BSC
      bsc: BSCSCAN_API_KEY,
      bscTestnet: BSCSCAN_API_KEY,
    },
    customChains: [
      {
        network: "base",
        chainId: 8453,
        urls: {
          apiURL: "https://api.basescan.org/api",
          browserURL: "https://basescan.org"
        }
      },
      {
        network: "baseSepolia",
        chainId: 84532,
        urls: {
          apiURL: "https://api-sepolia.basescan.org/api",
          browserURL: "https://sepolia.basescan.org"
        }
      },
      {
        network: "arbitrumSepolia",
        chainId: 421614,
        urls: {
          apiURL: "https://api-sepolia.arbiscan.io/api",
          browserURL: "https://sepolia.arbiscan.io"
        }
      },
      {
        network: "optimismSepolia",
        chainId: 11155420,
        urls: {
          apiURL: "https://api-sepolia-optimistic.etherscan.io/api",
          browserURL: "https://sepolia-optimism.etherscan.io"
        }
      }
    ]
  },

  gasReporter: {
    enabled: process.env.REPORT_GAS !== undefined,
    currency: "USD",
    gasPrice: 20,
    coinmarketcap: process.env.COINMARKETCAP_API_KEY,
    showTimeSpent: true,
    showMethodSig: true,
    maxMethodDiff: 25,
    onlyCalledMethods: true,
    outputFile: process.env.GAS_REPORT_FILE || undefined,
  },

  mocha: {
    timeout: 100000, // 100 seconds
    bail: false,
    allowUncaught: false,
  },

  // Contract size limits
  contractSizer: {
    alphaSort: true,
    runOnCompile: true,
    disambiguatePaths: false,
    strict: true,
    only: [],
    except: [],
  },

  // Deployment verification
  verify: {
    etherscan: {
      apiKey: ETHERSCAN_API_KEY,
    },
  },

  // Paths configuration
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },

  // Typechain configuration
  typechain: {
    outDir: "typechain-types",
    target: "ethers-v6",
    alwaysGenerateOverloads: false,
    externalArtifacts: ["externalArtifacts/*.json"],
    dontOverrideCompile: false,
  },
};

// Log configuration summary
if (process.env.NODE_ENV !== 'test') {
  console.log('\n🔧 Hardhat Configuration Summary:');
  console.log('═══════════════════════════════════════');
  console.log(`📁 Sources: ./contracts`);
  console.log(`🧪 Tests: ./test`);
  console.log(`📦 Artifacts: ./artifacts`);
  console.log(`🔑 Private Key: ${PRIVATE_KEY ? '✅ Configured' : '❌ Missing'}`);
  console.log(`🌐 Infura API: ${INFURA_API_KEY ? '✅ Configured' : '❌ Missing'}`);
  console.log(`🔍 Etherscan API: ${ETHERSCAN_API_KEY ? '✅ Configured' : '❌ Missing'}`);
  console.log(`⛽ Gas Reporter: ${process.env.REPORT_GAS ? '✅ Enabled' : '❌ Disabled'}`);
  console.log('═══════════════════════════════════════\n');
}
