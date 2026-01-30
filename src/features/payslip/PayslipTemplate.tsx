import React from 'react';
import { Payslip, CompanySettings } from '@/types';
import { format } from 'date-fns';

interface PayslipTemplateProps {
  payslip: Payslip;
  company: CompanySettings;
}

export default function PayslipTemplate({ payslip, company }: PayslipTemplateProps) {
  // Determine currency based on company settings or default (Assuming consistent currency for now)
  const currencySymbol = '₹'; // Defaulting to INR as per context, or we could pass it in

  const formatAmount = (amount: number) => {
    return `${currencySymbol}${amount?.toFixed(2)}`;
  };

  const LOGO_URL = "https://placehold.co/200x60/transparent/black?text=Kickoffchess+Academy";
  const RIGHT_ART_URL = "https://placehold.co/100x100/black/white?text=Art"; 
  const BOTTOM_ART_URL = "https://placehold.co/80x80/black/white?text=Art"; 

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
             {company.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={company.logoUrl} alt={company.name} className="h-12 object-contain" />
             ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={LOGO_URL} alt="Kickoffchess Academy" className="h-12 object-contain" />
             )}
          </div>

          <div className="flex items-center gap-4 mb-8">
             <div className="w-16 h-8 bg-black"></div>
             <h1 className="text-4xl font-bold uppercase tracking-wider">PAYSLIP</h1>
          </div>

          <div className="flex justify-between items-start">
             <div>
                <span className="font-bold text-gray-900 block mb-1">Employee</span>
                <h2 className="text-xl font-bold uppercase mb-1">{payslip.employeeName}</h2>
                <p className="text-gray-900 uppercase max-w-xs">{payslip.designation}</p>
             </div>
             
             <div className="text-right min-w-[200px]">
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                   <span className="font-bold text-gray-900 text-left">Payslip ID :</span>
                   <span className="font-bold text-gray-900 text-right">{payslip.id.slice(0, 8).toUpperCase()}</span>
                   
                   <span className="text-gray-900 text-left font-semibold">Date :</span>
                   <span className="text-gray-900 text-right">{format(new Date(payslip.dateOfIssue), 'd MMM yyyy')}</span>
                   
                   <span className="text-gray-900 text-left font-semibold">Period :</span>
                   <span className="text-gray-900 text-right">{payslip.wagePeriod}</span>
                </div>
             </div>
          </div>
       </div>

       {/* Earnings Table */}
       <div className="mb-8">
          <h3 className="font-bold text-gray-900 mb-2 border-b border-gray-300 pb-1">EARNINGS</h3>
          <table className="w-full mb-6">
             <thead>
                <tr className="border-b border-gray-200">
                   <th className="py-2 text-left font-bold uppercase text-xs">DESCRIPTION</th>
                   <th className="py-2 text-right font-bold uppercase text-xs w-32">AMOUNT ({currencySymbol})</th>
                </tr>
             </thead>
             <tbody>
                {payslip.earnings.map((item, index) => (
                   <tr key={index} className="border-b border-gray-100 last:border-0">
                      <td className="py-2 text-sm text-gray-900">{item.description}</td>
                      <td className="py-2 text-sm font-bold text-gray-900 text-right">{formatAmount(item.amount)}</td>
                   </tr>
                ))}
             </tbody>
          </table>
          <div className="flex justify-end mb-2">
             <div className="flex justify-between w-64 py-1 border-t border-gray-300">
                <span className="font-bold text-sm">Total Earnings</span>
                <span className="font-bold text-sm">{formatAmount(payslip.totalEarnings)}</span>
             </div>
          </div>
       </div>

       {/* Deductions Table */}
       <div className="mb-8">
          <h3 className="font-bold text-gray-900 mb-2 border-b border-gray-300 pb-1">DEDUCTIONS</h3>
          {payslip.deductions.length > 0 ? (
             <table className="w-full mb-6">
                <thead>
                   <tr className="border-b border-gray-200">
                      <th className="py-2 text-left font-bold uppercase text-xs">DESCRIPTION</th>
                      <th className="py-2 text-right font-bold uppercase text-xs w-32">AMOUNT ({currencySymbol})</th>
                   </tr>
                </thead>
                <tbody>
                   {payslip.deductions.map((item, index) => (
                      <tr key={index} className="border-b border-gray-100 last:border-0">
                         <td className="py-2 text-sm text-gray-900">{item.description}</td>
                         <td className="py-2 text-sm font-bold text-gray-900 text-right">{formatAmount(item.amount)}</td>
                      </tr>
                   ))}
                </tbody>
             </table>
          ) : (
             <p className="text-gray-500 text-sm italic mb-4">No deductions.</p>
          )}
          <div className="flex justify-end mb-2">
             <div className="flex justify-between w-64 py-1 border-t border-gray-300">
                <span className="font-bold text-sm">Total Deductions</span>
                <span className="font-bold text-sm text-red-500">-{formatAmount(payslip.totalDeductions)}</span>
             </div>
          </div>
       </div>

       {/* Net Pay */}
       <div className="flex justify-end mb-16">
          <div className="w-80">
             <div className="bg-black text-white flex justify-between py-3 px-4 rounded-lg">
                <span className="font-bold uppercase text-md">NET PAY</span>
                <span className="font-bold text-xl">{formatAmount(payslip.netPay)}</span>
             </div>
          </div>
       </div>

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
                      <div className="text-gray-900">{company.phone || "+91 70223 52611"}</div>
                  </div>
              </div>
              
              <div className="flex items-center gap-2">
                  <span className="font-bold text-lg">✉️</span>
                  <div>
                      <div className="font-bold">Mail</div>
                      <div className="text-gray-900 lowercase">{company.email || "info@kickoffchess.com"}</div>
                  </div>
              </div>
              
              <div className="flex items-center gap-2">
                  <span className="font-bold text-lg">🌐</span>
                  <div>
                      <div className="font-bold">Website</div>
                      <div className="text-gray-900 lowercase">{company.website || "www.kickoffchess.com"}</div>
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
