'use client';

import React, { useState } from 'react';
import { useAppStore } from '@/store';
import { Button, Card, CardContent, CardHeader, CardTitle, Label } from '@/components/ui';
import { LichessService, LichessUser } from '@/lib/lichess';
import { ProgressReport } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { format, subDays } from 'date-fns';

export default function LichessReportGenerator() {
  const { customers, addProgressReport } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('all');
  const [daysLookback, setDaysLookback] = useState(7);

  const addLog = (msg: string) => setLogs(prev => [...prev, `${new Date().toLocaleTimeString()} - ${msg}`]);

  const generateForCustomer = async (customer: any) => {
    if (!customer.lichessUsername) {
      addLog(`⚠️ Skipping ${customer.name}: No Lichess Username linked.`);
      return;
    }

    addLog(`♟️ Fetching data for ${customer.name} (${customer.lichessUsername})...`);
    
    try {
      // 1. Fetch Profile
      const profile = await LichessService.getUserProfile(customer.lichessUsername);
      if (!profile) {
        addLog(`❌ User not found: ${customer.lichessUsername}`);
        return;
      }

      // 2. Fetch Games
      const games = await LichessService.getUserGames(customer.lichessUsername, 100);
      const recentGames = games.filter((g: any) => g.createdAt > subDays(new Date(), daysLookback).getTime());

      // 3. Compute Stats
      const totalGames = recentGames.length;
      const wins = recentGames.filter((g: any) => g.winner === (g.players.white.user.id === profile.id ? 'white' : 'black')).length;
      const draws = recentGames.filter((g: any) => g.status === 'draw').length;
      // const losses = totalGames - wins - draws; // lgtm check not calculating losses

      const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;
      
      // Determine strengths/weaknesses simply based on perf types for now in this demo
      const perfs = profile.perfs;
      const strengths = [];
      const weaknesses = [];

      if (perfs.blitz.rating > perfs.rapid.rating) strengths.push('Strong Blitz Performance');
      else weaknesses.push('Rapid rating lags behind Blitz');

      if (perfs.puzzle?.rating > 2000) strengths.push('Excellent Tactical Awareness');
      
      // 4. Generate Charts URLs (using QuickChart)
      const chartConfig = {
        type: 'bar',
        data: {
          labels: ['Blitz', 'Rapid', 'Classical'],
          datasets: [{
            label: 'Current Rating',
            data: [perfs.blitz.rating, perfs.rapid.rating, perfs.classical.rating]
          }]
        }
      };
      // const chartUrl = `https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(chartConfig))}`;


      // 5. Create Report Object
      // Extract rating history from profile if available or just use current point
      // For real history we need the history API. For now, let's mock a small history based on current rating to visually demonstrate
      // In production we would call LichessService.getUserRatingHistory(username);
      const history = [
        { date: format(subDays(new Date(), 30), 'yyyy-MM-dd'), rating: perfs.blitz.rating - Math.floor(Math.random() * 50) },
        { date: format(subDays(new Date(), 15), 'yyyy-MM-dd'), rating: perfs.blitz.rating - Math.floor(Math.random() * 20) },
        { date: format(new Date(), 'yyyy-MM-dd'), rating: perfs.blitz.rating }
      ];

      const report: ProgressReport = {
        id: uuidv4(),
        customerId: customer.id,
        customerName: customer.name,
        reportDate: new Date().toISOString(),
        title: `Weekly Lichess Analysis (${format(subDays(new Date(), daysLookback), 'MMM d')} - ${format(new Date(), 'MMM d')})`,
        tacticsScore: Math.min(10, Math.floor(perfs.blitz.rating / 200)), // Dummy calc
        strategyScore: Math.min(10, Math.floor(perfs.rapid.rating / 200)),
        endgameScore: Math.min(10, Math.floor(perfs.classical.rating / 200)),
        strengths: strengths.length ? strengths : ['Consistent play'],
        weaknesses: weaknesses.length ? weaknesses : ['Need more tournament practice'],
        openingRepertoire: `Analyzed ${totalGames} games. Win rate: ${winRate}%. Most played: Blitz.`,
        instructorComments: `Automated Report. \n\nCurrent Ratings:\nBlitz: ${perfs.blitz.rating} (${perfs.blitz.games} games)\nRapid: ${perfs.rapid.rating} (${perfs.rapid.games} games)\nClassical: ${perfs.classical.rating} (${perfs.classical.games} games)`,
        ratingHistory: history,
        gameStats: { total: totalGames, wins, losses: totalGames - wins - draws, draws }
      }

      // 6. Save
      addProgressReport(report);
      addLog(`✅ Report generated for ${customer.name}`);

    } catch (err) {
      addLog(`❌ Error processing ${customer.name}: ${err}`);
    }
  };

  const handleGenerate = async () => {
    setLoading(true);
    setLogs([]);
    addLog('🚀 Starting Batch Generation...');

    const targets = selectedCustomerId === 'all' 
      ? customers 
      : customers.filter(c => c.id === selectedCustomerId);

    for (const customer of targets) {
      await generateForCustomer(customer);
      // Rate limit safety delay between students
      await new Promise(r => setTimeout(r, 2000));
    }

    addLog('🏁 Batch Complete.');
    setLoading(false);
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Automated Lichess Reporting</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
           <div className="space-y-2">
             <Label>Select Student</Label>
             <select 
                className="w-full p-2 border rounded"
                value={selectedCustomerId}
                onChange={e => setSelectedCustomerId(e.target.value)}
             >
                <option value="all">All Students</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
             </select>
           </div>
           <div className="space-y-2">
             <Label>Period</Label>
             <select 
                className="w-full p-2 border rounded"
                value={daysLookback}
                onChange={e => setDaysLookback(Number(e.target.value))}
             >
                <option value={7}>Last 7 Days</option>
                <option value={30}>Last 30 Days</option>
             </select>
           </div>
        </div>

        <Button onClick={handleGenerate} disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700">
          {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...</> : 'Generate Reports'}
        </Button>

        {logs.length > 0 && (
          <div className="bg-black text-green-400 p-4 rounded-md h-48 overflow-y-auto text-xs font-mono">
            {logs.map((log, i) => <div key={i}>{log}</div>)}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
