export interface LichessUser {
  id: string; // username
  username: string;
  perfs: {
    blitz: { rating: number; games: number; prog: number };
    rapid: { rating: number; games: number; prog: number };
    classical: { rating: number; games: number; prog: number };
    bullet: { rating: number; games: number; prog: number };
    puzzle?: { rating: number; games: number; prog: number };
  };
  online: boolean;
  playing: boolean;
  url: string;
}

export interface LichessGame {
  id: string;
  rated: boolean;
  variant: string;
  speed: string;
  perf: string;
  createdAt: number;
  lastMoveAt: number;
  status: string;
  players: {
    white: { user: { name: string; id: string }; rating: number; ratingDiff?: number };
    black: { user: { name: string; id: string }; rating: number; ratingDiff?: number };
  };
  winner?: 'white' | 'black';
}

const BASE_URL = 'https://lichess.org/api';

/**
 * Helper to handle rate limits and delays
 */
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function fetchWithRetry(url: string, retries = 3): Promise<any> {
    try {
        const response = await fetch(url, { headers: { 'Accept': 'application/json' } });
        
        if (response.status === 429) {
            // Rate limit hit
            if (retries > 0) {
                console.warn(`Lichess Rate Limit hit. Retrying in 60s...`);
                await delay(61000); // Wait 1 min
                return fetchWithRetry(url, retries - 1);
            }
            throw new Error('Rate limit exceeded');
        }

        if (!response.ok) {
            if (response.status === 404) return null; // User not found
            throw new Error(`Lichess API Error: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        if (retries > 0) {
            await delay(2000); // Short retry
            return fetchWithRetry(url, retries - 1);
        }
        throw error;
    }
}

export const LichessService = {
    async getUserProfile(username: string): Promise<LichessUser | null> {
        return fetchWithRetry(`${BASE_URL}/user/${username}`);
    },

    async getUserRatingHistory(username: string) {
        return fetchWithRetry(`${BASE_URL}/user/${username}/rating-history`);
    },

    async getUserGames(username: string, nb = 50): Promise<LichessGame[]> {
        // ndjson format handling is complex, for simple V1 lets use standard json if small count
        // OR use the /api/games/user endpoint with standard params
        // Note: Lichess games endpoint often returns NDJSON. 
        // For simplicity in this V1, let's assume we fetch recent games list.
        // Actually, fetching NDJSON in browser requires streaming reader. 
        // To simplify, we will try to set header Accept: application/json or fallback to text parsing.
        
        try {
            const response = await fetch(`${BASE_URL}/games/user/${username}?max=${nb}&perfType=blitz,rapid,classical`, {
                 headers: { 'Accept': 'application/x-ndjson' }
            });
            if (!response.ok) return [];
            
            const text = await response.text();
            if (!text) return [];

            // Parse NDJSON
            const games = text.trim().split('\n').map(line => {
                try { return JSON.parse(line); } catch { return null; }
            }).filter(Boolean);
            
            return games;
        } catch (e) {
            console.error(e);
            return [];
        }
    }
};
