import { ethers } from "ethers";

/**
 * Transfer ERC-20 tokens from the Redux active wallet
 * @param wallet The wallet object from Redux (must include privateKey)
 * @param tokenAddress ERC-20 contract address
 * @param recipient Address to send to
 * @param amount Amount to transfer (as string)
 * @param rpcUrl RPC endpoint (e.g., Infura, Alchemy, or BSC node)
 */
export async function transferTokenWithReduxWallet(
  wallet: { privateKey: string },
  tokenAddress: string,
  decimals: number,
  recipient: string,
  amount: string,
  rpcUrl: string
): Promise<string> {
  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const signer = new ethers.Wallet(wallet.privateKey, provider);

    // Minimal ERC20 ABI
    const abi = [
      "function transfer(address to, uint256 amount) returns (bool)",
      "function decimals() view returns (uint8)"
    ];

    const token = new ethers.Contract(tokenAddress, abi, signer);
    const cleanAmount = amount.replace(/[ ,]/g, "").trim(); // remove spaces & commas
    const value = ethers.parseUnits(cleanAmount, decimals);


    const tx = await token.transfer(recipient, value.toString());

    await tx.wait();

    return tx.hash;
  } catch (err: any) {
    throw new Error(err);
  }
}
