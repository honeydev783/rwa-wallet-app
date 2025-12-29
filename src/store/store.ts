import { configureStore } from '@reduxjs/toolkit';
import tokensReducer from '../utils/wallet/tokenSlice';
import walletReducer from '../utils/wallet/walletSlice';
import nodeReducer from '../utils/wallet/nodeSlice';
import slippageReducer from "../utils/wallet/slippageSlice";

import { tokenPollingMiddleware } from '../middleware/tokenPollingMiddleware';

export const store = configureStore({
  reducer: { tokens: tokensReducer, wallets: walletReducer, node: nodeReducer, slippage: slippageReducer },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(tokenPollingMiddleware),
});

// Trigger at least one action to start middleware
store.dispatch({ type: '@@INIT_APP' });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;