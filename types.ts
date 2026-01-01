
export interface Expense {
  id: string;
  name: string;
  quantity: number;
  price: number;
  date: string;
  category: ExpenseCategory;
}

export enum ExpenseCategory {
  FOOD = 'Food & Drinks',
  TRANSPORT = 'Transport',
  GROCERIES = 'Groceries',
  SHOPPING = 'Shopping',
  UTILITIES = 'Utilities',
  HEALTH = 'Health',
  ENTERTAINMENT = 'Entertainment',
  OTHER = 'Other'
}

export interface BillRecipient {
  email?: string;
  phone?: string;
  name?: string;
}

export interface Bill {
  id: string;
  items: Expense[];
  recipient: BillRecipient;
  total: number;
  date: string;
}
