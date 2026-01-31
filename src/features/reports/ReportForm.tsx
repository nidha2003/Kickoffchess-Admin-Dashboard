'use client';

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useCustomers } from '@/hooks/api/useCustomers';
import { useCreateReport, useUpdateReport } from '@/hooks/api/useReports';
import { Button, Input, Label } from '@/components/ui';
import { Save, Loader2 } from 'lucide-react';
import { ProgressReport } from '@/types/api';
import { format } from 'date-fns';

const reportSchema = z.object({
  customer_id: z.string().min(1, 'Student is required'),
  report_date: z.string().min(1, 'Date is required'),
  lichess_rating: z.number().min(0, 'Min 0'),
  games_played: z.number().min(0, 'Min 0'),
  progress_notes: z.string().optional(),
  improvements: z.string().optional(),
  recommendations: z.string().optional(),
});

type ReportFormValues = z.infer<typeof reportSchema>;

interface ReportFormProps {
  initialData?: ProgressReport;
  isEditing?: boolean;
}

export default function ReportForm({ initialData, isEditing = false }: ReportFormProps) {
  const router = useRouter();
  const { data: customersData } = useCustomers();
  const customers = customersData?.data || [];
  
  const createReportMutation = useCreateReport();
  const updateReportMutation = useUpdateReport();

  const isMutating = createReportMutation.isPending || updateReportMutation.isPending;
  
  const { register, handleSubmit, formState: { errors } } = useForm<ReportFormValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: initialData ? {
      customer_id: initialData.customer_id,
      report_date: initialData.report_date ? format(new Date(initialData.report_date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'),
      lichess_rating: initialData.lichess_rating || 1500,
      games_played: initialData.games_played || 0,
      progress_notes: initialData.progress_notes || '',
      improvements: initialData.improvements || '',
      recommendations: initialData.recommendations || '',
    } : {
      customer_id: '',
      report_date: format(new Date(), 'yyyy-MM-dd'),
      lichess_rating: 1500,
      games_played: 0,
      progress_notes: '',
      improvements: '',
      recommendations: '',
    },
  });

  const onSubmit = (data: ReportFormValues) => {
    if (isEditing && initialData) {
      updateReportMutation.mutate({
          id: initialData.id,
          data: data
      }, {
          onSuccess: () => router.push('/reports')
      });
    } else {
      createReportMutation.mutate(data, {
          onSuccess: () => router.push('/reports')
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-xl border border-gray-200">
        <div className="space-y-4">
          <div className="space-y-2">
             <Label htmlFor="customer_id">Student *</Label>
             <select 
               id="customer_id" 
               {...register('customer_id')}
               className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
             >
               <option value="">Select Student</option>
               {customers.map(c => (
                 <option key={c.id} value={c.id}>{c.name}</option>
               ))}
             </select>
             {errors.customer_id && <p className="text-sm text-red-500">{errors.customer_id.message}</p>}
          </div>
          
           <div className="space-y-2">
             <Label htmlFor="report_date">Report Date *</Label>
             <Input id="report_date" type="date" {...register('report_date')} />
             {errors.report_date && <p className="text-sm text-red-500">{errors.report_date.message}</p>}
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
             <Label htmlFor="lichess_rating">Lichess Rating</Label>
             <Input id="lichess_rating" type="number" {...register('lichess_rating', { valueAsNumber: true })} />
             {errors.lichess_rating && <p className="text-sm text-red-500">{errors.lichess_rating.message}</p>}
          </div>

          <div className="space-y-2">
             <Label htmlFor="games_played">Games Played</Label>
             <Input id="games_played" type="number" {...register('games_played', { valueAsNumber: true })} />
             {errors.games_played && <p className="text-sm text-red-500">{errors.games_played.message}</p>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 bg-white p-6 rounded-xl border border-gray-200">
         <div className="space-y-2">
             <Label htmlFor="progress_notes">Progress Notes</Label>
             <textarea 
               id="progress_notes"
               {...register('progress_notes')}
               className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 h-24"
               placeholder="General progress, strengths, observations..."
             />
         </div>
         <div className="space-y-2">
             <Label htmlFor="improvements">Improvements (Weaknesses)</Label>
             <textarea 
               id="improvements"
               {...register('improvements')}
               className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 h-24"
               placeholder="Areas needing improvement..."
             />
         </div>
         <div className="space-y-2">
             <Label htmlFor="recommendations">Recommendations</Label>
             <textarea 
               id="recommendations"
               {...register('recommendations')}
               className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 h-24"
               placeholder="Action plan, homework, specific openings to study..."
             />
         </div>
      </div>

      <div className="flex justify-end">
         <Button type="submit" size="lg" disabled={isMutating}>
            {isMutating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Save Report
         </Button>
      </div>
    </form>
  );
}
