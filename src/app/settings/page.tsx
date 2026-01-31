'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSettings, useUpdateSettings } from '@/hooks/api/useSettings';
import { Button, Input, Label, Card, CardHeader, CardTitle, CardContent } from '@/components/ui';
import { Save, Loader2 } from 'lucide-react';

const settingsSchema = z.object({
  company_name: z.string().min(1, 'Company Name is required'),
  company_address: z.string().min(1, 'Address is required'),
  company_email: z.string().optional(),
  company_phone: z.string().optional(),
  company_logo: z.string().optional(),
  tax_rate: z.number().min(0).default(0),
  currency: z.string().default('USD'),
  invoice_prefix: z.string().default('INV'),
  payment_terms: z.string().default('Net 30'),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function SettingsPage() {
  const { data: settings, isLoading } = useSettings();
  const updateSettingsMutation = useUpdateSettings();
  
  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      company_name: '',
      company_address: '',
      company_email: '',
      company_phone: '',
      company_logo: '',
      tax_rate: 0,
      currency: 'USD',
      invoice_prefix: 'INV',
      payment_terms: 'Net 30',
    },
  });

  useEffect(() => {
    if (settings) {
      reset({
        company_name: settings.company_name,
        company_address: settings.company_address,
        company_email: settings.company_email,
        company_phone: settings.company_phone,
        company_logo: settings.company_logo,
        tax_rate: settings.tax_rate,
        currency: settings.currency,
        invoice_prefix: settings.invoice_prefix,
        payment_terms: settings.payment_terms,
      });
    }
  }, [settings, reset]);

  const onSubmit = (data: SettingsFormValues) => {
    updateSettingsMutation.mutate(data, {
      onSuccess: () => {
        alert('Settings saved successfully!');
      },
      onError: (error) => {
        alert('Failed to save settings');
        console.error(error);
      }
    });
  };

  if (isLoading) {
      return <div className="flex justify-center items-center h-96"><Loader2 className="animate-spin w-8 h-8" /></div>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Company Settings</h1>
      </div>

      <form onSubmit={handleSubmit((data) => onSubmit(data as SettingsFormValues))}>
        <Card>
          <CardHeader>
            <CardTitle>Organization Details</CardTitle>
            <p className="text-sm text-gray-500 mt-1">
              These details will appear on your Invoices and Payslips.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="company_name">Company Name *</Label>
              <Input id="company_name" {...register('company_name')} placeholder="Acme Corp" />
              {errors.company_name && <p className="text-sm text-red-500">{errors.company_name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="company_address">Address *</Label>
              <Input id="company_address" {...register('company_address')} placeholder="123 Business St, City, Country" />
              {errors.company_address && <p className="text-sm text-red-500">{errors.company_address.message}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="company_email">Email</Label>
                <Input id="company_email" type="email" {...register('company_email')} placeholder="info@acme.com" />
                {errors.company_email && <p className="text-sm text-red-500">{errors.company_email.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="company_phone">Phone</Label>
                <Input id="company_phone" {...register('company_phone')} placeholder="+1 234 567 890" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <Input id="currency" {...register('currency')} placeholder="USD" />
              </div>
               <div className="space-y-2">
                <Label htmlFor="tax_rate">Tax Rate (%)</Label>
                <Input id="tax_rate" type="number" step="0.01" {...register('tax_rate', { valueAsNumber: true })} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="space-y-2">
                <Label htmlFor="invoice_prefix">Invoice Prefix</Label>
                <Input id="invoice_prefix" {...register('invoice_prefix')} placeholder="INV" />
              </div>
               <div className="space-y-2">
                <Label htmlFor="payment_terms">Payment Terms</Label>
                <Input id="payment_terms" {...register('payment_terms')} placeholder="Net 30" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="company_logo">Logo URL</Label>
              <Input id="company_logo" {...register('company_logo')} placeholder="https://..." />
              <p className="text-xs text-gray-500">Paste an image URL or leave blank.</p>
            </div>

            <div className="pt-4 flex justify-end">
               <Button type="submit" className="w-full md:w-auto" disabled={updateSettingsMutation.isPending}>
                 {updateSettingsMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                 Save Settings
               </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
