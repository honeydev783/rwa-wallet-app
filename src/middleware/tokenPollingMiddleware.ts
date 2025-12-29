import { Middleware } from '@reduxjs/toolkit';
import { fetchTokens } from '../utils/wallet/tokenSlice';
import { AppDispatch } from '../store/store'; // import your typed store dispatch
import { refreshWalletHoldings } from "../utils/wallet/walletSlice";
import { useSelector } from 'react-redux';

let initialized = false;

export const tokenPollingMiddleware: Middleware = (storeAPI) => (next) => (action) => {
  if (!initialized) {
    initialized = true;
    
  }

  return next(action);
};

