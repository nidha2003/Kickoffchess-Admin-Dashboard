/**
 * Health Check Service
 * Periodically pings the backend health endpoint to keep the Render service alive.
 * Implements intelligent idle detection to minimize impact on user experience.
 */

const HEALTH_ENDPOINT = 'https://kickoffchess-admin-dashboard.onrender.com/health';
const PING_INTERVAL = 15 * 60 * 1000; // 15 minutes
const IDLE_THRESHOLD = 2 * 60 * 1000; // 2 minutes of inactivity
const MAX_RETRIES = 3;

class HealthCheckService {
  private intervalId: NodeJS.Timeout | null = null;
  private lastActivity: number = Date.now();
  private isRunning: boolean = false;
  private retryCount: number = 0;

  /**
   * Start the health check service
   */
  start(): void {
    if (this.isRunning) {
      console.log('[HealthCheck] Service already running');
      return;
    }

    console.log('[HealthCheck] Starting service...');
    this.isRunning = true;
    this.setupActivityTracking();
    
    // Initial ping
    this.ping();

    // Set up periodic pings
    this.intervalId = setInterval(() => {
      this.ping();
    }, PING_INTERVAL);
  }

  /**
   * Stop the health check service
   */
  stop(): void {
    if (!this.isRunning) {
      return;
    }

    console.log('[HealthCheck] Stopping service...');
    this.isRunning = false;

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.removeActivityTracking();
  }

  /**
   * Perform health check ping
   */
  private async ping(): Promise<void> {
    // Check if we should defer the ping based on user activity
    if (this.shouldDeferPing()) {
      console.log('[HealthCheck] Deferring ping - user is active');
      // Schedule retry in 1 minute
      setTimeout(() => this.ping(), 60 * 1000);
      return;
    }

    try {
      console.log('[HealthCheck] Pinging backend...');
      
      await fetch(HEALTH_ENDPOINT, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        // Use no-cors mode to avoid CORS issues, we just want to wake the server
        mode: 'no-cors',
      });

      // Reset retry count on success
      this.retryCount = 0;
      console.log('[HealthCheck] Ping successful');
    } catch (error) {
      console.error('[HealthCheck] Ping failed:', error);
      
      // Retry with exponential backoff
      if (this.retryCount < MAX_RETRIES) {
        this.retryCount++;
        const delay = Math.pow(2, this.retryCount - 1) * 1000; // 1s, 2s, 4s
        console.log(`[HealthCheck] Retrying in ${delay}ms (attempt ${this.retryCount}/${MAX_RETRIES})`);
        
        setTimeout(() => this.ping(), delay);
      } else {
        console.error('[HealthCheck] Max retries reached, will try again on next interval');
        this.retryCount = 0;
      }
    }
  }

  /**
   * Check if ping should be deferred based on user activity
   */
  private shouldDeferPing(): boolean {
    const now = Date.now();
    const timeSinceLastActivity = now - this.lastActivity;
    
    // If tab is hidden, always ping (user not actively using)
    if (document.hidden) {
      return false;
    }

    // If user has been idle for more than threshold, ping
    if (timeSinceLastActivity > IDLE_THRESHOLD) {
      return false;
    }

    // User is active, defer ping
    return true;
  }

  /**
   * Set up activity tracking
   */
  private setupActivityTracking(): void {
    const updateActivity = () => {
      this.lastActivity = Date.now();
    };

    // Track various user activities
    document.addEventListener('mousemove', updateActivity, { passive: true });
    document.addEventListener('mousedown', updateActivity, { passive: true });
    document.addEventListener('keydown', updateActivity, { passive: true });
    document.addEventListener('scroll', updateActivity, { passive: true });
    document.addEventListener('touchstart', updateActivity, { passive: true });
  }

  /**
   * Remove activity tracking
   */
  private removeActivityTracking(): void {
    const updateActivity = () => {
      this.lastActivity = Date.now();
    };

    document.removeEventListener('mousemove', updateActivity);
    document.removeEventListener('mousedown', updateActivity);
    document.removeEventListener('keydown', updateActivity);
    document.removeEventListener('scroll', updateActivity);
    document.removeEventListener('touchstart', updateActivity);
  }
}

// Export singleton instance
export const healthCheckService = new HealthCheckService();
