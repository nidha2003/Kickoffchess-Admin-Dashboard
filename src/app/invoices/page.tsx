'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useInvoices, useDeleteInvoice } from '@/hooks/api/useInvoices';
import { Button, Card, CardContent, SearchBar, Pagination, AlertDialog } from '@/components/ui';
import { Plus, Eye, Edit2, Trash2, FileText, Loader2, Filter } from 'lucide-react';
import { format } from 'date-fns';
import { InvoiceFilters } from '@/types/api';
import { useToast } from '@/components/ui/Toast';

export default function InvoicesPage() {
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<InvoiceFilters['status'] | undefined>();
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const { showToast } = useToast();

  const { data: invoicesData, isLoading, refetch } = useInvoices({ 
    page, 
    limit, 
    search, 
    status,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined
  });

  const deleteInvoiceMutation = useDeleteInvoice();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  
  // Safe access to data array
  const invoices = invoicesData?.data || [];
  const total = invoicesData?.total || 0;
  const totalPages = invoicesData?.total_pages || 1;

  const onDelete = (id: string) => {
    setDeleteId(id);
  };

  const confirmDelete = () => {
    if (deleteId) {
      deleteInvoiceMutation.mutate(deleteId, {
        onSuccess: async () => {
          await refetch();
          showToast('Invoice deleted successfully', 'success');
          setDeleteId(null);
        },
        onError: (error: Error) => {
          showToast(error.message || 'Failed to delete invoice', 'error');
          setDeleteId(null);
        }
      });
    }
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setStatus(val === 'All' ? undefined : val as InvoiceFilters['status']);
    setPage(1);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
          <p className="text-sm text-gray-700">Create and manage your invoices</p>
        </div>
        <Link href="/invoices/create">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Create Invoice
          </Button>
        </Link>
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex-1 w-full md:w-auto">
           <SearchBar 
              value={search} 
              onChange={(val) => { setSearch(val); setPage(1); }} 
              placeholder="Search invoice # or customer..." 
            />
        </div>
        
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
           <div className="flex items-center gap-2 border-r border-gray-200 pr-4">
              <Filter className="w-4 h-4 text-gray-500" />
              <select 
                className="text-sm border-none bg-transparent focus:ring-0 text-gray-700 font-medium cursor-pointer"
                value={status || 'All'}
                onChange={handleStatusChange}
              >
                  <option value="All">All Status</option>
                  <option value="draft">Draft</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="paid">Paid</option>
              </select>
           </div>
           
           <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-500 whitespace-nowrap">From:</span>
              <input 
                type="date" 
                className="border border-gray-300 rounded px-2 py-1 text-xs"
                value={dateFrom}
                onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              />
           </div>
           
           <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-500 whitespace-nowrap">To:</span>
              <input 
                type="date" 
                className="border border-gray-300 rounded px-2 py-1 text-xs"
                value={dateTo}
                onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              />
           </div>
        </div>
      </div>

      <div className="grid gap-4">
        {isLoading ? (
             <div className="flex justify-center items-center py-20"><Loader2 className="animate-spin w-8 h-8 text-gray-400" /></div>
        ) : invoices.length === 0 ? (
           <div className="py-12 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="text-lg font-medium">No invoices found</p>
            <p className="text-sm">Try adjusting your filters or create a new invoice.</p>
          </div>
        ) : (
          <>
            {invoices.map((invoice) => (
              <Card key={invoice.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4 flex-1 w-full md:w-auto">
                    <div className="bg-gray-100 p-3 rounded-lg text-black hidden md:block">
                      <FileText size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">{invoice.invoice_number}</h3>
                      <p className="text-sm text-gray-700">
                        {invoice.customer_name || 'Unknown'} • {format(new Date(invoice.date), 'MMM dd, yyyy')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between w-full md:w-auto gap-6">
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900">
                          {invoice.currency} {invoice.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </p>
                      <span className={`text-xs px-2 py-1 rounded-full font-medium inline-block mt-1 ${
                        invoice.status === 'paid' ? 'bg-green-100 text-green-700' :
                        invoice.status === 'draft' ? 'bg-gray-100 text-gray-700' : 'bg-red-100 text-red-700'
                      }`}>
                        <span className="capitalize">{invoice.status}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-1 border-l border-gray-100 pl-4">
                      <Link href={`/invoices/${invoice.id}`}>
                        <Button variant="ghost" size="sm" className="text-gray-500 hover:text-black">
                          <Eye className="w-4 h-4" />
                        </Button>
                      </Link>
                      <Link href={`/invoices/${invoice.id}/edit`}>
                        <Button variant="ghost" size="sm" className="text-gray-500 hover:text-indigo-600">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      </Link>
                      <Button variant="ghost" size="sm" className="text-gray-500 hover:text-red-600" onClick={() => onDelete(invoice.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            <Pagination 
              page={page} 
              totalPages={totalPages} 
              total={total} 
              limit={limit} 
              onPageChange={setPage} 
            />
          </>
        )}
      </div>

       <AlertDialog 
        isOpen={!!deleteId} 
        onClose={() => setDeleteId(null)} 
        onConfirm={confirmDelete}
        title="Delete Invoice"
        description="Are you sure you want to delete this invoice? This action cannot be undone."
        isLoading={deleteInvoiceMutation.isPending}
      />
    </div>
  );
}
