import { Wallet, ethers } from 'ethers';

export const mnemonicToPrivateKey = async (mnemonic: string): Promise<string> => {
  const wallet = ethers.Wallet.fromPhrase(mnemonic);
  return wallet.privateKey;
};
export function generateMnemonic(): string {
  const w = Wallet.createRandom();
  return w.mnemonic?.phrase || '';
}
