'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useEmployees } from '@/hooks/api/useEmployees';
import { useCreatePayslip, useUpdatePayslip } from '@/hooks/api/usePayslips';
import { Button, Input, Label } from '@/components/ui';
import { Save, Loader2 } from 'lucide-react';
import { Payslip } from '@/types/api';
import { format } from 'date-fns';

const payslipSchema = z.object({
  employee_id: z.string().min(1, 'Employee is required'),
  wage_period: z.string().min(1, 'Wage Period is required'),
  payment_date: z.string().min(1, 'Payment Date is required'),
  base_salary: z.number().min(0, 'Min 0'),
  incentives: z.number().min(0, 'Min 0'),
  reimbursements: z.number().min(0, 'Min 0'),
  total_wage: z.number().min(0, 'Min 0'),
  payment_method: z.string().min(1, 'Payment Method is required'),
  notes: z.string().optional(),
});

type PayslipFormValues = z.infer<typeof payslipSchema>;

interface PayslipFormProps {
  initialData?: Payslip;
  isEditing?: boolean;
}

export default function PayslipForm({ initialData, isEditing = false }: PayslipFormProps) {
  const router = useRouter();
  const { data: employeesData } = useEmployees();
  const employees = employeesData?.data || [];
  
  const createPayslipMutation = useCreatePayslip();
  const updatePayslipMutation = useUpdatePayslip();

  const isMutating = createPayslipMutation.isPending || updatePayslipMutation.isPending;
  
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<PayslipFormValues>({
    resolver: zodResolver(payslipSchema),
    defaultValues: initialData ? {
        employee_id: initialData.employee_id,
        wage_period: initialData.wage_period,
        payment_date: initialData.payment_date ? format(new Date(initialData.payment_date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'),
        base_salary: initialData.total_wage - (initialData.incentives || 0) - (initialData.reimbursements || 0),
        incentives: initialData.incentives || 0,
        reimbursements: initialData.reimbursements || 0,
        total_wage: initialData.total_wage || 0,
        payment_method: initialData.payment_method || 'Bank Transfer',
        notes: initialData.notes || '',
    } : {
      employee_id: '',
      wage_period: format(new Date(), 'MMMM yyyy'),
      payment_date: format(new Date(), 'yyyy-MM-dd'),
      base_salary: 0,
      incentives: 0,
      reimbursements: 0,
      total_wage: 0,
      payment_method: 'Bank Transfer',
      notes: '',
    },
  });

  const watchBaseSalary = watch('base_salary') || 0;
  const watchIncentives = watch('incentives') || 0;
  const watchReimbursements = watch('reimbursements') || 0;
  
  // Auto-calculate total wage
  useEffect(() => {
    const calculatedTotal = watchBaseSalary + watchIncentives + watchReimbursements;
    setValue('total_wage', Number(calculatedTotal.toFixed(2)));
  }, [watchBaseSalary, watchIncentives, watchReimbursements, setValue]);

  const onSubmit = (data: PayslipFormValues) => {
    // Send only the fields expected by API (without base_salary which is calculated)
    const payslipData = {
      employee_id: data.employee_id,
      wage_period: data.wage_period,
      payment_date: data.payment_date,
      incentives: data.incentives,
      reimbursements: data.reimbursements,
      total_wage: data.total_wage,
      payment_method: data.payment_method,
      notes: data.notes || '',
    };
    
    if (isEditing && initialData) {
      updatePayslipMutation.mutate({
        id: initialData.id,
        data: payslipData
      }, {
        onSuccess: () => router.push('/payslips')
      });
    } else {
      createPayslipMutation.mutate(payslipData, {
        onSuccess: () => router.push('/payslips')
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-xl border border-gray-200">
        <div className="space-y-4">
          <div className="space-y-2">
             <Label htmlFor="employee_id">Employee *</Label>
             <select 
               id="employee_id" 
               {...register('employee_id')}
               className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
             >
               <option value="">Select Employee</option>
               {employees.map(e => (
                 <option key={e.id} value={e.id}>{e.name} - {e.designation}</option>
               ))}
             </select>
             {errors.employee_id && <p className="text-sm text-red-500">{errors.employee_id.message}</p>}
          </div>
          
          <div className="space-y-2">
             <Label htmlFor="wage_period">Wage Period *</Label>
             <Input id="wage_period" {...register('wage_period')} placeholder="e.g. January 2026" />
             {errors.wage_period && <p className="text-sm text-red-500">{errors.wage_period.message}</p>}
          </div>

           <div className="space-y-2">
             <Label htmlFor="payment_method">Payment Method *</Label>
             <select 
               id="payment_method" 
               {...register('payment_method')}
               className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
             >
               <option value="Bank Transfer">Bank Transfer</option>
               <option value="Cash">Cash</option>
               <option value="Cheque">Cheque</option>
               <option value="UPI">UPI</option>
             </select>
             {errors.payment_method && <p className="text-sm text-red-500">{errors.payment_method.message}</p>}
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
             <Label htmlFor="payment_date">Payment Date *</Label>
             <Input id="payment_date" type="date" {...register('payment_date')} />
             {errors.payment_date && <p className="text-sm text-red-500">{errors.payment_date.message}</p>}
          </div>

          <div className="space-y-2">
             <Label htmlFor="base_salary">Base Salary</Label>
             <Input id="base_salary" type="number" step="0.01" {...register('base_salary', { valueAsNumber: true })} />
             {errors.base_salary && <p className="text-sm text-red-500">{errors.base_salary.message}</p>}
          </div>

          <div className="space-y-2">
             <Label htmlFor="incentives">Incentives / Bonus</Label>
             <Input id="incentives" type="number" step="0.01" {...register('incentives', { valueAsNumber: true })} placeholder="Additional bonuses" />
             {errors.incentives && <p className="text-sm text-red-500">{errors.incentives.message}</p>}
          </div>

          <div className="space-y-2">
             <Label htmlFor="reimbursements">Reimbursements</Label>
             <Input id="reimbursements" type="number" step="0.01" {...register('reimbursements', { valueAsNumber: true })} placeholder="Expense reimbursements" />
             {errors.reimbursements && <p className="text-sm text-red-500">{errors.reimbursements.message}</p>}
          </div>
        </div>
      </div>

      <div className="space-y-2">
           <Label htmlFor="notes">Notes</Label>
           <textarea 
              id="notes" 
              {...register('notes')}
              className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 h-24"
              placeholder="Any additional notes..."
           />
        </div>

      <div className="w-full md:w-80 ml-auto space-y-4 bg-white p-6 rounded-xl border border-gray-200">
         <div className="flex justify-between text-sm text-gray-500">
            <span>Base Salary</span>
            <span>{watchBaseSalary.toFixed(2)}</span>
         </div>
         <div className="flex justify-between text-sm text-gray-500">
            <span>Incentives</span>
            <span>+{watchIncentives.toFixed(2)}</span>
         </div>
         <div className="flex justify-between text-sm text-gray-500 border-b border-gray-100 pb-3">
            <span>Reimbursements</span>
            <span>+{watchReimbursements.toFixed(2)}</span>
         </div>
         <div className="flex justify-between text-xl font-bold">
            <span>Total Pay</span>
            <span>{watch('total_wage')?.toFixed(2) || '0.00'}</span>
         </div>
         
         <div className="pt-4 border-t border-gray-100">
            <Button type="submit" className="w-full" size="lg" disabled={isMutating}>
               {isMutating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
               Save Payslip
            </Button>
         </div>
      </div>
    </form>
  );
}

