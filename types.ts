export type TransactionType = 'Penerimaan' | 'Pengeluaran';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  code: string;
  type: TransactionType;
  category: string;
  description: string;
  amount: number;
  paymentMethod: string;
}

export interface MonthlySummary {
  month: string; // YYYY-MM
  income: number;
  expense: number;
  balance: number;
}

export interface CategorySummary {
  name: string;
  value: number;
  type: TransactionType;
}

export interface AIAnalysisReport {
  trendAnalysis: string;
  highestExpenseMonth: string;
  efficiencySuggestions: string[];
  alerts: string[];
  overallConclusion: string;
}

export interface FinancialSummary {
  totalIncome: number;
  totalExpense: number;
  endingBalance: number;
}