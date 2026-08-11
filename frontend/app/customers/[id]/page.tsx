'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import SidebarLayout from '../../../components/SidebarLayout';
import Card from '../../../components/ui/Card';
import Table from '../../../components/ui/Table';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import LoadingState from '../../../components/ui/LoadingState';
import ErrorState from '../../../components/ui/ErrorState';
import api from '../../../services/api';
import { Customer, Subscription, Payment } from '../../../types';
import Link from 'next/link';
import { ArrowLeft, Edit, CreditCard, Receipt } from 'lucide-react';

export default function CustomerDetailsPage() {
  const params = useParams();
  const id = params.id as string;

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const custRes = await api.get(`/customers/${id}`);
      setCustomer(custRes.data.data);

      // Fetch all subscriptions & payments and filter in-memory for customer
      const [subsRes, payRes] = await Promise.all([
        api.get('/subscriptions', { params: { limit: 100 } }),
        api.get('/payments', { params: { limit: 100 } }),
      ]);

      const customerIdNum = parseInt(id);
      setSubscriptions(
        subsRes.data.data.subscriptions.filter((s: Subscription) => s.customerId === customerIdNum)
      );
      setPayments(
        payRes.data.data.payments.filter((p: Payment) => p.customerId === customerIdNum)
      );
    } catch (err: any) {
      setError('Failed to load customer profile detail history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  if (loading) {
    return (
      <SidebarLayout>
        <LoadingState message="Loading customer details..." />
      </SidebarLayout>
    );
  }

  if (error || !customer) {
    return (
      <SidebarLayout>
        <ErrorState onRetry={fetchDetails} message={error || ''} />
      </SidebarLayout>
    );
  }

  const subColumns = [
    {
      header: 'ID',
      accessor: (row: Subscription) => <span className="text-neutral-400">#{row.id}</span>,
    },
    {
      header: 'Plan Tier',
      accessor: (row: Subscription) => <span className="font-bold text-white">{row.plan}</span>,
    },
    {
      header: 'Amount',
      accessor: (row: Subscription) => <span>₹{row.amount}</span>,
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
      header: 'Next Bill Date',
      accessor: (row: Subscription) => (
        <span className="text-neutral-400">
          {row.nextBillingDate ? new Date(row.nextBillingDate).toLocaleDateString() : '—'}
        </span>
      ),
    },
    {
      header: 'Action',
      accessor: (row: Subscription) => (
        <Link href={`/subscriptions/${row.id}`}>
          <Button variant="ghost" size="sm" className="px-2">
            View
          </Button>
        </Link>
      ),
      className: 'text-right',
    },
  ];

  const payColumns = [
    {
      header: 'Transaction ID',
      accessor: (row: Payment) => <span className="text-neutral-400">#{row.id}</span>,
    },
    {
      header: 'Razorpay Payment ID',
      accessor: (row: Payment) => <span className="font-mono text-xs">{row.paymentId || '—'}</span>,
    },
    {
      header: 'Amount Paid',
      accessor: (row: Payment) => <span>₹{row.amount}</span>,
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
      header: 'Created On',
      accessor: (row: Payment) => (
        <span className="text-neutral-500">
          {new Date(row.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      header: 'Action',
      accessor: (row: Payment) => (
        <Link href={`/payments/${row.id}`}>
          <Button variant="ghost" size="sm" className="px-2">
            Details
          </Button>
        </Link>
      ),
      className: 'text-right',
    },
  ];

  return (
    <SidebarLayout>
      <div className="flex flex-col gap-8">
        {/* Breadcrumb back */}
        <Link href="/customers" className="flex items-center gap-2 text-xs font-semibold text-neutral-400 hover:text-white uppercase tracking-wider transition-colors w-fit">
          <ArrowLeft size={14} />
          Back to directory
        </Link>

        {/* Profile Card Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-neutral-900 border border-neutral-800 rounded-3xl p-6 shadow-xl">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white leading-tight">{customer.name}</h1>
              <Badge
                content={customer.status}
                variant={customer.status === 'ACTIVE' ? 'success' : 'neutral'}
              />
            </div>
            <p className="text-sm text-neutral-400">Email: {customer.email}</p>
            <p className="text-sm text-neutral-400">Phone: {customer.phone || '—'}</p>
          </div>
          <div className="flex gap-2">
            <Link href={`/customers/${customer.id}/edit`}>
              <Button variant="outline" className="flex items-center gap-2">
                <Edit size={14} />
                Edit Profile
              </Button>
            </Link>
          </div>
        </div>

        {/* Subscriptions Card */}
        <Card
          title="Subscriptions"
          subtitle="Customer subscription plans and activation statuses."
          headerAction={
            <Link href={`/subscriptions`}>
              <Button size="sm" className="flex items-center gap-2">
                <CreditCard size={14} />
                New Subscription
              </Button>
            </Link>
          }
        >
          {subscriptions.length === 0 ? (
            <div className="py-6 text-center text-xs text-neutral-500 font-semibold uppercase">
              No subscription history found for this customer.
            </div>
          ) : (
            <Table columns={subColumns} data={subscriptions} keyExtractor={(s) => s.id} />
          )}
        </Card>

        {/* Payments Card */}
        <Card
          title="Invoices & Payments"
          subtitle="Invoice logs and payment transaction receipts."
        >
          {payments.length === 0 ? (
            <div className="py-6 text-center text-xs text-neutral-500 font-semibold uppercase">
              No payments records found for this customer.
            </div>
          ) : (
            <Table columns={payColumns} data={payments} keyExtractor={(p) => p.id} />
          )}
        </Card>
      </div>
    </SidebarLayout>
  );
}
