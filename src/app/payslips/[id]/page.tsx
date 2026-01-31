'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { usePayslip } from '@/hooks/api/usePayslips';
import { useEmployee } from '@/hooks/api/useEmployees';
import { useSettings } from '@/hooks/api/useSettings';
import PayslipTemplate from '@/features/payslip/PayslipTemplate';
import { Button } from '@/components/ui';
import { Printer, ArrowLeft, Edit, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function ViewPayslipPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  
  const { data: payslipData, isLoading: isPayslipLoading } = usePayslip(id);
  const payslip = payslipData;

  const { data: employeeData, isLoading: isEmployeeLoading } = useEmployee(payslip?.employee_id || '');
  const employee = employeeData;

  const { data: settingsData, isLoading: isSettingsLoading } = useSettings();
  const company = settingsData;

  const isLoading = isPayslipLoading || (payslip && isEmployeeLoading) || isSettingsLoading;

  if (isLoading) {
    return <div className="h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  if (!payslip) {
    return <div className="p-8 text-center">Payslip not found</div>;
  }

  // Fallback for settings if loading fails or empty
  // Actually, useSettings returns SettingsType directly, or we might need to handle empty
  // Assuming basic defaults if company is undefined
  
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
        {employee && company && <PayslipTemplate payslip={payslip} employee={employee} company={company} />}
        {(!employee || !company) && <div className="p-10 text-center text-red-500">Error loading data (Employee or Company Settings missing)</div>}
      </div>
    </div>
  );
}
