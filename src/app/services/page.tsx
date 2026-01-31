'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useServices, useCreateService, useUpdateService, useDeleteService } from '@/hooks/api/useServices';
import { Button, Input, Label, Card, CardHeader, CardTitle, CardContent, SearchBar, Pagination, AlertDialog } from '@/components/ui';
import { Plus, Trash2, Edit2, X, Briefcase, Loader2 } from 'lucide-react';
import { Service } from '@/types/api';
import { useToast } from '@/components/ui/Toast';

const serviceSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  currency: z.string().min(1, 'Currency is required'),
  basePrice: z.number().min(0, 'Min 0'),
});

type ServiceFormValues = z.infer<typeof serviceSchema>;

export default function ServicesPage() {
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [search, setSearch] = useState('');
  const { showToast } = useToast();

  const { data: servicesData, isLoading, refetch } = useServices({ page, limit, search });
  const createServiceMutation = useCreateService();
  const updateServiceMutation = useUpdateService();
  const deleteServiceMutation = useDeleteService();
  
  // Safe access
  const services = servicesData?.data || [];
  const total = servicesData?.total || 0;
  const totalPages = servicesData?.total_pages || 1;
  
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      name: '',
      description: '',
      currency: 'INR',
      basePrice: 0,
    },
  });

  const onEdit = (service: Service) => {
    setEditingId(service.id);
    setValue('name', service.name);
    setValue('description', service.description || '');
    setValue('currency', service.currency);
    setValue('basePrice', service.base_price); // API uses snake_case, but let's check Service type import
    setIsEditing(true);
  };

  const onDelete = (id: string) => {
    setDeleteId(id);
  };

  const confirmDelete = () => {
    if (deleteId) {
      deleteServiceMutation.mutate(deleteId, {
        onSuccess: async () => {
          await refetch();
          showToast('Service deleted successfully', 'success');
          setDeleteId(null);
        },
        onError: (error: Error) => {
          showToast(error.message || 'Failed to delete service', 'error');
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

  const onSubmit = (data: ServiceFormValues) => {
    const serviceData = {
      name: data.name,
      description: data.description,
      currency: data.currency,
      base_price: data.basePrice,
    };

    if (editingId) {
      updateServiceMutation.mutate({
        id: editingId,
        data: serviceData,
      }, { onSuccess: onCancel });
    } else {
      createServiceMutation.mutate(serviceData, { onSuccess: onCancel });
    }
  };
  
  const isMutating = createServiceMutation.isPending || updateServiceMutation.isPending || deleteServiceMutation.isPending;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Services</h1>
          <p className="text-sm text-gray-700">Manage offered services</p>
        </div>
        {!isEditing && (
          <Button onClick={() => setIsEditing(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Service
          </Button>
        )}
      </div>

      {!isEditing && (
        <SearchBar 
          value={search} 
          onChange={(val) => { setSearch(val); setPage(1); }} 
          placeholder="Search services..." 
        />
      )}

      {isLoading && <div className="text-center py-10"><Loader2 className="animate-spin w-8 h-8 mx-auto" /></div>}

      {isEditing && (
        <Card className="border-gray-200 shadow-md">
          <CardHeader className="justify-between flex flex-row items-center bg-gray-50/50">
            <CardTitle>{editingId ? 'Edit Service' : 'New Service'}</CardTitle>
            <Button variant="ghost" size="sm" onClick={onCancel}>
              <X className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Service Name *</Label>
                  <Input id="name" {...register('name')} placeholder="e.g. Chess Coaching" />
                  {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
                </div>
                <div className="space-y-2">
                   <Label htmlFor="basePrice">Base Price *</Label>
                   <Input id="basePrice" type="number" {...register('basePrice', { valueAsNumber: true })} />
                   {errors.basePrice && <p className="text-sm text-red-500">{errors.basePrice.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="space-y-2">
                   <Label htmlFor="currency">Currency *</Label>
                   <select 
                     id="currency" 
                     {...register('currency')}
                     className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
                   >
                     <option value="INR">INR</option>
                     <option value="USD">USD</option>
                     <option value="EUR">EUR</option>
                     <option value="GBP">GBP</option>
                   </select>
                   {errors.currency && <p className="text-sm text-red-500">{errors.currency.message}</p>}
                 </div>
                 <div className="space-y-2">
                   <Label htmlFor="description">Description</Label>
                   <Input id="description" {...register('description')} placeholder="Service details" />
                 </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={onCancel} disabled={isMutating}>Cancel</Button>
                <Button type="submit" disabled={isMutating}>
                  {isMutating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Save Service
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {!isEditing && (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <Card key={service.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex justify-between items-start mb-2">
                    <div className="bg-gray-100 p-2 rounded-full text-black">
                      <Briefcase size={20} />
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => onEdit(service)} className="p-1.5 text-gray-400 hover:text-black rounded hover:bg-gray-100">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => onDelete(service.id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-50">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  
                  <h3 className="font-semibold text-gray-900 truncate" title={service.name}>{service.name}</h3>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                     {service.base_price.toLocaleString('en-US', { style: 'currency', currency: service.currency })}
                  </p>
                  {service.description && (
                     <p className="text-sm text-gray-500 mt-1 truncate">{service.description}</p>
                  )}
                </CardContent>
              </Card>
            ))}
            
            {services.length === 0 && (
              <div className="col-span-full py-12 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p className="text-lg font-medium">No services found</p>
                <p className="text-sm">Try adjusting your search or add a new service.</p>
              </div>
            )}
          </div>
          
          {services.length > 0 && (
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
        title="Delete Service"
        description="Are you sure you want to delete this service? This action cannot be undone."
        isLoading={deleteServiceMutation.isPending}
      />
    </div>
  );
}
