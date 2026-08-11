'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import SidebarLayout from '../../components/SidebarLayout';
import Table from '../../components/ui/Table';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import LoadingState from '../../components/ui/LoadingState';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import { Payment } from '../../types';
import { useCacheStore } from '../../store/cacheStore';
import api from '../../services/api';
import { Eye } from 'lucide-react';

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const { get: getCache, set: setCache } = useCacheStore();

  const fetchPayments = async (useCache = true) => {
    const cacheKey = `/payments?page=${page}`;
    if (useCache) {
      const cached = getCache(cacheKey);
      if (cached) {
        setPayments(cached.data);
        if (cached.totalPages) setTotalPages(cached.totalPages);
        setLoading(false);
      }
    }

    try {
      const response = await api.get('/payments', {
        params: { page, limit: 10 },
      });
      const { payments: list, pagination } = response.data.data;
      setPayments(list);
      setTotalPages(pagination.totalPages);
      setCache(cacheKey, list, pagination.totalPages);
      setError(null);
    } catch (err: any) {
      if (payments.length === 0) {
        setError('Failed to fetch payment history logs.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments(true);
  }, [page]);

  const columns = [
    {
      header: 'ID',
      accessor: (row: Payment) => <span className="font-semibold text-neutral-500 dark:text-neutral-400">#{row.id}</span>,
    },
    {
      header: 'Customer',
      accessor: (row: Payment) => (
        <div>
          <div className="font-bold text-neutral-800 dark:text-neutral-200">{row.customer?.name || '—'}</div>
          <div className="text-xs text-neutral-500 mt-0.5">{row.customer?.email || '—'}</div>
        </div>
      ),
    },
    {
      header: 'Razorpay order ID',
      accessor: (row: Payment) => <span className="font-mono text-xs text-neutral-600 dark:text-neutral-400">{row.orderId}</span>,
    },
    {
      header: 'Razorpay payment ID',
      accessor: (row: Payment) => <span className="font-mono text-xs text-neutral-600 dark:text-neutral-400">{row.paymentId || '—'}</span>,
    },
    {
      header: 'Amount',
      accessor: (row: Payment) => <span className="text-indigo-650 dark:text-indigo-300 font-bold">₹{row.amount}</span>,
    },
    {
      header: 'Status',
      accessor: (row: Payment) => (
        <Badge
          content={row.status}
          variant={row.status === 'SUCCESS' ? 'success' : row.status === 'CREATED' ? 'warning' : 'error'}
        />
      ),
    },
    {
      header: 'Date',
      accessor: (row: Payment) => (
        <span className="text-neutral-550 dark:text-neutral-500 font-semibold">
          {new Date(row.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      header: 'Action',
      accessor: (row: Payment) => (
        <Link href={`/payments/${row.id}`}>
          <Button variant="ghost" size="sm" className="p-2">
            <Eye size={15} />
          </Button>
        </Link>
      ),
      className: 'text-right',
    },
  ];

  return (
    <SidebarLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-neutral-900 dark:text-white tracking-tight">Payments & Invoices</h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">Audit billing transactions, checkout details, and statuses.</p>
        </div>

        {/* Content */}
        {loading ? (
          <LoadingState message="Loading payments log..." />
        ) : error ? (
          <ErrorState onRetry={fetchPayments} message={error} />
        ) : payments.length === 0 ? (
          <EmptyState
            title="No payments logs found"
            message="No financial transaction records exist yet on the platform."
          />
        ) : (
          <div className="flex flex-col">
            <Table columns={columns} data={payments} keyExtractor={(p) => p.id} />
            
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-neutral-200 dark:border-neutral-900 pt-4 mt-4 transition-colors">
                <span className="text-xs text-neutral-500">
                  Page <span className="text-neutral-700 dark:text-neutral-300 font-bold">{page}</span> of <span className="text-neutral-700 dark:text-neutral-300 font-bold">{totalPages}</span>
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                    Previous
                  </Button>
                  <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
