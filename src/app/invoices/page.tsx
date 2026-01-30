'use client';

import React from 'react';
import Link from 'next/link';
import { useAppStore } from '@/store';
import { Button, Card, CardContent } from '@/components/ui';
import { Plus, Eye, Edit2, Trash2, FileText } from 'lucide-react';
import { format } from 'date-fns';

export default function InvoicesPage() {
  const { invoices, deleteInvoice, customers } = useAppStore();

  const getCustomerName = (id: string) => {
    return customers.find(c => c.id === id)?.name || 'Unknown Customer';
  };

  const onDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this invoice?')) {
      deleteInvoice(id);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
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

      <div className="grid gap-4">
        {invoices.length === 0 ? (
           <div className="py-12 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="text-lg font-medium">No invoices created</p>
            <p className="text-sm">Create your first invoice to get started.</p>
          </div>
        ) : (
          invoices.map((invoice) => (
            <Card key={invoice.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4 flex-1">
                  <div className="bg-gray-100 p-3 rounded-lg text-black hidden md:block">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{invoice.invoiceNumber}</h3>
                    <p className="text-sm text-gray-700">
                      {getCustomerName(invoice.customerId)} • {format(new Date(invoice.date), 'MMM dd, yyyy')}
                    </p>
                  </div>
                </div>

                <div className="text-right mr-4 w-32">
                   <p className="text-lg font-bold text-gray-900">
                      Rs. {invoice.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                   </p>
                   <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                     invoice.status === 'Paid' ? 'bg-green-100 text-green-700' :
                     invoice.status === 'Draft' ? 'bg-gray-100 text-gray-700' : 'bg-red-100 text-red-700'
                   }`}>
                     {invoice.status}
                   </span>
                </div>

                <div className="flex items-center gap-2 border-t md:border-t-0 md:border-l border-gray-100 pt-3 md:pt-0 md:pl-4 w-full md:w-auto justify-end">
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
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
