'use client';

import React from 'react';
import Link from 'next/link';
import { useDashboardStats } from '@/hooks/api/useDashboard';
import { useInvoices } from '@/hooks/api/useInvoices';
import { useSettings } from '@/hooks/api/useSettings';
import { Card, CardContent, Button } from '@/components/ui';
import { FileText, UserCheck, TrendingUp, AlertCircle, Plus, ArrowRight, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: invoiceData, isLoading: invoicesLoading } = useInvoices({ limit: 5, sort_by: 'date', order: 'desc' });
  const { data: settings, isLoading: settingsLoading } = useSettings();

  const isLoading = statsLoading || invoicesLoading || settingsLoading;

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[calc(100vh-100px)]">
        <Loader2 className="animate-spin w-10 h-10 text-gray-400" />
      </div>
    );
  }

  const totalInvoices = stats?.total_invoices || 0;
  const totalRevenue = stats?.total_revenue || 0;
  // Use pending_amount if available, otherwise fallback to 0. 
  // Make sure to update the type in frontend and backend to match.
  const pendingAmount = stats?.pending_amount || 0;
  const totalEmployees = stats?.total_employees || 0;
  const totalCustomers = stats?.total_customers || 0;

  const recentInvoices = invoiceData?.data || [];
  const companySettings = settings;

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">Welcome back! Here&apos;s what&apos;s happening today.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/invoices/create">
            <Button>
              <Plus className="w-4 h-4 mr-2" /> New Invoice
            </Button>
          </Link>
          <Link href="/payslips/create">
            <Button variant="secondary">
              <Plus className="w-4 h-4 mr-2" /> New Payslip
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-l-4 border-l-black">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-gray-700">Total Revenue</p>
                <h3 className="text-2xl font-bold mt-2">
                  {totalRevenue.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
                </h3>
              </div>
              <div className="bg-black p-2 rounded-lg text-white">
                <TrendingUp size={20} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-gray-700">Pending Amount</p>
                <h3 className="text-2xl font-bold mt-2 text-orange-600">
                  {pendingAmount.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
                </h3>
              </div>
              <div className="bg-orange-100 p-2 rounded-lg text-orange-600">
                <AlertCircle size={20} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-indigo-500">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-gray-700">Total Invoices</p>
                <h3 className="text-2xl font-bold mt-2">{totalInvoices}</h3>
              </div>
              <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
                <FileText size={20} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-gray-700">Employees</p>
                <h3 className="text-2xl font-bold mt-2">{totalEmployees}</h3>
              </div>
              <div className="bg-green-100 p-2 rounded-lg text-green-600">
                <UserCheck size={20} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Invoices */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-gray-900">Recent Invoices</h2>
            <Link href="/invoices" className="text-sm text-black hover:underline flex items-center">
              View All <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
          
          <div className="space-y-4">
            {recentInvoices.length === 0 ? (
               <div className="text-center py-8 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                  <p className="text-gray-500">No invoices yet.</p>
               </div>
            ) : (
              recentInvoices.map((inv) => (
                <Card key={inv.id} className="hover:bg-gray-50 transition-colors">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                       <div className="bg-gray-100 p-2 rounded-md hidden sm:block">
                          <FileText className="text-gray-500 w-5 h-5" />
                       </div>
                       <div>
                          <p className="font-semibold text-gray-900">{inv.invoice_number}</p>
                          <p className="text-xs text-gray-500">{inv.customer_name}</p>
                       </div>
                    </div>
                    <div className="text-right">
                       <p className="font-bold text-gray-900">
                          {inv.total.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                       </p>
                       <p className="text-xs text-gray-500">{format(new Date(inv.date), 'MMM dd')}</p>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Quick Links / Tips */}
        <div className="space-y-6">
           <h2 className="text-xl font-bold text-gray-900">Get Started</h2>
           <Card className="bg-linear-to-br from-indigo-500 to-purple-600 text-white border-none">
              <CardContent className="p-6 space-y-4">
                 <h3 className="font-bold text-lg">Setup Checklist</h3>
                 <ul className="space-y-3 text-sm">
                    <li className={`flex items-center gap-2 ${totalCustomers > 0 ? 'text-indigo-100 line-through' : 'text-white'}`}>
                       <div className={`w-2 h-2 rounded-full ${totalCustomers > 0 ? 'bg-indigo-300' : 'bg-white'}`}></div>
                       Add your first Customer
                    </li>
                    <li className={`flex items-center gap-2 ${companySettings ? 'text-indigo-100 line-through' : 'text-white'}`}>
                       <div className={`w-2 h-2 rounded-full ${companySettings ? 'bg-indigo-300' : 'bg-white'}`}></div>
                       Configure Company Settings
                    </li>
                    <li className={`flex items-center gap-2 ${totalEmployees > 0 ? 'text-indigo-100 line-through' : 'text-white'}`}>
                       <div className={`w-2 h-2 rounded-full ${totalEmployees > 0 ? 'bg-indigo-300' : 'bg-white'}`}></div>
                       Add Employees for Payslips
                    </li>
                 </ul>
                 {!companySettings && (
                    <Link href="/settings">
                       <Button variant="secondary" className="w-full mt-4 bg-white text-indigo-600 hover:bg-gray-50">
                          Go to Settings
                       </Button>
                    </Link>
                 )}
              </CardContent>
           </Card>
        </div>
      </div>
    </div>
  );
}
