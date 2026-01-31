import React from 'react';
import { Button } from './index';
import { X, AlertTriangle } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from "tailwind-merge";

export function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

interface AlertDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary';
  isLoading?: boolean;
}

export function AlertDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = 'danger',
  isLoading = false,
}: AlertDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200"
        role="dialog" 
        aria-modal="true"
        aria-labelledby="alert-dialog-title"
        aria-describedby="alert-dialog-description"
      >
        <div className="p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className={cn(
              "p-3 rounded-full shrink-0", 
              variant === 'danger' ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"
            )}>
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 id="alert-dialog-title" className="text-lg font-semibold text-gray-900">
                {title}
              </h3>
            </div>
            <button 
              onClick={onClose}
              className="ml-auto text-gray-400 hover:text-gray-500 transition-colors"
              disabled={isLoading}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <p id="alert-dialog-description" className="text-gray-600 mb-6">
            {description}
          </p>

          <div className="flex justify-end gap-3">
            <Button 
              variant="outline" 
              onClick={onClose} 
              disabled={isLoading}
            >
              {cancelText}
            </Button>
            <Button 
              variant={variant} 
              onClick={onConfirm}
              disabled={isLoading}
            >
              {isLoading ? 'Processing...' : confirmText}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
