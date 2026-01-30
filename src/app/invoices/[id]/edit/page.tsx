'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useAppStore } from '@/store';
import InvoiceForm from '@/features/invoice/InvoiceForm';

export default function EditInvoicePage() {
  const params = useParams();
  const id = params.id as string;
  const { invoices } = useAppStore();
  
  const invoice = invoices.find(i => i.id === id);

  if (!invoice) {
    return <div>Invoice not found</div>;
  }

  return (
    <div className="max-w-4xl mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Edit Invoice {invoice.invoiceNumber}</h1>
      <InvoiceForm initialData={invoice} isEditing />
    </div>
  );
}
