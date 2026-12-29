export interface UserInfo {
  id: string;
  name: string;
  username: string;
  avatarColor: string;
}

export interface AccountMemberItem {
  id: string;
  accountId: string;
  userId: string;
  role: "OWNER" | "EDITOR" | "VIEWER" | string;
  joinedAt: string;
  user: UserInfo;
}

export interface AccountItem {
  id: string;
  name: string;
  type: "PERSONAL" | "SHARED" | string;
  category: string;
  initialBalance: number;
  currentBalance: number;
  currency: string;
  color: string;
  icon: string;
  description?: string | null;
  inviteCode?: string | null;
  ownerId: string;
  owner: UserInfo;
  members: AccountMemberItem[];
  userRole: string;
  isOwner: boolean;
  canEdit: boolean;
  _count?: { transactions: number };
}

export interface CategoryItem {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE" | string;
  icon: string;
  color: string;
  isDefault: boolean;
  userId?: string | null;
}

export interface TransactionItem {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER" | string;
  amount: number;
  date: string;
  description: string;
  notes?: string | null;
  accountId: string;
  toAccountId?: string | null;
  categoryId?: string | null;
  createdById: string;
  account: {
    id: string;
    name: string;
    type: string;
    color: string;
    category: string;
  };
  toAccount?: {
    id: string;
    name: string;
    type: string;
    color: string;
    category: string;
  } | null;
  category?: {
    id: string;
    name: string;
    type: string;
    icon: string;
    color: string;
  } | null;
  createdBy: UserInfo;
}

export interface AnalyticsResponse {
  month: string;
  summary: {
    totalBalance: number;
    personalBalance: number;
    sharedBalance: number;
    currentIncome: number;
    currentExpense: number;
    netCashflow: number;
    savingsRate: number;
    prevIncome: number;
    prevExpense: number;
    incomeChangePct: number | null;
    expenseChangePct: number | null;
  };
  monthlySeries: Array<{
    monthKey: string;
    label: string;
    income: number;
    expense: number;
    net: number;
  }>;
  dailyTrend: Array<{
    day: string;
    income: number;
    expense: number;
  }>;
  expenseBreakdown: Array<{
    id: string;
    name: string;
    color: string;
    amount: number;
    count: number;
    percentage: number;
  }>;
  incomeBreakdown: Array<{
    id: string;
    name: string;
    color: string;
    amount: number;
    count: number;
    percentage: number;
  }>;
  accountSummary: Array<{
    id: string;
    name: string;
    type: string;
    category: string;
    color: string;
    balance: number;
  }>;
}

export interface MonthlyReportResponse {
  month: string;
  monthLabel: string;
  summary: {
    totalIncome: number;
    totalExpense: number;
    netCashflow: number;
    totalTransfer: number;
    transactionCount: number;
  };
  accountSummary: Array<{
    id: string;
    name: string;
    type: string;
    income: number;
    expense: number;
    net: number;
    count: number;
  }>;
  categorySummary: Array<{
    name: string;
    type: string;
    color: string;
    count: number;
    total: number;
    percentage: number;
  }>;
  rows: Array<{
    id: string;
    date: string;
    type: string;
    accountName: string;
    accountType: string;
    toAccountName: string | null;
    categoryName: string;
    categoryColor: string;
    description: string;
    notes: string | null;
    createdByName: string;
    amount: number;
    incomeAmount: number;
    expenseAmount: number;
    runningNet: number;
  }>;
}
