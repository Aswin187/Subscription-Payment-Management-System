'use client';

import React, { useEffect, useState } from 'react';
import SidebarLayout from '../../components/SidebarLayout';
import Card from '../../components/ui/Card';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import api from '../../services/api';
import { DashboardStats } from '../../types';
import { useCacheStore } from '../../store/cacheStore';
import { 
  Users, 
  CreditCard, 
  IndianRupee, 
  CheckCircle2, 
  XCircle 
} from 'lucide-react';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { get: getCache, set: setCache } = useCacheStore();

  const fetchStats = async (useCache = true) => {
    const cacheKey = '/dashboard/stats';
    if (useCache) {
      const cached = getCache(cacheKey);
      if (cached) {
        setStats(cached.data);
        setLoading(false);
      }
    }

    try {
      const response = await api.get('/dashboard/stats');
      const data = response.data.data;
      setStats(data);
      setCache(cacheKey, data);
      setError(null);
    } catch (err: any) {
      if (!stats) {
        setError('Failed to fetch dashboard statistics.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats(true);
  }, []);

  if (loading) {
    return (
      <SidebarLayout>
        <LoadingState message="Loading dashboard statistics..." />
      </SidebarLayout>
    );
  }

  if (error || !stats) {
    return (
      <SidebarLayout>
        <ErrorState onRetry={fetchStats} message={error || ''} />
      </SidebarLayout>
    );
  }

  const kpis = [
    {
      title: 'Total Customers',
      value: stats.totalCustomers,
      icon: Users,
      color: 'text-indigo-600 border-indigo-200 bg-indigo-50/50 dark:text-indigo-400 dark:border-indigo-500/10 dark:bg-indigo-500/5 shadow-neutral-100',
    },
    {
      title: 'Active Subscriptions',
      value: stats.activeSubscriptions,
      icon: CreditCard,
      color: 'text-emerald-600 border-emerald-200 bg-emerald-50/50 dark:text-emerald-400 dark:border-emerald-500/10 dark:bg-emerald-500/5 shadow-neutral-100',
    },
    {
      title: 'Total Revenue',
      value: `₹${stats.totalRevenue.toLocaleString('en-IN')}`,
      icon: IndianRupee,
      color: 'text-purple-600 border-purple-200 bg-purple-50/50 dark:text-purple-400 dark:border-purple-500/10 dark:bg-purple-500/5 shadow-neutral-100',
    },
    {
      title: 'Successful Payments',
      value: stats.successfulPayments,
      icon: CheckCircle2,
      color: 'text-teal-600 border-teal-200 bg-teal-50/50 dark:text-teal-400 dark:border-teal-500/10 dark:bg-teal-500/5 shadow-neutral-100',
    },
    {
      title: 'Failed Payments',
      value: stats.failedPayments,
      icon: XCircle,
      color: 'text-rose-600 border-rose-200 bg-rose-50/50 dark:text-rose-400 dark:border-rose-500/10 dark:bg-rose-500/5 shadow-neutral-100',
    },
  ];

  const maxAmount = Math.max(...stats.chartData.map((d) => d.amount), 1);

  // Donut chart calculations
  const dist = stats.planDistribution || { Basic: 0, Pro: 0, Enterprise: 0 };
  const totalSubs = dist.Basic + dist.Pro + dist.Enterprise;

  const radius = 35;
  const circumference = 2 * Math.PI * radius; // ~219.91

  const slices = [
    { label: 'Basic', count: dist.Basic, color: 'stroke-indigo-500', fill: 'bg-indigo-500', rawColor: '#6366f1' },
    { label: 'Pro', count: dist.Pro, color: 'stroke-violet-500', fill: 'bg-violet-500', rawColor: '#8b5cf6' },
    { label: 'Enterprise', count: dist.Enterprise, color: 'stroke-purple-500', fill: 'bg-purple-500', rawColor: '#a855f7' },
  ];

  let cumulativePercent = 0;

  return (
    <SidebarLayout>
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-3xl font-extrabold text-neutral-900 dark:text-white tracking-tight transition-colors">Overview Dashboard</h1>
          <p className="text-sm text-neutral-505 dark:text-neutral-400 mt-1 transition-colors">Real-time SaaS billing metrics and subscription health.</p>
        </div>

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.title}
                className={`p-6 border rounded-2xl flex flex-col justify-between gap-4 shadow-sm dark:shadow-lg dark:shadow-black/10 backdrop-blur-md transition-transform hover:scale-[1.02] duration-200 ${kpi.color}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider opacity-80">{kpi.title}</span>
                  <Icon size={18} />
                </div>
                <span className="text-2xl font-extrabold tracking-tight text-neutral-900 dark:text-white transition-colors">{kpi.value}</span>
              </div>
            );
          })}
        </div>

        {/* Graphical Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* Revenue growth timeline card */}
          <div className="lg:col-span-2 flex">
            <Card title="Revenue Growth Timeline" subtitle="Daily transaction revenue for the past week." className="w-full h-full flex flex-col justify-between">
              {stats.chartData.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-xs text-neutral-500 font-semibold uppercase min-h-[18rem]">
                  No revenue records recorded in the selected range
                </div>
              ) : (
                <div className="flex-1 flex items-end gap-3 pt-6 border-b border-neutral-200 dark:border-neutral-800/60 pb-2 transition-colors relative min-h-[18rem]">
                  {stats.chartData.map((day) => {
                    const heightPercent = (day.amount / maxAmount) * 80; // Scale to 80% max
                    return (
                      <div key={day.date} className="flex-1 flex flex-col items-center gap-3 group">
                        <div className="text-[10px] text-neutral-800 dark:text-neutral-350 font-bold opacity-0 group-hover:opacity-100 transition-opacity bg-white dark:bg-neutral-950 px-2 py-1 rounded border border-neutral-250 dark:border-neutral-800 absolute -translate-y-12 shadow-md">
                          ₹{day.amount.toLocaleString('en-IN')}
                        </div>
                        <div
                          style={{ height: `${Math.max(heightPercent, 4)}%` }}
                          className="w-full bg-gradient-to-t from-indigo-650 to-indigo-500 dark:from-indigo-600 dark:to-indigo-400 hover:from-indigo-500 hover:to-indigo-300 rounded-t-lg transition-all duration-300 relative shadow-md cursor-pointer"
                        />
                        <div className="text-[10px] text-neutral-500 dark:text-neutral-400 font-bold tracking-wide uppercase transition-colors">
                          {new Date(day.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* Donut Chart Card */}
          <div className="lg:col-span-1 flex">
            <Card title="Subscription Plan Shares" subtitle="Active contract tier count distribution." className="w-full h-full flex flex-col justify-between">
              <div className="flex-1 flex flex-col gap-6 justify-between pt-3">
                {/* SVG Donut Chart container */}
                <div className="relative flex items-center justify-center self-center w-40 h-40">
                  <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                    {/* Background circle */}
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="transparent"
                      className="stroke-neutral-100 dark:stroke-neutral-850"
                      strokeWidth="10"
                    />

                    {/* Slice circles */}
                    {totalSubs === 0 ? (
                      <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="transparent"
                        className="stroke-neutral-200 dark:stroke-neutral-800"
                        strokeWidth="10"
                      />
                    ) : (
                      slices.map((slice) => {
                        const percent = slice.count / totalSubs;
                        const strokeLength = percent * circumference;
                        const strokeOffset = cumulativePercent * circumference;
                        cumulativePercent += percent;

                        if (slice.count === 0) return null;

                        return (
                          <circle
                            key={slice.label}
                            cx="50"
                            cy="50"
                            r={radius}
                            fill="transparent"
                            className={`${slice.color} transition-all duration-500`}
                            strokeWidth="10"
                            strokeDasharray={`${strokeLength} ${circumference}`}
                            strokeDashoffset={-strokeOffset}
                            strokeLinecap="round"
                          />
                        );
                      })
                    )}
                  </svg>

                  {/* Centered Overlay */}
                  <div className="absolute flex flex-col items-center justify-center text-center">
                    <span className="text-3xl font-extrabold text-neutral-900 dark:text-white transition-colors">{totalSubs}</span>
                    <span className="text-[9px] uppercase font-bold text-neutral-450 dark:text-neutral-500 tracking-widest transition-colors">Active</span>
                  </div>
                </div>

                {/* Legends Grid */}
                <div className="flex flex-col gap-2.5">
                  {slices.map((slice) => {
                    const percent = totalSubs > 0 ? Math.round((slice.count / totalSubs) * 100) : 0;
                    return (
                      <div key={slice.label} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${slice.fill}`} />
                          <span className="font-semibold text-neutral-700 dark:text-neutral-350 transition-colors">{slice.label}</span>
                        </div>
                        <div className="flex items-center gap-1.5 font-bold">
                          <span className="text-neutral-900 dark:text-white transition-colors">{slice.count}</span>
                          <span className="text-neutral-400 dark:text-neutral-550 font-semibold">({percent}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
