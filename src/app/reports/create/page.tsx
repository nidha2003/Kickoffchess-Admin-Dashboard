'use client';

import React from 'react';
import ReportForm from '@/features/reports/ReportForm';

export default function CreateReportPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Create Progress Report</h1>
        <p className="text-sm text-gray-500">New assessment for a student</p>
      </div>
      <ReportForm />
    </div>
  );
}
