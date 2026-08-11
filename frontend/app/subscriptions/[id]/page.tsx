'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import SidebarLayout from '../../../components/SidebarLayout';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import LoadingState from '../../../components/ui/LoadingState';
import ErrorState from '../../../components/ui/ErrorState';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import Modal from '../../../components/ui/Modal';
import { Subscription } from '../../../types';
import api from '../../../services/api';
import { useCacheStore } from '../../../store/cacheStore';
import Link from 'next/link';
import { ArrowLeft, CreditCard, XSquare, CheckCircle } from 'lucide-react';

export default function SubscriptionDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Actions states
  const [paying, setPaying] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Notification Modal State
  const [notification, setNotification] = useState<{
    isOpen: boolean;
    type: 'success' | 'error';
    title: string;
    message: string;
  }>({
    isOpen: false,
    type: 'success',
    title: '',
    message: '',
  });

  const { get: getCache, set: setCache, invalidate } = useCacheStore();

  const fetchDetails = async (useCache = true) => {
    const cacheKey = `/subscriptions/${id}`;
    if (useCache) {
      const cached = getCache(cacheKey);
      if (cached) {
        setSubscription(cached.data);
        setLoading(false);
      }
    }

    try {
      const response = await api.get(`/subscriptions/${id}`);
      const data = response.data.data;
      setSubscription(data);
      setCache(cacheKey, data);
      setError(null);
    } catch (err: any) {
      if (!subscription) {
        setError('Failed to load subscription details.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails(true);
  }, [id]);

  const handlePayment = async () => {
    setPaying(true);
    try {
      // Create Razorpay Order
      const orderRes = await api.post('/payments/create-order', {
        subscriptionId: subscription?.id,
      });
      const orderData = orderRes.data.data;

      if (orderData.isMock) {
        // Mock Flow simulation
        setTimeout(async () => {
          try {
            await api.post('/payments/verify', {
              razorpay_order_id: orderData.orderId,
              razorpay_payment_id: `pay_mock_${Math.random().toString(36).substring(2, 11)}`,
              razorpay_signature: 'mock_signature',
            });
            
            invalidate('/subscriptions');
            invalidate(`/subscriptions/${id}`);
            invalidate('/payments');
            invalidate('/dashboard');
            
            setNotification({
              isOpen: true,
              type: 'success',
              title: 'Checkout Successful',
              message: 'Your mock payment was captured successfully and the subscription has been upgraded to ACTIVE.',
            });
            fetchDetails(false);
          } catch (err) {
            setNotification({
              isOpen: true,
              type: 'error',
              title: 'Payment Failed',
              message: 'Mock payment verification failed. Please try again.',
            });
          } finally {
            setPaying(false);
          }
        }, 1500);
      } else {
        // Production Razorpay Flow
        const options = {
          key: orderData.key,
          amount: orderData.amount,
          currency: orderData.currency,
          name: 'SaaS Subscription Portal',
          description: `Subscribe to plan: ${subscription?.plan}`,
          order_id: orderData.orderId,
          handler: async function (response: any) {
            try {
              setPaying(true);
              await api.post('/payments/verify', {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              
              invalidate('/subscriptions');
              invalidate(`/subscriptions/${id}`);
              invalidate('/payments');
              invalidate('/dashboard');

              setNotification({
                isOpen: true,
                type: 'success',
                title: 'Payment Confirmed',
                message: 'Your payment was successfully verified and the subscription has been activated!',
              });
              fetchDetails(false);
            } catch (err) {
              setNotification({
                isOpen: true,
                type: 'error',
                title: 'Verification Failed',
                message: 'Razorpay payment signature verification failed. Please contact support.',
              });
            } finally {
              setPaying(false);
            }
          },
          prefill: {
            name: subscription?.customer?.name || '',
            email: subscription?.customer?.email || '',
          },
          theme: {
            color: '#4f46e5',
          },
          modal: {
            ondismiss: function () {
              setPaying(false);
            },
          },
        };
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      }
    } catch (err: any) {
      setNotification({
        isOpen: true,
        type: 'error',
        title: 'Payment Error',
        message: err.response?.data?.message || 'Failed to create payment order. Please try again.',
      });
      setPaying(false);
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.put(`/subscriptions/${id}/cancel`);
      
      invalidate('/subscriptions');
      invalidate(`/subscriptions/${id}`);
      invalidate('/dashboard');

      setCancelOpen(false);
      setNotification({
        isOpen: true,
        type: 'success',
        title: 'Subscription Cancelled',
        message: 'Your subscription contract has been cancelled successfully.',
      });
      fetchDetails(false);
    } catch (err: any) {
      setNotification({
        isOpen: true,
        type: 'error',
        title: 'Cancellation Failed',
        message: err.response?.data?.message || 'Failed to cancel subscription. Please try again.',
      });
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <SidebarLayout>
        <LoadingState message="Loading subscription details..." />
      </SidebarLayout>
    );
  }

  if (error || !subscription) {
    return (
      <SidebarLayout>
        <ErrorState onRetry={fetchDetails} message={error || ''} />
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="flex flex-col gap-8 max-w-3xl">
        <Link href="/subscriptions" className="flex items-center gap-2 text-xs font-semibold text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white uppercase tracking-wider transition-colors w-fit">
          <ArrowLeft size={14} />
          Back to list
        </Link>

        <div>
          <h1 className="text-3xl font-extrabold text-neutral-900 dark:text-white tracking-tight transition-colors">Subscription Profile</h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 transition-colors">Review active tiers, bill dates, and customer details.</p>
        </div>

        <Card>
          <div className="flex flex-col gap-6 divide-y divide-neutral-200 dark:divide-neutral-850">
            {/* Customer info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-2">
              <div>
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide transition-colors">Customer Account</p>
                <p className="text-lg font-bold text-neutral-900 dark:text-white mt-1 transition-colors">{subscription.customer?.name || '—'}</p>
                <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5 transition-colors">{subscription.customer?.email || '—'}</p>
              </div>
              <div className="md:text-right">
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide transition-colors">Status</p>
                <div className="mt-1.5">
                  <Badge
                    content={subscription.status}
                    variant={
                      subscription.status === 'ACTIVE'
                        ? 'success'
                        : subscription.status === 'PENDING'
                        ? 'warning'
                        : 'neutral'
                    }
                  />
                </div>
              </div>
            </div>

            {/* Plan Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6 pb-2">
              <div>
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide transition-colors">Subscription Tier</p>
                <p className="text-lg font-bold text-neutral-900 dark:text-white mt-1 transition-colors">{subscription.plan}</p>
              </div>
              <div className="md:text-right">
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide transition-colors">Recurring Amount</p>
                <p className="text-lg font-bold text-indigo-650 dark:text-indigo-400 mt-1 transition-colors">₹{subscription.amount}/month</p>
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6 pb-2">
              <div>
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide transition-colors">Activation Date</p>
                <p className="text-sm text-neutral-800 dark:text-neutral-300 mt-1 font-semibold transition-colors">
                  {subscription.startDate ? new Date(subscription.startDate).toLocaleDateString() : '—'}
                </p>
              </div>
              <div className="md:text-right">
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide transition-colors">Next Renewal Date</p>
                <p className="text-sm text-neutral-800 dark:text-neutral-300 mt-1 font-semibold transition-colors">
                  {subscription.nextBillingDate ? new Date(subscription.nextBillingDate).toLocaleDateString() : '—'}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-6">
              {subscription.status === 'PENDING' && (
                <Button
                  onClick={handlePayment}
                  isLoading={paying}
                  className="w-full sm:w-auto flex items-center gap-2"
                >
                  <CreditCard size={15} />
                  Pay Now with Razorpay
                </Button>
              )}
              
              {(subscription.status === 'ACTIVE' || subscription.status === 'PENDING') && (
                <Button
                  variant="outline"
                  onClick={() => setCancelOpen(true)}
                  className="w-full sm:w-auto text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/10 border-rose-300 dark:border-rose-900/30"
                >
                  Cancel Subscription
                </Button>
              )}

              {subscription.status === 'ACTIVE' && (
                <div className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5 transition-colors">
                  <CheckCircle size={14} />
                  Active & Active Billing Contract
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Confirmation Modal */}
        <ConfirmDialog
          isOpen={cancelOpen}
          onClose={() => setCancelOpen(false)}
          onConfirm={handleCancel}
          isLoading={cancelling}
          title="Cancel Subscription Contract"
          message="Are you sure you want to cancel this subscription contract? This stops future automatic billing cycles and locks the account at the end of the current paid term. This cannot be undone."
          confirmText="Cancel Contract"
          isDanger
        />

        {/* Success / Error Notification Modal */}
        <Modal
          isOpen={notification.isOpen}
          onClose={() => setNotification({ ...notification, isOpen: false })}
          title={notification.title}
        >
          <div className="flex flex-col items-center justify-center p-4 text-center gap-4 animate-in fade-in zoom-in-95 duration-200">
            <div className={`p-3 rounded-full border ${
              notification.type === 'success'
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 animate-bounce'
            }`}>
              {notification.type === 'success' ? (
                <CheckCircle className="h-10 w-10" />
              ) : (
                <XSquare className="h-10 w-10" />
              )}
            </div>
            <div>
              <h4 className="text-base font-bold text-neutral-850 dark:text-white transition-colors">{notification.title}</h4>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-2 leading-relaxed transition-colors">
                {notification.message}
              </p>
            </div>
            <Button
              variant={notification.type === 'success' ? 'primary' : 'secondary'}
              className="mt-2 w-full"
              onClick={() => setNotification({ ...notification, isOpen: false })}
            >
              Dismiss
            </Button>
          </div>
        </Modal>
      </div>
    </SidebarLayout>
  );
}
