'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePayslips, useDeletePayslip } from '@/hooks/api/usePayslips';
import { useEmployees } from '@/hooks/api/useEmployees';
import { Button, Card, CardContent, SearchBar, Pagination, AlertDialog } from '@/components/ui';
import { Plus, Eye, Edit2, Trash2, FileText, Briefcase, Loader2, Filter } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/components/ui/Toast';

export default function PayslipsPage() {
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [search, setSearch] = useState('');
  const [employeeId, setEmployeeId] = useState<string | undefined>();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const { showToast } = useToast();

  const { data: payslipsData, isLoading: isPayslipsLoading, refetch } = usePayslips({ page, limit, search, employee_id: employeeId || undefined });
  const { data: employeesData, isLoading: isEmployeesLoading } = useEmployees({ limit: 100 });
  const deletePayslipMutation = useDeletePayslip();
  
  const payslips = payslipsData?.data || [];
  const total = payslipsData?.total || 0;
  const totalPages = payslipsData?.total_pages || 1;
  const employees = employeesData?.data || [];
  
  const isLoading = isPayslipsLoading || isEmployeesLoading;

  const getEmployeeName = (id: string) => {
    return employees.find(e => e.id === id)?.name || 'Unknown Employee';
  };
  
  const getEmployeeDesignation = (id: string) => {
    return employees.find(e => e.id === id)?.designation || '';
  };

  const onDelete = (id: string) => {
    setDeleteId(id);
  };

  const confirmDelete = () => {
    if (deleteId) {
      deletePayslipMutation.mutate(deleteId, {
        onSuccess: async () => {
          await refetch();
          showToast('Payslip deleted successfully', 'success');
          setDeleteId(null);
        },
        onError: (error: Error) => {
          showToast(error.message || 'Failed to delete payslip', 'error');
          setDeleteId(null);
        }
      });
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

       <div className="flex flex-col md:flex-row gap-4 items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex-1 w-full">
                <SearchBar 
                value={search} 
                onChange={(val) => { setSearch(val); setPage(1); }} 
                placeholder="Search payslips..." 
                />
            </div>
            
            <div className="flex items-center gap-2 border-l pl-4 border-gray-200 md:w-64 w-full">
              <Filter className="w-4 h-4 text-gray-500" />
              <select 
                className="text-sm border-none bg-transparent focus:ring-0 text-gray-700 font-medium cursor-pointer w-full"
                value={employeeId || ''}
                onChange={(e) => { setEmployeeId(e.target.value || undefined); setPage(1); }}
              >
                  <option value="">All Employees</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
              </select>
           </div>
        </div>

      <div className="grid gap-4">
        {isLoading ? (
             <div className="py-12 text-center text-gray-400"><Loader2 className="animate-spin w-8 h-8 mx-auto" /></div>
        ) : payslips.length === 0 ? (
           <div className="py-12 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
            <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="text-lg font-medium">No payslips found</p>
            <p className="text-sm">Create a payslip for an employee.</p>
          </div>
        ) : (
          <>
            {payslips.map((payslip) => (
              <Card key={payslip.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="bg-green-100 p-3 rounded-lg text-green-600 hidden md:block">
                      <FileText size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">{getEmployeeName(payslip.employee_id)}</h3>
                      <p className="text-sm text-gray-500">
                        {payslip.wage_period} • {getEmployeeDesignation(payslip.employee_id)}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Paid on {format(new Date(payslip.payment_date), 'MMM dd, yyyy')}
                      </p>
                    </div>
                  </div>

                  <div className="text-right mr-4 w-32">
                     <p className="text-lg font-bold text-gray-900">
                        {payslip.total_wage.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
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
                    <Button variant="ghost" size="sm" className="text-gray-500 hover:text-red-600" onClick={() => onDelete(payslip.id)} disabled={deletePayslipMutation.isPending}>
                      {deletePayslipMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            <Pagination 
              page={page} 
              totalPages={totalPages} 
              total={total} 
              limit={limit} 
              onPageChange={setPage} 
            />
          </>
        )}
      </div>

      <AlertDialog 
        isOpen={!!deleteId} 
        onClose={() => setDeleteId(null)} 
        onConfirm={confirmDelete}
        title="Delete Payslip"
        description="Are you sure you want to delete this payslip? This action cannot be undone."
        isLoading={deletePayslipMutation.isPending}
      />
    </div>
  );
}

