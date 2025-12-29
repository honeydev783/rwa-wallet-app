import { createSlice, createAsyncThunk, PayloadAction, createSelector } from '@reduxjs/toolkit';
import { RootState } from '../../store/store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ethers } from "ethers";
import { getRouterContract, PANCAKE_ROUTER_ADDRESS } from '../swap/pancakeRouter';
const NODES = [
  "https://bsc-dataseed4.bnbchain.org",
  "https://binance.nodereal.io",
  "https://bsc-dataseed2.ninicoin.io",
  "https://bsc-dataseed3.defibit.io",
  "https://bsc-dataseed4.ninicoin.io",
];
// Define the type for a single token
export interface Token {
  logoURL?: string;
  priceRoute?: string;
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  price: number;
  isShown: boolean;
  isCustom: boolean;
}

export interface FeaturedToken {
  name: string;
  address: string;
  price: number;
  priceChange: number;
}

// Define the slice state type
interface TokensState {
  list: Token[];
  featuredTokens: FeaturedToken[],
  lastUpdated: number | null;
  loading: boolean;
  error: string | null;
}
interface Props {
  url: string;
  headers?: Record<string, string>;
  onResult: (data: any) => void;
}

// --- Load saved custom tokens from storage
export const loadTokensFromStorage = createAsyncThunk<Token[]>(
  'tokens/loadTokensFromStorage',
  async () => {
    const saved = await AsyncStorage.getItem('customTokens');
    return saved ? JSON.parse(saved) : [];
  }
);

// --- Save custom tokens to storage
const saveTokensToStorage = async (tokens: Token[]) => {
  const customTokens = tokens.filter(t => t.isCustom);
  await AsyncStorage.setItem('customTokens', JSON.stringify(customTokens));
};

export const fetchTokenData = async (
  token: Token, activeNode: { url: string; } | null,
): Promise<{ priceUsd: number; priceChange: number }> => {
  try {
    if (token.symbol === "USDT")
      return { priceUsd: 1, priceChange: 0 };
    // Parse priceRoute safely
    let path: string[] = [];
    try {
      path = Array.isArray(JSON.parse(token.priceRoute || '[]'))
        ? JSON.parse(token.priceRoute || '[]')
        : [];
    } catch {
      path = [];
    }
    if (path.length === 0) return { priceUsd: 0, priceChange: 0 };
    const amountIn = ethers.parseUnits('1', token.decimals);
    const nodesToTry = activeNode?.url ? [activeNode.url, ...NODES] : NODES;
    for (const nodeUrl of nodesToTry) {
      try {
        const provider = new ethers.JsonRpcProvider(nodeUrl);
        const router = getRouterContract(provider);
        const amounts = await router.getAmountsOut(amountIn, path);
        const priceUsd = Number(ethers.formatUnits(amounts[amounts.length - 1], 18));
        if (!isNaN(priceUsd) && priceUsd > 0) return { priceUsd, priceChange: 0 };
      } catch (err) {
        console.warn(`Failed to fetch ${token.symbol} from ${nodeUrl}:`, err);
        continue;
      }
    }
    // const provider = new ethers.JsonRpcProvider(activeNode?.url);
    // const router = getRouterContract(provider);
    // //const path = JSON.parse(token.priceRoute || '[]');

    // const amounts = await router.getAmountsOut(amountIn, path);
    // const priceUsd = Number(ethers.formatUnits(amounts[amounts.length - 1], 18));

    return { priceUsd: 0, priceChange: 0 };
  } catch (error) {
    return { priceUsd: 0, priceChange: 0 };
  }
};

export const fetchFeaturedTokenPrice = async (tokenAddress: string): Promise<{ priceUsd: number; priceChange: number }> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000); // 5s timeout
  try {
    const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${tokenAddress}`, {
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch featured token ${tokenAddress}: ${res.status}`);
    }

    const data = await res.json();

    const priceUsd = Number(data.pairs[0].priceUsd) ?? 0;
    const priceChange = Number(data.pairs[0].priceChange.h24) ?? 0;

    if (!priceUsd || isNaN(priceUsd)) {
      return { priceUsd: 0, priceChange: 0 };
    }

    return { priceUsd, priceChange };
  } catch (error) {
    return { priceUsd: 0, priceChange: 0 };
  } finally {
    clearTimeout(timeout);
  }
}

export const fetchTokens = createAsyncThunk<{ updatedTokens: Token[]; updatedFeaturedTokens: FeaturedToken[] }, void, { state: RootState }>(
  'tokens/fetchTokens',
  async (_, { getState, rejectWithValue }) => {
    const { tokens, node } = getState(); // <-- access slice state
    if (!node.activeNode?.url) {
      return rejectWithValue("NO_ACTIVE_NODE");
    }
    const safeFetchTokenData = async (token: Token) => {
      try {
        //alert("I am going to fetch token"+ JSON.stringify(node.activeNode));
        const r = await fetchTokenData(token, node.activeNode);
        if (typeof r.priceUsd === 'number' && !isNaN(r.priceUsd) && r.priceUsd > 0) {
          return { ok: true, value: r };
        }
        return { ok: false, error: `invalid-price-${token.address}`, value: r };
      } catch (err) {
        return { ok: false, error: (err as any).message || String(err) };
      }
    };

    // 1) Fetch normal tokens (in parallel, but isolate any failures)
    const tokenPromises = tokens.list.map(t => safeFetchTokenData(t));
    const tokenSettled = await Promise.allSettled(tokenPromises);

    const updatedTokens: Token[] = tokenSettled.map((res, idx) => {
      const oldToken = tokens.list[idx];
      if (res.status === 'fulfilled') {
        const payload = res.value as any;
        if (payload && payload.ok && payload.value && payload.value.priceUsd > 0) {
          // success: update price
          return { ...oldToken, price: payload.value.priceUsd };
        } else {
          // fetch succeeded but returned invalid price
          return oldToken;
        }
      } else {
        // promise rejected — keep old token
        return oldToken;
      }
    });

    // 2) Fetch featured tokens — also isolated via allSettled
    const featuredPromises = tokens.featuredTokens.map(async (ft) => {
      try {

        const d = await fetchFeaturedTokenPrice(ft.address);
        if (typeof d.priceUsd === 'number' && !isNaN(d.priceUsd) && d.priceUsd > 0) {
          return { ok: true, value: { ...ft, price: d.priceUsd, priceChange: d.priceChange } };
        }
        return { ok: false, error: 'invalid-price', value: ft };
      } catch (err) {
        return { ok: false, error: (err as any).message || String(err), value: ft };
      }
    });

    const featuredSettled = await Promise.allSettled(featuredPromises);

    const updatedFeaturedTokens: FeaturedToken[] = featuredSettled.map((res, idx) => {
      const old = tokens.featuredTokens[idx];
      if (res.status === 'fulfilled') {
        const payload = res.value as any;
        if (payload && payload.ok && payload.value) {
          return payload.value as FeaturedToken;
        } else {
          return old;
        }
      } else {
        return old;
      }
    });

    return { updatedTokens, updatedFeaturedTokens };

  }
);

export const syncNewTokens = createAsyncThunk<void, void, { state: RootState }>(
  'tokens/syncNewTokens',
  async (_, { getState, dispatch }) => {
    try {
      const res = await fetch('https://ios.peoplerwa.io/api/tokens/bep20/token/list/v4', {
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!data || data.code !== 0 || !Array.isArray(data.data)) {
        return;
      }

      const apiTokens = data.data;
      const state = getState();
      const existingAddresses = new Set(
        state.tokens.list.map(t => t.address.toLowerCase())
      );

      const newTokens: Token[] = apiTokens
        .map((t: any) => {
          return {
            logoURL: t.icon || '',
            address: t.tokenAddress,
            name: t.symbol, // name = symbol
            symbol: t.symbol,
            decimals: t.decimals ?? 18,
            priceRoute: t.priceRoute,
            price: 0,
            isShown: true,
            isCustom: false,
          }
        });

      if (newTokens.length > 0) {
        newTokens.forEach(tok => dispatch(addToken(tok)));
      } else {
      }
    } catch (error) {
    }
  }
);

// Initial state
const initialState: TokensState = {
  list: [{
    logoURL: 'https://www.iconaves.com/token_icon/depass/0xea4e119339027bd04fd252c24edb1922da2a6272.png',
    address: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c',
    name: 'Binance Coin',
    symbol: 'BNB',
    decimals: 18,
    price: 0,
    isShown: true,
    isCustom: false,
  }, {
    logoURL: 'https://www.iconaves.com/token_icon_request/66d4439bcbce9ceaee43aa4b_1725186972.png',
    address: '0x68973E906A64b283aC90eB88CD561Ba6C6681103',
    name: 'Piao',
    symbol: 'Piao',
    decimals: 18,
    price: 0,
    isShown: true,
    isCustom: false,

  }, {
    logoURL: 'https://www.iconaves.com/token_icon/bsc/0x55d398326f99059ff775485246999027b3197955_1743508127.png',
    address: '0x55d398326f99059ff775485246999027b3197955',
    name: 'Tether USD',
    symbol: 'USDT',
    decimals: 18,
    price: 0,
    isShown: true,
    isCustom: false,

  }, {
    logoURL: 'https://www.iconaves.com/token_icon_request/6572ce2a2a327057e38ddee2_1702022700.png',
    address: '0xB299d5bdf3c17d14aafb305F97B16c5AA0999921',
    name: 'Dimei',
    symbol: 'Dimei',
    decimals: 18,
    price: 0,
    isShown: true,
    isCustom: false,

  }, {
    logoURL: 'https://www.iconaves.com/token_icon_request/65d597b797371f2d8d6466c5_1708496824.png',
    address: '0x7677421f49776addcfc18cb851df0c24d02d8888',
    name: 'Mu',
    symbol: 'Mu',
    decimals: 18,
    price: 0,
    isShown: true,
    isCustom: false,

  }, {
    logoURL: 'https://www.iconaves.com/token_icon/bsc/0x189740edc5a8620118a40a2ea7cd417c14c17777_1678162914.png',
    address: '0x189740edc5a8620118a40a2ea7cd417c14c17777',
    name: 'PinfR',
    symbol: 'PinfR',
    decimals: 18,
    price: 0,
    isShown: true,
    isCustom: false,

  }, {
    logoURL: 'https://www.iconaves.com/token_icon_request/671b8ddc1513da35be637555_1729859037.png',
    address: '0x73b3621E721f38a65c9C81f20AE8EeF563221aaa',
    name: 'LPE',
    symbol: 'LPE',
    decimals: 18,
    price: 0,
    isShown: true,
    isCustom: false,

  }, {
    logoURL: 'https://www.iconaves.com/token_icon_request/67947d5820d6640a43741342_1737784664.png',
    address: '0x08cE6a169ddE55FaF996693446262FD3F3eFEeee',
    name: 'SWA',
    symbol: 'SWA',
    decimals: 18,
    price: 0,
    isShown: true,
    isCustom: false,

  }, {
    logoURL: 'https://www.iconaves.com/token_icon_request/67ce8a0f8dc105c8e145edc3_1741589008.png',
    address: '0xD5b9f8084D8635b5c47436e23e82d1F476EF2025',
    name: 'MEF',
    symbol: 'MEF',
    decimals: 18,
    price: 0,
    isShown: true,
    isCustom: false,

  }, {
    logoURL: 'https://www.iconaves.com/token_icon_request/6825d65a5bcdffd6b6a9b523_1747310171.png',
    address: '0xc78dabf21594c76ad98a0b3ed103fcfcd9499999',
    name: 'ETZ',
    symbol: 'ETZ',
    decimals: 18,
    price: 0,
    isShown: true,
    isCustom: false,

  }, {
    logoURL: 'https://www.iconaves.com/token_icon_request/689589dc7c5fec31e59575a5_1754630620.png',
    address: '0x6411fDbD0be113bb194aAd3C2ab821B896ABC336',
    name: 'JM',
    symbol: 'JM',
    decimals: 18,
    price: 0,
    isShown: true,
    isCustom: false,

  }, {
    logoURL: 'https://www.iconaves.com/token_icon/bsc/0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82.png',
    address: '0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82',
    name: 'Cake',
    symbol: 'Cake',
    decimals: 18,
    price: 0,
    isShown: false,
    isCustom: false,

  }, {
    logoURL: 'https://www.iconaves.com/token_icon/bsc/0x2859e4544c4bb03966803b044a93563bd2d0dd4d.png',
    address: '0x2859e4544c4bb03966803b044a93563bd2d0dd4d',
    name: 'SHIB',
    symbol: 'SHIB',
    decimals: 18,
    price: 0,
    isShown: false,
    isCustom: false,

  }, {
    logoURL: 'https://s2.coinmarketcap.com/static/img/coins/64x64/52.png',
    address: '0x1d2f0da169ceb9fc7b3144628db156f3f6c60dbe',
    name: 'XRP',
    symbol: 'XRP',
    decimals: 18,
    price: 0,
    isShown: false,
    isCustom: false,

  }, {
    logoURL: 'https://www.iconaves.com/token_icon_request/68a353511f27bd8da589251d_1755534161.png',
    address: '0xf4bfbc6af4e2c76a357413fbf3cd4dc433955555',
    name: 'DAO',
    symbol: 'DAO',
    decimals: 18,
    price: 0,
    isShown: false,
    isCustom: false,

  }, {
    logoURL: 'https://dappv2.peoplerwa.io/token/tea.webp',
    address: '0x3142Db225d0262973715606c85B2B50a66f9b00C',
    name: 'TEA',
    symbol: 'TEA',
    decimals: 18,
    price: 0,
    isShown: true,
    isCustom: false,
  }, {
    logoURL: 'https://dappv2.peoplerwa.io/token/ic_21.webp',
    address: '0x2c0c57651ab053d694c51398a2025b2bade60a8f',
    name: '21元俱乐部',
    symbol: '21元俱乐部',
    decimals: 18,
    price: 0,
    isShown: true,
    isCustom: false
  }],
  featuredTokens: [{
    name: 'BTC',
    address: 'TN3W4H6rK2ce4vX9YnFQHwKENnHjoxb3m9',
    price: 0,
    priceChange: 0.01
  }, {
    name: 'ETH',
    address: '0x2170Ed0880ac9A755fd29B2688956BD959F933F8',
    price: 0,
    priceChange: 0.01
  }, {
    name: 'BNB',
    address: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c',
    price: 0,
    priceChange: 0.01
  }],
  lastUpdated: null,
  loading: false,
  error: null,
};

// Create slice
const tokensSlice = createSlice({
  name: 'tokens',
  initialState,
  reducers: {
    toggleTokenVisibility: (state, action: PayloadAction<string>) => {
      const token = state.list.find(t => t.address === action.payload);
      if (token) token.isShown = !token.isShown;
    },
    setTokenVisibility: (
      state,
      action: PayloadAction<{ address: string; isShown: boolean }>
    ) => {
      const token = state.list.find(t => t.address === action.payload.address);
      if (token) token.isShown = action.payload.isShown;
    },
    addToken: (state, action: PayloadAction<Token>) => {
      const exists = state.list.find(t => t.address.toLowerCase() === action.payload.address.toLowerCase());
      if (!exists) {
        state.list.push(action.payload);
        saveTokensToStorage(state.list);
      }
      else {
        // if already exist, then replce it with new one
        state.list = state.list.map(t => {
          if (t.address.toLowerCase() === action.payload.address.toLowerCase()) {
            return action.payload;
          }
          return t;
        });
        saveTokensToStorage(state.list);
      }
    },
    editToken: (state, action: PayloadAction<{ address: string; changes: Partial<Token> }>) => {
      state.list = state.list.map(t =>
        t.address.toLowerCase() === action.payload.address.toLowerCase()
          ? { ...t, ...action.payload.changes }
          : t
      );
      saveTokensToStorage(state.list); // persist the change
    },
    deleteToken: (state, action: PayloadAction<string>) => {
      state.list = state.list.filter(
        t => t.address.toLowerCase() !== action.payload.toLowerCase()
      );
      saveTokensToStorage(state.list); // persist deletion
    },

  },
  extraReducers: (builder) => {
    builder
      .addCase(loadTokensFromStorage.fulfilled, (state, action) => {
        // Merge saved tokens into list (avoiding duplicates)
        const existingAddresses = new Set(state.list.map(t => t.address.toLowerCase()));
        const newTokens = action.payload.filter(t => !existingAddresses.has(t.address.toLowerCase()));
        state.list.push(...newTokens);
      })
      .addCase(fetchTokens.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTokens.fulfilled, (state, action) => {
        const { updatedTokens, updatedFeaturedTokens } = action.payload;
        // Update normal token list
        state.list = state.list.map(oldToken => {
          const newToken = updatedTokens.find(t => t.address === oldToken.address);
          return newToken ? { ...oldToken, ...newToken } : oldToken;
        });

        // Update featured token list
        state.featuredTokens = state.featuredTokens.map(oldToken => {
          const newToken = updatedFeaturedTokens.find(t => t.address === oldToken.address);
          return newToken ? { ...oldToken, ...newToken } : oldToken;
        });

        state.lastUpdated = Date.now();
        state.loading = false;
      })
      .addCase(fetchTokens.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch tokens';
      });
  },
});

export const selectTokens = (state: RootState) => state.tokens.list;

export const { toggleTokenVisibility, setTokenVisibility, addToken, editToken, deleteToken } = tokensSlice.actions;
export default tokensSlice.reducer;
