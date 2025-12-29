import { ethers, BaseContract, ContractMethod, ContractRunner } from "ethers";
import { useSelector } from "react-redux";

export const PANCAKE_ROUTER_ADDRESS = "0x10ED43C718714eb63d5aA57B78B54704E256024E"; // Mainnet router
const ROUTER_ABI = [
  "function getAmountsOut(uint amountIn, address[] path) view returns (uint[] amounts)",
  "function swapExactTokensForTokens(uint amountIn, uint amountOutMin, address[] path, address to, uint deadline)",
  "function swapExactTokensForETH(uint amountIn, uint amountOutMin, address[] path, address to, uint deadline)",
  "function swapExactTokensForETHSupportingFeeOnTransferTokens(uint amountIn, uint amountOutMin, address[] path, address to, uint deadline)",
  "function swapExactETHForTokens(uint amountOutMin, address[] path, address to, uint deadline) payable",
  "function swapExactETHForTokensSupportingFeeOnTransferTokens(uint amountOutMin, address[] path, address to, uint deadline) payable",
  "function swapExactTokensForTokensSupportingFeeOnTransferTokens(uint amountIn, uint amountOutMin, address[] path, address to, uint deadline)"
];

// ✅ Define TypeScript interface for stronger typing
export interface PancakeRouter extends BaseContract {
  connect(runner?: ContractRunner | null): PancakeRouter;
  getAmountsOut(amountIn: bigint, path: string[]): Promise<bigint[]>;
  swapExactTokensForTokens: ContractMethod<
    [bigint, bigint, string[], string, bigint],
    any
  >;
  swapExactTokensForETHSupportingFeeOnTransferTokens: ContractMethod<[bigint, bigint, string[], string, bigint], any>;
  swapExactTokensForETH: ContractMethod<
    [bigint, bigint, string[], string, bigint],
    any
  >;
  swapExactETHForTokens: ContractMethod<
    [bigint, string[], string, bigint],
    any
  >;

  swapExactETHForTokensSupportingFeeOnTransferTokens: ContractMethod<
    [bigint, string[], string, bigint],
    any
  >;
  swapExactTokensForTokensSupportingFeeOnTransferTokens: ContractMethod<
  [bigint, bigint, string[], string, bigint],
  any
>;
};
export const getRouterContract = (
  providerOrSigner: ethers.Provider | ethers.Signer
): PancakeRouter => {
  return new ethers.Contract(
    PANCAKE_ROUTER_ADDRESS,
    ROUTER_ABI,
    providerOrSigner
  ) as unknown as PancakeRouter;
};

export const getSwapQuote = async (
  amountIn: string,
  path: string[]
): Promise<string[]> => {
  const selectedNode: string = useSelector((state: any) => state.node.activeNode.url);
  const provider = new ethers.JsonRpcProvider(selectedNode);
  const router = new ethers.Contract(PANCAKE_ROUTER_ADDRESS, ROUTER_ABI, provider);

  const amountsOut = await router.getAmountsOut(amountIn, path);
  return amountsOut.map((a: ethers.BigNumberish) => ethers.formatEther(a));
};
