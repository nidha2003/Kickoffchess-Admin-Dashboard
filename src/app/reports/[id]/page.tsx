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
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend } from 'recharts';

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
  const ratingHistory = metrics.rating_history || [];
  
  // Calculate the cutoff date based on report date and period
  const reportDate = new Date(report.report_date);
  const cutoffDate = new Date(reportDate);
  // Use the period stored in metrics, or default to 90 days
  const daysLookback = metrics.period_days || 90;
  cutoffDate.setDate(cutoffDate.getDate() - daysLookback);
  const cutoffTimestamp = cutoffDate.getTime();
  
  // Process rating history for multiple game types, filtering by date and type
  // Lichess API may return game types with different capitalizations
  const allowedGameTypes = ['Blitz', 'Rapid', 'Classical', 'Puzzle', 'blitz', 'rapid', 'classical', 'puzzle'];
  const processedRatingHistory: any = {};
  ratingHistory.forEach((perfHistory: any) => {
    const perfType = perfHistory.name; // e.g., "Blitz", "Rapid", "puzzle"
    // Only process allowed game types
    if (!allowedGameTypes.includes(perfType)) {
      return;
    }
    if (!processedRatingHistory[perfType]) {
      processedRatingHistory[perfType] = [];
    }
    perfHistory.points?.forEach((pt: any) => {
      const timestamp = new Date(pt[0], pt[1], pt[2]).getTime();
      // Only include points within the selected period
      if (timestamp >= cutoffTimestamp) {
        processedRatingHistory[perfType].push({
          date: new Date(pt[0], pt[1], pt[2]).toLocaleDateString(),
          rating: pt[3],
          timestamp: timestamp
        });
      }
    });
  });

  // Merge all rating histories into a single timeline
  const allDates = new Set<number>();
  Object.values(processedRatingHistory).forEach((history: any) => {
    history.forEach((pt: any) => allDates.add(pt.timestamp));
  });
  
  const sortedDates = Array.from(allDates).sort((a, b) => a - b);
  const chartData = sortedDates.map(timestamp => {
    const dataPoint: any = { date: new Date(timestamp).toLocaleDateString() };
    Object.keys(processedRatingHistory).forEach(perfType => {
      const history = processedRatingHistory[perfType];
      const point = history.find((p: any) => p.timestamp === timestamp);
      if (point) {
        dataPoint[perfType] = point.rating;
      }
    });
    return dataPoint;
  });

  // Game Type Distribution
  const gameTypeData = metrics.game_type_distribution ? [
    { name: 'Blitz', value: metrics.game_type_distribution.blitz || 0 },
    { name: 'Rapid', value: metrics.game_type_distribution.rapid || 0 },
    { name: 'Classical', value: metrics.game_type_distribution.classical || 0 },
    { name: 'Bullet', value: metrics.game_type_distribution.bullet || 0 },
  ].filter(item => item.value > 0) : [];

  // Win/Loss/Draw Data
  const winLossData = metrics.stats ? [
    { name: 'Wins', value: metrics.stats.wins || 0, color: '#10b981' },
    { name: 'Losses', value: metrics.stats.losses || 0, color: '#ef4444' },
    { name: 'Draws', value: metrics.stats.draws || 0, color: '#6b7280' },
  ].filter(item => item.value > 0) : [];

  // Performance Comparison Data
  const activeRatings = metrics.active_ratings || [];
  const performanceData = activeRatings.map((r: any) => ({
    type: r.type,
    rating: r.rating,
    games: r.games
  }));

  const companyLogo = settings?.company_logo || "/logo.png";
  const companyName = settings?.company_name || "Kickoffchess Academy";

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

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

      {/* PAGE 1: Overview & Rating Progression */}
      <div className="bg-white shadow-xl print:shadow-none w-full min-h-[297mm] relative overflow-hidden print:break-after-page flex flex-col">
         {/* Header */}
         <div className="bg-black text-white p-12 relative overflow-hidden h-64 flex flex-col justify-center shrink-0">
            <div className="absolute top-0 right-0 w-96 h-full opacity-10 pointer-events-none">
                <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <path d="M0,0 L100,0 L100,100 Z" fill="white" />
                </svg>
            </div>
            <div className="absolute top-6 left-8 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {companyLogo && <img src={companyLogo} alt="Academy Logo" className="h-16 object-contain" />}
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
            
            {/* Stats Overview - Conditional Ratings */}
             <div className="grid grid-cols-2 gap-12">
                  <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                     <h3 className="text-sm font-bold uppercase tracking-widest text-black mb-6">Current Ratings</h3>
                     {activeRatings.length > 0 ? (
                       <div className="space-y-4">
                         {activeRatings.map((rating: any, idx: number) => (
                           <div key={idx} className="flex justify-between border-b border-gray-200 pb-2">
                             <span className="text-gray-600">{rating.type}</span>
                             <div className="text-right">
                               <span className="font-bold text-xl">{rating.rating}</span>
                               <span className={`ml-2 text-sm ${rating.prog > 0 ? 'text-green-600' : rating.prog < 0 ? 'text-red-500' : 'text-gray-400'}`}>
                                 {rating.prog > 0 ? '+' : ''}{rating.prog}
                               </span>
                             </div>
                           </div>
                         ))}
                       </div>
                     ) : (
                       <p className="text-gray-400 italic">No rated games played yet</p>
                     )}
                  </div>
                  
                  <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                     <h3 className="text-sm font-bold uppercase tracking-widest text-black mb-6">Period Statistics</h3>
                     <div className="space-y-4">
                         <div className="flex justify-between border-b border-gray-200 pb-2">
                             <span className="text-gray-600">Games Played</span>
                             <span className="font-bold text-xl">{metrics.stats?.total_games_period || 0}</span>
                         </div>
                         {metrics.stats?.win_rate !== undefined && (
                             <div className="flex justify-between border-b border-gray-200 pb-2">
                                 <span className="text-gray-600">Win Rate</span>
                                 <span className="font-bold text-xl text-green-600">{metrics.stats.win_rate}%</span>
                             </div>
                         )}
                         {metrics.puzzle_performance && (
                             <div className="flex justify-between border-b border-gray-200 pb-2">
                                 <span className="text-gray-600">Puzzle Rating</span>
                                 <span className="font-bold text-xl text-purple-600">{metrics.puzzle_performance.rating}</span>
                             </div>
                         )}
                     </div>
                  </div>
             </div>

             {/* Rating Progression Chart */}
              <div className="h-80 w-full">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-4">Rating Progression Over Time</h3>
                  {chartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartData}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                              <XAxis dataKey="date" hide />
                              <YAxis domain={['auto', 'auto']} fontSize={10} tickLine={false} axisLine={false} />
                              <Tooltip />
                              <Legend />
                              {Object.keys(processedRatingHistory).map((perfType, idx) => (
                                <Line 
                                  key={perfType} 
                                  type="monotone" 
                                  dataKey={perfType} 
                                  stroke={COLORS[idx % COLORS.length]} 
                                  strokeWidth={2} 
                                  dot={false} 
                                />
                              ))}
                          </LineChart>
                      </ResponsiveContainer>
                  ) : (
                      <div className="h-full flex items-center justify-center text-gray-400 bg-gray-50 rounded-lg text-sm">
                          No historical data available
                      </div>
                  )}
              </div>

            {/* Footer */}
             <div className="pt-6 border-t border-gray-100 flex justify-between items-center text-gray-400 text-xs uppercase tracking-widest mt-auto">
                 <p>{companyName}</p>
                 <p>Page 1 of 3</p>
            </div>
         </div>
      </div>

      {/* PAGE 2: Charts & Visual Analytics */}
      <div className="bg-white shadow-xl print:shadow-none w-full min-h-[297mm] relative overflow-hidden print:break-after-page flex flex-col p-12">
          
          <div className="mb-12">
              <h2 className="text-2xl font-serif font-bold text-gray-900 mb-2">Performance Analytics</h2>
              <p className="text-gray-500 text-sm">{format(new Date(report.report_date), 'MMMM do, yyyy')}</p>
          </div>

          <div className="grid grid-cols-2 gap-12 mb-12">
                {/* Game Type Distribution */}
                <div className="space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500">Game Type Distribution</h3>
                    {gameTypeData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={250}>
                          <PieChart>
                              <Pie
                                  data={gameTypeData}
                                  cx="50%"
                                  cy="50%"
                                  labelLine={false}
                                  label={(entry) => `${entry.name}: ${entry.value}`}
                                  outerRadius={80}
                                  fill="#8884d8"
                                  dataKey="value"
                              >
                                  {gameTypeData.map((entry, index) => (
                                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                  ))}
                              </Pie>
                              <Tooltip />
                          </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-64 flex items-center justify-center text-gray-400 bg-gray-50 rounded-lg">
                        No game data available
                      </div>
                    )}
                </div>

                {/* Win/Loss/Draw Statistics */}
                <div className="space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500">Win/Loss/Draw Statistics</h3>
                    {winLossData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={250}>
                          <PieChart>
                              <Pie
                                  data={winLossData}
                                  cx="50%"
                                  cy="50%"
                                  labelLine={false}
                                  label={(entry) => `${entry.name}: ${entry.value}`}
                                  outerRadius={80}
                                  fill="#8884d8"
                                  dataKey="value"
                              >
                                  {winLossData.map((entry, index) => (
                                      <Cell key={`cell-${index}`} fill={entry.color} />
                                  ))}
                              </Pie>
                              <Tooltip />
                          </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-64 flex items-center justify-center text-gray-400 bg-gray-50 rounded-lg">
                        No game results available
                      </div>
                    )}
                </div>
          </div>

          {/* Performance Comparison Bar Chart */}
          <div className="mb-12">
              <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-4">Rating Comparison Across Game Types</h3>
              {performanceData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={performanceData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                        <XAxis dataKey="type" fontSize={12} />
                        <YAxis fontSize={10} tickLine={false} axisLine={false} />
                        <Tooltip />
                        <Bar dataKey="rating" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-gray-400 bg-gray-50 rounded-lg">
                  No rating data available
                </div>
              )}
          </div>

          {/* Puzzle Performance Section */}
          {metrics.puzzle_performance && (
            <div className="bg-purple-50/50 p-8 rounded-xl border border-purple-100">
                <h3 className="text-xs font-bold uppercase tracking-widest text-purple-800 mb-4">Tactical Puzzle Performance</h3>
                <div className="grid grid-cols-3 gap-6">
                    <div>
                        <p className="text-gray-600 text-sm">Puzzle Rating</p>
                        <p className="text-3xl font-bold text-purple-600">{metrics.puzzle_performance.rating}</p>
                    </div>
                    <div>
                        <p className="text-gray-600 text-sm">Puzzles Solved</p>
                        <p className="text-3xl font-bold">{metrics.puzzle_performance.games}</p>
                    </div>
                    <div>
                        <p className="text-gray-600 text-sm">Progress</p>
                        <p className={`text-3xl font-bold ${metrics.puzzle_performance.prog > 0 ? 'text-green-600' : 'text-red-500'}`}>
                          {metrics.puzzle_performance.prog > 0 ? '+' : ''}{metrics.puzzle_performance.prog}
                        </p>
                    </div>
                </div>
            </div>
          )}

           {/* Footer */}
             <div className="pt-6 border-t border-gray-100 flex justify-between items-center text-gray-400 text-xs uppercase tracking-widest mt-auto">
                 <p>{companyName}</p>
                 <p>Page 2 of 3</p>
            </div>
      </div>

      {/* PAGE 3: Detailed Analysis & Games */}
      <div className="bg-white shadow-xl print:shadow-none w-full min-h-[297mm] relative overflow-hidden print:break-before-page flex flex-col p-12">
          
          <div className="mb-12">
              <h2 className="text-2xl font-serif font-bold text-gray-900 mb-2">Detailed Analysis</h2>
              <p className="text-gray-500 text-sm">{format(new Date(report.report_date), 'MMMM do, yyyy')}</p>
          </div>

          <div className="grid grid-cols-2 gap-12 mb-12">
                <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm">📝</div>
                        <h3 className="text-sm font-bold uppercase tracking-widest">Instructor Notes</h3>
                    </div>
                    <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap p-4 bg-blue-50/50 rounded-lg border border-blue-50">
                        {report.progress_notes || "No notes available."}
                    </p>
                </div>
                <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-sm">!</div>
                        <h3 className="text-sm font-bold uppercase tracking-widest">Areas for Improvement</h3>
                    </div>
                    <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap p-4 bg-red-50/50 rounded-lg border border-red-50">
                        {report.improvements || "None identified."}
                    </p>
                </div>
          </div>

          <div className="mb-12">
              <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-bold text-sm">✓</div>
                  <h3 className="text-sm font-bold uppercase tracking-widest">Recommendations</h3>
              </div>
              <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap p-4 bg-green-50/50 rounded-lg border border-green-50">
                  {report.recommendations || "None provided."}
              </p>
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
                               {metrics.recent_games.slice(0, 12).map((game: any, i: number) => {
                                   const isWhite = game.players?.white?.user?.id === metrics.profile?.id;
                                   const result = game.winner ? (game.winner === (isWhite ? 'white' : 'black') ? 'Win' : 'Loss') : 'Draw';
                                   
                                   return (
                                       <tr key={game.id || i} className="hover:bg-gray-50">
                                           <td className="p-3 text-gray-500">{new Date(game.createdAt).toLocaleDateString()}</td>
                                           <td className="p-3 font-medium">
                                               {isWhite ? game.players?.black?.user?.name || 'Anon' : game.players?.white?.user?.name || 'Anon'}
                                           </td>
                                           <td className="p-3 text-gray-500">
                                               {isWhite ? game.players?.white?.rating : game.players?.black?.rating}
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
                 <p>Page 3 of 3</p>
            </div>
      </div>
    </div>
  );
}


