'use client';

import React, { useState } from 'react';
import { useAppStore } from '@/store';
import { useRouter } from 'next/navigation';
import { Button, Card, CardContent, Input } from '@/components/ui';
import { Lock } from 'lucide-react';

export default function LoginPage() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const login = useAppStore((state) => state.login);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const success = await login(code);
    if (success) {
      router.push('/');
    } else {
      setError('Invalid Access Code');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md">
        <CardContent className="p-8">
            <div className="flex flex-col items-center mb-6">
                <div className="bg-indigo-100 p-3 rounded-full mb-4">
                    <Lock className="h-6 w-6 text-indigo-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">Access Required</h2>
                <p className="text-sm text-gray-500 mt-2">Please enter the access code to continue.</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6">
                <div>
                   <Input 
                      type="password" 
                      placeholder="Access Code" 
                      value={code} 
                      onChange={(e) => {
                          setCode(e.target.value);
                          setError('');
                      }}
                      className="text-center text-lg tracking-widest"
                   />
                   {error && <p className="text-red-500 text-sm mt-2 text-center">{error}</p>}
                </div>

                <Button type="submit" className="w-full">
                    Enter
                </Button>
            </form>
        </CardContent>
      </Card>
    </div>
  );
}
