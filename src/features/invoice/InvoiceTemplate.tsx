import React from 'react';
import { Invoice, CompanySettings, Customer } from '@/types';
import { format, addDays } from 'date-fns';

interface InvoiceTemplateProps {
  invoice: Invoice;
  company: CompanySettings;
  customer?: Customer;
}

export default function InvoiceTemplate({ invoice, company }: InvoiceTemplateProps) {
  // Logic to determine currency based on customer address
  const isIndia = invoice.customer_address?.toLowerCase().includes('india');
  const currencySymbol = isIndia ? '₹' : '$';

   // Helper for safe dates
   const safeDate = (dateStr: string | any) => {
      const d = new Date(dateStr);
      return isNaN(d.getTime()) ? new Date() : d;
   };

   const invoiceDate = safeDate(invoice.date);
   const dueDate = addDays(invoiceDate, 7);

  // Format numbers with currency
  const formatAmount = (amount: number) => {
    return `${currencySymbol}${amount?.toFixed(2)}`;
  };

  // Company Logo and Decorative Art
  const LOGO_URL = "/kickoffchess-logo.png"; // Official Kickoffchess Academy Logo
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
       <div className="mb-16">
          {/* Logo */}
          <div className="mb-12">
             {company.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={company.logoUrl} alt={company.name} className="h-12 object-contain" />
             ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={LOGO_URL} alt="Kickoffchess Academy" className="h-12 object-contain" />
             )}
          </div>

          <div className="flex items-center gap-4 mb-12">
             <div className="w-16 h-8 bg-black"></div>
             <h1 className="text-4xl font-bold uppercase tracking-wider">INVOICE</h1>
          </div>

          <div className="flex justify-between items-start">
             <div>
                <span className="font-bold text-gray-900 block mb-1">To</span>
                <h2 className="text-xl font-bold uppercase mb-1">{invoice.customer_name}</h2>
                <p className="text-gray-900 font-bold uppercase max-w-xs whitespace-pre-line">
                   {invoice.customer_address}
                </p>
             </div>
             
             <div className="text-right min-w-[200px]">
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                   <span className="font-bold text-gray-900 text-left">Invoice no :</span>
                   <span className="font-bold text-gray-900 text-right">{invoice.invoice_number}</span>
                   
                   <span className="text-gray-900 text-left font-semibold">Date :</span>
                   <span className="text-gray-900 text-right">{format(invoiceDate, 'd MMM yyyy')}</span>
                   
                   <span className="text-gray-900 text-left font-semibold">Due Date :</span>
                   <span className="text-gray-900 text-right">{format(dueDate, 'd MMM yyyy')}</span>
                </div>
             </div>
          </div>
       </div>

       {/* Table */}
       <div className="mb-8">
          <table className="w-full">
             <thead>
                <tr className="border-t-2 border-b-2 border-gray-300">
                   <th className="py-3 text-left font-bold uppercase text-xs w-12 pl-2">NO</th>
                   <th className="py-3 text-left font-bold uppercase text-xs">DESCRIPTION</th>
                   <th className="py-3 text-left font-bold uppercase text-xs w-32">PERIOD</th> 
                   <th className="py-3 text-left font-bold uppercase text-xs w-48">DETAILS</th>
                   <th className="py-3 text-right font-bold uppercase text-xs w-32 pr-2">AMOUNT ({currencySymbol})</th>
                </tr>
             </thead>
             <tbody className="border-b-2 border-gray-300">
                {(invoice.items || []).map((item, index) => (
                   <tr key={index}>
                      <td className="py-4 pl-2 text-sm text-gray-900  align-top">{index + 1}</td>
                      <td className="py-4 text-sm text-gray-900 align-top">{item.description}</td>
                      <td className="py-4 text-sm text-gray-900 align-top">
                         {/* Placeholder for Period logic if we had it, using current month as Example */}
                         {format(new Date(invoice.date), "MMM''yy")}
                      </td>
                      <td className="py-4 text-sm text-gray-900 align-top">One Month</td> 
                      <td className="py-4 pr-2 text-sm font-bold text-gray-900 text-right align-top">
                         {formatAmount(item.amount)}
                      </td>
                   </tr>
                ))}
             </tbody>
          </table>
       </div>

       {/* Totals */}
       <div className="flex justify-end mb-16">
          <div className="w-80">
             <div className="flex justify-between py-1 px-4">
                <span className="font-bold text-sm">Sub total</span>
                <span className="font-bold text-sm">{formatAmount(invoice.sub_total)}</span>
             </div>
             <div className="flex justify-between py-1 px-4">
                <span className="font-bold text-sm">Discount</span>
                <span className="font-bold text-sm text-red-500">-{formatAmount(invoice.discount || 0)}</span>
             </div>
             <div className="flex justify-between py-1 px-4 mb-2">
                <span className="font-bold text-sm">Tax 0%</span>
                <span className="font-bold text-sm">{formatAmount(0)}</span>
             </div>
             <div className="bg-black text-white flex justify-between py-2 px-4">
                <span className="font-bold uppercase text-sm">GRAND TOTAL</span>
                <span className="font-bold text-sm">{formatAmount(invoice.total)}</span>
             </div>
          </div>
       </div>

       {/* Footer Info */}
       <div className="mb-12">
          <h3 className="font-bold text-gray-900 mb-2">Payment Instructions</h3>
          <div className="text-gray-900 text-sm leading-relaxed mb-4">
             <div>Name: {company.name}</div>
             <div>Acc. No: 25220200001589</div>
             <div>IFSC Code: FDRL0002522</div>
          </div>
          
          <div className="text-sm underline text-gray-900 mb-8">
             Payment Link: https://razorpay.me/@kickoffchessacademyllp
          </div>

          <h3 className="font-bold text-gray-900 mb-2">Term and Conditions :</h3>
          <p className="text-gray-900 text-sm leading-relaxed max-w-2xl">
             Please send payment within 2 days of receiving this invoice. Kindly confirm once the payment has been made.
          </p>
       </div>

       {/* Divider */}
       <div className="border-t border-gray-400 mb-6"></div>

       {/* Contact Footer */}
       <div className="flex justify-between items-center text-xs">
           <div className="flex items-center gap-2">
               {/* Phone Icon Placeholder */}
               <span className="font-bold text-lg">📞</span>
               <div>
                   <div className="font-bold">Phone</div>
                   <div className="text-gray-900">{company.phone || "+91 70223 52611"}</div>
               </div>
           </div>
           
           <div className="flex items-center gap-2">
               {/* Mail Icon Placeholder */}
               <span className="font-bold text-lg">✉️</span>
               <div>
                   <div className="font-bold">Mail</div>
                   <div className="text-gray-900 lowercase">{company.email || "info@kickoffchess.com"}</div>
               </div>
           </div>
           
           <div className="flex items-center gap-2">
               {/* Web Icon Placeholder */}
               <span className="font-bold text-lg">🌐</span>
               <div>
                   <div className="font-bold">Website</div>
                   <div className="text-gray-900 lowercase">{company.website || "www.kickoffchess.com"}</div>
               </div>
           </div>
       </div>

       {/* Bottom Art Placeholder */}
       <div className="absolute bottom-4 left-4 w-16 h-16">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={BOTTOM_ART_URL} alt="" className="object-contain w-full h-full opacity-80" />
       </div>
       
       <div className="text-[8px] text-center text-gray-700 mt-8 mb-4">
          Thank you for joining Kickoffchess Academy — we&apos;re excited to see {(invoice.customer_name || 'Student').split(' ')[0]} grow with every move! ♟️
       </div>

    </div>
  );
}
