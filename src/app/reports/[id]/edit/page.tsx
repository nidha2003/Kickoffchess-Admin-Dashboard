'use client';

import { useParams } from 'next/navigation';
import ReportForm from '@/features/reports/ReportForm';
import { useReport } from '@/hooks/api/useReports';

export default function EditReportPage() {
  const { id } = useParams();
  const { data: report, isLoading } = useReport(id as string);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!report) {
    return <div>Report not found</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Edit Component</h1>
        <p className="text-sm text-gray-500">Modify existing assessment</p>
      </div>
      <ReportForm initialData={report} isEditing={true} />
    </div>
  );
}
