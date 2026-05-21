/// <reference types="vite/client" />

// MetaMask ethereum provider type
declare global {
  interface Window {
    ethereum?: any;
  }
}

export {};
