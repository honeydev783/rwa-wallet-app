import { Token } from "../utils/wallet/tokenSlice";

export type RootStackParamList = {
  MainTabs: { screen?: 'Mint' | 'Wallet' | 'Markets' | 'Me' } | undefined;
  CreateWallet: undefined;
  ManageWallet: undefined;
  Assets: undefined,
  ManageNodes: undefined,
  ShowSeed: { name: string; mnemonic: string };
  VerifySeed: { name: string; mnemonic: string };
  WalletDetails: {index: number;  name: string; address: string, isWatch: boolean, holdings:{ address: string; holding: number }[]};
  ExportPrivateKey: {index: number;  name: string; address: string};
  ExportMnemomic: {index: number;  name: string; address: string};
  Transfer: undefined;
  DirectTransfer: {address: string};
  Scancode: undefined;
  Receive: undefined;
  Swap: {source: Token};
  ImportWallet: undefined;
};