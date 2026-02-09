'use client';

import React from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useCustomers } from '@/hooks/api/useCustomers';
import { useCreateInvoice, useUpdateInvoice } from '@/hooks/api/useInvoices';
import { Button, Input, Label, Card, CardContent } from '@/components/ui';
import { Trash2, Plus, Save, Loader2 } from 'lucide-react';
import { Invoice } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';

const invoiceSchema = z.object({
  invoice_number: z.string().min(1, 'Invoice Number is required'),
  date: z.string().min(1, 'Date is required'),
  customer_id: z.string().min(1, 'Customer is required'),
  status: z.enum(['draft', 'paid', 'unpaid']),
  currency: z.enum(['INR', 'USD', 'EUR', 'GBP']),
  discount: z.number().min(0, 'Min 0').optional(),
  items: z.array(z.object({
    id: z.string(),
    description: z.string().min(1, 'Description required'),
    quantity: z.number().min(0.01, 'Min 0.01'),
    rate: z.number().min(0, 'Min 0'),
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
  const { data: customersData } = useCustomers();
  const customers = customersData?.data || [];
  
  const createInvoiceMutation = useCreateInvoice();
  const updateInvoiceMutation = useUpdateInvoice();
  
  const isMutating = createInvoiceMutation.isPending || updateInvoiceMutation.isPending;
  
  const { register, control, handleSubmit, watch, formState: { errors } } = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: initialData ? {
      invoice_number: initialData.invoice_number,
      date: initialData.date,
      customer_id: initialData.customer_id,
      status: initialData.status,
      currency: (initialData.currency as any) || 'INR',
      discount: initialData.discount,
      items: initialData.items,
      notes: initialData.notes || '',
    } : {
      invoice_number: `INV-${format(new Date(), 'yyyyMMdd')}-${Math.floor(Math.random() * 1000)}`,
      date: format(new Date(), 'yyyy-MM-dd'),
      customer_id: '',
      status: 'draft',
      currency: 'INR',
      discount: 0,
      items: [{ id: uuidv4(), description: '', quantity: 1, rate: 0 }],
      notes: '',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const watchItems = watch('items');
  const watchDiscount = watch('discount') || 0;

  // Derived totals
  const subTotal = watchItems.reduce((sum, item) => sum + ((item.quantity || 0) * (item.rate || 0)), 0);
  const total = Math.max(0, subTotal - watchDiscount);

  const onSubmit = (data: InvoiceFormValues) => {
    // Backend expects: customer_id, date, items [{description, quantity, price}], tax_rate, notes
    // Backend auto-generates invoice_number and calculates totals
    const apiItems = data.items.map(item => ({
      description: item.description,
      quantity: item.quantity,
      price: item.rate, // Backend uses 'price', frontend form uses 'rate'
    }));

    // API payload matching backend CreateInvoiceRequest
    const createPayload = {
      customer_id: data.customer_id,
      date: data.date,
      items: apiItems,
      tax_rate: 0, // Can be made configurable in form later
      notes: data.notes || '',
      status: data.status,
      currency: data.currency,
      discount: data.discount || 0,
    };

    if (isEditing && initialData?.id) {
      // For update, we may need different payload structure
      // Backend currently returns 501 for update, but keeping structure
      updateInvoiceMutation.mutate({
        id: initialData.id,
        data: createPayload as unknown as Partial<Invoice>
      }, {
        onSuccess: () => router.push('/invoices')
      });
    } else {
      createInvoiceMutation.mutate(createPayload as unknown as Omit<Invoice, 'id'>, {
        onSuccess: () => router.push('/invoices')
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-xl border border-gray-200">
        <div className="space-y-4">
          <div className="space-y-2">
             <Label htmlFor="customer_id">Customer *</Label>
             <select 
               id="customer_id" 
               {...register('customer_id')}
               className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
             >
               <option value="">Select Customer</option>
               {customers.map(c => (
                 <option key={c.id} value={c.id}>{c.name}</option>
               ))}
             </select>
             {errors.customer_id && <p className="text-sm text-red-500">{errors.customer_id.message}</p>}
          </div>
          
          <div className="space-y-2">
             <Label htmlFor="invoice_number">Invoice Number *</Label>
             <Input id="invoice_number" {...register('invoice_number')} />
             {errors.invoice_number && <p className="text-sm text-red-500">{errors.invoice_number.message}</p>}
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
               <option value="draft">Draft</option>
               <option value="unpaid">Unpaid</option>
               <option value="paid">Paid</option>
             </select>
          </div>

          <div className="space-y-2">
             <Label htmlFor="currency">Currency</Label>
             <select 
               id="currency" 
               {...register('currency')}
               className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
             >
               <option value="INR">INR (₹)</option>
               <option value="USD">USD ($)</option>
               <option value="EUR">EUR (€)</option>
               <option value="GBP">GBP (£)</option>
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
                    {((watchItems[index]?.quantity || 0) * (watchItems[index]?.rate || 0)).toFixed(2)}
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
             <Button type="button" variant="outline" size="sm" onClick={() => append({ id: uuidv4(), description: '', quantity: 1, rate: 0 })}>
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
              <Button type="submit" className="w-full" size="lg" disabled={isMutating}>
                 {isMutating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />} 
                 Save Invoice
              </Button>
           </div>
        </div>
      </div>
    </form>
  );
}
