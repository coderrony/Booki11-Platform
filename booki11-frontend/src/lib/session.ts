/**
 * Session Management and Auto-Logout System
 * Implements automatic logout after configurable inactivity period
 * SECURITY: Protects against unauthorized access from idle sessions
 */

const SESSION_TIMEOUT = 4 * 60 * 60 * 1000; // 4 hours in milliseconds
const ACTIVITY_CHECK_INTERVAL = 60 * 1000; // Check every minute
const WARNING_TIME = 5 * 60 * 1000; // Show warning 5 minutes before logout

interface SessionData {
  lastActivity: number;
  loginTime: number;
  userId: string;
  warningShown: boolean;
}

class SessionManager {
  private activityTimer: NodeJS.Timeout | null = null;
  private warningTimer: NodeJS.Timeout | null = null;
  private sessionData: SessionData | null = null;
  private onLogout: (() => void) | null = null;
  private onWarning: ((remainingTime: number) => void) | null = null;

  /**
   * Initialize session tracking
   * @param userId - Current user's ID
   * @param onLogoutCallback - Function to call on auto-logout
   * @param onWarningCallback - Function to call when showing warning
   */
  init(
    userId: string, 
    onLogoutCallback: () => void,
    onWarningCallback?: (remainingTime: number) => void
  ) {
    this.cleanup();
    
    this.sessionData = {
      lastActivity: Date.now(),
      loginTime: Date.now(),
      userId,
      warningShown: false
    };

    this.onLogout = onLogoutCallback;
    this.onWarning = onWarningCallback || null;

    // Start monitoring user activity
    this.startActivityMonitoring();
    
    // Attach activity listeners
    this.attachActivityListeners();

    // Store session data in localStorage for persistence
    this.saveSessionData();

    // console.log('✅ Session Manager: Initialized for user', userId);
  }

  /**
   * Start monitoring for session timeout
   */
  private startActivityMonitoring() {
    this.activityTimer = setInterval(() => {
      if (!this.sessionData) return;

      const now = Date.now();
      const timeSinceLastActivity = now - this.sessionData.lastActivity;
      const remainingTime = SESSION_TIMEOUT - timeSinceLastActivity;

      // Show warning before logout
      if (remainingTime <= WARNING_TIME && !this.sessionData.warningShown) {
        this.sessionData.warningShown = true;
        this.saveSessionData();
        if (this.onWarning) {
          this.onWarning(remainingTime);
        }
        // console.log('⚠️ Session Manager: Warning - Session expiring soon');
      }

      // Auto logout if session expired
      if (timeSinceLastActivity >= SESSION_TIMEOUT) {
        // console.log('🔒 Session Manager: Session timeout - Auto logout');
        this.logout(true);
      }
    }, ACTIVITY_CHECK_INTERVAL);
  }

  /**
   * Attach event listeners for user activity
   */
  private attachActivityListeners() {
    if (typeof window === 'undefined') return;

    const activityEvents = [
      'mousedown',
      'mousemove',
      'keypress',
      'scroll',
      'touchstart',
      'click'
    ];

    const handleActivity = () => {
      this.updateActivity();
    };

    activityEvents.forEach(event => {
      window.addEventListener(event, handleActivity, { passive: true });
    });
  }

  /**
   * Update last activity timestamp
   */
  updateActivity() {
    if (!this.sessionData) return;

    this.sessionData.lastActivity = Date.now();
    this.sessionData.warningShown = false; // Reset warning
    this.saveSessionData();
  }

  /**
   * Save session data to localStorage
   */
  private saveSessionData() {
    if (!this.sessionData || typeof window === 'undefined') return;
    
    try {
      localStorage.setItem('booki11_session', JSON.stringify(this.sessionData));
    } catch (error) {
      console.error('Failed to save session data:', error);
    }
  }

  /**
   * Load session data from localStorage
   */
  private loadSessionData(): SessionData | null {
    if (typeof window === 'undefined') return null;

    try {
      const data = localStorage.getItem('booki11_session');
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Failed to load session data:', error);
      return null;
    }
  }

  /**
   * Check if session is valid (not expired)
   * Returns true only if there's existing session data that hasn't expired
   */
  isSessionValid(): boolean {
    const savedData = this.loadSessionData();
    if (!savedData) return false;

    const now = Date.now();
    const timeSinceLastActivity = now - savedData.lastActivity;

    return timeSinceLastActivity < SESSION_TIMEOUT;
  }

  /**
   * Check if session data exists
   * Used to determine if we should validate the session
   */
  hasSessionData(): boolean {
    return this.loadSessionData() !== null;
  }

  /**
   * Get remaining session time in milliseconds
   */
  getRemainingTime(): number {
    if (!this.sessionData) return 0;

    const now = Date.now();
    const timeSinceLastActivity = now - this.sessionData.lastActivity;
    const remaining = SESSION_TIMEOUT - timeSinceLastActivity;

    return Math.max(0, remaining);
  }

  /**
   * Manually trigger logout
   * @param isAutoLogout - Whether this is an automatic logout
   */
  logout(isAutoLogout: boolean = false) {
    if (this.onLogout) {
      this.onLogout();
    }
    this.cleanup();

    // Show message to user
    if (isAutoLogout && typeof window !== 'undefined') {
      localStorage.setItem('booki11_auto_logout', 'true');
    }
  }

  /**
   * Cleanup timers and session data
   */
  cleanup() {
    if (this.activityTimer) {
      clearInterval(this.activityTimer);
      this.activityTimer = null;
    }

    if (this.warningTimer) {
      clearTimeout(this.warningTimer);
      this.warningTimer = null;
    }

    this.sessionData = null;

    if (typeof window !== 'undefined') {
      localStorage.removeItem('booki11_session');
    }

    // console.log('🧹 Session Manager: Cleaned up');
  }

  /**
   * Extend session (reset activity timer)
   */
  extendSession() {
    this.updateActivity();
    // console.log('⏰ Session Manager: Session extended');
  }

  /**
   * Get session duration in milliseconds
   */
  getSessionDuration(): number {
    if (!this.sessionData) return 0;
    return Date.now() - this.sessionData.loginTime;
  }
}

// Export singleton instance
export const sessionManager = new SessionManager();

// Export constants for use in components
export const SESSION_TIMEOUT_MS = SESSION_TIMEOUT;
export const WARNING_TIME_MS = WARNING_TIME;

/**
 * Format time in milliseconds to human-readable format
 */
export function formatRemainingTime(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  
  if (minutes > 60) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  }
  
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  
  return `${seconds}s`;
}

