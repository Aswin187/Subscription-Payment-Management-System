'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import SidebarLayout from '../../../components/SidebarLayout';
import Card from '../../../components/ui/Card';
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
        <Link href="/payments" className="flex items-center gap-2 text-xs font-semibold text-neutral-400 hover:text-white uppercase tracking-wider transition-colors w-fit">
          <ArrowLeft size={14} />
          Back to payments
        </Link>

        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Transaction Invoice</h1>
          <p className="text-sm text-neutral-400 mt-1">Receipt invoice for payment transaction #{payment.id}.</p>
        </div>

        {/* Invoice styled layout */}
        <div className="bg-neutral-900 border border-neutral-800/80 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
          {/* Status Ribbon overlay */}
          <div className="absolute top-0 right-0 p-6">
            {payment.status === 'SUCCESS' ? (
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full">
                <CheckCircle size={14} />
                PAID
              </div>
            ) : payment.status === 'CREATED' ? (
              <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-full">
                <Clock size={14} />
                PENDING
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-rose-400 font-bold text-xs bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-full">
                <XCircle size={14} />
                FAILED
              </div>
            )}
          </div>

          <div className="flex flex-col gap-6">
            {/* Header info */}
            <div>
              <span className="text-[10px] text-neutral-500 font-extrabold uppercase tracking-widest">SaaS Subscription Receipt</span>
              <h2 className="text-xl font-bold text-white mt-1">Order Ref: {payment.orderId}</h2>
              <p className="text-xs text-neutral-500 mt-1">Transacted: {new Date(payment.createdAt).toLocaleString('en-IN')}</p>
            </div>

            <hr className="border-neutral-800/60" />

            {/* Billed to */}
            <div>
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">Billed To</p>
              <p className="text-sm font-bold text-neutral-200 mt-1">{payment.customer?.name || '—'}</p>
              <p className="text-xs text-neutral-400 mt-0.5">{payment.customer?.email || '—'}</p>
            </div>

            <hr className="border-neutral-800/60" />

            {/* Item Table */}
            <div>
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-3">Line Items</p>
              <div className="bg-neutral-950 p-4 rounded-2xl border border-neutral-850 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white">SaaS Plan Tier: {payment.subscription?.plan || 'Plan subscription'}</p>
                  <p className="text-xs text-neutral-500 mt-0.5">30-day recurring contract subscription</p>
                </div>
                <p className="text-base font-extrabold text-neutral-200">₹{payment.amount}</p>
              </div>
            </div>

            {/* Transaction metadata */}
            <div className="flex flex-col gap-2 bg-neutral-950/40 p-4 border border-neutral-900 rounded-2xl">
              <div className="flex items-center justify-between text-xs text-neutral-400">
                <span>Razorpay Order ID</span>
                <span className="font-mono text-neutral-300">{payment.orderId}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-neutral-400 mt-1.5">
                <span>Razorpay Payment ID</span>
                <span className="font-mono text-neutral-300">{payment.paymentId || '—'}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-neutral-400 mt-1.5">
                <span>Payment Status</span>
                <span className="font-semibold text-neutral-300">{payment.status}</span>
              </div>
            </div>

            <hr className="border-neutral-800/60" />

            {/* Total */}
            <div className="flex justify-between items-center pt-2">
              <span className="text-sm text-neutral-400 font-bold">Total Invoiced Amount</span>
              <span className="text-3xl font-extrabold text-indigo-400">₹{payment.amount}</span>
            </div>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
