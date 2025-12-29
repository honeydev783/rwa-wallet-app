import { ethers, Wallet } from 'ethers';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { secureStorage } from './secureStorage';
import type { WalletInfo } from '../../types/wallet';

const WALLET_LIST_KEY = 'walletList';

// Create new wallet with secure mnemonic
export async function createNewWallet(name: string): Promise<WalletInfo> {
  const wallet = ethers.Wallet.createRandom();
  const mnemonic = wallet.mnemonic?.phrase!;

  // Save mnemonic securely in SecureStore
  await secureStorage.setItem(`wallet_${wallet.address.toLowerCase()}_mnemonic`, mnemonic);

  const walletInfo: WalletInfo = {
    index: Date.now(),
    name,
    address: wallet.address,
    privateKey: wallet.privateKey,
    isWatch: false,
    holdings: []
  };

  const wallets = await loadWalletList();
  wallets.push(walletInfo);
  await saveWalletList(wallets);
  await new Promise(resolve => setTimeout(resolve, 2000)); // Give storage time

  return walletInfo;
}

// Save wallet list metadata
export async function saveWalletList(wallets: WalletInfo[]) {
  await AsyncStorage.setItem(WALLET_LIST_KEY, JSON.stringify(wallets));
}

export async function loadEyeOpened(): Promise<boolean> {
  const data = await AsyncStorage.getItem('eyeOpened');
  return data === 'true' ? true : false;
}

export async function saveEyeOpened(opened: boolean) {
  await AsyncStorage.setItem('eyeOpened', opened ? 'true' : 'false');
}

// Load wallet list metadata
export async function loadWalletList(): Promise<WalletInfo[]> {
  const data = await AsyncStorage.getItem(WALLET_LIST_KEY);
  return data ? JSON.parse(data) : [];
}

// Load wallet object (with mnemonic) securely
export async function loadWallet(address: string): Promise<ethers.HDNodeWallet> {
  const mnemonic = await secureStorage.getItem(`wallet_${address.toLowerCase()}_mnemonic`);
  if (!mnemonic) throw new Error('No mnemonic found for this wallet');
  const val = new ethers.Wallet(mnemonic);
  return Wallet.fromPhrase(mnemonic);
}

// Remove wallet completely
export async function removeWallet(address: string) {
  const wallets = await loadWalletList();
  const filtered = wallets.filter((w) => w.address !== address);
  await saveWalletList(filtered);
  await secureStorage.removeItem(`wallet_${address.toLowerCase()}_mnemonic`);
  await new Promise(resolve => setTimeout(resolve, 2000)); // Give storage time
}

export async function createWalletFromMnemonic(name: string, mnemonic: string): Promise<WalletInfo> {
  // validate mnemonic by trying to derive wallet
  let wallet;
  try {
    wallet = Wallet.fromPhrase(mnemonic);
  } catch (err) {
    throw new Error('Invalid mnemonic');
  }

  const address = wallet.address;

  // store mnemonic securely
  await secureStorage.setItem(`wallet_${address.toLowerCase()}_mnemonic`, mnemonic);

  const walletInfo: WalletInfo = {
    index: Date.now(),
    name,
    address,
    privateKey: wallet.privateKey,
    isWatch: false,
    holdings: []
  };

  const wallets = await loadWalletList();
  const updated = [...wallets, walletInfo]
  // wallets.push(walletInfo);
  await saveWalletList(updated);
  await new Promise(resolve => setTimeout(resolve, 2000)); // Give storage time
  return walletInfo;
}


export async function createWalletFromPrivateKey(name: string, privateKey: string): Promise<WalletInfo> {
  // Validate private key and create wallet
  let wallet;
  try {
    wallet = new Wallet(privateKey.trim());
  } catch (err) {
    throw new Error('Invalid private key');
  }

  const address = wallet.address;

  // (Optional) Securely store the private key
  await secureStorage.setItem(`wallet_${address.toLowerCase()}_privateKey`, privateKey);

  // Build wallet info object
  const walletInfo: WalletInfo = {
    index: Date.now(),
    name,
    address,
    privateKey: wallet.privateKey,
    isWatch: false,
    holdings: []
  };

  // Load and update wallet list
  const wallets = await loadWalletList();
  wallets.push(walletInfo);
  await saveWalletList(wallets);
  await new Promise(resolve => setTimeout(resolve, 2000)); // Give storage time

  return walletInfo;
}

export async function createWatchOnlyWallet(name: string, address: string): Promise<WalletInfo> {
  // Validate address
  if (!ethers.isAddress(address)) {
    throw new Error('Invalid wallet address');
  }

  const walletInfo: WalletInfo = {
    index: Date.now(),
    name,
    address: ethers.getAddress(address), // normalize checksum
    privateKey: '', // no private key
    isWatch: true,
    holdings: []
  };

  // Save in list
  const wallets = await loadWalletList();
  wallets.push(walletInfo);
  await saveWalletList(wallets);
  await new Promise(resolve => setTimeout(resolve, 2000)); // Give storage time
  return walletInfo;
}

export async function walletExistsByPrivateKey(privateKey: string): Promise<boolean> {
  try {
    const wallets = await loadWalletList();
    const normalizedKey = privateKey.trim().toLowerCase();
    return wallets.some((w) => w.privateKey.trim().toLowerCase() === normalizedKey);
  } catch (err) {
    return false;
  }
}

export async function watchWalletExists(address: string): Promise<boolean> {
  try {
    const wallets = await loadWalletList();
    const normalizedAddress = address.trim().toLowerCase();

    return wallets.some(
      (w) =>
        w.address.toLowerCase() === normalizedAddress
    );
  } catch (error) {
    return false;
  }
}

export async function findWalletName(): Promise<string> {
  try {
    const wallets = await loadWalletList();
    const names = wallets.map(w => w.name.toLowerCase());

    let index = 1;

    while (true) {
      const candidate = `bsc-${index}`;
      if (!names.includes(candidate)) {
        return `BSC-${index}`;
      }
      index++;
    }
  } catch (err) {
    return "BSC-"
  }
}