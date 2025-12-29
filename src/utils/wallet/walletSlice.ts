// slices/walletSlice.ts
import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { createNewWallet, loadWalletList, removeWallet, createWalletFromPrivateKey, createWalletFromMnemonic, createWatchOnlyWallet, loadEyeOpened, saveEyeOpened } from './walletManager';
import type { WalletInfo } from '../../types/wallet';
import { getTokenHoldings } from '../tokenUtils';
import { RootState } from '../../store/store';
import { createAction } from '@reduxjs/toolkit';
import { fetchTokens } from './tokenSlice';

interface WalletState {
  wallets: WalletInfo[];
  eyeOpened: boolean;
  activeWallet: WalletInfo | null;
  loading: boolean;
  error: string | null;
}

const initialState: WalletState = {
  wallets: [],
  eyeOpened: false,
  activeWallet: null,
  loading: false,
  error: null,
};

// Load wallets from storage, or create one if none exist
export const initializeWallets = createAsyncThunk<WalletState, void, { state: RootState }>(
  'wallets/initialize',
  async (_, { getState, dispatch }) => {
    const state = getState();

    // dispatch(fetchTokens());
    if (!state.wallets.wallets || !state.wallets.activeWallet) {
      let wallets = await loadWalletList();
      let eyeOpened = await loadEyeOpened();
      dispatch(setEyeOpened(eyeOpened));
      if (wallets.length === 0) {
        const newWallet = await createNewWallet('BSC-1');
        wallets = [newWallet];
      }

      let activeWallet = wallets[0];

      const tokens = state.tokens;
      // Create a new list of wallets with updated holdings to avoid direct mutation
      const updatedWallets = await Promise.all(
        wallets.map(async (wallet) => {
          const holdings = await getTokenHoldings(wallet.address, tokens.list, state.node.activeNode?.url || "");

          // Return a new wallet object with updated holdings (immutably)
          return { ...wallet, holdings };
        })
      );
      // Also fetch the holdings for the active wallet (this is the same as above but just for clarity)
      const activeWalletHoldings = await getTokenHoldings(activeWallet.address, tokens.list, state.node.activeNode?.url || "");
      activeWallet = { ...activeWallet, holdings: activeWalletHoldings };
      // Dispatch update holdings to store with the updated wallets (this is now immutable)
      dispatch(updateHoldings(updatedWallets));
      return {
        wallets: updatedWallets,
        activeWallet: activeWallet,
        eyeOpened,
        loading: false,
        error: null,
      };
    }
    else if (state.wallets.activeWallet) {
      const tokens = state.tokens;

      // Create a new list of wallets with updated holdings to avoid direct mutation
      const updatedWallets = await Promise.all(
        state.wallets.wallets.map(async (wallet) => {
          const holdings = await getTokenHoldings(wallet.address, tokens.list, state.node.activeNode?.url || "");

          // Return a new wallet object with updated holdings (immutably)
          return { ...wallet, holdings };
        })
      );// Also fetch the holdings for the active wallet (this is the same as above but just for clarity)
      let activeWallet = state.wallets.activeWallet;
      const activeWalletHoldings = await getTokenHoldings(activeWallet.address, tokens.list, state.node.activeNode?.url || "");
      activeWallet = { ...activeWallet, holdings: activeWalletHoldings };

      // Dispatch update holdings to store with the updated wallets (this is now immutable)
      dispatch(updateHoldings(updatedWallets));
    }
    return {
      wallets: state.wallets.wallets,
      activeWallet: state.wallets.activeWallet,
      eyeOpened: state.wallets.eyeOpened,
      loading: false,
      error: null,
    };
  }
);
// Refresh holdings for all wallets
export const refreshWalletHoldings = createAsyncThunk<
  WalletInfo[], // Return updated wallets
  void,
  { state: RootState }
>(
  'wallets/refreshHoldings',
  async (_, { getState }) => {
    const state = getState();
    const { wallets, activeWallet } = state.wallets;
    const tokens = state.tokens;

    if (!wallets.length) return [];

    // Create new wallet list with updated holdings (immutably)
    const updatedWallets = await Promise.all(
      wallets.map(async (wallet) => {
        const holdings = await getTokenHoldings(wallet.address, tokens.list, state.node.activeNode?.url || "");
        return { ...wallet, holdings };
      })
    );

    // Optionally, also refresh active wallet separately
    if (activeWallet) {
      const activeHoldings = await getTokenHoldings(activeWallet.address, tokens.list, state.node.activeNode?.url || "");
      const updatedActiveWallet = { ...activeWallet, holdings: activeHoldings };

      // Replace the old active wallet in the list
      const index = updatedWallets.findIndex(w => w.address === activeWallet.address);
      if (index !== -1) updatedWallets[index] = updatedActiveWallet;
    }

    return updatedWallets;
  }
);

export const refreshPortfolioData = createAsyncThunk<
  void,
  void,
  { state: RootState }
>(
  'wallets/refreshPortfolioData',
  async (_, { getState, dispatch }) => {
    const { tokens, node } = getState();
    try {
      // if (node.activeNode?.url) {
      //   dispatch(fetchTokens()).unwrap();
      //   dispatch(refreshWalletHoldings()).unwrap();
      // }
      const [tokenResult, walletResult] = await Promise.all([
        dispatch(fetchTokens()).unwrap(),
        dispatch(refreshWalletHoldings()).unwrap(),
      ]);

    } catch (error) {
      throw error;
    }
  }
);

export const updateActiveWalletFully = createAsyncThunk<
  void,
  void,
  { state: RootState }
>(
  'wallets/updateActiveWalletFully',
  async (_, { getState, dispatch }) => {
    const { tokens, node } = getState();

    // Step 1: Start spinner
    dispatch(setWalletLoading(true));

    // Step 2: Run both tasks and wait until both are complete
    if (node.activeNode?.url) {
      await dispatch(fetchTokens());
    }

    await dispatch(refreshWalletHoldings());

    // Step 3: Stop spinner
    dispatch(setWalletLoading(false));
  }
);

// Create new wallet
export const addWallet = createAsyncThunk<WalletInfo, string>(
  'wallets/add',
  async (name) => {
    const wallet = await createNewWallet(name);
    return wallet;
  }
);

// Remove wallet
export const deleteWallet = createAsyncThunk<string, string>(
  'wallets/delete',
  async (address) => {
    await removeWallet(address);
    return address;
  }
);
export const deleteWalletSafe = createAsyncThunk<void, string>(
  'wallets/deleteSafe',
  async (address, { dispatch }) => {
    await removeWallet(address);   // delete from storage
    dispatch(removeWalletLocal(address)); // remove from redux
  }
);
export const importWalletFromPrivateKey = createAsyncThunk<WalletInfo, { name: string; privateKey: string }>(
  'wallets/importPrivateKey',
  async ({ name, privateKey }) => {
    const wallet = await createWalletFromPrivateKey(name, privateKey);
    return wallet;
  }
);
export const updateHoldings = createAction<WalletInfo[]>('wallets/updateHoldings');
export const importWalletFromMnemonic = createAsyncThunk<
  WalletInfo,
  { name: string; mnemonic: string }
>(
  'wallets/importMnemonic',
  async ({ name, mnemonic }) => {
    const wallet = await createWalletFromMnemonic(name, mnemonic);
    return wallet;
  }
);

export const importWatchWallet = createAsyncThunk<
  WalletInfo,
  { name: string; address: string }
>(
  'wallets/importWatchWallet',
  async ({ name, address }) => {
    const wallet = await createWatchOnlyWallet(name, address);
    return wallet;
  }
);

const walletSlice = createSlice({
  name: 'wallets',
  initialState,
  reducers: {
    setEyeOpened: (state, action: PayloadAction<boolean>) => {
      state.eyeOpened = action.payload;
      saveEyeOpened(action.payload);
    },
    setActiveWallet: (state, action: PayloadAction<string>) => {
      const found = state.wallets.find(w => w.address === action.payload);
      if (found) state.activeWallet = found;
    },
    // used by the verified flow to insert wallet already persisted
    addWalletLocal: (state, action: PayloadAction<WalletInfo>) => {
      // state.wallets.push( action.payload);
      state.wallets = [...state.wallets, action.payload];
      if (!state.activeWallet) state.activeWallet = action.payload;
    },
    removeWalletLocal: (state, action: PayloadAction<string>) => {
      state.wallets = state.wallets.filter(w => w.address !== action.payload);
      removeWallet(action.payload);
      if (state.activeWallet?.address === action.payload) {
        state.activeWallet = state.wallets.length ? state.wallets[0] : null;
      }
    },
    updateWalletName: (state, action) => {
      const { index, newName } = action.payload;
      const wallet = state.wallets.find(w => w.index === index);
      if (wallet) {
        wallet.name = newName;
        if (state.activeWallet && state.activeWallet?.index === index) {
          state.activeWallet.name = newName;
        }
      }
    },
    setWalletLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    // updateHoldings: (state, action: PayloadAction<{ walletId:number, address: string; holding: number }[]>) => {
    //   action.payload.forEach(({ address, holding }) => {
    //     const token = state.list.find(t => t.address === address);
    //     if (token) token.holding = holding;
    //   });
    // },
  },
  extraReducers: (builder) => {
    builder
      // Init
      .addCase(initializeWallets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(initializeWallets.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload.wallets.length < state.wallets.length) {
          return;
        }
        state.wallets = action.payload.wallets;
        state.activeWallet = action.payload.activeWallet;
      })
      .addCase(initializeWallets.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to initialize wallets';
      })

      // Add wallet
      .addCase(addWallet.fulfilled, (state, action) => {
        //  state.wallets.push(action.payload);
        state.wallets = [...state.wallets, action.payload];
      })
      .addCase(importWalletFromPrivateKey.fulfilled, (state, action) => {
        // state.wallets.push(action.payload);
        state.wallets = [...state.wallets, action.payload];
      })
      .addCase(importWalletFromMnemonic.fulfilled, (state, action) => {
        //state.wallets.push(action.payload);
        state.wallets = [...state.wallets, action.payload];
      })
      .addCase(importWatchWallet.fulfilled, (state, action) => {
        //state.wallets.push(action.payload);
        state.wallets = [...state.wallets, action.payload];
      })
      // Remove wallet
      .addCase(deleteWallet.fulfilled, (state, action) => {
        const addr = action.payload;
        state.wallets = state.wallets.filter(w => w.address !== addr);
        if (state.activeWallet?.address === addr) {
          state.activeWallet = state.wallets.length ? state.wallets[0] : null;
        }
      }).addCase(updateHoldings, (state, action: PayloadAction<WalletInfo[]>) => {
        // Update the wallets state with the new holdings for each wallet
        state.wallets = action.payload;
      }).addCase(refreshWalletHoldings.pending, (state) => {
        state.loading = true;
      })
      .addCase(refreshWalletHoldings.fulfilled, (state, action) => {
        state.loading = false;
        state.wallets = action.payload;
        // Keep activeWallet synced
        if (state.activeWallet) {
          const updatedActive = action.payload.find(
            w => w.address === state.activeWallet?.address
          );
          if (updatedActive) state.activeWallet = updatedActive;
        }
      }).addCase(refreshWalletHoldings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to refresh holdings';
      })
      .addCase(refreshPortfolioData.pending, (state) => {
        state.loading = true; // show spinner
      })
      .addCase(refreshPortfolioData.fulfilled, (state) => {
        state.loading = false; // hide spinner
      })
      .addCase(refreshPortfolioData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to refresh portfolio data';
      });
    ;
  },
});


export const { setEyeOpened, setActiveWallet, addWalletLocal, removeWalletLocal, updateWalletName, setWalletLoading } = walletSlice.actions;
export default walletSlice.reducer;
