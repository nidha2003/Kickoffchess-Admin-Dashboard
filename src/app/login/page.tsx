'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/store';
import { Button, Input, Card, CardHeader, CardTitle, CardContent } from '@/components/ui';
import { Lock } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAppStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Simple pin for demonstration purposes
    if (pin === '1234' || pin === 'admin') {
      login();
      router.push('/');
    } else {
      setError('Invalid PIN. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-gray-200 shadow-xl">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 bg-black rounded-full flex items-center justify-center">
            <Lock className="text-white w-6 h-6" />
          </div>
          <CardTitle className="text-2xl font-bold text-gray-900">Kickoffchess</CardTitle>
          <p className="text-sm text-gray-500">Enter your PIN to access the dashboard</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Input
                type="password"
                placeholder="Enter PIN"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setError('');
                }}
                className="text-center text-lg tracking-widest"
                autoFocus
              />
              {error && <p className="text-sm text-red-500 text-center">{error}</p>}
            </div>
            <Button type="submit" className="w-full bg-black hover:bg-gray-800" size="lg">
              Unlock Dashboard
            </Button>
            <div className="text-center">
               <p className="text-xs text-gray-400">Default PIN: 1234</p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
