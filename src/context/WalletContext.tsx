import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { BrowserProvider } from 'ethers';
import { SEPOLIA_CHAIN_ID, switchToSepolia } from '@/services/blockchainService';

interface WalletContextType {
  address: string | null;
  shortAddress: string | null;
  isConnected: boolean;
  isCorrectNetwork: boolean;
  networkName: string | null;
  provider: BrowserProvider | null;
  signer: any | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchNetwork: () => Promise<boolean>;
  ensureSepoliaNetwork: () => Promise<boolean>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [address, setAddress] = useState<string | null>(null);
  const [provider, setProvider] = useState<BrowserProvider | null>(null);
  const [signer, setSigner] = useState<any | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);

  // Initialize provider and try to restore connection
  useEffect(() => {
    const eth = (window as any).ethereum;
    if (!eth) return;

    const prov = new BrowserProvider(eth);
    setProvider(prov);

    // If already connected, load accounts and network
    (async () => {
      try {
        const accounts = await prov.listAccounts();
        if (accounts && accounts.length > 0) {
          const acc = accounts[0];
          setAddress(acc.address);
          setSigner(await prov.getSigner());
        }
        const network = await prov.getNetwork();
        setChainId(Number(network.chainId));
      } catch (_) {
        // ignore
      }
    })();

    // Event listeners
    const handleAccountsChanged = (accounts: string[]) => {
      setAddress(accounts && accounts.length > 0 ? accounts[0] : null);
    };
    const handleChainChanged = (newChainId: string) => {
      setChainId(parseInt(newChainId, 16));
    };

    eth.on?.('accountsChanged', handleAccountsChanged);
    eth.on?.('chainChanged', handleChainChanged);

    return () => {
      eth.removeListener?.('accountsChanged', handleAccountsChanged);
      eth.removeListener?.('chainChanged', handleChainChanged);
    };
  }, []);

  const connect = async () => {
    const eth = (window as any).ethereum;
    if (!eth) {
      alert('MetaMask is not installed. You will be redirected to install it.');
      window.open('https://metamask.io/download.html', '_blank');
      throw new Error('MetaMask not installed');
    }
    try {
      const prov = provider ?? new BrowserProvider(eth);
      setProvider(prov);
      await prov.send('eth_requestAccounts', []);
      const signerInstance = await prov.getSigner();
      setSigner(signerInstance);
      const addr = await signerInstance.getAddress();
      setAddress(addr);
      const network = await prov.getNetwork();
      const currentChainId = Number(network.chainId);
      setChainId(currentChainId);
      
      // Auto-switch to Sepolia if on wrong network
      if (currentChainId !== SEPOLIA_CHAIN_ID) {
        await switchToSepolia();
      }
    } catch (e) {
      throw e instanceof Error ? e : new Error('Failed to connect wallet');
    }
  };

  const disconnect = () => {
    // MetaMask cannot be programmatically disconnected; clear local state instead
    setAddress(null);
    setSigner(null);
  };

  const switchNetwork = async (): Promise<boolean> => {
    return await switchToSepolia();
  };

  const ensureSepoliaNetwork = async (): Promise<boolean> => {
    // Already on Sepolia
    if (chainId === SEPOLIA_CHAIN_ID) return true;
    
    // Try to switch
    const switched = await switchToSepolia();
    if (!switched) return false;
    
    // Re-fetch network to confirm switch succeeded
    if (provider) {
      try {
        const network = await provider.getNetwork();
        const newChainId = Number(network.chainId);
        setChainId(newChainId);
        return newChainId === SEPOLIA_CHAIN_ID;
      } catch {
        return false;
      }
    }
    return false;
  };

  const shortAddress = useMemo(() => {
    if (!address) return null;
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }, [address]);

  const isCorrectNetwork = chainId === SEPOLIA_CHAIN_ID;

  const networkName = useMemo(() => {
    if (!chainId) return null;
    if (chainId === SEPOLIA_CHAIN_ID) return 'Sepolia';
    return 'Wrong Network';
  }, [chainId]);

  const value: WalletContextType = {
    address,
    shortAddress,
    isConnected: !!address,
    isCorrectNetwork,
    networkName,
    provider,
    signer,
    connect,
    disconnect,
    switchNetwork,
    ensureSepoliaNetwork,
  };

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
};

export const useWallet = () => {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used within a WalletProvider');
  return ctx;
};
