'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../store/authStore';

export default function RootPage() {
  const router = useRouter();
  const { token, user } = useAuthStore();

  useEffect(() => {
    if (!token) {
      router.push('/login');
    } else {
      if (user?.role === 'CUSTOMER') {
        router.push('/subscriptions');
      } else {
        router.push('/dashboard');
      }
    }
  }, [token, user, router]);

  return (
    <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
      <div className="animate-pulse text-indigo-400 font-medium">Redirecting, please wait...</div>
    </div>
  );
}
