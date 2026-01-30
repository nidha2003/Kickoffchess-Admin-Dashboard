'use client';

import React, { useEffect, useState } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/store';
import { Button, Input, Label, Card, CardContent } from '@/components/ui';
import { Trash2, Plus, Save } from 'lucide-react';
import { Invoice } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';

const invoiceSchema = z.object({
  invoiceNumber: z.string().min(1, 'Invoice Number is required'),
  date: z.string().min(1, 'Date is required'),
  customerId: z.string().min(1, 'Customer is required'),
  status: z.enum(['Draft', 'Paid', 'Unpaid']),
  discount: z.number().min(0, 'Min 0').optional(),
  items: z.array(z.object({
    id: z.string(),
    description: z.string().min(1, 'Description required'),
    quantity: z.number().min(0.01, 'Min 0.01'),
    rate: z.number().min(0, 'Min 0'),
    amount: z.number(),
  })).min(1, 'At least one item is required'),
  notes: z.string().optional(),
});

type InvoiceFormValues = z.infer<typeof invoiceSchema>;

interface InvoiceFormProps {
  initialData?: Invoice;
  isEditing?: boolean;
}

export default function InvoiceForm({ initialData, isEditing = false }: InvoiceFormProps) {
  const router = useRouter();
  const { customers, addInvoice, updateInvoice } = useAppStore();
  
  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: initialData || {
      invoiceNumber: `INV-${format(new Date(), 'yyyyMMdd')}-${Math.floor(Math.random() * 1000)}`,
      date: format(new Date(), 'yyyy-MM-dd'),
      customerId: '',
      status: 'Draft',
      discount: 0,
      items: [{ id: uuidv4(), description: '', quantity: 1, rate: 0, amount: 0 }],
      notes: '',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const watchItems = watch('items');
  const watchDiscount = watch('discount') || 0;

  // Recalculate item amounts and total
  useEffect(() => {
    watchItems.forEach((item, index) => {
      const amount = Number((item.quantity * item.rate).toFixed(2));
      if (amount !== item.amount) {
        setValue(`items.${index}.amount`, amount);
      }
    });
  }, [JSON.stringify(watchItems), setValue]);

  const subTotal = watchItems.reduce((sum, item) => sum + (item.amount || 0), 0);
  const total = Math.max(0, subTotal - watchDiscount);

  const onSubmit = (data: InvoiceFormValues) => {
    const selectedCustomer = customers.find(c => c.id === data.customerId);
    
    // Create the invoice object
    const invoiceData: Invoice = {
      id: initialData?.id || uuidv4(),
      invoiceNumber: data.invoiceNumber,
      date: data.date,
      customerId: data.customerId,
      customerName: selectedCustomer?.name || 'Unknown',
      customerAddress: selectedCustomer?.address || '',
      items: data.items.map(item => ({...item, id: item.id || uuidv4()})),
      subTotal,
      discount: data.discount || 0,
      total,
      status: data.status,
      notes: data.notes,
    };

    if (isEditing) {
      updateInvoice(invoiceData);
    } else {
      addInvoice(invoiceData);
    }
    
    router.push('/invoices');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-xl border border-gray-200">
        <div className="space-y-4">
          <div className="space-y-2">
             <Label htmlFor="customerId">Customer *</Label>
             <select 
               id="customerId" 
               {...register('customerId')}
               className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
             >
               <option value="">Select Customer</option>
               {customers.map(c => (
                 <option key={c.id} value={c.id}>{c.name}</option>
               ))}
             </select>
             {errors.customerId && <p className="text-sm text-red-500">{errors.customerId.message}</p>}
          </div>
          
          <div className="space-y-2">
             <Label htmlFor="invoiceNumber">Invoice Number *</Label>
             <Input id="invoiceNumber" {...register('invoiceNumber')} />
             {errors.invoiceNumber && <p className="text-sm text-red-500">{errors.invoiceNumber.message}</p>}
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
             <Label htmlFor="date">Date *</Label>
             <Input id="date" type="date" {...register('date')} />
             {errors.date && <p className="text-sm text-red-500">{errors.date.message}</p>}
          </div>

          <div className="space-y-2">
             <Label htmlFor="status">Status</Label>
             <select 
               id="status" 
               {...register('status')}
               className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
             >
               <option value="Draft">Draft</option>
               <option value="Unpaid">Unpaid</option>
               <option value="Paid">Paid</option>
             </select>
          </div>
        </div>
      </div>

      <Card className="border-gray-200">
        <CardContent className="p-0">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 text-gray-700 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 font-medium w-32">Qty</th>
                <th className="px-4 py-3 font-medium w-32">Rate</th>
                <th className="px-4 py-3 font-medium w-32 text-right">Amount</th>
                <th className="px-4 py-3 font-medium w-32 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {fields.map((field, index) => (
                <tr key={field.id}>
                  <td className="p-2">
                     <Input 
                       {...register(`items.${index}.description`)} 
                       className="border-0 shadow-none focus:ring-0 px-2" 
                       placeholder="Item description" 
                     />
                     {errors.items?.[index]?.description && (
                       <p className="text-xs text-red-500 px-2">{errors.items[index]?.description?.message}</p>
                     )}
                  </td>
                  <td className="p-2">
                     <Input 
                       type="number" 
                       step="0.01" 
                       {...register(`items.${index}.quantity`, { valueAsNumber: true })} 
                       className="border-0 shadow-none focus:ring-0 px-2"
                     />
                  </td>
                  <td className="p-2">
                     <Input 
                       type="number" 
                       step="0.01" 
                       {...register(`items.${index}.rate`, { valueAsNumber: true })} 
                       className="border-0 shadow-none focus:ring-0 px-2"
                     />
                  </td>
                  <td className="p-2 text-right font-medium text-gray-900">
                    {(watchItems[index]?.amount || 0).toFixed(2)}
                  </td>
                  <td className="p-2 text-center">
                    <button type="button" onClick={() => remove(index)} className="text-gray-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-4 border-t border-gray-100 bg-gray-50/50">
             <Button type="button" variant="outline" size="sm" onClick={() => append({ id: uuidv4(), description: '', quantity: 1, rate: 0, amount: 0 })}>
                <Plus className="w-4 h-4 mr-2" /> Add Item
             </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col md:flex-row justify-between gap-6">
        <div className="flex-1 space-y-2">
           <Label htmlFor="notes">Notes</Label>
           <textarea 
              id="notes" 
              {...register('notes')}
              className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 h-24"
              placeholder="Payment terms, bank details, etc."
           />
        </div>
        <div className="w-full md:w-80 space-y-4 bg-white p-6 rounded-xl border border-gray-200 h-fit">
           <div className="flex justify-between text-sm">
              <span className="text-gray-500">Subtotal</span>
              <span className="font-medium">{subTotal.toFixed(2)}</span>
           </div>
           
           <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500">Discount</span>
              <div className="w-24">
                 <Input 
                    type="number" 
                    step="0.01" 
                    {...register('discount', { valueAsNumber: true })} 
                    className="text-right h-8"
                    placeholder="0.00"
                 />
              </div>
           </div>

           <div className="flex justify-between text-lg font-bold border-t border-gray-100 pt-3">
              <span>Total</span>
              <span>{total.toFixed(2)}</span>
           </div>
           
           <div className="pt-4 border-t border-gray-100">
              <Button type="submit" className="w-full" size="lg">
                 <Save className="w-4 h-4 mr-2" /> Save Invoice
              </Button>
           </div>
        </div>
      </div>
    </form>
  );
}
