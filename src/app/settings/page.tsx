'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppStore } from '@/store';
import { Button, Input, Label, Card, CardHeader, CardTitle, CardContent } from '@/components/ui';
import { Save } from 'lucide-react';
import { CompanySettings } from '@/types';

const companySchema = z.object({
  name: z.string().min(1, 'Company Name is required'),
  address: z.string().min(1, 'Address is required'),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  website: z.string().url().optional().or(z.literal('')),
  logoUrl: z.string().optional(),
  signatureUrl: z.string().optional(),
});

type CompanyFormValues = z.infer<typeof companySchema>;

export default function SettingsPage() {
  const { companySettings, setCompanySettings } = useAppStore();
  
  const { register, handleSubmit, formState: { errors }, reset } = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: '',
      address: '',
      email: '',
      phone: '',
      website: '',
      logoUrl: '',
      signatureUrl: '',
    },
  });

  useEffect(() => {
    if (companySettings) {
      reset(companySettings);
    }
  }, [companySettings, reset]);

  const onSubmit = (data: CompanyFormValues) => {
    setCompanySettings(data as CompanySettings);
    alert('Settings saved successfully!');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Company Settings</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>Organization Details</CardTitle>
            <p className="text-sm text-gray-500 mt-1">
              These details will appear on your Invoices and Payslips.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Company Name *</Label>
              <Input id="name" {...register('name')} placeholder="Acme Corp" />
              {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address *</Label>
              <Input id="address" {...register('address')} placeholder="123 Business St, City, Country" />
              {errors.address && <p className="text-sm text-red-500">{errors.address.message}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" {...register('email')} placeholder="info@acme.com" />
                {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" {...register('phone')} placeholder="+1 234 567 890" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="website">Website</Label>
              <Input id="website" {...register('website')} placeholder="https://acme.com" />
              {errors.website && <p className="text-sm text-red-500">{errors.website.message}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="logoUrl">Logo URL</Label>
                <Input id="logoUrl" {...register('logoUrl')} placeholder="https://..." />
                <p className="text-xs text-gray-500">Paste an image URL or leave blank.</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="signatureUrl">Signature URL</Label>
                <Input id="signatureUrl" {...register('signatureUrl')} placeholder="https://..." />
                <p className="text-xs text-gray-500">Paste an image URL for digital signature.</p>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
               <Button type="submit" className="w-full md:w-auto">
                 <Save className="w-4 h-4 mr-2" />
                 Save Settings
               </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
