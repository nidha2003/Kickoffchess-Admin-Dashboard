'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { LayoutDashboard, FileText, UserCheck, Settings, Menu, Briefcase, LucideIcon, LogOut } from 'lucide-react';
import { clsx } from 'clsx';
import { useState, useEffect } from 'react';
import { useAppStore } from '@/store';

const NavItem = ({ href, icon: Icon, children }: { href: string; icon: LucideIcon; children: React.ReactNode }) => {
  const pathname = usePathname();
  const isActive = pathname === href;

  return (
    <Link
      href={href}
      className={clsx(
        'flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors',
        isActive
          ? 'bg-black text-white'
          : 'text-gray-600 hover:bg-gray-100 hover:text-black'
      )}
    >
      <Icon size={20} />
      <span className="font-medium">{children}</span>
    </Link>
  );
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, fetchCustomers, fetchInvoices, logout } = useAppStore();

  useEffect(() => {
    if (!isAuthenticated && pathname !== '/login') {
      router.push('/login');
    }

    if (isAuthenticated && pathname === '/login') {
      router.push('/');
    }

    if (isAuthenticated) {
      fetchCustomers();
      fetchInvoices();
    }
  }, [isAuthenticated, pathname, router, fetchCustomers, fetchInvoices]);

  // Auto-logout logic
  useEffect(() => {
    if (!isAuthenticated) return;

    let timeoutId: NodeJS.Timeout;
    const TIMEOUT_DURATION = 10 * 60 * 1000; // 10 minutes

    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        console.log("Auto-logging out due to inactivity");
        logout();
      }, TIMEOUT_DURATION);
    };

    // Events to track activity
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    
    // Initial start
    resetTimer();

    // Attach listeners
    events.forEach(event => document.addEventListener(event, resetTimer));

    return () => {
      clearTimeout(timeoutId);
      events.forEach(event => document.removeEventListener(event, resetTimer));
    };
  }, [isAuthenticated, logout]);

  if (!isAuthenticated && pathname === '/login') {
    return <>{children}</>;
  }

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-gray-50 flex print:block print:bg-white">
      {/* Sidebar - Hidden on Print */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out print:hidden',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full',
          'md:relative md:translate-x-0'
        )}
      >
        <div className="h-full flex flex-col">
          <div className="p-6 border-b border-gray-100">
            <h1 className="text-2xl font-bold text-black">
              Kickoffchess
            </h1>
          </div>

          <nav className="flex-1 p-4 space-y-2 ">
            <NavItem href="/" icon={LayoutDashboard}>Dashboard</NavItem>
            <NavItem href="/invoices" icon={FileText}>Invoices</NavItem>
            <NavItem href="/customers" icon={UserCheck}>Customers</NavItem>
            <NavItem href="/services" icon={Briefcase}>Services</NavItem>
            <NavItem href="/reports" icon={FileText}>Reports</NavItem>
            <NavItem href="/payslips" icon={FileText}>Payslips</NavItem>
            <NavItem href="/employees" icon={UserCheck}>Employees</NavItem>
            <NavItem href="/settings" icon={Settings}>Settings</NavItem>
          </nav>

          <div className="p-4 border-t border-gray-100 space-y-4">
            <button
              onClick={() => logout()}
              className="flex items-center space-x-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 w-full transition-colors"
            >
              <LogOut size={20} />
              <span className="font-medium">Logout</span>
            </button>
            <p className="text-xs text-center text-gray-400">
              v1.0.0
            </p>
          </div>
        </div>
      </aside>


      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden print:overflow-visible">
        {/* Mobile Header */}
        <div className="md:hidden bg-white border-b border-gray-200 p-4 flex items-center justify-between print:hidden">
          <h1 className="text-lg font-bold">Generator</h1>
          <button
            onClick={() => setSidebarOpen(!isSidebarOpen)}
            className="p-2 rounded-md hover:bg-gray-100"
          >
            <Menu size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-4 md:p-8 print:p-0 print:overflow-visible">
            {children}
        </div>
      </main>
    </div>
  );
}
