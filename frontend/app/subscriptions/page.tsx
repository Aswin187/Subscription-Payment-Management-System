'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import SidebarLayout from '../../components/SidebarLayout';
import Table from '../../components/ui/Table';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import LoadingState from '../../components/ui/LoadingState';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import { Subscription, Customer, Plan } from '../../types';
import api from '../../services/api';
import { useCacheStore } from '../../store/cacheStore';
import { useAuthStore } from '../../store/authStore';
import { Plus, Eye } from 'lucide-react';

export default function SubscriptionsPage() {
  const { user } = useAuthStore();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modal create state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const { get: getCache, set: setCache, invalidate } = useCacheStore();

  const fetchSubscriptions = async (useCache = true) => {
    const cacheKey = `/subscriptions?page=${page}`;
    if (useCache) {
      const cached = getCache(cacheKey);
      if (cached) {
        setSubscriptions(cached.data);
        if (cached.totalPages) setTotalPages(cached.totalPages);
        setLoading(false);
      }
    }

    try {
      const response = await api.get('/subscriptions', {
        params: { page, limit: 10 },
      });
      const { subscriptions: list, pagination } = response.data.data;
      setSubscriptions(list);
      setTotalPages(pagination.totalPages);
      setCache(cacheKey, list, pagination.totalPages);
      setError(null);
    } catch (err: any) {
      if (subscriptions.length === 0) {
        setError('Failed to fetch subscriptions list.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    const cacheKeyPlans = '/metadata/plans';
    const cacheKeyCustomers = '/metadata/customers';
    
    const cachedPlans = getCache(cacheKeyPlans, 300000); // 5 mins TTL
    const cachedCustomers = getCache(cacheKeyCustomers, 300000);

    if (cachedPlans) {
      setPlans(cachedPlans.data);
    }
    if (cachedCustomers && user?.role !== 'CUSTOMER') {
      setCustomers(cachedCustomers.data);
    }

    try {
      if (!cachedPlans) {
        const plansRes = await api.get('/subscriptions/plans');
        setPlans(plansRes.data.data);
        setCache(cacheKeyPlans, plansRes.data.data);
      }

      if (user?.role !== 'CUSTOMER' && !cachedCustomers) {
        const custRes = await api.get('/customers', { params: { limit: 100 } });
        const activeCustomers = custRes.data.data.customers.filter((c: Customer) => c.status === 'ACTIVE');
        setCustomers(activeCustomers);
        setCache(cacheKeyCustomers, activeCustomers);
      }
    } catch (err) {
      console.error('Failed to load plans/customers metadata:', err);
    }
  };

  useEffect(() => {
    fetchSubscriptions(true);
  }, [page]);

  useEffect(() => {
    fetchMetadata();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);

    const customerId = user?.role === 'CUSTOMER' ? user.customerId : parseInt(selectedCustomerId);
    const planId = parseInt(selectedPlanId);

    if (!customerId) {
      setCreateError('Please select a customer.');
      setCreating(false);
      return;
    }
    if (!planId) {
      setCreateError('Please select a pricing plan.');
      setCreating(false);
      return;
    }

    try {
      await api.post('/subscriptions', { customerId, planId });
      invalidate('/subscriptions');
      invalidate('/customers');
      invalidate('/dashboard');
      invalidate('/metadata/customers');
      setIsModalOpen(false);
      setSelectedCustomerId('');
      setSelectedPlanId('');
      setPage(1);
      fetchSubscriptions(false);
    } catch (err: any) {
      setCreateError(err.response?.data?.message || 'Failed to create subscription.');
    } finally {
      setCreating(false);
    }
  };

  const columns = [
    {
      header: 'ID',
      accessor: (row: Subscription) => <span className="font-semibold text-neutral-500 dark:text-neutral-400">#{row.id}</span>,
    },
    {
      header: 'Customer',
      accessor: (row: Subscription) => (
        <div>
          <div className="font-bold text-neutral-800 dark:text-neutral-200">{row.customer?.name || '—'}</div>
          <div className="text-xs text-neutral-500 mt-0.5">{row.customer?.email || '—'}</div>
        </div>
      ),
    },
    {
      header: 'Plan Tier',
      accessor: (row: Subscription) => <span className="font-bold text-neutral-900 dark:text-white">{row.plan}</span>,
    },
    {
      header: 'Amount',
      accessor: (row: Subscription) => <span className="text-indigo-650 dark:text-indigo-300 font-bold">₹{row.amount}</span>,
    },
    {
      header: 'Status',
      accessor: (row: Subscription) => (
        <Badge
          content={row.status}
          variant={
            row.status === 'ACTIVE'
              ? 'success'
              : row.status === 'PENDING'
              ? 'warning'
              : 'neutral'
          }
        />
      ),
    },
    {
      header: 'Billing Cycle',
      accessor: (row: Subscription) => (
        <div className="text-xs text-neutral-600 dark:text-neutral-400 font-semibold">
          <div>Start: {row.startDate ? new Date(row.startDate).toLocaleDateString() : '—'}</div>
          <div className="mt-0.5 text-neutral-500">Next: {row.nextBillingDate ? new Date(row.nextBillingDate).toLocaleDateString() : '—'}</div>
        </div>
      ),
    },
    {
      header: 'Action',
      accessor: (row: Subscription) => (
        <Link href={`/subscriptions/${row.id}`}>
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
        {/* Title bar */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-neutral-900 dark:text-white tracking-tight">Subscriptions</h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">Monitor billing cycles, status changes, and plans.</p>
          </div>
          {user?.role !== 'CUSTOMER' && (
            <Button className="flex items-center gap-2" onClick={() => setIsModalOpen(true)}>
              <Plus size={16} />
              Create Subscription
            </Button>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <LoadingState message="Loading subscriptions..." />
        ) : error ? (
          <ErrorState onRetry={fetchSubscriptions} message={error} />
        ) : subscriptions.length === 0 ? (
          <EmptyState
            title="No subscriptions active"
            message="No billing contract accounts are recorded. Click below to register one."
            action={
              user?.role !== 'CUSTOMER' ? (
                <Button variant="secondary" size="sm" onClick={() => setIsModalOpen(true)}>
                  New Subscription
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="flex flex-col">
            <Table columns={columns} data={subscriptions} keyExtractor={(s) => s.id} />
            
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

        {/* Create Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setCreateError(null);
          }}
          title="Create Subscription"
        >
          <form onSubmit={handleCreate} className="flex flex-col gap-5">
            {createError && (
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-3 text-xs font-medium text-rose-450">
                {createError}
              </div>
            )}

            {user?.role !== 'CUSTOMER' ? (
              <Select
                label="Customer profile"
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                options={[
                  { value: '', label: 'Select active customer' },
                  ...customers.map((c) => ({ value: c.id, label: `${c.name} (${c.email})` })),
                ]}
              />
            ) : (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wide">Customer Account</span>
                <div className="bg-neutral-55 dark:bg-neutral-950 px-4 py-3 rounded-xl border border-neutral-200 dark:border-neutral-850 text-sm text-neutral-800 dark:text-neutral-300 font-medium">
                  {user.name} ({user.email})
                </div>
              </div>
            )}

            <Select
              label="Subscription Tier / Pricing"
              value={selectedPlanId}
              onChange={(e) => setSelectedPlanId(e.target.value)}
              options={[
                { value: '', label: 'Select plan level' },
                ...plans.map((p) => ({ value: p.id, label: `${p.name} — ₹${p.amount}/month` })),
              ]}
            />

            <div className="flex justify-end gap-3 mt-4 border-t border-neutral-200 dark:border-neutral-800/60 pt-5">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setIsModalOpen(false);
                  setCreateError(null);
                }}
                disabled={creating}
              >
                Cancel
              </Button>
              <Button type="submit" isLoading={creating}>
                Create Subscription
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </SidebarLayout>
  );
}
