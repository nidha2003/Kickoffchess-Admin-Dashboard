'use client';

import React from 'react';
import InvoiceForm from '@/features/invoice/InvoiceForm';

export default function CreateInvoicePage() {
  return (
    <div className="max-w-4xl mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Create New Invoice</h1>
      <InvoiceForm />
    </div>
  );
}
