'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppStore } from '@/store';
import { Button, Input, Label, Card, CardHeader, CardTitle, CardContent } from '@/components/ui';
import { Plus, Trash2, Edit2, X, Briefcase } from 'lucide-react';
import { Employee } from '@/types';
import { v4 as uuidv4 } from 'uuid';

const employeeSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  designation: z.string().min(1, 'Designation is required'),
  joiningDate: z.string().min(1, 'Joining Date is required'),
  establishment: z.string().optional(),
  pan: z.string().optional(),
  bankAccount: z.string().optional(),
  ifsc: z.string().optional(),
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

export default function EmployeesPage() {
  const { employees, addEmployee, updateEmployee, deleteEmployee } = useAppStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      name: '',
      designation: '',
      joiningDate: '',
      establishment: '',
      pan: '',
      bankAccount: '',
      ifsc: '',
    },
  });

  const onEdit = (employee: Employee) => {
    setEditingId(employee.id);
    setValue('name', employee.name);
    setValue('designation', employee.designation);
    setValue('joiningDate', employee.joiningDate);
    setValue('establishment', employee.establishment || '');
    setValue('pan', employee.pan || '');
    setValue('bankAccount', employee.bankAccount || '');
    setValue('ifsc', employee.ifsc || '');
    setIsEditing(true);
  };

  const onDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this employee?')) {
      deleteEmployee(id);
    }
  };

  const onCancel = () => {
    setIsEditing(false);
    setEditingId(null);
    reset();
  };

  const onSubmit = (data: EmployeeFormValues) => {
    if (editingId) {
      updateEmployee({
        id: editingId,
        ...data,
      });
    } else {
      addEmployee({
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
          <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
          <p className="text-sm text-gray-500">Manage your workforce for payslips</p>
        </div>
        {!isEditing && (
          <Button onClick={() => setIsEditing(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Employee
          </Button>
        )}
      </div>

      {isEditing && (
        <Card className="border-indigo-100 shadow-md">
          <CardHeader className="justify-between flex flex-row items-center bg-indigo-50/50">
            <CardTitle>{editingId ? 'Edit Employee' : 'New Employee'}</CardTitle>
            <Button variant="ghost" size="sm" onClick={onCancel}>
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="joiningDate">Joining Date *</Label>
                  <Input id="joiningDate" type="date" {...register('joiningDate')} />
                  {errors.joiningDate && <p className="text-sm text-red-500">{errors.joiningDate.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="establishment">Establishment (Form XI)</Label>
                  <Input id="establishment" {...register('establishment')} placeholder="Branch Name / Location" />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-gray-100 pt-4 mt-2">
                 <div className="space-y-2">
                  <Label htmlFor="pan">PAN Number</Label>
                  <Input id="pan" {...register('pan')} placeholder="Optional" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bankAccount">Bank Account</Label>
                  <Input id="bankAccount" {...register('bankAccount')} placeholder="Optional" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ifsc">IFSC Code</Label>
                  <Input id="ifsc" {...register('ifsc')} placeholder="Optional" />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
                <Button type="submit">Save Employee</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {employees.map((employee) => (
          <Card key={employee.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex justify-between items-start mb-2">
                <div className="bg-indigo-100 p-2 rounded-full text-indigo-600">
                  <Briefcase size={20} />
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
              
              <div className="text-xs text-gray-500 space-y-1">
                <p>Joined: {employee.joiningDate}</p>
                {employee.establishment && <p>Branch: {employee.establishment}</p>}
              </div>
            </CardContent>
          </Card>
        ))}
        
        {employees.length === 0 && !isEditing && (
             <div className="col-span-full py-12 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
            <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="text-lg font-medium">No employees found</p>
            <p className="text-sm">Add employees to generate payslips.</p>
          </div>
        )}
      </div>
    </div>
  );
}
