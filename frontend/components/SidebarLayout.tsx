/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { 
  LayoutDashboard, 
  Users, 
  CreditCard, 
  Receipt, 
  LogOut, 
  Menu, 
  X,
  User as UserIcon,
  Sun,
  Moon
} from 'lucide-react';
import Link from 'next/link';

interface SidebarLayoutProps {
  children: React.ReactNode;
}

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { user, token, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !token) {
      router.push('/login');
    }
  }, [mounted, token, router]);

  if (!mounted || !token || !user) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-[#09090b] flex items-center justify-center transition-colors duration-200">
        <div className="animate-pulse text-indigo-500 font-medium">Loading session...</div>
      </div>
    );
  }

  const menuItems = [
    {
      name: 'Dashboard',
      href: '/dashboard',
      icon: LayoutDashboard,
      roles: ['ADMIN', 'MANAGER'],
    },
    {
      name: 'Customers',
      href: '/customers',
      icon: Users,
      roles: ['ADMIN', 'MANAGER'],
    },
    {
      name: 'Subscriptions',
      href: '/subscriptions',
      icon: CreditCard,
      roles: ['ADMIN', 'MANAGER', 'CUSTOMER'],
    },
    {
      name: 'Payments',
      href: '/payments',
      icon: Receipt,
      roles: ['ADMIN', 'MANAGER', 'CUSTOMER'],
    },
  ];

  const allowedMenuItems = menuItems.filter((item) => item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-[#09090b] text-neutral-900 dark:text-[#f5f5f7] flex flex-col md:flex-row transition-colors duration-200">
      {/* Mobile Header Bar */}
      <header className="flex md:hidden items-center justify-between px-6 py-4 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 transition-colors duration-200">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-500 flex items-center justify-center font-bold text-white text-sm shadow-md">
            S
          </div>
          <span className="font-bold text-lg text-neutral-900 dark:text-white">Subcription Management</span>
        </div>
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="p-1 text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200 transition-colors"
        >
          {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      {/* Sidebar navigation */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 w-64 h-screen bg-white dark:bg-neutral-950 border-r border-neutral-200 dark:border-neutral-900/60 flex flex-col justify-between p-6 transform ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0 transition-transform duration-200 ease-in-out transition-colors`}
      >
        <div className="flex flex-col gap-8">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-500 flex items-center justify-center font-extrabold text-white text-base shadow-lg shadow-indigo-500/20">
              S
            </div>
            <div>
              <span className="font-bold text-neutral-900 dark:text-white leading-tight">Subcription Management</span>
              {/* <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider">Sub Management</p> */}
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1.5">
            {allowedMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setIsMobileOpen(false)}
                  className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-indigo-650/10 text-indigo-600 dark:text-indigo-400 border-l-2 border-indigo-500 pl-3.5 font-bold shadow-sm'
                      : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900/50 dark:hover:text-neutral-200'
                  }`}
                >
                  <Icon size={18} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Profile Card, Theme Switcher & Logout */}
        <div className="flex flex-col gap-5 border-t border-neutral-200 dark:border-neutral-900 pt-5 transition-colors">
          
          {/* Segmented Theme Switcher */}
          <div className="flex bg-neutral-100 dark:bg-neutral-900 p-1 rounded-xl items-center border border-neutral-200 dark:border-neutral-800/40 transition-colors">
            <button
              onClick={() => theme === 'light' ? null : toggleTheme()}
              className={`flex-1 flex items-center justify-center gap-2 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                theme === 'light' 
                  ? 'bg-white text-indigo-600 shadow-sm border border-neutral-200/50' 
                  : 'text-neutral-500 hover:text-neutral-700'
              }`}
            >
              <Sun size={14} />
              Light
            </button>
            <button
              onClick={() => theme === 'dark' ? null : toggleTheme()}
              className={`flex-1 flex items-center justify-center gap-2 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                theme === 'dark' 
                  ? 'bg-neutral-800 text-indigo-400 shadow-sm border border-neutral-750' 
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
              }`}
            >
              <Moon size={14} />
              Dark
            </button>
          </div>

          <div className="flex items-center gap-3 px-2">
            <div className="w-9 h-9 rounded-xl bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 transition-colors">
              <UserIcon size={16} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-neutral-800 dark:text-neutral-200 truncate">{user.name}</p>
              <p className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 tracking-wide uppercase mt-0.5">{user.role}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold text-rose-600 dark:text-rose-450 hover:bg-rose-50 dark:hover:bg-rose-950/10 transition-colors w-full text-left"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content wrapper */}
      <main className="flex-1 min-w-0 overflow-y-auto p-6 md:p-10">{children}</main>
    </div>
  );
};
export default SidebarLayout;
