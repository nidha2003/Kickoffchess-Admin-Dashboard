'use client';

import React from 'react';
import PayslipForm from '@/features/payslip/PayslipForm';

export default function CreatePayslipPage() {
  return (
    <div className="max-w-4xl mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Create New Payslip</h1>
      <PayslipForm />
    </div>
  );
}
