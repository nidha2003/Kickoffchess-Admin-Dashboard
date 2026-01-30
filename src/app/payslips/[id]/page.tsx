'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAppStore } from '@/store';
import PayslipTemplate from '@/features/payslip/PayslipTemplate';
import { Button } from '@/components/ui';
import { Printer, ArrowLeft, Edit } from 'lucide-react';
import Link from 'next/link';

export default function ViewPayslipPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { payslips, companySettings } = useAppStore();
  
  const payslip = payslips.find(p => p.id === id);
  const company = companySettings;

  if (!payslip) {
    return <div className="p-8 text-center">Payslip not found</div>;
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
          <Link href={`/payslips/${id}/edit`}>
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
        <PayslipTemplate payslip={payslip} company={company} />
      </div>
    </div>
  );
}
