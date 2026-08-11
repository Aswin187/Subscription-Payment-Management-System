'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import SidebarLayout from '../../components/SidebarLayout';
import Table from '../../components/ui/Table';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import LoadingState from '../../components/ui/LoadingState';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { Customer } from '../../types';
import api from '../../services/api';
import { useCacheStore } from '../../store/cacheStore';
import { useAuthStore } from '../../store/authStore';
import { Plus, Search, Eye, Edit2, Trash2 } from 'lucide-react';

export default function CustomersPage() {
  const { user } = useAuthStore();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Pagination & Filtering state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  // Delete modal state
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { get: getCache, set: setCache, invalidate } = useCacheStore();

  const fetchCustomers = async (useCache = true) => {
    const cacheKey = `/customers?page=${page}&search=${search}&status=${status}`;
    if (useCache) {
      const cached = getCache(cacheKey);
      if (cached) {
        setCustomers(cached.data);
        if (cached.totalPages) setTotalPages(cached.totalPages);
        setLoading(false);
      }
    }

    try {
      const response = await api.get('/customers', {
        params: {
          page,
          limit: 10,
          search: search || undefined,
          status: status || undefined,
        },
      });
      const { customers: list, pagination } = response.data.data;
      setCustomers(list);
      setTotalPages(pagination.totalPages);
      setCache(cacheKey, list, pagination.totalPages);
      setError(null);
    } catch (err: any) {
      if (customers.length === 0) {
        setError('Failed to fetch customers list.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers(true);
  }, [page, status]); // Re-fetch on page/status update

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchCustomers(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await api.delete(`/customers/${deleteId}`);
      invalidate('/customers');
      invalidate('/dashboard');
      setCustomers(customers.filter((c) => c.id !== deleteId));
      setDeleteId(null);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete customer.');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      header: 'ID',
      accessor: (row: Customer) => <span className="font-semibold text-neutral-500 dark:text-neutral-400">#{row.id}</span>,
    },
    {
      header: 'Customer Details',
      accessor: (row: Customer) => (
        <div>
          <div className="font-bold text-neutral-800 dark:text-neutral-200">{row.name}</div>
          <div className="text-xs text-neutral-500 mt-0.5">{row.email}</div>
        </div>
      ),
    },
    {
      header: 'Phone Number',
      accessor: (row: Customer) => <span className="text-neutral-700 dark:text-neutral-300 font-semibold">{row.phone || '—'}</span>,
    },
    {
      header: 'Status',
      accessor: (row: Customer) => (
        <Badge
          content={row.status}
          variant={row.status === 'ACTIVE' ? 'success' : 'neutral'}
        />
      ),
    },
    {
      header: 'Actions',
      accessor: (row: Customer) => (
        <div className="flex items-center gap-2">
          <Link href={`/customers/${row.id}`}>
            <Button variant="ghost" size="sm" className="p-2">
              <Eye size={15} />
            </Button>
          </Link>
          <Link href={`/customers/${row.id}/edit`}>
            <Button variant="ghost" size="sm" className="p-2 text-indigo-655 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300">
              <Edit2 size={15} />
            </Button>
          </Link>
          {user?.role === 'ADMIN' && (
            <Button
              variant="ghost"
              size="sm"
              className="p-2 text-rose-600 dark:text-rose-400 hover:text-rose-505 dark:hover:text-rose-300"
              onClick={() => setDeleteId(row.id)}
            >
              <Trash2 size={15} />
            </Button>
          )}
        </div>
      ),
      className: 'text-right',
    },
  ];

  return (
    <SidebarLayout>
      <div className="flex flex-col gap-6">
        {/* Page Title & Action */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-neutral-900 dark:text-white tracking-tight transition-colors">Customer Directory</h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 transition-colors">Manage tenant customer profiles, statuses, and history.</p>
          </div>
          <Link href="/customers/new">
            <Button className="flex items-center gap-2">
              <Plus size={16} />
              Add Customer
            </Button>
          </Link>
        </div>

        {/* Search and Filters Bar */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-4 bg-white dark:bg-neutral-950/40 p-4 border border-neutral-250 dark:border-neutral-900 rounded-3xl transition-colors">
          <div className="flex-1 flex gap-2">
            <Input
              placeholder="Search by name, email, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Button type="submit" variant="secondary" className="px-3">
              <Search size={16} />
            </Button>
          </div>
          <div className="w-full sm:w-48">
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'ACTIVE', label: 'Active Only' },
                { value: 'INACTIVE', label: 'Inactive Only' },
              ]}
            />
          </div>
        </form>

        {/* Content Section */}
        {loading ? (
          <LoadingState message="Loading customers..." />
        ) : error ? (
          <ErrorState onRetry={fetchCustomers} message={error} />
        ) : customers.length === 0 ? (
          <EmptyState
            title="No customers found"
            message={search || status ? "No profiles match your filter criteria." : "Get started by adding a customer."}
            action={
              <Link href="/customers/new">
                <Button variant="secondary" size="sm">Create Customer</Button>
              </Link>
            }
          />
        ) : (
          <div className="flex flex-col">
            <Table columns={columns} data={customers} keyExtractor={(c) => c.id} />
            
            {/* Pagination controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-neutral-200 dark:border-neutral-900 pt-4 mt-4 transition-colors">
                <span className="text-xs text-neutral-500">
                  Page <span className="text-neutral-750 dark:text-neutral-300 font-bold">{page}</span> of <span className="text-neutral-750 dark:text-neutral-300 font-bold">{totalPages}</span>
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

        {/* Confirm Delete modal */}
        <ConfirmDialog
          isOpen={deleteId !== null}
          onClose={() => setDeleteId(null)}
          onConfirm={handleDelete}
          isLoading={deleting}
          title="Delete Customer Profile"
          message="Are you sure you want to delete this customer profile? This action will permanently remove their user association, subscriptions, and payment history records. This cannot be undone."
          confirmText="Delete Customer"
          isDanger
        />
      </div>
    </SidebarLayout>
  );
}
