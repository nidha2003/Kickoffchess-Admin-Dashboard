'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { usePayslip } from '@/hooks/api/usePayslips';
import PayslipForm from '@/features/payslip/PayslipForm';
import { Loader2 } from 'lucide-react';

export default function EditPayslipPage() {
  const params = useParams();
  const id = params.id as string;
  const { data: payslip, isLoading } = usePayslip(id);
  
  if (isLoading) {
    return <div className="h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  if (!payslip) {
    return <div>Payslip not found</div>;
  }

  return (
    <div className="max-w-4xl mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Edit Payslip</h1>
      <PayslipForm initialData={payslip} isEditing />
    </div>
  );
}
