import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { ethers } from 'ethers';

/**
 * Modular Wallet Connection Component
 * @param {Object} props - Component props
 */
const WalletConnection = ({
  onConnect,
  onDisconnect,
  onNetworkChange,
  account = null,
  isConnected = false,
  networkId = null,
  supportedNetworks = {},
  showNetworkInfo = true,
  showBalance = true,
  className = '',
  autoConnect = true,
}) => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [balance, setBalance] = useState(null);
  const [networkInfo, setNetworkInfo] = useState(null);
  const [error, setError] = useState(null);

  // Network configurations
  const networks = {
    1: { name: 'Ethereum Mainnet', symbol: 'ETH', color: '#627eea' },
    5: { name: 'Goerli Testnet', symbol: 'ETH', color: '#627eea' },
    11155111: { name: 'Sepolia Testnet', symbol: 'ETH', color: '#627eea' },
    137: { name: 'Polygon', symbol: 'MATIC', color: '#8247e5' },
    80001: { name: 'Mumbai Testnet', symbol: 'MATIC', color: '#8247e5' },
    42161: { name: 'Arbitrum One', symbol: 'ETH', color: '#28a0f0' },
    10: { name: 'Optimism', symbol: 'ETH', color: '#ff0420' },
    31337: { name: 'Hardhat Local', symbol: 'ETH', color: '#ffc107' },
    ...supportedNetworks,
  };

  // Auto-connect on component mount
  useEffect(() => {
    if (autoConnect && typeof window !== 'undefined' && window.ethereum) {
      checkIfWalletIsConnected();
    }
  }, [autoConnect]);

  // Update balance when account or network changes
  useEffect(() => {
    if (account && isConnected) {
      updateBalance();
      updateNetworkInfo();
    }
  }, [account, isConnected, networkId]);

  // Setup event listeners
  useEffect(() => {
    if (typeof window !== 'undefined' && window.ethereum) {
      const handleAccountsChanged = (accounts) => {
        if (accounts.length === 0) {
          handleDisconnect();
        } else if (accounts[0] !== account) {
          onConnect?.(accounts[0]);
        }
      };

      const handleChainChanged = (chainId) => {
        const networkId = parseInt(chainId, 16);
        onNetworkChange?.(networkId);
        setNetworkInfo(networks[networkId] || null);
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      };
    }
  }, [account, onConnect, onNetworkChange]);

  // Check if wallet is already connected
  const checkIfWalletIsConnected = async () => {
    try {
      if (!window.ethereum) return;

      const accounts = await window.ethereum.request({
        method: 'eth_accounts'
      });

      if (accounts.length > 0) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const network = await provider.getNetwork();
        
        onConnect?.(accounts[0]);
        onNetworkChange?.(Number(network.chainId));
      }
    } catch (error) {
      console.error('Error checking wallet connection:', error);
    }
  };

  // Connect wallet
  const connectWallet = async () => {
    if (!window.ethereum) {
      setError('MetaMask is not installed. Please install MetaMask to continue.');
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });

      if (accounts.length > 0) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const network = await provider.getNetwork();
        
        onConnect?.(accounts[0]);
        onNetworkChange?.(Number(network.chainId));
      }
    } catch (error) {
      if (error.code === 4001) {
        setError('Connection rejected by user.');
      } else {
        setError('Failed to connect wallet. Please try again.');
      }
      console.error('Error connecting wallet:', error);
    } finally {
      setIsConnecting(false);
    }
  };

  // Disconnect wallet
  const handleDisconnect = () => {
    onDisconnect?.();
    setBalance(null);
    setNetworkInfo(null);
    setError(null);
  };

  // Update balance
  const updateBalance = async () => {
    if (!account || !window.ethereum) return;

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const balance = await provider.getBalance(account);
      setBalance(ethers.formatEther(balance));
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };

  // Update network info
  const updateNetworkInfo = () => {
    if (networkId) {
      setNetworkInfo(networks[networkId] || {
        name: `Unknown Network (${networkId})`,
        symbol: 'ETH',
        color: '#gray',
      });
    }
  };

  // Switch network
  const switchNetwork = async (targetNetworkId) => {
    if (!window.ethereum) return;

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${targetNetworkId.toString(16)}` }],
      });
    } catch (error) {
      console.error('Error switching network:', error);
      setError('Failed to switch network. Please switch manually in MetaMask.');
    }
  };

  // Format address for display
  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  // Check if network is supported
  const isNetworkSupported = (networkId) => {
    return Object.keys(supportedNetworks).length === 0 || 
           supportedNetworks[networkId] !== undefined;
  };

  return (
    <div className={`wallet-connection ${className}`}>
      {!isConnected ? (
        // Not Connected State
        <div className="wallet-connect-section">
          {!window?.ethereum ? (
            <div className="wallet-install">
              <div className="install-icon">🦊</div>
              <h4>MetaMask Required</h4>
              <p>Please install MetaMask to use this application.</p>
              <a
                href="https://metamask.io/download/"
                target="_blank"
                rel="noopener noreferrer"
                className="install-button"
              >
                Install MetaMask
              </a>
            </div>
          ) : (
            <div className="connect-wallet">
              <button
                onClick={connectWallet}
                disabled={isConnecting}
                className="connect-button"
              >
                {isConnecting ? (
                  <span className="connecting">
                    <div className="spinner"></div>
                    Connecting...
                  </span>
                ) : (
                  <span>
                    <span className="wallet-icon">👛</span>
                    Connect Wallet
                  </span>
                )}
              </button>
            </div>
          )}
        </div>
      ) : (
        // Connected State
        <div className="wallet-connected">
          {/* Account Info */}
          <div className="account-info">
            <div className="account-address">
              <span className="address-icon">👤</span>
              <span className="address">{formatAddress(account)}</span>
              <button
                onClick={() => navigator.clipboard.writeText(account)}
                className="copy-button"
                title="Copy address"
              >
                📋
              </button>
            </div>

            {showBalance && balance && (
              <div className="account-balance">
                <span className="balance-icon">💰</span>
                <span className="balance">
                  {parseFloat(balance).toFixed(4)} {networkInfo?.symbol || 'ETH'}
                </span>
              </div>
            )}
          </div>

          {/* Network Info */}
          {showNetworkInfo && networkInfo && (
            <div className="network-info">
              <div 
                className="network-indicator"
                style={{ backgroundColor: networkInfo.color }}
              >
                <span className="network-name">{networkInfo.name}</span>
                {!isNetworkSupported(networkId) && (
                  <span className="unsupported-warning">⚠️ Unsupported</span>
                )}
              </div>
            </div>
          )}

          {/* Network Warning */}
          {!isNetworkSupported(networkId) && (
            <div className="network-warning">
              <p>This network is not supported. Please switch to a supported network.</p>
              {Object.keys(supportedNetworks).length > 0 && (
                <div className="supported-networks">
                  <span>Supported networks:</span>
                  {Object.entries(supportedNetworks).map(([id, network]) => (
                    <button
                      key={id}
                      onClick={() => switchNetwork(parseInt(id))}
                      className="network-switch-button"
                    >
                      {network.name || networks[id]?.name || `Network ${id}`}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="wallet-actions">
            <button
              onClick={updateBalance}
              className="refresh-button"
              title="Refresh balance"
            >
              🔄
            </button>
            <button
              onClick={handleDisconnect}
              className="disconnect-button"
              title="Disconnect wallet"
            >
              🔌 Disconnect
            </button>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="wallet-error">
          <span className="error-icon">⚠️</span>
          <span className="error-message">{error}</span>
          <button
            onClick={() => setError(null)}
            className="error-close"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
};

WalletConnection.propTypes = {
  onConnect: PropTypes.func,
  onDisconnect: PropTypes.func,
  onNetworkChange: PropTypes.func,
  account: PropTypes.string,
  isConnected: PropTypes.bool,
  networkId: PropTypes.number,
  supportedNetworks: PropTypes.object,
  showNetworkInfo: PropTypes.bool,
  showBalance: PropTypes.bool,
  className: PropTypes.string,
  autoConnect: PropTypes.bool,
};

export default WalletConnection;
