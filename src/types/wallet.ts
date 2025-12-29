// types/wallet.ts
export interface WalletInfo {
  index: number;       // internal ID
  name: string;        // user-defined name
  address: string;     // public address
  privateKey: string; // private key (handle securely)
  isWatch: boolean;
  holdings: { address: string; holding: number }[];
}
