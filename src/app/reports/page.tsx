'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useReports, useDeleteReport } from '@/hooks/api/useReports';
import { useCustomers } from '@/hooks/api/useCustomers';
import { Button, Card, CardContent, SearchBar, Pagination, AlertDialog } from '@/components/ui';
import { Plus, Eye, Edit2, Trash2, FileText, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/components/ui/Toast';

import LichessReportGenerator from '@/features/reports/LichessReportGenerator';

export default function ReportsPage() {
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [search, setSearch] = useState('');
  const { showToast } = useToast();

  const { data: reportsData, isLoading: isReportsLoading, refetch } = useReports({ page, limit, search });
  const { data: customersData, isLoading: isCustomersLoading } = useCustomers();
  const deleteReportMutation = useDeleteReport();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const reports = reportsData?.data || [];
  const total = reportsData?.total || 0;
  const totalPages = reportsData?.total_pages || 1;
  const customers = customersData?.data || [];

  const getCustomerName = (id: string) => {
    return customers.find(c => c.id === id)?.name || 'Unknown Student';
  };

  const onDelete = (id: string) => {
    setDeleteId(id);
  };

  const confirmDelete = () => {
    if (deleteId) {
      deleteReportMutation.mutate(deleteId, {
        onSuccess: async () => {
          await refetch();
          showToast('Report deleted successfully', 'success');
          setDeleteId(null);
        },
        onError: (error: Error) => {
          showToast(error.message || 'Failed to delete report', 'error');
          setDeleteId(null);
        }
      });
    }
  };

  if (isReportsLoading || isCustomersLoading) {
      return <div className="h-48 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <LichessReportGenerator />
      
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Past Reports</h1>
          <p className="text-sm text-gray-500">Track and assess student progress</p>
        </div>
        <Link href="/reports/create">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Create Manual Report
          </Button>
        </Link>
      </div>

       <div className="flex gap-4 items-center">
            <div className="flex-1">
                <SearchBar 
                value={search} 
                onChange={(val) => { setSearch(val); setPage(1); }} 
                placeholder="Search reports (student name)..." 
                />
            </div>
        </div>

      <div className="grid gap-4">
        {reports.length === 0 ? (
           <div className="py-12 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="text-lg font-medium">No reports generated</p>
            <p className="text-sm">Create a progress report for a student.</p>
          </div>
        ) : (
          <>
            {reports.map((report) => (
              <Card key={report.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="bg-purple-100 p-3 rounded-lg text-purple-600 hidden md:block">
                      <FileText size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">Progress Report</h3>
                      <p className="text-sm text-gray-500">
                        {getCustomerName(report.customer_id)} • {format(new Date(report.report_date), 'MMM dd, yyyy')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 border-t md:border-t-0 md:border-l border-gray-100 pt-3 md:pt-0 md:pl-4 w-full md:w-auto justify-end">
                    <Link href={`/reports/${report.id}`}>
                      <Button variant="ghost" size="sm" className="text-gray-500 hover:text-black">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Link href={`/reports/${report.id}/edit`}>
                      <Button variant="ghost" size="sm" className="text-gray-500 hover:text-black">
                        <Edit2 className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Button variant="ghost" size="sm" className="text-gray-500 hover:text-red-600" onClick={() => onDelete(report.id)} disabled={deleteReportMutation.isPending}>
                      {deleteReportMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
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
        title="Delete Report"
        description="Are you sure you want to delete this report? This action cannot be undone."
        isLoading={deleteReportMutation.isPending}
      />
    </div>
  );
}
