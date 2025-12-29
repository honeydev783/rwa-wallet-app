export interface Transaction {
  id: string;
  from: string;
  to: string;
  type: string;
  amount: string;
  symbol: string;
  date: string;
  gasFee: string;       // new
  blockNumber: string;  // new
};
export interface SwapTransaction {
  id: string;
  fromToken: string;
  toToken: string;
  amountFrom: string,
  amountTo: string,
  address: string,
  type: string;
  fromSymbol: string;
  toSymbol: string;
  date: string;
  gasFee: string;       // new
  blockNumber: number | null;  // new
};