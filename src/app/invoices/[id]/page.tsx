'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useInvoice } from '@/hooks/api/useInvoices';
import { useSettings } from '@/hooks/api/useSettings';
import { useCustomer } from '@/hooks/api/useCustomers';
import InvoiceTemplate from '@/features/invoice/InvoiceTemplate';
import { Button } from '@/components/ui';
import { Printer, ArrowLeft, Edit, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function ViewInvoicePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  
  const { data: invoice, isLoading: isInvoiceLoading } = useInvoice(id);
  const { data: company, isLoading: isSettingsLoading } = useSettings();

  console.log('invoice', invoice)
  
  // Conditionally fetch customer if invoice exists
  const { data: customer } = useCustomer(invoice?.customer_id || '');

  if (isInvoiceLoading || isSettingsLoading) {
    return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;
  }

  if (!invoice) {
    return <div className="p-8 text-center">Invoice not found</div>;
  }

  if (!company) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-red-600">Company settings are missing. Please configure them first.</p>
        <Link href="/settings">
          <Button>Go to Settings</Button>
        </Link>
      </div>
    );
  }
  
  // Map API Settings to UI CompanySettings
  const mappedCompany = {
    name: company.company_name,
    address: company.company_address,
    email: company.company_email,
    phone: company.company_phone,
    logoUrl: company.company_logo,
    website: '', // Not in API yet
  };
  
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8 print:p-0 print:bg-white">
      {/* Toolbar - Hidden on Print */}
      <div className="max-w-[210mm] mx-auto mb-6 flex justify-between items-center print:hidden">
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>
        
        <div className="flex gap-2">
          <Link href={`/invoices/${id}/edit`}>
            <Button variant="outline">
              <Edit className="w-4 h-4 mr-2" /> Edit
            </Button>
          </Link>
          <Button onClick={handlePrint}>
            <Printer className="w-4 h-4 mr-2" /> Print PDF
          </Button>
        </div>
      </div>

      {/* A4 Preview Container */}
      <div className="max-w-[210mm] mx-auto shadow-xl print:shadow-none print:w-full print:max-w-none">
        <InvoiceTemplate invoice={invoice} company={mappedCompany} customer={customer} />
      </div>
    </div>
  );
}
