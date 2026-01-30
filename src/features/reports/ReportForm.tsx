'use client';

import React, { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/store';
import { Button, Input, Label, Card, CardContent } from '@/components/ui';
import { Trash2, Plus, Save } from 'lucide-react';
import { ProgressReport } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';

const reportSchema = z.object({
  customerId: z.string().min(1, 'Student is required'),
  reportDate: z.string().min(1, 'Date is required'),
  title: z.string().min(1, 'Title is required'),
  strengths: z.array(z.object({ value: z.string() })),
  weaknesses: z.array(z.object({ value: z.string() })),
  tacticsScore: z.number().min(0).max(10),
  strategyScore: z.number().min(0).max(10),
  endgameScore: z.number().min(0).max(10),
  openingRepertoire: z.string(),
  instructorComments: z.string(),
});

type ReportFormValues = z.infer<typeof reportSchema>;

interface ReportFormProps {
  initialData?: ProgressReport;
  isEditing?: boolean;
}

export default function ReportForm({ initialData, isEditing = false }: ReportFormProps) {
  const router = useRouter();
  const { customers, addProgressReport, updateProgressReport } = useAppStore();
  
  const { register, control, handleSubmit, formState: { errors } } = useForm<ReportFormValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: initialData ? {
      ...initialData,
      strengths: initialData.strengths.map(s => ({ value: s })),
      weaknesses: initialData.weaknesses.map(w => ({ value: w })),
    } : {
      customerId: '',
      reportDate: format(new Date(), 'yyyy-MM-dd'),
      title: 'Monthly Progress Assessment',
      strengths: [{ value: '' }, { value: '' }],
      weaknesses: [{ value: '' }],
      tacticsScore: 5,
      strategyScore: 5,
      endgameScore: 5,
      openingRepertoire: '',
      instructorComments: '',
    },
  });

  const { fields: strengthFields, append: appendStrength, remove: removeStrength } = useFieldArray({
    control,
    name: 'strengths',
  });

  const { fields: weaknessFields, append: appendWeakness, remove: removeWeakness } = useFieldArray({
    control,
    name: 'weaknesses',
  });

  const onSubmit = (data: ReportFormValues) => {
    const selectedCustomer = customers.find(c => c.id === data.customerId);
    
    const reportData: ProgressReport = {
      id: initialData?.id || uuidv4(),
      customerId: data.customerId,
      customerName: selectedCustomer?.name || 'Unknown',
      reportDate: data.reportDate,
      title: data.title,
      strengths: data.strengths.map(s => s.value).filter(Boolean),
      weaknesses: data.weaknesses.map(w => w.value).filter(Boolean),
      tacticsScore: data.tacticsScore,
      strategyScore: data.strategyScore,
      endgameScore: data.endgameScore,
      openingRepertoire: data.openingRepertoire,
      instructorComments: data.instructorComments,
    };

    if (isEditing) {
      updateProgressReport(reportData);
    } else {
      addProgressReport(reportData);
    }
    
    router.push('/reports');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-xl border border-gray-200">
        <div className="space-y-4">
          <div className="space-y-2">
             <Label htmlFor="customerId">Student *</Label>
             <select 
               id="customerId" 
               {...register('customerId')}
               className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
             >
               <option value="">Select Student</option>
               {customers.map(c => (
                 <option key={c.id} value={c.id}>{c.name}</option>
               ))}
             </select>
             {errors.customerId && <p className="text-sm text-red-500">{errors.customerId.message}</p>}
          </div>
          
          <div className="space-y-2">
             <Label htmlFor="title">Report Title *</Label>
             <Input id="title" {...register('title')} placeholder="e.g. Monthly Assessment" />
             {errors.title && <p className="text-sm text-red-500">{errors.title.message}</p>}
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
             <Label htmlFor="reportDate">Report Date *</Label>
             <Input id="reportDate" type="date" {...register('reportDate')} />
             {errors.reportDate && <p className="text-sm text-red-500">{errors.reportDate.message}</p>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-4 space-y-4">
            <h3 className="font-semibold text-gray-900 border-b pb-2">Scores (0-10)</h3>
            <div className="space-y-2">
              <Label>Tactics</Label>
              <Input type="number" step="0.5" {...register('tacticsScore', { valueAsNumber: true })} />
              {errors.tacticsScore && <p className="text-xs text-red-500">{errors.tacticsScore.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Strategy</Label>
              <Input type="number" step="0.5" {...register('strategyScore', { valueAsNumber: true })} />
              {errors.strategyScore && <p className="text-xs text-red-500">{errors.strategyScore.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Endgame</Label>
              <Input type="number" step="0.5" {...register('endgameScore', { valueAsNumber: true })} />
              {errors.endgameScore && <p className="text-xs text-red-500">{errors.endgameScore.message}</p>}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardContent className="p-4 space-y-4">
            <h3 className="font-semibold text-gray-900 border-b pb-2">Analysis</h3>
            <div className="space-y-2">
               <Label>Strengths</Label>
               {strengthFields.map((field, index) => (
                 <div key={field.id} className="flex gap-2">
                   <Input {...register(`strengths.${index}.value`)} placeholder="e.g. Sharp tactical vision" />
                   <button type="button" onClick={() => removeStrength(index)} className="text-gray-400 hover:text-red-500">
                     <Trash2 size={16} />
                   </button>
                 </div>
               ))}
               <Button type="button" variant="ghost" size="sm" onClick={() => appendStrength({ value: '' })}>
                 <Plus className="w-4 h-4 mr-2" /> Add Strength
               </Button>
            </div>
            
             <div className="space-y-2 mt-4">
               <Label>Areas for Improvement</Label>
               {weaknessFields.map((field, index) => (
                 <div key={field.id} className="flex gap-2">
                   <Input {...register(`weaknesses.${index}.value`)} placeholder="e.g. Pawn structures" />
                   <button type="button" onClick={() => removeWeakness(index)} className="text-gray-400 hover:text-red-500">
                     <Trash2 size={16} />
                   </button>
                 </div>
               ))}
               <Button type="button" variant="ghost" size="sm" onClick={() => appendWeakness({ value: '' })}>
                 <Plus className="w-4 h-4 mr-2" /> Add Area
               </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 bg-white p-6 rounded-xl border border-gray-200">
         <div className="space-y-2">
             <Label htmlFor="openingRepertoire">Opening Repertoire Notes</Label>
             <textarea 
               id="openingRepertoire"
               {...register('openingRepertoire')}
               className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 h-24"
               placeholder="Current openings being studied..."
             />
         </div>
         <div className="space-y-2">
             <Label htmlFor="instructorComments">Instructor Comments</Label>
             <textarea 
               id="instructorComments"
               {...register('instructorComments')}
               className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 h-32"
               placeholder="Overall progress and recommendations..."
             />
         </div>
      </div>

      <div className="flex justify-end">
         <Button type="submit" size="lg">
            <Save className="w-4 h-4 mr-2" /> Save Report
         </Button>
      </div>
    </form>
  );
}
