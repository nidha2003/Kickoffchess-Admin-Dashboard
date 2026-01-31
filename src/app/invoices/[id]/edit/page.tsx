'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useInvoice } from '@/hooks/api/useInvoices';
import InvoiceForm from '@/features/invoice/InvoiceForm';
import { Loader2 } from 'lucide-react';

export default function EditInvoicePage() {
  const params = useParams();
  const id = params.id as string;
  const { data: invoice, isLoading } = useInvoice(id);

  if (isLoading) {
    return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;
  }

  if (!invoice) {
    return <div>Invoice not found</div>;
  }

  return (
    <div className="max-w-4xl mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Edit Invoice {invoice.invoice_number}</h1>
      <InvoiceForm initialData={invoice} isEditing />
    </div>
  );
}
