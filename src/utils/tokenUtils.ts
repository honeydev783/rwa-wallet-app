// utils/tokenUtils.ts
import type { Token } from './wallet/tokenSlice';
import { ethers } from 'ethers';
import { useSelector } from 'react-redux';
import { RootState, store } from '../store/store';

// ERC20 ABI fragment for balanceOf
const ERC20_ABI = [
    "function balanceOf(address owner) view returns (uint256)",
    "function decimals() view returns (uint256)"
];
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('⏱️ Request timed out')), ms);
        promise
            .then((value) => {
                clearTimeout(timer);
                resolve(value);
            })
            .catch((err) => {
                clearTimeout(timer);
                reject(err);
            });
    });
}
export const getOldHolding = (
    walletAddress: string,
    tokenAddress: string,
    getState: () => RootState
): number => {
    const state = getState();
    const wallets = state.wallets.wallets;

    // Find the wallet
    const wallet = wallets.find(w => w.address.toLowerCase() === walletAddress.toLowerCase());
    if (!wallet) return 0;

    // Find the token holding
    const tokenHolding = wallet.holdings.find(
        h => h.address.toLowerCase() === tokenAddress.toLowerCase()
    );

    return tokenHolding ? tokenHolding.holding : 0;
};


export const getTokenHoldings = async (walletAddress: string, tokens: Token[], selectedNode: string): Promise<{ address: string; holding: number }[]> => {
    // Replace with your blockchain SDK / API call
    const results = await Promise.all(
        tokens.map(async (token, i) => {
            const balance = await fetchBalance(walletAddress, token, selectedNode);
            // const balance = 0
            return { address: token.address, holding: balance };
        })
    );
    return results;
};
export const fetchBalance = async (walletAddress: string, token: Token, selectedNode: string): Promise<number> => {
    try {
        const tokenAddress = token.address;
        // ✅ Disable network auto-detection
        const provider = new ethers.JsonRpcProvider(selectedNode);
        const blockNumber = await withTimeout(provider.getBlockNumber(), 5000);
        if (tokenAddress === '0x0000000000000000000000000000000000000000' || tokenAddress.toLowerCase() === '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c'.toLocaleLowerCase()) {
            // Native token (BNB) balance
            const balance = await provider.getBalance(walletAddress);
            return Number(ethers.formatEther(balance));
        }
        // ERC20 token balance
        const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
        const balance = await tokenContract.balanceOf(walletAddress);
        // Format balance using token decimals (assuming 18)
        return Number(ethers.formatUnits(balance, token.decimals));
    } catch (err) {
        const state = store.getState() as RootState; 
        const oldBalance = getOldHolding(walletAddress, token.address, ()=> state)
        return oldBalance; // fallback to 0 on error
    }
};
const normalizePairs = (pairs: Record<string, string[]>) =>
  Object.fromEntries(
    Object.entries(pairs).map(([key, value]) => [
      key.toLowerCase(),
      value.map(addr => addr.toLowerCase()),
    ])
  );
export const SWAP_PAIRS = normalizePairs ({
    // BNB - USDT
    "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c": ["0x55d398326f99059ff775485246999027b3197955"],
    // Piao -> Ecosytem tokens
    "0x68973E906A64b283aC90eB88CD561Ba6C6681103": ["0xB299d5bdf3c17d14aafb305F97B16c5AA0999921", "0x7677421f49776addcfc18cb851df0c24d02d8888", "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa", "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee", "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025", "0x55d398326f99059ff775485246999027b3197955", "0x3142Db225d0262973715606c85B2B50a66f9b00C"],
    // USDT - other tokens
    "0x55d398326f99059ff775485246999027b3197955": ["0x68973E906A64b283aC90eB88CD561Ba6C6681103", "0xB299d5bdf3c17d14aafb305F97B16c5AA0999921", "0x7677421f49776addcfc18cb851df0c24d02d8888", "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025", "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c", "0x189740edc5a8620118a40a2ea7cd417c14c17777", "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee", "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa", "0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82", "0x2859e4544c4bb03966803b044a93563bd2d0dd4d", "0x1d2f0da169ceb9fc7b3144628db156f3f6c60dbe", "0xf4bfbc6af4e2c76a357413fbf3cd4dc433955555"],
    // Dimei -> Ecosytem tokens
    "0xB299d5bdf3c17d14aafb305F97B16c5AA0999921": ["0x68973E906A64b283aC90eB88CD561Ba6C6681103", "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa", "0x7677421f49776addcfc18cb851df0c24d02d8888", "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025", "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee"],
    // Mu -> Ecosytem tokens
    "0x7677421f49776addcfc18cb851df0c24d02d8888": ["0xB299d5bdf3c17d14aafb305F97B16c5AA0999921", "0x68973E906A64b283aC90eB88CD561Ba6C6681103", "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa", "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025", "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee"],
    // Pinfr -> USDT
    "0x189740edc5a8620118a40a2ea7cd417c14c17777": ["0x55d398326f99059ff775485246999027b3197955"],
    // LPE -> Ecosytem tokens
    "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa": ["0xB299d5bdf3c17d14aafb305F97B16c5AA0999921", "0x68973E906A64b283aC90eB88CD561Ba6C6681103", "0x7677421f49776addcfc18cb851df0c24d02d8888", "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025", "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee", "0x3142Db225d0262973715606c85B2B50a66f9b00C"],
    // SWA -> Ecosytem tokens
    "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee": ["0xB299d5bdf3c17d14aafb305F97B16c5AA0999921", "0x68973E906A64b283aC90eB88CD561Ba6C6681103", "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa", "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025", "0x7677421f49776addcfc18cb851df0c24d02d8888", "0x3142Db225d0262973715606c85B2B50a66f9b00C"],
    // MEF -> Ecosytem tokens
    "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025": ["0xB299d5bdf3c17d14aafb305F97B16c5AA0999921", "0x68973E906A64b283aC90eB88CD561Ba6C6681103", "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa", "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee", "0x7677421f49776addcfc18cb851df0c24d02d8888"],
    // ETZ -> Ecosytem tokens
    "0xc78dabf21594c76ad98a0b3ed103fcfcd9499999": ["0x68973E906A64b283aC90eB88CD561Ba6C6681103", "0x2c0c57651ab053d694c51398a2025b2bade60a8f"],
    // JM -> Piao, Dimei
    "0x6411fDbD0be113bb194aAd3C2ab821B896ABC336": ["0x68973E906A64b283aC90eB88CD561Ba6C6681103", "0xB299d5bdf3c17d14aafb305F97B16c5AA0999921", "0x2c0c57651ab053d694c51398a2025b2bade60a8f"],
    // Cake -> USDT
    "0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82": ["0x55d398326f99059ff775485246999027b3197955"],
    // SHIB -> USDT
    "0x2859e4544c4bb03966803b044a93563bd2d0dd4d": ["0x55d398326f99059ff775485246999027b3197955"],
    // XRP -> USDT
    "0x1d2f0da169ceb9fc7b3144628db156f3f6c60dbe": ["0x55d398326f99059ff775485246999027b3197955"],
    // DAO -> Pinfr
    "0xf4bfbc6af4e2c76a357413fbf3cd4dc433955555": ["0x189740edc5a8620118a40a2ea7cd417c14c17777"],
    // TEA -> Piao, LPE, SWA
    "0x3142Db225d0262973715606c85B2B50a66f9b00C": ["0x68973E906A64b283aC90eB88CD561Ba6C6681103", "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa", "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee"],
    // 21
    "0x2c0c57651ab053d694c51398a2025b2bade60a8f": []
});
/**
 * USDT->LPE  (Piao,Dimei) done
 * Piao -> Mu, LPE, SWA, MEF 
 * Dime -> MEF
 * Mu -> Piao, LPE, SWA
 * LPE -> Paio, Mu, SWA, MEF
 * SWA -> Piao, Mu, LPE, MEF
 * MEF -> Piao, Dimei, LPE, SWA
 * JM -> Piao
 * DIMEI = 0xB299d5bdf3c17d14aafb305F97B16c5AA0999921
 */
const DIMEI = "0xB299d5bdf3c17d14aafb305F97B16c5AA0999921".toLowerCase();
const MU = "0x7677421f49776addcfc18cb851df0c24d02d8888".toLowerCase();
type ExceptionalRoutes = {
    [from: string]: {
        [to: string]: string[];
    };
};
const RAW_ROUTES: ExceptionalRoutes = {
    // USDT->LPE (USDT->Piao->Dimei->LPE)
    "0x55d398326f99059ff775485246999027b3197955": {
        "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa": ["0x55d398326f99059ff775485246999027b3197955", "0x68973E906A64b283aC90eB88CD561Ba6C6681103", "0xB299d5bdf3c17d14aafb305F97B16c5AA0999921", "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa"],
        "0xB299d5bdf3c17d14aafb305F97B16c5AA0999921": ["0x55d398326f99059ff775485246999027b3197955", "0x68973E906A64b283aC90eB88CD561Ba6C6681103", "0xB299d5bdf3c17d14aafb305F97B16c5AA0999921"],
        "0x7677421f49776addcfc18cb851df0c24d02d8888": ["0x55d398326f99059ff775485246999027b3197955", "0x68973E906A64b283aC90eB88CD561Ba6C6681103", "0xB299d5bdf3c17d14aafb305F97B16c5AA0999921", "0x7677421f49776addcfc18cb851df0c24d02d8888"],
        "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025": ["0x55d398326f99059ff775485246999027b3197955", "0x68973E906A64b283aC90eB88CD561Ba6C6681103", DIMEI, MU, "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025"],
        "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee": ["0x55d398326f99059ff775485246999027b3197955", "0x68973E906A64b283aC90eB88CD561Ba6C6681103", DIMEI, "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee"],
        "0xf4bfBc6AF4e2C76a357413fbf3cd4dC433955555": ["0x55d398326f99059ff775485246999027b3197955", "0x189740edC5A8620118a40A2ea7cD417C14c17777", "0xf4bfBc6AF4e2C76a357413fbf3cd4dC433955555"],
    },
    //piao
    "0x68973E906A64b283aC90eB88CD561Ba6C6681103": {
        // Piao -> Mu ()
        "0x7677421f49776addcfc18cb851df0c24d02d8888": ["0x68973E906A64b283aC90eB88CD561Ba6C6681103", "0xB299d5bdf3c17d14aafb305F97B16c5AA0999921", "0x7677421f49776addcfc18cb851df0c24d02d8888"],
        // Paio -> LPE
        "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa": ["0x68973E906A64b283aC90eB88CD561Ba6C6681103", DIMEI, "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa"],
        // Piao -> SWA
        "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee": ["0x68973E906A64b283aC90eB88CD561Ba6C6681103", DIMEI, "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee"],
        // Piao -> MEF piao->dimie->mu->mef
        "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025": ["0x68973E906A64b283aC90eB88CD561Ba6C6681103", DIMEI, MU, "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025"]
    },
    //Dimei -> MEF
    "0xB299d5bdf3c17d14aafb305F97B16c5AA0999921": {
        "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025": ["0xB299d5bdf3c17d14aafb305F97B16c5AA0999921", MU, "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025"]
    },
    // Mu -> Piao, LPE, SWA 
    "0x7677421f49776addcfc18cb851df0c24d02d8888": {
        // Mu -> Piao
        "0x68973E906A64b283aC90eB88CD561Ba6C6681103": [MU, DIMEI, "0x68973E906A64b283aC90eB88CD561Ba6C6681103"],
        // Mu -> LPE
        "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa": [MU, DIMEI, "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa"],
        // Mu -> SWA
        "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee": [MU, DIMEI, "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee"]
    },
    // LPE -> Piao, Mu, SWA, MEF
    "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa": {
        // LPE -> Piao
        "0x68973E906A64b283aC90eB88CD561Ba6C6681103": ["0x73b3621E721f38a65c9C81f20AE8EeF563221aaa", DIMEI, "0x68973E906A64b283aC90eB88CD561Ba6C6681103"],
        // LPE -> Mu
        "0x7677421f49776addcfc18cb851df0c24d02d8888": ["0x73b3621E721f38a65c9C81f20AE8EeF563221aaa", DIMEI, "0x7677421f49776addcfc18cb851df0c24d02d8888"],
        // LPE -> SWA
        "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee": ["0x73b3621E721f38a65c9C81f20AE8EeF563221aaa", DIMEI, "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee"],
        // LPE -> MEF
        "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025": ["0x73b3621E721f38a65c9C81f20AE8EeF563221aaa", DIMEI, MU, "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025"]
    },
    // SWA -> Piao, Mu, LPE, MEF
    "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee": {
        // SWA -> Piao
        "0x68973E906A64b283aC90eB88CD561Ba6C6681103": ["0x08cE6a169ddE55FaF996693446262FD3F3eFEeee", DIMEI, "0x68973E906A64b283aC90eB88CD561Ba6C6681103"],
        // SWA -> Mu
        "0x7677421f49776addcfc18cb851df0c24d02d8888": ["0x08cE6a169ddE55FaF996693446262FD3F3eFEeee", DIMEI, "0x7677421f49776addcfc18cb851df0c24d02d8888"],
        // SWA -> LPE
        "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa": ["0x08cE6a169ddE55FaF996693446262FD3F3eFEeee", DIMEI, "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa"],
        // SWA -> MEF
        "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025": ["0x08cE6a169ddE55FaF996693446262FD3F3eFEeee", DIMEI, MU, "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025"]
    },
    // MEF -> Piao, Dimei, LPE, SWA
    "0xD5b9f8084D8635b5c47436e23e82d1F476EF2025": {
        // MEF -> Piao
        "0x68973E906A64b283aC90eB88CD561Ba6C6681103": ["0xD5b9f8084D8635b5c47436e23e82d1F476EF2025", MU, DIMEI, "0x68973E906A64b283aC90eB88CD561Ba6C6681103"],
        // MEF -> Dimei
        "0xB299d5bdf3c17d14aafb305F97B16c5AA0999921": ["0xD5b9f8084D8635b5c47436e23e82d1F476EF2025", MU, DIMEI],
        // MEF -> LPE
        "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa": ["0xD5b9f8084D8635b5c47436e23e82d1F476EF2025", MU, DIMEI, "0x73b3621E721f38a65c9C81f20AE8EeF563221aaa"],
        // MEF -> SWA
        "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee": ["0xD5b9f8084D8635b5c47436e23e82d1F476EF2025", MU, DIMEI, "0x08cE6a169ddE55FaF996693446262FD3F3eFEeee"]
    },
    // JM -> Piao
    "0x6411fDbD0be113bb194aAd3C2ab821B896ABC336": {
        "0x68973E906A64b283aC90eB88CD561Ba6C6681103": ["0x6411fDbD0be113bb194aAd3C2ab821B896ABC336", DIMEI, "0x68973E906A64b283aC90eB88CD561Ba6C6681103"]
    }
}


function normalizeRoutes(data: ExceptionalRoutes): ExceptionalRoutes {
  const result: ExceptionalRoutes = {};
  for (const from in data) {
    const fromLower = from.toLowerCase();
    result[fromLower] = {};
    for (const to in data[from]) {
      const toLower = to.toLowerCase();
      result[fromLower][toLower] = data[from][to].map((addr) =>
        addr.toLowerCase()
      );
    }
  }
  return result;
}

// Export the normalized version
export const EXCEPTIONAL_ROUTES = normalizeRoutes(RAW_ROUTES);