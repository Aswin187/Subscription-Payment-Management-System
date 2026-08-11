export interface User {
  id: number;
  name: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'CUSTOMER';
  customerId?: number | null;
  status?: 'ACTIVE' | 'INACTIVE';
  createdAt?: string;
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface Plan {
  id: number;
  name: string;
  amount: number;
  createdAt?: string;
}

export interface Subscription {
  id: number;
  customerId: number;
  planId: number;
  plan: string;
  amount: number;
  status: 'ACTIVE' | 'PENDING' | 'CANCELLED' | 'EXPIRED';
  startDate: string | null;
  nextBillingDate: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: {
    id: number;
    name: string;
    email: string;
  };
}

export interface Payment {
  id: number;
  customerId: number;
  subscriptionId: number;
  orderId: string;
  paymentId: string | null;
  amount: number;
  status: 'CREATED' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
  createdAt: string;
  updatedAt: string;
  customer?: {
    id: number;
    name: string;
    email: string;
  };
  subscription?: {
    id: number;
    plan: string;
    startDate: string | null;
    nextBillingDate: string | null;
  };
}

export interface DashboardStats {
  totalCustomers: number;
  activeSubscriptions: number;
  totalRevenue: number;
  successfulPayments: number;
  failedPayments: number;
  chartData: Array<{ date: string; amount: number }>;
  planDistribution: { Basic: number; Pro: number; Enterprise: number };
}
