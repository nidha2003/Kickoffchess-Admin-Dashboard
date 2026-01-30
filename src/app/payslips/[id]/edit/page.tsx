'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useAppStore } from '@/store';
import PayslipForm from '@/features/payslip/PayslipForm';

export default function EditPayslipPage() {
  const params = useParams();
  const id = params.id as string;
  const { payslips } = useAppStore();
  
  const payslip = payslips.find(p => p.id === id);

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
