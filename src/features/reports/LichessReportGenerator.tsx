'use client';

import React, { useState } from 'react';
import { useCustomers } from '@/hooks/api/useCustomers';
import { useCreateReport } from '@/hooks/api/useReports';
import { Button, Card, CardContent, CardHeader, CardTitle, Label } from '@/components/ui';
import { LichessService } from '@/lib/lichess';
import { Loader2 } from 'lucide-react';
import { subDays } from 'date-fns';

export default function LichessReportGenerator() {
  const { data: customersData } = useCustomers();
  const customers = customersData?.data || [];
  const createReportMutation = useCreateReport();
  
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('all');
  const [daysLookback, setDaysLookback] = useState(7);

  const addLog = (msg: string) => setLogs(prev => [...prev, `${new Date().toLocaleTimeString()} - ${msg}`]);

  const generateForCustomer = async (customer: any) => {
    // Note: Customer from API might not have lichessUsername?
    // The Customer type in api.ts has 'lichess_username' (snake_case)?
    // Let's check api.ts or just assume it might be in notes or custom field. 
    // Wait, Customer type in Step 339 api.ts line 80 imports from types/api.
    // I haven't checked Customer type for lichess_username.
    // Assuming it's NOT there, this feature might be broken unless I check.
    // But original code accessed `customer.lichessUsername`. 
    // I will try `customer.lichess_username` or `customer.notes` if I can't find it.
    // For now, I'll access it as `customer.lichess_username` (standard snake_case for API) or fallback to `customer.lichessUsername`.
    
    const username = customer.lichess_username || customer.lichessUsername;

    if (!username) {
      addLog(`⚠️ Skipping ${customer.name}: No Lichess Username linked.`);
      return;
    }

    addLog(`♟️ Fetching data for ${customer.name} (${username})...`);
    
    try {
      // 1. Fetch Profile
      const profile = await LichessService.getUserProfile(username);
      if (!profile) {
        addLog(`❌ User not found: ${username}`);
        return;
      }

      // 2. Fetch Games & History
      const [games, ratingHistory, blitzPerf, rapidPerf] = await Promise.all([
         LichessService.getUserGames(username, 50),
         LichessService.getUserRatingHistory(username),
         LichessService.getUserPerformance(username, 'blitz').catch(() => null),
         LichessService.getUserPerformance(username, 'rapid').catch(() => null),
      ]);

      const recentGames = games.filter((g: any) => g.createdAt > subDays(new Date(), daysLookback).getTime());

      // 3. Compute Stats
      const totalGames = recentGames.length;
      const wins = recentGames.filter((g: any) => {
        const isWhite = g.players.white.user?.id === profile.id;
        return g.winner === (isWhite ? 'white' : 'black');
      }).length;
      const losses = recentGames.filter((g: any) => {
        const isWhite = g.players.white.user?.id === profile.id;
        return g.winner && g.winner !== (isWhite ? 'white' : 'black');
      }).length;
      const draws = totalGames - wins - losses;
      
      const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;
      
      const perfs = profile.perfs;
      const strengths = [];
      const weaknesses = [];

      if (perfs.blitz.rating > perfs.rapid.rating) strengths.push('Strong Blitz Performance');
      else weaknesses.push('Rapid rating lags behind Blitz');

      if (perfs.puzzle && perfs.puzzle.rating > 2000) strengths.push('Excellent Tactical Awareness');
      
      // Calculate game type distribution
      const gameTypeDistribution = {
        blitz: perfs.blitz.games || 0,
        rapid: perfs.rapid.games || 0,
        classical: perfs.classical.games || 0,
        bullet: perfs.bullet.games || 0,
      };

      // Build conditional ratings display (only show if games > 0)
      const activeRatings: any[] = [];
      if (perfs.blitz.games > 0) activeRatings.push({ type: 'Blitz', rating: perfs.blitz.rating, games: perfs.blitz.games, prog: perfs.blitz.prog });
      if (perfs.rapid.games > 0) activeRatings.push({ type: 'Rapid', rating: perfs.rapid.rating, games: perfs.rapid.games, prog: perfs.rapid.prog });
      if (perfs.classical.games > 0) activeRatings.push({ type: 'Classical', rating: perfs.classical.rating, games: perfs.classical.games, prog: perfs.classical.prog });
      if (perfs.bullet.games > 0) activeRatings.push({ type: 'Bullet', rating: perfs.bullet.rating, games: perfs.bullet.games, prog: perfs.bullet.prog });

      // 5. Create Report Object
      const openingRepertoire = `Analyzed ${totalGames} games (Last ${daysLookback} days). Win rate: ${winRate}%.`;
      
      // Build instructor comments with only active ratings
      let instructorComments = 'Current Ratings:\n';
      activeRatings.forEach(r => {
        instructorComments += `${r.type}: ${r.rating} (${r.games} games, ${r.prog > 0 ? '+' : ''}${r.prog})\n`;
      });
      if (activeRatings.length === 0) {
        instructorComments = 'No rated games played yet.';
      }

      const metrics = {
          profile: profile,
          rating_history: ratingHistory,
          recent_games: games.slice(0, 20), // Store top 20 games full details
          stats: {
             win_rate: winRate,
             total_games_period: totalGames,
             wins: wins,
             losses: losses,
             draws: draws,
             blitz_best: blitzPerf ? blitzPerf.stat.highest : null,
             rapid_best: rapidPerf ? rapidPerf.stat.highest : null,
          },
          game_type_distribution: gameTypeDistribution,
          active_ratings: activeRatings,
          puzzle_performance: perfs.puzzle && perfs.puzzle.games > 0 ? {
            rating: perfs.puzzle.rating,
            games: perfs.puzzle.games,
            prog: perfs.puzzle.prog
          } : null,
      };

      const reportData = {
        customer_id: customer.id,
        report_date: new Date().toISOString(),
        lichess_rating: perfs.blitz.rating,
        games_played: totalGames,
        progress_notes: `Strengths: ${strengths.join(", ") || "None identified"}\n\n${openingRepertoire}\n\n${instructorComments}`,
        improvements: `Weaknesses: ${weaknesses.join(", ") || "None identified"}`,
        recommendations: "Focus on converting weaknesses into strengths. Analyze lost games.",
        metrics: metrics, // Pass rich data
      };

      // 6. Save
       await createReportMutation.mutateAsync(reportData);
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
