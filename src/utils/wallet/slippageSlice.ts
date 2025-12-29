import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface SlippageState {
  value: number; // 0.3 means 0.3%
  custom: boolean;
}

const initialState: SlippageState = {
  value: 0.3,
  custom: false,
};

const slippageSlice = createSlice({
  name: "slippage",
  initialState,
  reducers: {
    setSlippage: (state, action: PayloadAction<number>) => {
      state.value = action.payload;
      state.custom = false;
    },
    setCustomSlippage: (state, action: PayloadAction<number>) => {
      state.value = action.payload;
      state.custom = true;
    },
  },
});

export const { setSlippage, setCustomSlippage } = slippageSlice.actions;
export default slippageSlice.reducer;
