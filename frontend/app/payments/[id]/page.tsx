'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import SidebarLayout from '../../../components/SidebarLayout';
import Badge from '../../../components/ui/Badge';
import LoadingState from '../../../components/ui/LoadingState';
import ErrorState from '../../../components/ui/ErrorState';
import { Payment } from '../../../types';
import api from '../../../services/api';
import Link from 'next/link';
import { ArrowLeft, CheckCircle, Clock, XCircle } from 'lucide-react';

export default function PaymentDetailsPage() {
  const params = useParams();
  const id = params.id as string;

  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/payments/${id}`);
      setPayment(response.data.data);
    } catch (err: any) {
      setError('Failed to load transaction receipt details.');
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
        <LoadingState message="Loading payment receipt..." />
      </SidebarLayout>
    );
  }

  if (error || !payment) {
    return (
      <SidebarLayout>
        <ErrorState onRetry={fetchDetails} message={error || ''} />
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="flex flex-col gap-8 max-w-2xl">
        <Link href="/payments" className="flex items-center gap-2 text-xs font-semibold text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white uppercase tracking-wider transition-colors w-fit">
          <ArrowLeft size={14} />
          Back to payments
        </Link>

        <div>
          <h1 className="text-3xl font-extrabold text-neutral-900 dark:text-white tracking-tight transition-colors">Transaction Invoice</h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 transition-colors">Receipt invoice for payment transaction #{payment.id}.</p>
        </div>

        {/* Invoice styled layout */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-250 dark:border-neutral-800/80 rounded-3xl p-8 shadow-sm dark:shadow-2xl relative overflow-hidden transition-all duration-200">
          {/* Status Ribbon overlay */}
          <div className="absolute top-0 right-0 p-6">
            {payment.status === 'SUCCESS' ? (
              <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold text-xs bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full">
                <CheckCircle size={14} />
                PAID
              </div>
            ) : payment.status === 'CREATED' ? (
              <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold text-xs bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-full">
                <Clock size={14} />
                PENDING
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-bold text-xs bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-full">
                <XCircle size={14} />
                FAILED
              </div>
            )}
          </div>

          <div className="flex flex-col gap-6">
            {/* Header info */}
            <div>
              <span className="text-[10px] text-neutral-450 dark:text-neutral-500 font-extrabold uppercase tracking-widest transition-colors">SaaS Subscription Receipt</span>
              <h2 className="text-xl font-bold text-neutral-900 dark:text-white mt-1 transition-colors">Order Ref: {payment.orderId}</h2>
              <p className="text-xs text-neutral-500 mt-1 transition-colors">Transacted: {new Date(payment.createdAt).toLocaleString('en-IN')}</p>
            </div>

            <hr className="border-neutral-200 dark:border-neutral-800/60 transition-colors" />

            {/* Billed to */}
            <div>
              <p className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wide transition-colors">Billed To</p>
              <p className="text-sm font-bold text-neutral-800 dark:text-neutral-200 mt-1 transition-colors">{payment.customer?.name || '—'}</p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 transition-colors">{payment.customer?.email || '—'}</p>
            </div>

            <hr className="border-neutral-200 dark:border-neutral-800/60 transition-colors" />

            {/* Item Table */}
            <div>
              <p className="text-xs font-semibold text-neutral-450 dark:text-neutral-500 uppercase tracking-wide mb-3 transition-colors">Line Items</p>
              <div className="bg-neutral-50 dark:bg-neutral-950 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-850 flex items-center justify-between transition-colors">
                <div>
                  <p className="text-sm font-bold text-neutral-800 dark:text-white transition-colors">SaaS Plan Tier: {payment.subscription?.plan || 'Plan subscription'}</p>
                  <p className="text-xs text-neutral-500 mt-0.5 transition-colors">30-day recurring contract subscription</p>
                </div>
                <p className="text-base font-extrabold text-neutral-800 dark:text-neutral-200 transition-colors">₹{payment.amount}</p>
              </div>
            </div>

            {/* Transaction metadata */}
            <div className="flex flex-col gap-2 bg-neutral-50/50 dark:bg-neutral-950/40 p-4 border border-neutral-200 dark:border-neutral-900 rounded-2xl transition-colors">
              <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 transition-colors">
                <span>Razorpay Order ID</span>
                <span className="font-mono text-neutral-700 dark:text-neutral-350">{payment.orderId}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mt-1.5 transition-colors">
                <span>Razorpay Payment ID</span>
                <span className="font-mono text-neutral-700 dark:text-neutral-350">{payment.paymentId || '—'}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mt-1.5 transition-colors">
                <span>Payment Status</span>
                <span className="font-semibold text-neutral-700 dark:text-neutral-350">{payment.status}</span>
              </div>
            </div>

            <hr className="border-neutral-200 dark:border-neutral-800/60 transition-colors" />

            {/* Total */}
            <div className="flex justify-between items-center pt-2">
              <span className="text-sm text-neutral-500 dark:text-neutral-400 font-bold transition-colors">Total Invoiced Amount</span>
              <span className="text-3xl font-extrabold text-indigo-650 dark:text-indigo-400 transition-colors">₹{payment.amount}</span>
            </div>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
