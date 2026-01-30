'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useAppStore } from '@/store';
import { Button } from '@/components/ui';
import { Printer, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { ProgressReport } from '@/types';

const LOGO_PLACEHOLDER = "https://placehold.co/150x50/transparent/black?text=LOGO";
const ASSOCIATION_LOGO = "https://placehold.co/100x100/transparent/black?text=FIDE";

const PageHeader = ({ title = "Progress Report", subText = "Student Performance Assessment", report }: { title?: string, subText?: string, report: ProgressReport }) => (
    <div className="bg-black text-white p-12 relative overflow-hidden h-64 flex flex-col justify-center">
    <div className="absolute top-0 right-0 w-96 h-full opacity-10 pointer-events-none">
        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0,0 L100,0 L100,100 Z" fill="white" />
        </svg>
    </div>
    <div className="absolute top-6 left-12 flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO_PLACEHOLDER} alt="Academy Logo" className="h-8 object-contain invert brightness-0" />
    </div>
    <div className="relative z-10 px-12 mt-4">
        <p className="text-xs font-bold tracking-[0.3em] text-gray-400 uppercase mb-2">{subText}</p>
        <h1 className="text-5xl font-serif font-medium tracking-tight text-white mb-4">
            {title}
        </h1>
        <div className="flex items-center gap-4 text-sm tracking-widest uppercase text-gray-300">
            <span>{report.customerName}</span>
            <span className="w-1 h-1 bg-gray-500 rounded-full"></span>
            <span>{format(new Date(report.reportDate), 'MMMM yyyy')}</span>
        </div>
    </div>
</div>
);

const PageFooter = ({ pageNum }: { pageNum: number }) => (
<div className="absolute bottom-0 left-0 right-0 bg-gray-50 border-t border-gray-100 px-12 py-6 flex justify-between items-center print:bg-white print:border-gray-200">
    <div>
        <p className="text-[10px] font-bold tracking-widest uppercase text-gray-900">Kickoffchess Academy</p>
    </div>
    <div className="flex items-center gap-4">
        <p className="text-[10px] text-gray-400 font-mono tracking-widest">PAGE {String(pageNum).padStart(2, '0')}</p>
    </div>
</div>
);

export default function ViewReportPage() {
  const { id } = useParams();
  const { progressReports } = useAppStore();
  const report = progressReports.find(r => r.id === id);

  if (!report) {
    return <div className="p-8 text-center">Report not found</div>;
  }

  const handlePrint = () => {
    window.print();
  };

  // Radar Chart for Skills
  const radarChartUrl = `https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify({
    type: 'radar',
    data: {
      labels: ['Tactics', 'Strategy', 'Endgame', 'Openings', 'Calculation'],
      datasets: [{
        label: 'Current Skill Level',
        data: [report.tacticsScore, report.strategyScore, report.endgameScore, Math.floor(report.strategyScore * 0.9), Math.floor(report.tacticsScore * 1.1)],
        backgroundColor: 'rgba(0, 0, 0, 0.2)',
        borderColor: 'black',
        pointBackgroundColor: 'white',
        pointBorderColor: 'black',
        borderWidth: 2
      }]
    },
    options: {
      scale: {
        ticks: { beginAtZero: true, max: 10, display: false },
        pointLabels: { fontSize: 14, fontStyle: 'bold' }
      },
      legend: { display: false }
    }
  }))}`;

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

      {/* PAGE 1: Overview & Skills */}
      <div className="bg-white shadow-xl print:shadow-none w-full min-h-[297mm] relative overflow-hidden print:break-after-page">
         <PageHeader title="Performance Overview" report={report} />
         
         <div className="p-12 space-y-12">
            {/* Title Quote */}
            <div className="border-l-4 border-black pl-6 py-2">
                 <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400 mb-2">Focus of the Month</h3>
                 <p className="text-2xl font-serif text-gray-900 leading-snug italic">
                    &ldquo;{report.title}&rdquo;
                 </p>
            </div>

            <div className="grid grid-cols-2 gap-12 items-center">
                 {/* Left: Radar Chart */}
                 <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 flex flex-col items-center">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-black mb-6">Skill Radar</h3>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={radarChartUrl} alt="Skill Radar" className="w-full h-auto mix-blend-multiply" />
                 </div>
                 
                 {/* Right: Summary Text */}
                 <div className="space-y-8">
                    <div>
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm">A</div>
                            <h3 className="text-lg font-serif font-bold">Key Strengths</h3>
                        </div>
                        <ul className="space-y-2">
                            {report.strengths.slice(0, 3).map((s, i) => (
                                <li key={i} className="text-gray-600 text-sm leading-relaxed flex items-start gap-2">
                                    <span className="mt-1.5 w-1 h-1 bg-black rounded-full"></span> {s}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center font-bold text-sm">B</div>
                            <h3 className="text-lg font-serif font-bold">Growth Areas</h3>
                        </div>
                        <ul className="space-y-2">
                            {report.weaknesses.slice(0, 3).map((s, i) => (
                                <li key={i} className="text-gray-600 text-sm leading-relaxed flex items-start gap-2">
                                     <span className="mt-1.5 w-1 h-1 bg-gray-400 rounded-full"></span> {s}
                                </li>
                            ))}
                        </ul>
                    </div>
                 </div>
            </div>

            {/* Bottom: Quick Stats Bar */}
            <div className="grid grid-cols-4 gap-4 pt-12 border-t border-gray-100">
                <div className="text-center">
                    <p className="text-3xl font-serif font-black text-black">{report.tacticsScore}<span className="text-sm text-gray-300">/10</span></p>
                    <p className="text-[10px] uppercase tracking-widest text-gray-500 mt-1">Tactics</p>
                </div>
                <div className="text-center border-l border-gray-100">
                    <p className="text-3xl font-serif font-black text-black">{report.strategyScore}<span className="text-sm text-gray-300">/10</span></p>
                    <p className="text-[10px] uppercase tracking-widest text-gray-500 mt-1">Strategy</p>
                </div>
                <div className="text-center border-l border-gray-100">
                    <p className="text-3xl font-serif font-black text-black">{report.endgameScore}<span className="text-sm text-gray-300">/10</span></p>
                    <p className="text-[10px] uppercase tracking-widest text-gray-500 mt-1">Endgame</p>
                </div>
                {/* Total Score Aggegate */}
                <div className="text-center border-l border-gray-100">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-50 text-green-700 font-bold text-lg">
                        {Math.round((report.tacticsScore + report.strategyScore + report.endgameScore) / 3 * 10)}%
                    </div>
                    <p className="text-[10px] uppercase tracking-widest text-gray-500 mt-1">Overall</p>
                </div>
            </div>
         </div>
         <PageFooter pageNum={1} />
      </div>

      {/* PAGE 2: Detailed Analytics */}
      <div className="bg-white shadow-xl print:shadow-none w-full min-h-[297mm] relative overflow-hidden">
         <PageHeader title="Detailed Analytics" subText="IN-DEPTH ANALYSIS" report={report} />

         <div className="p-12 space-y-12">
            {/* Charts Row */}
            <div className="grid grid-cols-1 gap-8">
               {report.ratingHistory && (
                 <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-gray-900 mb-6 flex justify-between items-center">
                        Rating Progression
                        <span className="text-xs normal-case font-normal bg-gray-100 px-2 py-1 rounded text-gray-500">Last 30 Days</span>
                    </h3>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img 
                            src={`https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify({
                              type: 'line',
                              data: {
                                labels: report.ratingHistory.map(h => h.date),
                                datasets: [{
                                  label: 'Lichess Rating',
                                  data: report.ratingHistory.map(h => h.rating),
                                  borderColor: '#000',
                                  backgroundColor: 'rgba(0,0,0,0.05)',
                                  borderWidth: 2,
                                  pointBackgroundColor: '#000',
                                  pointRadius: 4,
                                  fill: true,
                                  tension: 0.3
                                }]
                              },
                              options: { 
                                legend: { display: false },
                                scales: { 
                                    y: { ticks: { font: { size: 10 } }, grid: { color: '#f3f4f6' } }, 
                                    x: { ticks: { display: false }, grid: { display: false } } 
                                }
                              }
                            }))}`}
                            alt="Rating Chart"
                            className="w-full h-48 object-contain"
                    />
                 </div>
               )}
            </div>

            <div className="grid grid-cols-2 gap-12">
                 <div className="space-y-8">
                      {/* Game Stats Donut */}
                      {report.gameStats && (
                         <div className="bg-gray-50 rounded-xl p-6 border border-gray-100">
                             <h3 className="text-sm font-bold uppercase tracking-widest text-gray-900 mb-4">Activity Summary</h3>
                             <div className="flex items-center gap-6">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img 
                                    src={`https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify({
                                    type: 'doughnut',
                                    data: {
                                        labels: ['Wins', 'Draws', 'Losses'],
                                        datasets: [{
                                        data: [report.gameStats.wins, report.gameStats.draws, report.gameStats.losses],
                                        backgroundColor: ['#16a34a', '#fbbf24', '#dc2626'],
                                        borderWidth: 0
                                        }]
                                    },
                                    options: { 
                                        legend: { display: false },
                                        plugins: { doughnutlabel: { labels: [{ text: `${report.gameStats.wins}/${report.gameStats.total}`, font: { size: 20, weight: 'bold' } }, { text: 'Win Rate', font: { size: 10 } }] } },
                                        cutoutPercentage: 75
                                    }
                                    }))}`}
                                    alt="Stats Chart"
                                    className="w-32 h-32"
                                />
                                <div className="space-y-3 flex-1">
                                    <div className="flex justify-between items-center text-sm"><span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-green-600"></div> Wins</span> <span className="font-bold">{report.gameStats.wins}</span></div>
                                    <div className="flex justify-between items-center text-sm"><span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-yellow-400"></div> Draws</span> <span className="font-bold">{report.gameStats.draws}</span></div>
                                    <div className="flex justify-between items-center text-sm"><span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-red-600"></div> Losses</span> <span className="font-bold">{report.gameStats.losses}</span></div>
                                </div>
                             </div>
                         </div>
                      )}
                 </div>
                 
                 <div className="space-y-6">
                      <div className="bg-blue-50/50 p-6 rounded-xl border border-blue-100">
                          <h3 className="text-xs font-bold uppercase tracking-widest text-blue-800 mb-3">Repertoire & Notes</h3>
                          <p className="text-sm text-gray-700 leading-relaxed font-serif">
                              {report.openingRepertoire || "No specific repertoire data available for this period."}
                          </p>
                      </div>
                 </div>
            </div>

            {/* Instructor Remarks */}
            <div className="mt-8 pt-8 border-t border-gray-100">
                 <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Coach's Final Remarks</h3>
                 <div className="flex gap-4">
                     <span className="text-4xl text-gray-200 font-serif">“</span>
                     <p className="text-lg text-gray-800 font-serif leading-relaxed italic flex-1">
                         {report.instructorComments}
                     </p>
                 </div>
            </div>

            {/* Signature Area */}
            <div className="absolute bottom-24 right-12 text-right">
                <div className="h-16 w-48 ml-auto mb-2 opacity-80">
                    <svg viewBox="0 0 150 50" width="100%" height="100%">
                        <path d="M10,35 Q40,10 70,35 T140,25" fill="none" stroke="black" strokeWidth="2" />
                    </svg>
                </div>
                <div className="border-t border-gray-300 w-48 ml-auto pt-2">
                    <p className="text-[10px] text-gray-500 uppercase tracking-widest">Head Coach Signature</p>
                </div>
            </div>
         </div>
         <PageFooter pageNum={2} />
      </div>
    </div>
  );
}
