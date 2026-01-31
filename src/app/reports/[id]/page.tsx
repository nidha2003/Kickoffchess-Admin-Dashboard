'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useReport } from '@/hooks/api/useReports';
import { useCustomer } from '@/hooks/api/useCustomers';
import { useSettings } from '@/hooks/api/useSettings';
import { Button } from '@/components/ui';
import { Printer, ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function ViewReportPage() {
  const params = useParams();
  const id = params.id as string;
  const { data: report, isLoading: isReportLoading } = useReport(id);
  const { data: customerData, isLoading: isCustomerLoading } = useCustomer(report?.customer_id || '');
  const { data: settings, isLoading: isSettingsLoading } = useSettings();
  
  const customer = customerData;
  const metrics = report?.metrics || {};

  const isLoading = isReportLoading || (report && isCustomerLoading) || isSettingsLoading;

  if (isLoading) {
    return <div className="h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  if (!report) {
    return <div className="p-8 text-center">Report not found</div>;
  }

  const handlePrint = () => {
    window.print();
  };

  // Prepare Chart Data
  const chartData = metrics.rating_history 
    ? metrics.rating_history.map((pt: any) => ({
        date: new Date(pt[0], pt[1], pt[2]).toLocaleDateString(),
        rating: pt[3]
      }))
    : [];

  const companyLogo = settings?.company_logo || "/kickoffchess-logo.png";
  const companyName = settings?.company_name || "Kickoffchess Academy";

  return (
    <div className="max-w-[210mm] mx-auto space-y-8 print:space-y-0">
      {/* Controls */}
      <div className="flex justify-between items-center print:hidden mb-8">
        <Link href="/reports">
           <Button variant="ghost" size="sm">
             <ArrowLeft className="w-4 h-4 mr-2" /> Back to Reports
           </Button>
        </Link>
        <Button onClick={handlePrint} className="bg-black text-white hover:bg-gray-800">
           <Printer className="w-4 h-4 mr-2" /> Print / PDF
        </Button>
      </div>

      {/* PAGE 1: Overview & Rating */}
      <div className="bg-white shadow-xl print:shadow-none w-full min-h-[297mm] relative overflow-hidden print:break-after-page flex flex-col">
         {/* Header */}
         <div className="bg-black text-white p-12 relative overflow-hidden h-64 flex flex-col justify-center shrink-0">
            <div className="absolute top-0 right-0 w-96 h-full opacity-10 pointer-events-none">
                <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <path d="M0,0 L100,0 L100,100 Z" fill="white" />
                </svg>
            </div>
            <div className="absolute top-6 left-12 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {companyLogo && <img src={companyLogo} alt="Academy Logo" className="h-12 object-contain invert brightness-0" />}
            </div>
            <div className="relative z-10 px-0 mt-8">
                <p className="text-xs font-bold tracking-[0.3em] text-gray-400 uppercase mb-2">Student Performance Assessment</p>
                <h1 className="text-5xl font-serif font-medium tracking-tight text-white mb-4">
                    Progress Report
                </h1>
                <div className="flex items-center gap-4 text-sm tracking-widest uppercase text-gray-300">
                    <span>{customer ? customer.name : 'Unknown Student'}</span>
                    <span className="w-1 h-1 bg-gray-500 rounded-full"></span>
                    <span>{format(new Date(report.report_date), 'MMMM yyyy')}</span>
                </div>
            </div>
        </div>
         
         <div className="p-12 space-y-12 grow flex flex-col">
            
            {/* Stats Overview */}
             <div className="grid grid-cols-2 gap-12">
                  <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                     <h3 className="text-sm font-bold uppercase tracking-widest text-black mb-6">Current Standing</h3>
                     <div className="space-y-4">
                         <div className="flex justify-between border-b border-gray-200 pb-2">
                             <span className="text-gray-600">Lichess Rating (Blitz)</span>
                             <span className="font-bold text-xl">{report.lichess_rating}</span>
                         </div>
                         <div className="flex justify-between border-b border-gray-200 pb-2">
                             <span className="text-gray-600">Games Played (Period)</span>
                             <span className="font-bold text-xl">{report.games_played}</span>
                         </div>
                         {metrics.stats?.win_rate !== undefined && (
                             <div className="flex justify-between border-b border-gray-200 pb-2">
                                 <span className="text-gray-600">Win Rate</span>
                                 <span className="font-bold text-xl text-green-600">{metrics.stats.win_rate}%</span>
                             </div>
                         )}
                     </div>
                  </div>
                  
                  {/* Performance Chart */}
                   <div className="h-64 w-full">
                       <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-4">Rating Progression</h3>
                       {chartData.length > 0 ? (
                           <ResponsiveContainer width="100%" height="100%">
                               <LineChart data={chartData}>
                                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                   <XAxis dataKey="date" hide />
                                   <YAxis domain={['auto', 'auto']} fontSize={10} tickLine={false} axisLine={false} />
                                   <Tooltip />
                                   <Line type="monotone" dataKey="rating" stroke="#000" strokeWidth={2} dot={false} />
                               </LineChart>
                           </ResponsiveContainer>
                       ) : (
                           <div className="h-full flex items-center justify-center text-gray-400 bg-gray-50 rounded-lg text-sm">
                               No historical data available
                           </div>
                       )}
                   </div>
             </div>

             <div className="space-y-6 grow">
                <div className="bg-blue-50/50 p-8 rounded-xl border border-blue-100 h-full">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-blue-800 mb-4">Instructor Notes</h3>
                    <p className="text-base text-gray-800 leading-relaxed font-serif whitespace-pre-wrap">
                        {report.progress_notes || "No notes available."}
                    </p>
                </div>
             </div>

            {/* Footer */}
             <div className="pt-6 border-t border-gray-100 flex justify-between items-center text-gray-400 text-xs uppercase tracking-widest">
                 <p>{companyName}</p>
                 <p>Page 1 of 2</p>
            </div>
         </div>
      </div>

      {/* PAGE 2: Detailed Stats & Games */}
      <div className="bg-white shadow-xl print:shadow-none w-full min-h-[297mm] relative overflow-hidden print:break-before-page flex flex-col p-12">
          
          <div className="mb-12">
              <h2 className="text-2xl font-serif font-bold text-gray-900 mb-2">Detailed Analysis</h2>
              <p className="text-gray-500 text-sm">{format(new Date(report.report_date), 'MMMM do, yyyy')}</p>
          </div>

          <div className="grid grid-cols-2 gap-12 mb-12">
                <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-sm">!</div>
                        <h3 className="text-sm font-bold uppercase tracking-widest">Areas for Improvement</h3>
                    </div>
                    <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap p-4 bg-red-50/50 rounded-lg border border-red-50">
                        {report.improvements || "None identified."}
                    </p>
                </div>
                 <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-bold text-sm">✓</div>
                        <h3 className="text-sm font-bold uppercase tracking-widest">Recommendations</h3>
                    </div>
                    <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap p-4 bg-green-50/50 rounded-lg border border-green-50">
                        {report.recommendations || "None provided."}
                    </p>
                </div>
          </div>

          <div className="grow">
               <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-6">Recent Games Analysis</h3>
               {metrics.recent_games && metrics.recent_games.length > 0 ? (
                   <div className="border border-gray-200 rounded-lg overflow-hidden text-sm">
                       <table className="w-full text-left">
                           <thead className="bg-gray-50 text-gray-500 font-medium">
                               <tr>
                                   <th className="p-3">Date</th>
                                   <th className="p-3">Opponent</th>
                                   <th className="p-3">Rating</th>
                                   <th className="p-3">Result</th>
                                   <th className="p-3">Opening</th>
                               </tr>
                           </thead>
                           <tbody className="divide-y divide-gray-100">
                               {metrics.recent_games.slice(0, 15).map((game: any, i: number) => {
                                   const isWhite = game.players.white.user.id === metrics.profile?.id; // rough check
                                   // Note: API might not return user.id in list if anonymous? 
                                   // Better to use username check if available.
                                   // For now assuming we can determine.
                                   const result = game.winner ? (game.winner === (isWhite ? 'white' : 'black') ? 'Win' : 'Loss') : 'Draw';
                                   
                                   return (
                                       <tr key={game.id || i} className="hover:bg-gray-50">
                                           <td className="p-3 text-gray-500">{new Date(game.createdAt).toLocaleDateString()}</td>
                                           <td className="p-3 font-medium">
                                               {isWhite ? game.players.black.user?.name || 'Anon' : game.players.white.user?.name || 'Anon'}
                                           </td>
                                           <td className="p-3 text-gray-500">
                                               {isWhite ? game.players.white.rating : game.players.black.rating}
                                           </td>
                                           <td className={`p-3 font-bold ${result === 'Win' ? 'text-green-600' : result === 'Loss' ? 'text-red-500' : 'text-gray-500'}`}>
                                               {result}
                                           </td>
                                            <td className="p-3 text-gray-500 truncate max-w-[150px]">{game.opening?.name || game.variant}</td>
                                       </tr>
                                   );
                               })}
                           </tbody>
                       </table>
                   </div>
               ) : (
                   <p className="text-gray-400 italic">No detailed game logs available.</p>
               )}
          </div>

           {/* Footer */}
             <div className="pt-6 border-t border-gray-100 flex justify-between items-center text-gray-400 text-xs uppercase tracking-widest mt-12">
                 <p>{companyName}</p>
                 <p>Page 2 of 2</p>
            </div>
      </div>
    </div>
  );
}
