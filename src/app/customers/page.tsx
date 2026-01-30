'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppStore } from '@/store';
import { Button, Input, Label, Card, CardHeader, CardTitle, CardContent } from '@/components/ui';
import { Plus, Trash2, Edit2, X, User } from 'lucide-react';
import { Customer } from '@/types';
import { v4 as uuidv4 } from 'uuid';

const customerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  address: z.string().min(1, 'Address is required'),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  lichessUsername: z.string().optional(),
  country: z.string().optional(),
  timezone: z.string().optional(),
  currency: z.string().optional(),
  serviceId: z.string().optional(),
});

type CustomerFormValues = z.infer<typeof customerSchema>;

export default function CustomersPage() {
  const { customers, services, addCustomer, updateCustomer, deleteCustomer } = useAppStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: '',
      address: '',
      email: '',
      phone: '',
      country: '',
      timezone: '',
      currency: '',
      serviceId: '',
    },
  });

  const onEdit = (customer: Customer) => {
    setEditingId(customer.id);
    setValue('name', customer.name);
    setValue('address', customer.address);
    setValue('email', customer.email || '');
    setValue('phone', customer.phone || '');
    setValue('country', customer.country || '');
    setValue('timezone', customer.timezone || '');
    setValue('currency', customer.currency || '');
    setValue('serviceId', customer.serviceId || '');
    setIsEditing(true);
  };

  const onDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this customer?')) {
      deleteCustomer(id);
    }
  };

  const onCancel = () => {
    setIsEditing(false);
    setEditingId(null);
    reset();
  };

  const onSubmit = (data: CustomerFormValues) => {
    if (editingId) {
      updateCustomer({
        id: editingId,
        ...data,
      });
    } else {
      addCustomer({
        id: uuidv4(),
        ...data,
      });
    }
    onCancel();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
          <p className="text-sm text-gray-700">Manage your client database</p>
        </div>
        {!isEditing && (
          <Button onClick={() => setIsEditing(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Customer
          </Button>
        )}
      </div>

      {isEditing && (
        <Card className="border-gray-200 shadow-md">
          <CardHeader className="justify-between flex flex-row items-center bg-gray-50/50">
            <CardTitle>{editingId ? 'Edit Customer' : 'New Customer'}</CardTitle>
            <Button variant="ghost" size="sm" onClick={onCancel}>
              <X className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input id="name" {...register('name')} placeholder="Client Name" />
                  {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" {...register('email')} placeholder="client@example.com" />
                  {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" {...register('phone')} placeholder="Phone Number" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lichessUsername">Lichess Username</Label>
                <div className="flex items-center gap-2">
                  <span className="text-gray-400 text-lg">♟️</span>
                  <Input id="lichessUsername" {...register('lichessUsername')} placeholder="e.g. magnuscarlsen" />
                </div>
                <p className="text-xs text-gray-500">Linked to automated chess reports</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address *</Label>
                <Input id="address" {...register('address')} placeholder="Full Address" />
                {errors.address && <p className="text-sm text-red-500">{errors.address.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" {...register('phone')} placeholder="Phone Number" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="space-y-2">
                   <Label htmlFor="country">Country</Label>
                   <Input id="country" {...register('country')} placeholder="Country" />
                 </div>
                 <div className="space-y-2">
                   <Label htmlFor="timezone">Timezone</Label>
                   <select 
                     id="timezone" 
                     {...register('timezone')}
                     className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
                   >
                     <option value="">Select Timezone</option>
                     <option value="UTC">UTC</option>
                     <option value="IST">IST (UTC+05:30)</option>
                     <option value="EST">EST (UTC-05:00)</option>
                     <option value="PST">PST (UTC-08:00)</option>
                     <option value="CET">CET (UTC+01:00)</option>
                     <option value="GMT">GMT</option>
                   </select>
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="space-y-2">
                   <Label htmlFor="currency">Currency</Label>
                   <select 
                     id="currency" 
                     {...register('currency')}
                     className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
                   >
                     <option value="">Select Currency</option>
                     <option value="INR">INR</option>
                     <option value="USD">USD</option>
                     <option value="EUR">EUR</option>
                     <option value="GBP">GBP</option>
                   </select>
                 </div>
                 <div className="space-y-2">
                   <Label htmlFor="serviceId">Service</Label>
                   <select 
                     id="serviceId" 
                     {...register('serviceId')}
                     className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
                   >
                     <option value="">Select Service</option>
                     {services.map(s => (
                       <option key={s.id} value={s.id}>{s.name} - {s.basePrice} {s.currency}</option>
                     ))}
                   </select>
                 </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
                <Button type="submit">Save Customer</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {customers.map((customer) => (
          <Card key={customer.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex justify-between items-start mb-2">
                <div className="bg-gray-100 p-2 rounded-full text-black">
                  <User size={20} />
                </div>
                <div className="flex gap-1">
                  <button onClick={() => onEdit(customer)} className="p-1.5 text-gray-400 hover:text-black rounded hover:bg-gray-100">
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => onDelete(customer.id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-50">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              
              <h3 className="font-semibold text-gray-900 truncate" title={customer.name}>{customer.name}</h3>
              <p className="text-sm text-gray-500 mb-4 truncate" title={customer.email}>{customer.email || 'No email'}</p>
              
              <div className="text-xs text-gray-500 space-y-1">
                <p className="truncate" title={customer.address}>📍 {customer.address}</p>
                {customer.country && <p>🌍 {customer.country}</p>}
                {customer.phone && <p>📞 {customer.phone}</p>}
                {customer.serviceId && services.find(s => s.id === customer.serviceId) && (
                   <div className="pt-2 text-xs font-medium text-gray-700">
                      Service: <span className="font-bold">{services.find(s => s.id === customer.serviceId)?.name}</span>
                   </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        
        {customers.length === 0 && !isEditing && (
          <div className="col-span-full py-12 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
            <User className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="text-lg font-medium">No customers yet</p>
            <p className="text-sm">Add a customer to start creating invoices.</p>
          </div>
        )}
      </div>
    </div>
  );
}
