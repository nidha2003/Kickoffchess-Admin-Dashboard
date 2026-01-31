'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCustomers, useCreateCustomer, useUpdateCustomer, useDeleteCustomer } from '@/hooks/api/useCustomers';
import { useServices } from '@/hooks/api/useServices';
import { Customer } from '@/types/api';
import { useToast } from '@/components/ui/Toast';

import { Button, Input, Label, Card, CardHeader, CardTitle, CardContent, SearchBar, Pagination, AlertDialog } from '@/components/ui';
import { Plus, Trash2, Edit2, X, User, Loader2 } from 'lucide-react';

const customerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  address: z.string().min(1, 'Address is required'),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  lichess_username: z.string().optional(),
  parent_name: z.string().optional(),
  age: z.preprocess(
    (val) => (val === '' ? undefined : Number(val)),
    z.number().optional()
  ),
  country: z.string().optional(),
  timezone: z.string().optional(),
  whatsapp_number: z.string().optional(),
  service_id: z.string().optional(),
});

type CustomerFormValues = z.infer<typeof customerSchema>;

export default function CustomersPage() {
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [search, setSearch] = useState('');
  const { showToast } = useToast();

  const { data: customerData, isLoading, refetch } = useCustomers({ page, limit, search });
  const { data: servicesData } = useServices({ limit: 100 });
  
  const createCustomerMutation = useCreateCustomer();
  const updateCustomerMutation = useUpdateCustomer();
  const deleteCustomerMutation = useDeleteCustomer();

  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema) as any,
    defaultValues: {
      name: '',
      address: '',
      email: '',
      phone: '',
      lichess_username: '',
      parent_name: '',
      age: undefined,
      country: '',
      timezone: '',
      whatsapp_number: '',
      service_id: '',
    },
  });

  const onEdit = (customer: Customer) => {
    setEditingId(customer.id);
    setValue('name', customer.name);
    setValue('address', customer.address || ''); 
    setValue('email', customer.email || '');
    setValue('phone', customer.phone || '');
    setValue('lichess_username', customer.lichess_username || '');
    setValue('parent_name', customer.parent_name || '');
    setValue('age', customer.age || undefined);
    setValue('country', customer.country || '');
    setValue('timezone', customer.timezone || '');
    setValue('whatsapp_number', customer.whatsapp_number || '');
    setValue('service_id', customer.service_id || '');
    setIsEditing(true);
  };

  const onDelete = (id: string) => {
    setDeleteId(id);
  };

  const confirmDelete = () => {
    if (deleteId) {
      deleteCustomerMutation.mutate(deleteId, {
        onSuccess: async () => {
          await refetch();
          showToast('Customer deleted successfully', 'success');
          setDeleteId(null);
        },
        onError: (error: Error) => {
          showToast(error.message || 'Failed to delete customer', 'error');
          setDeleteId(null);
        }
      });
    }
  };

  const onCancel = () => {
    setIsEditing(false);
    setEditingId(null);
    reset();
  };

  const onSubmit = (data: CustomerFormValues) => {
    if (editingId) {
      updateCustomerMutation.mutate({
        id: editingId,
        data: data,
      }, { 
        onSuccess: () => {
           onCancel();
           // window.alert('Customer updated successfully');
        }
      });
    } else {
      createCustomerMutation.mutate(data, { 
        onSuccess: () => {
           onCancel();
           // window.alert('Customer created successfully');
        }
      });
    }
  };

  // Safe access to data array
  const customers = customerData?.data || [];
  const services = servicesData?.data || [];
  const total = customerData?.total || 0;
  const totalPages = customerData?.total_pages || 1;
  
  const isMutating = createCustomerMutation.isPending || updateCustomerMutation.isPending || deleteCustomerMutation.isPending;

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

      {!isEditing && (
        <SearchBar 
          value={search} 
          onChange={(val) => { setSearch(val); setPage(1); }} 
          placeholder="Search customers..." 
        />
      )}

      {isLoading ? (
        <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin w-8 h-8 text-gray-400" /></div>
      ) : (
        <>
          {isEditing && (
            <Card className="border-gray-200 shadow-md">
              <CardHeader className="justify-between flex flex-row items-center bg-gray-50/50">
                <CardTitle>{editingId ? 'Edit Customer' : 'New Customer'}</CardTitle>
                <Button variant="ghost" size="sm" onClick={onCancel} disabled={isMutating}>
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
                      <Label htmlFor="parent_name">Parent Name</Label>
                      <Input id="parent_name" {...register('parent_name')} placeholder="Parent/Guardian Name" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" {...register('email')} placeholder="client@example.com" />
                      {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsapp_number">WhatsApp Number</Label>
                      <Input id="whatsapp_number" {...register('whatsapp_number')} placeholder="+1 234 567 890" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input id="phone" {...register('phone')} placeholder="Phone Number" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="age">Age</Label>
                      <Input id="age" type="number" {...register('age')} placeholder="Age" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="country">Country</Label>
                      <Input id="country" {...register('country')} placeholder="Country" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="timezone">Timezone</Label>
                      <Input id="timezone" {...register('timezone')} placeholder="e.g. UTC+1" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="service_id">Service</Label>
                        <select 
                            id="service_id" 
                            {...register('service_id')}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <option value="">Select Service</option>
                            {services.map(service => (
                                <option key={service.id} value={service.id}>{service.name}</option>
                            ))}
                        </select>
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="address">Address *</Label>
                        <Input id="address" {...register('address')} placeholder="Full Address" />
                        {errors.address && <p className="text-sm text-red-500">{errors.address.message}</p>}
                    </div>
                    
                     <div className="space-y-2 col-span-1 md:col-span-2">
                        <Label htmlFor="lichess_username">Lichess Username</Label>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-400 text-lg">♟️</span>
                          <Input id="lichess_username" {...register('lichess_username')} placeholder="e.g. magnuscarlsen" />
                        </div>
                        <p className="text-xs text-gray-500">Linked to automated chess reports</p>
                      </div>

                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={onCancel} disabled={isMutating}>Cancel</Button>
                    <Button type="submit" disabled={isMutating}>
                      {isMutating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                      Save Customer
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {!isEditing && (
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
                    {customer.parent_name && <p className="text-xs text-gray-500 mb-1">Parent: {customer.parent_name}</p>}
                    <p className="text-sm text-gray-500 mb-4 truncate" title={customer.email || ''}>{customer.email || 'No email'}</p>
                    
                    <div className="text-xs text-gray-500 space-y-1">
                      <p className="truncate" title={customer.address || ''}>📍 {customer.address || 'No address'}</p>
                      {customer.phone && <p>📞 {customer.phone}</p>}
                      {customer.whatsapp_number && <p>📱 {customer.whatsapp_number}</p>}
                      {customer.lichess_username && <p>♟️ {customer.lichess_username}</p>}
                      {customer.country && <p>🌍 {customer.country}</p>}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          
          {!isEditing && customers.length === 0 && (
            <div className="col-span-full py-12 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
              <User className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p className="text-lg font-medium">No customers found</p>
              <p className="text-sm">Try adjusting your search or add a new customer.</p>
            </div>
          )}

          {!isEditing && customers.length > 0 && (
            <Pagination 
              page={page} 
              totalPages={totalPages} 
              total={total} 
              limit={limit} 
              onPageChange={setPage} 
            />
          )}
        </>
      )}

      <AlertDialog 
        isOpen={!!deleteId} 
        onClose={() => setDeleteId(null)} 
        onConfirm={confirmDelete}
        title="Delete Customer"
        description="Are you sure you want to delete this customer? This action cannot be undone."
        isLoading={deleteCustomerMutation.isPending}
      />
    </div>
  );
}
