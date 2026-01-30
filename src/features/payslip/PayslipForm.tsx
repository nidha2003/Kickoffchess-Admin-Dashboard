'use client';

import React, { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/store';
import { Button, Input, Label, Card, CardContent } from '@/components/ui';
import { Trash2, Plus, Save } from 'lucide-react';
import { Payslip } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';

const payslipSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  wagePeriod: z.string().min(1, 'Wage Period is required'),
  dateOfIssue: z.string().min(1, 'Date of Issue is required'),
  workedDays: z.number().min(0, 'Min 0'),
  earnings: z.array(z.object({
    id: z.string(),
    name: z.string().min(1, 'Required'),
    amount: z.number().min(0),
  })),
  deductions: z.array(z.object({
    id: z.string(),
    name: z.string().min(1, 'Required'),
    amount: z.number().min(0),
  })),
});

type PayslipFormValues = z.infer<typeof payslipSchema>;

interface PayslipFormProps {
  initialData?: Payslip;
  isEditing?: boolean;
}

export default function PayslipForm({ initialData, isEditing = false }: PayslipFormProps) {
  const router = useRouter();
  const { employees, addPayslip, updatePayslip } = useAppStore();
  
  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm<PayslipFormValues>({
    resolver: zodResolver(payslipSchema),
    defaultValues: initialData || {
      employeeId: '',
      wagePeriod: format(new Date(), 'MMMM yyyy'),
      dateOfIssue: format(new Date(), 'yyyy-MM-dd'),
      workedDays: 30,
      earnings: [
        { id: uuidv4(), name: 'Basic Salary', amount: 0 },
        { id: uuidv4(), name: 'HRA', amount: 0 },
      ],
      deductions: [
        { id: uuidv4(), name: 'PF', amount: 0 },
        { id: uuidv4(), name: 'Professional Tax', amount: 0 },
      ],
    },
  });

  const { fields: earningFields, append: appendEarning, remove: removeEarning } = useFieldArray({
    control,
    name: 'earnings',
  });

  const { fields: deductionFields, append: appendDeduction, remove: removeDeduction } = useFieldArray({
    control,
    name: 'deductions',
  });

  const watchEarnings = watch('earnings');
  const watchDeductions = watch('deductions');
  
  const grossEarnings = watchEarnings.reduce((sum, item) => sum + (item.amount || 0), 0);
  const totalDeductions = watchDeductions.reduce((sum, item) => sum + (item.amount || 0), 0);
  const netPay = grossEarnings - totalDeductions;

  const onSubmit = (data: PayslipFormValues) => {
    const selectedEmployee = employees.find(e => e.id === data.employeeId);
    
    const payslipData: Payslip = {
      id: initialData?.id || uuidv4(),
      employeeId: data.employeeId,
      employeeName: selectedEmployee?.name || 'Unknown',
      designation: selectedEmployee?.designation || '',
      wagePeriod: data.wagePeriod,
      dateOfIssue: data.dateOfIssue,
      workedDays: data.workedDays,
      earnings: data.earnings.map(e => ({...e, id: e.id || uuidv4()})),
      deductions: data.deductions.map(d => ({...d, id: d.id || uuidv4()})),
      grossEarnings,
      totalDeductions,
      netPay,
    };

    if (isEditing) {
      updatePayslip(payslipData);
    } else {
      addPayslip(payslipData);
    }
    
    router.push('/payslips');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-xl border border-gray-200">
        <div className="space-y-4">
          <div className="space-y-2">
             <Label htmlFor="employeeId">Employee *</Label>
             <select 
               id="employeeId" 
               {...register('employeeId')}
               className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
             >
               <option value="">Select Employee</option>
               {employees.map(e => (
                 <option key={e.id} value={e.id}>{e.name} - {e.designation}</option>
               ))}
             </select>
             {errors.employeeId && <p className="text-sm text-red-500">{errors.employeeId.message}</p>}
          </div>
          
          <div className="space-y-2">
             <Label htmlFor="wagePeriod">Wage Period *</Label>
             <Input id="wagePeriod" {...register('wagePeriod')} placeholder="e.g. January 2026" />
             {errors.wagePeriod && <p className="text-sm text-red-500">{errors.wagePeriod.message}</p>}
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
             <Label htmlFor="dateOfIssue">Date of Issue *</Label>
             <Input id="dateOfIssue" type="date" {...register('dateOfIssue')} />
             {errors.dateOfIssue && <p className="text-sm text-red-500">{errors.dateOfIssue.message}</p>}
          </div>

          <div className="space-y-2">
             <Label htmlFor="workedDays">Worked Days</Label>
             <Input id="workedDays" type="number" {...register('workedDays', { valueAsNumber: true })} />
             {errors.workedDays && <p className="text-sm text-red-500">{errors.workedDays.message}</p>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Earnings */}
        <Card>
          <CardContent className="p-4 space-y-4">
            <h3 className="font-semibold text-gray-900 border-b pb-2">Earnings</h3>
            {earningFields.map((field, index) => (
              <div key={field.id} className="flex gap-2 items-center">
                 <Input {...register(`earnings.${index}.name`)} placeholder="Name" className="flex-1" />
                 <Input 
                   type="number" 
                   {...register(`earnings.${index}.amount`, { valueAsNumber: true })} 
                   placeholder="Amount" 
                   className="w-32" 
                 />
                 <button type="button" onClick={() => removeEarning(index)} className="text-gray-400 hover:text-red-500">
                    <Trash2 size={16} />
                 </button>
              </div>
            ))}
            <Button type="button" variant="ghost" size="sm" onClick={() => appendEarning({ id: uuidv4(), name: '', amount: 0 })}>
               <Plus className="w-4 h-4 mr-2" /> Add Earning
            </Button>
            <div className="flex justify-between font-bold pt-2 border-t">
               <span>Gross Earnings</span>
               <span>{grossEarnings.toFixed(2)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Deductions */}
        <Card>
          <CardContent className="p-4 space-y-4">
            <h3 className="font-semibold text-gray-900 border-b pb-2">Deductions</h3>
            {deductionFields.map((field, index) => (
              <div key={field.id} className="flex gap-2 items-center">
                 <Input {...register(`deductions.${index}.name`)} placeholder="Name" className="flex-1" />
                 <Input 
                   type="number" 
                   {...register(`deductions.${index}.amount`, { valueAsNumber: true })} 
                   placeholder="Amount" 
                   className="w-32" 
                 />
                 <button type="button" onClick={() => removeDeduction(index)} className="text-gray-400 hover:text-red-500">
                    <Trash2 size={16} />
                 </button>
              </div>
            ))}
            <Button type="button" variant="ghost" size="sm" onClick={() => appendDeduction({ id: uuidv4(), name: '', amount: 0 })}>
               <Plus className="w-4 h-4 mr-2" /> Add Deduction
            </Button>
            <div className="flex justify-between font-bold pt-2 border-t text-red-600">
               <span>Total Deductions</span>
               <span>{totalDeductions.toFixed(2)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="w-full md:w-80 ml-auto space-y-4 bg-white p-6 rounded-xl border border-gray-200">
         <div className="flex justify-between text-xl font-bold">
            <span>Net Pay</span>
            <span>{netPay.toFixed(2)}</span>
         </div>
         
         <div className="pt-4 border-t border-gray-100">
            <Button type="submit" className="w-full" size="lg">
               <Save className="w-4 h-4 mr-2" /> Save Payslip
            </Button>
         </div>
      </div>
    </form>
  );
}
