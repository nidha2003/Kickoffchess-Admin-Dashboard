import React from 'react';
import { Payslip, Employee, Settings } from '@/types/api';
import { format } from 'date-fns';

interface PayslipTemplateProps {
  payslip: Payslip;
  employee: Employee;
  company: Settings;
}

export default function PayslipTemplate({ payslip, employee, company }: PayslipTemplateProps) {
  // Determine currency based on company settings or default (Assuming consistent currency for now)
  const currencySymbol = '₹'; // Defaulting to INR as per context

  const formatAmount = (amount: number) => {
    return `${currencySymbol}${amount?.toFixed(2)}`;
  };

  const LOGO_URL = "/kickoffchess-logo.png"; // Official company logo
  const RIGHT_ART_URL = "/kca-knight.png"; // Top right decorative art
  const BOTTOM_ART_URL = "/kca-knight.png"; // Bottom left decorative art 

  return (
    <div className="a4-page bg-white text-black p-12 font-sans relative">
       {/* Top Right Art Placeholder */}
       <div className="absolute top-0 right-0 w-32 h-32 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={RIGHT_ART_URL} alt="" className="object-contain w-full h-full opacity-50 transform rotate-12 translate-x-4 -translate-y-4" />
       </div>

       {/* Header */}
       <div className="mb-12">
          {/* Logo */}
          <div className="mb-8">
                 {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={LOGO_URL} alt="Kickoffchess Academy" className="h-14 object-contain" />
             
          </div>

          <div className="flex items-center gap-4 mb-8">
             <div className="w-16 h-4 bg-black"></div>
             <h1 className="text-4xl font-bold uppercase tracking-wider">PAYSLIP</h1>
          </div>

          <div className="flex justify-between items-start">
             <div>
                <span className="font-bold text-gray-900 block mb-1">Employee</span>
                <h2 className="text-xl font-bold uppercase mb-1">{employee.name}</h2>
                <p className="text-gray-900 uppercase max-w-xs">{employee.designation}</p>
                {employee.email && <p className="text-sm text-gray-600 mt-1">{employee.email}</p>}
                {employee.phone && <p className="text-sm text-gray-600">{employee.phone}</p>}
             </div>
             
             <div className="text-right min-w-[200px]">
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                   <span className="font-bold text-gray-900 text-left">Payslip ID :</span>
                   <span className="font-bold text-gray-900 text-right">{payslip.id.slice(0, 8).toUpperCase()}</span>
                   
                   <span className="text-gray-900 text-left font-semibold">Date :</span>
                   <span className="text-gray-900 text-right">{payslip.payment_date ? format(new Date(payslip.payment_date), 'd MMM yyyy') : '-'}</span>
                   
                   <span className="text-gray-900 text-left font-semibold">Period :</span>
                   <span className="text-gray-900 text-right">{payslip.wage_period}</span>
                </div>
             </div>
          </div>
       </div>

       {/* Payment Details Table */}
       <div className="mb-8">
          <h3 className="font-bold text-gray-900 mb-2 border-b border-gray-300 pb-1">PAYMENT DETAILS</h3>
          <table className="w-full mb-6">
             <thead>
                <tr className="border-b border-gray-200">
                   <th className="py-2 text-left font-bold uppercase text-xs">DESCRIPTION</th>
                   <th className="py-2 text-right font-bold uppercase text-xs w-32">VALUE</th>
                </tr>
             </thead>
             <tbody>
                 <tr className="border-b border-gray-100">
                    <td className="py-2 text-sm text-gray-900">Base Salary</td>
                    <td className="py-2 text-sm font-bold text-gray-900 text-right">
                      {formatAmount((payslip.total_wage || 0) - (payslip.incentives || 0) - (payslip.reimbursements || 0))}
                    </td>
                </tr>
                 <tr className="border-b border-gray-100">
                    <td className="py-2 text-sm text-gray-900">Incentives / Bonus</td>
                    <td className="py-2 text-sm font-bold text-green-600 text-right">+{formatAmount(payslip.incentives || 0)}</td>
                </tr>
                 <tr className="border-b border-gray-100">
                    <td className="py-2 text-sm text-gray-900">Reimbursements</td>
                    <td className="py-2 text-sm font-bold text-green-600 text-right">+{formatAmount(payslip.reimbursements || 0)}</td>
                </tr>
                 <tr className="border-b border-gray-100">
                    <td className="py-2 text-sm text-gray-900">Payment Method</td>
                    <td className="py-2 text-sm font-bold text-gray-900 text-right">{payslip.payment_method}</td>
                </tr>
             </tbody>
          </table>
       </div>

       {/* Net Pay */}
       <div className="flex justify-end mb-16">
          <div className="w-80">
             <div className="bg-black text-white flex justify-between py-3 px-4 rounded-lg">
                <span className="font-bold uppercase text-md">TOTAL PAY</span>
                <span className="font-bold text-xl">{formatAmount(payslip.total_wage)}</span>
             </div>
          </div>
       </div>
       
       {payslip.notes && (
         <div className="mb-12 bg-gray-50 p-4 rounded-lg border border-gray-100">
             <h4 className="font-bold text-sm mb-1 uppercase text-gray-700">Notes</h4>
             <p className="text-sm text-gray-600">{payslip.notes}</p>
         </div>
       )}

       {/* Footer Info */}
       <div className="mb-12">
          {/* Divider */}
          <div className="border-t border-gray-400 mb-6"></div>

          {/* Contact Footer */}
          <div className="flex justify-between items-center text-xs">
              <div className="flex items-center gap-2">
                  <span className="font-bold text-lg">📞</span>
                  <div>
                      <div className="font-bold">Phone</div>
                      <div className="text-gray-900">{company.company_phone || "N/A"}</div>
                  </div>
              </div>
              
              <div className="flex items-center gap-2">
                  <span className="font-bold text-lg">✉️</span>
                  <div>
                      <div className="font-bold">Mail</div>
                      <div className="text-gray-900 lowercase">{company.company_email || "info@kickoffchess.com"}</div>
                  </div>
              </div>
              
              <div className="flex items-center gap-2">
                  <span className="font-bold text-lg">🌐</span>
                  <div>
                      <div className="font-bold">Website</div>
                      <div className="text-gray-900 lowercase">www.kickoffchess.com</div>
                  </div>
              </div>
          </div>
       </div>

       {/* Bottom Art Placeholder */}
       <div className="absolute bottom-4 left-4 w-16 h-16">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={BOTTOM_ART_URL} alt="" className="object-contain w-full h-full opacity-80" />
       </div>
       
       <div className="text-[8px] text-center text-gray-700 mt-8 mb-4">
          Kickoffchess Academy • Confidential Salary Slip
       </div>
    </div>
  );
}
