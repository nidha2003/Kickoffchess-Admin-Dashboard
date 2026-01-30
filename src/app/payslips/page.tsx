'use client';

import React from 'react';
import Link from 'next/link';
import { useAppStore } from '@/store';
import { Button, Card, CardContent } from '@/components/ui';
import { Plus, Eye, Edit2, Trash2, FileText, Briefcase } from 'lucide-react';
import { format } from 'date-fns';

export default function PayslipsPage() {
  const { payslips, deletePayslip } = useAppStore();

  const onDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this payslip?')) {
      deletePayslip(id);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payslips</h1>
          <p className="text-sm text-gray-500">Manage employee salary slips</p>
        </div>
        <Link href="/payslips/create">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Create Payslip
          </Button>
        </Link>
      </div>

      <div className="grid gap-4">
        {payslips.length === 0 ? (
           <div className="py-12 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
            <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="text-lg font-medium">No payslips generated</p>
            <p className="text-sm">Create a payslip for an employee.</p>
          </div>
        ) : (
          payslips.map((payslip) => (
            <Card key={payslip.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4 flex-1">
                  <div className="bg-green-100 p-3 rounded-lg text-green-600 hidden md:block">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{payslip.employeeName}</h3>
                    <p className="text-sm text-gray-500">
                      {payslip.wagePeriod} • {payslip.designation}
                    </p>
                  </div>
                </div>

                <div className="text-right mr-4 w-32">
                   <p className="text-lg font-bold text-gray-900">
                      {payslip.netPay.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                   </p>
                   <p className="text-xs text-gray-500">Net Pay</p>
                </div>

                <div className="flex items-center gap-2 border-t md:border-t-0 md:border-l border-gray-100 pt-3 md:pt-0 md:pl-4 w-full md:w-auto justify-end">
                  <Link href={`/payslips/${payslip.id}`}>
                    <Button variant="ghost" size="sm" className="text-gray-500 hover:text-black">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Link href={`/payslips/${payslip.id}/edit`}>
                    <Button variant="ghost" size="sm" className="text-gray-500 hover:text-black">
                      <Edit2 className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Button variant="ghost" size="sm" className="text-gray-500 hover:text-red-600" onClick={() => onDelete(payslip.id)}>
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
