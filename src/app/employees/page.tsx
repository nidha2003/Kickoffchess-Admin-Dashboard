'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEmployees, useCreateEmployee, useUpdateEmployee, useDeleteEmployee } from '@/hooks/api/useEmployees';
import { Button, Input, Label, Card, CardHeader, CardTitle, CardContent, SearchBar, Pagination, AlertDialog } from '@/components/ui';
import { Plus, Trash2, Edit2, X, Briefcase, Loader2, Phone, Mail, User, Filter } from 'lucide-react';
import { Employee } from '@/types/api';
import { useToast } from '@/components/ui/Toast';

const employeeSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email').or(z.literal('')),
  phone: z.string().optional(),
  designation: z.string().min(1, 'Designation is required'),
  hourly_rate: z.number().min(0, 'Min 0'),
  pan: z.string().optional(),
  bank_account: z.string().optional(),
  ifsc: z.string().optional(),
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

export default function EmployeesPage() {
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [search, setSearch] = useState('');
  const [designation, setDesignation] = useState('');
  const { showToast } = useToast();

  const { data: employeesData, isLoading, refetch } = useEmployees({ page, limit, search, designation: designation || undefined });
  const createEmployeeMutation = useCreateEmployee();
  const updateEmployeeMutation = useUpdateEmployee();
  const deleteEmployeeMutation = useDeleteEmployee();
  
  const employees = employeesData?.data || [];
  const total = employeesData?.total || 0;
  const totalPages = employeesData?.total_pages || 1;
  
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      designation: '',
      hourly_rate: 0,
      pan: '',
      bank_account: '',
      ifsc: '',
    },
  });

  const onEdit = (employee: Employee) => {
    setEditingId(employee.id);
    setValue('name', employee.name);
    setValue('email', employee.email || '');
    setValue('phone', employee.phone || '');
    setValue('designation', employee.designation || '');
    setValue('hourly_rate', employee.hourly_rate);
    setValue('pan', employee.pan || '');
    setValue('bank_account', employee.bank_account || '');
    setValue('ifsc', employee.ifsc || '');
    setIsEditing(true);
  };

  const onDelete = (id: string) => {
    setDeleteId(id);
  };
  
  const confirmDelete = () => {
    if (deleteId) {
      deleteEmployeeMutation.mutate(deleteId, {
        onSuccess: async () => {
          await refetch();
          showToast('Employee deleted successfully', 'success');
          setDeleteId(null);
        },
        onError: (error: Error) => {
          showToast(error.message || 'Failed to delete employee', 'error');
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

  const onSubmit = (data: EmployeeFormValues) => {
    if (editingId) {
      updateEmployeeMutation.mutate({
        id: editingId,
        data: data,
      }, { 
        onSuccess: () => {
             onCancel();
             // window.alert('Employee updated successfully');
        } 
      });
    } else {
      createEmployeeMutation.mutate(data, { 
        onSuccess: () => {
            onCancel();
            // window.alert('Employee created successfully');
        } 
      });
    }
  };

  const isMutating = createEmployeeMutation.isPending || updateEmployeeMutation.isPending || deleteEmployeeMutation.isPending;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
          <p className="text-sm text-gray-500">Manage your workforce</p>
        </div>
        {!isEditing && (
          <Button onClick={() => setIsEditing(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Employee
          </Button>
        )}
      </div>
      
      {!isEditing && (
        <div className="flex flex-col md:flex-row gap-4 items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex-1 w-full">
                <SearchBar 
                value={search} 
                onChange={(val) => { setSearch(val); setPage(1); }} 
                placeholder="Search employees..." 
                />
            </div>
            <div className="w-full md:w-64 flex items-center gap-2 border-l pl-4 border-gray-200">
                <Filter className="w-4 h-4 text-gray-500" />
                <Input 
                    placeholder="Filter by Designation" 
                    value={designation} 
                    onChange={(e) => { setDesignation(e.target.value); setPage(1); }}
                    className="border-none shadow-none focus-visible:ring-0 h-9"
                />
            </div>
        </div>
      )}

      {isLoading && <div className="text-center py-10"><Loader2 className="animate-spin w-8 h-8 mx-auto" /></div>}

      {isEditing && (
        <Card className="border-indigo-100 shadow-md">
          <CardHeader className="justify-between flex flex-row items-center bg-indigo-50/50">
            <CardTitle>{editingId ? 'Edit Employee' : 'New Employee'}</CardTitle>
            <Button variant="ghost" size="sm" onClick={onCancel} disabled={isMutating}>
              <X className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input id="name" {...register('name')} placeholder="John Doe" />
                  {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="designation">Designation *</Label>
                  <Input id="designation" {...register('designation')} placeholder="Software Engineer" />
                  {errors.designation && <p className="text-sm text-red-500">{errors.designation.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" {...register('email')} placeholder="john@example.com" />
                  {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" {...register('phone')} placeholder="+91..." />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hourly_rate">Hourly Rate</Label>
                  <Input 
                    id="hourly_rate" 
                    type="number" 
                    step="0.01" 
                    {...register('hourly_rate', { valueAsNumber: true })} 
                    placeholder="0.00" 
                  />
                  {errors.hourly_rate && <p className="text-sm text-red-500">{errors.hourly_rate.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="pan">PAN Number</Label>
                  <Input id="pan" {...register('pan')} placeholder="ABCDE1234F" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bank_account">Bank Account</Label>
                  <Input id="bank_account" {...register('bank_account')} placeholder="Processing..." />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ifsc">IFSC Code</Label>
                  <Input id="ifsc" {...register('ifsc')} placeholder="SBIN000..." />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={onCancel} disabled={isMutating}>Cancel</Button>
                <Button type="submit" disabled={isMutating}>
                    {isMutating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                    Save Employee
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {!isEditing && (
        <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {employees.map((employee) => (
                <Card key={employee.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                    <div className="flex justify-between items-start mb-2">
                        <div className="bg-indigo-100 p-2 rounded-full text-indigo-600">
                        <User size={20} />
                        </div>
                        <div className="flex gap-1">
                        <button onClick={() => onEdit(employee)} className="p-1.5 text-gray-400 hover:text-indigo-600 rounded hover:bg-indigo-50">
                            <Edit2 size={16} />
                        </button>
                        <button onClick={() => onDelete(employee.id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-50">
                            <Trash2 size={16} />
                        </button>
                        </div>
                    </div>
                    
                    <h3 className="font-semibold text-gray-900 truncate" title={employee.name}>{employee.name}</h3>
                    <p className="text-sm text-indigo-600 font-medium mb-4 truncate" title={employee.designation}>{employee.designation}</p>
                    
                    <div className="text-xs text-gray-500 space-y-2">
                        {employee.email && (
                            <div className="flex items-center gap-2">
                                <Mail className="w-3 h-3" />
                                <span className="truncate">{employee.email}</span>
                            </div>
                        )}
                        {employee.phone && (
                            <div className="flex items-center gap-2">
                                <Phone className="w-3 h-3" />
                                <span>{employee.phone}</span>
                            </div>
                        )}
                        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-100">
                            <Briefcase className="w-3 h-3" />
                            <span>Rate: {employee.hourly_rate.toLocaleString('en-US', { style: 'currency', currency: 'INR' })}/hr</span>
                        </div>
                    </div>
                    </CardContent>
                </Card>
                ))}
                
                {employees.length === 0 && (
                    <div className="col-span-full py-12 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                    <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p className="text-lg font-medium">No employees found</p>
                    <p className="text-sm">Add employees to manage your team.</p>
                </div>
                )}
            </div>
            
            {employees.length > 0 && (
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
            title="Delete Employee"
            description="Are you sure you want to delete this employee? This action cannot be undone."
            isLoading={deleteEmployeeMutation.isPending}
        />
    </div>
  );
}
