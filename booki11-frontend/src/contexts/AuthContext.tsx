'use client'

import { authApi } from '@/lib/apis/auth'
import { sessionManager, formatRemainingTime } from '@/lib/session'
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react'

/**
 * SECURITY: User interface for client-side state
 * Only non-sensitive fields are stored in localStorage
 * Sensitive data (balance, phone, etc.) should be fetched from API when needed
 */
interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  emailVerified: boolean
  isActive: boolean
}

/**
 * SECURITY: Minimal user data to store in localStorage
 * This reduces exposure of sensitive data in case of XSS attacks
 */
interface SafeUserData {
  id: string
  firstName: string
  lastName: string
  email: string
  emailVerified: boolean
  isActive: boolean
}

interface AuthContextType {
  user: User | null
  token: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
  remainingSessionTime: number
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [remainingSessionTime, setRemainingSessionTime] = useState<number>(0)
  const [showSessionWarning, setShowSessionWarning] = useState(false)
  const sessionInitializedRef = useRef(false)

  // Logout function - memoized to prevent recreation
  const logout = useCallback(async () => {
    // console.log('🚪 [AuthContext] Logging out...')
    try {
      await authApi.logout()
      // console.log('✅ [AuthContext] Logout API call successful')
    } catch (error) {
      console.error('❌ [AuthContext] Logout API error:', error)
    } finally {
      // Cleanup session manager
      sessionManager.cleanup()
      
      // Clear all auth-related state
      setUser(null)
      setToken(null)
      setShowSessionWarning(false)
      sessionInitializedRef.current = false
      
      // Clear all localStorage data including token
      localStorage.removeItem('booki11_token')
      localStorage.removeItem('booki11_user')
      localStorage.removeItem('booki11_session')
      
      // console.log('🧹 [AuthContext] All auth data cleaned up')
      
      // Redirect to home
      window.location.href = '/'
    }
  }, [])

  // Session timeout warning handler - memoized
  const handleSessionWarning = useCallback((remainingTime: number) => {
    setShowSessionWarning(true)
    
    // Show browser notification if permitted
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('Session Expiring Soon', {
          body: `Your session will expire in ${formatRemainingTime(remainingTime)}. Please save your work.`,
          icon: '/logo.svg'
        })
      }
    }
  }, [])

  // Auto-logout handler - memoized
  const handleAutoLogout = useCallback(() => {
    logout()
  }, [logout])

  /**
   * Silent logout - clears cookie via API without redirect
   * Used when session expires or localStorage is out of sync with cookie
   */
  const silentLogout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Ignore errors - we're just trying to clear the cookie
    }
    // Clear all localStorage data
    localStorage.removeItem('booki11_token')
    localStorage.removeItem('booki11_user')
    localStorage.removeItem('booki11_session')
    sessionManager.cleanup()
  }, [])

  /**
   * Initialize auth from localStorage token
   * Token is stored in localStorage and sent via Authorization header
   * Backend also sets httpOnly cookie as fallback
   * 
   * SECURITY FIX: Ensures cookie and localStorage are always in sync
   * to prevent "ghost authenticated" state where middleware thinks user
   * is logged in but client shows logged out
   */
  useEffect(() => {
    const initAuth = async () => {
      const storedUser = localStorage.getItem('booki11_user')
      const storedToken = localStorage.getItem('booki11_token')
      const wasAutoLoggedOut = localStorage.getItem('booki11_auto_logout')
      
      // Show auto-logout message if applicable
      if (wasAutoLoggedOut === 'true') {
        localStorage.removeItem('booki11_auto_logout')
        alert('Your session has expired due to inactivity. Please login again.')
      }
      
      // Check if we have cached user data and valid session
      if (storedUser && storedToken) {
        try {
          const parsedUser = JSON.parse(storedUser)
          
          // Check if we have session data and if it's still valid
          if (sessionManager.hasSessionData()) {
            if (!sessionManager.isSessionValid()) {
              // SECURITY FIX: Session expired locally - must also clear the httpOnly cookie
              // by calling logout API. This prevents the "ghost authenticated" state where
              // middleware thinks user is logged in (cookie exists) but client shows logged out
              await silentLogout()
              setUser(null)
              setToken(null)
              setLoading(false)
              return
            }
          }
          
          // Set user from cache initially (will be validated by profile fetch below)
          setUser(parsedUser)
          setToken(storedToken)
          
        } catch {
          // Clear corrupted data and cookie
          await silentLogout()
        }
      }
      
      // SECURITY FIX: If no localStorage token, try to recover via cookie-based auth
      // This handles the case where localStorage was cleared but cookie still exists
      // The backend accepts both Authorization header and cookie for authentication
      if (!storedToken) {
        try {
          // Attempt to fetch profile using cookie (credentials: 'include' in apiRequest)
          const response = await authApi.getProfile() as any
          
          if (response.success && response.data && response.data.user) {
            // Cookie auth succeeded - rebuild localStorage state
            const apiUser = response.data.user
            
            const safeUserData: SafeUserData = {
              id: apiUser.id,
              firstName: apiUser.firstName,
              lastName: apiUser.lastName,
              email: apiUser.email,
              emailVerified: apiUser.emailVerified,
              isActive: apiUser.isActive,
            }
            
            localStorage.setItem('booki11_user', JSON.stringify(safeUserData))
            setUser(safeUserData)
            
            // Note: We don't have the token to store in localStorage
            // The user will need to re-login to get a fresh token for localStorage
            // But at least the UI will show them as logged in correctly
            setToken(null)
            setLoading(false)
            return
          }
        } catch {
          // Cookie auth failed - user is truly not authenticated
          // Clear any stale data to ensure clean state
          await silentLogout()
        }
        
        setUser(null)
        setToken(null)
        setLoading(false)
        return
      }
      
      // Try to fetch profile to validate session
      // This validates the token is still valid and gets fresh user data
      // Token is already in localStorage, so apiRequest will read it via getAuthToken()
      try {
        const response = await authApi.getProfile() as any
        
        if (response.success && response.data && response.data.user) {
          // Extract user data from response
          const apiUser = response.data.user
          
          // Only store non-sensitive fields in localStorage
          const safeUserData: SafeUserData = {
            id: apiUser.id,
            firstName: apiUser.firstName,
            lastName: apiUser.lastName,
            email: apiUser.email,
            emailVerified: apiUser.emailVerified,
            isActive: apiUser.isActive,
          }
          
          // Store minimal data in localStorage for UI purposes only
          localStorage.setItem('booki11_user', JSON.stringify(safeUserData))
          
          // Set user state
          setUser(safeUserData)
          // Keep existing token if we have one
          if (storedToken) {
            setToken(storedToken)
          }
        } else {
          // Profile fetch failed - user is not authenticated
          // Clear any stale local data and cookie
          await silentLogout()
          setUser(null)
          setToken(null)
        }
      } catch (error: any) {
        // Only clear auth data if it's a 401/403 error (unauthorized/invalid token)
        // Don't clear on network errors or other issues
        if (error?.status === 401 || error?.status === 403) {
          // Profile fetch failed - likely no valid session
          // Clear any stale local data and cookie
          await silentLogout()
          setUser(null)
          setToken(null)
        } else if (storedUser && storedToken) {
          // Network error or other issue - keep existing data but don't set user state
          // This prevents clearing valid tokens on temporary network issues
          try {
            const parsedUser = JSON.parse(storedUser)
            setUser(parsedUser)
            setToken(storedToken)
          } catch {
            // Corrupted data, clear it
            await silentLogout()
            setUser(null)
            setToken(null)
          }
        }
      }
      
      setLoading(false)
    }
    
    initAuth()
  }, [silentLogout])

  // Initialize session manager when user is set
  // SECURITY FIX: Initialize session manager when user exists (token may be null in cookie-recovery case)
  useEffect(() => {
    if (user && !sessionInitializedRef.current) {
      // Initialize session manager
      sessionManager.init(
        user.id,
        handleAutoLogout,
        handleSessionWarning
      )
      
      sessionInitializedRef.current = true
      
      // Update remaining time every second
      const timeInterval = setInterval(() => {
        setRemainingSessionTime(sessionManager.getRemainingTime())
      }, 1000)
      
      // Notify all components that auth state has been loaded
      setTimeout(() => {
        window.dispatchEvent(new Event('auth-state-changed'))
      }, 100)
      
      return () => {
        clearInterval(timeInterval)
      }
    }
  }, [user, handleAutoLogout, handleSessionWarning])

  /**
   * Login function
   * Stores token in localStorage for Authorization header
   * Backend also sets httpOnly cookie as fallback
   */
  const login = useCallback(async (email: string, password: string) => {
    try {
      const response = await authApi.login({ email, password }) as any
      
      if (response.success && response.user) {
        // Store the token for Authorization header (needed for cross-origin requests)
        if (response.token) {
          localStorage.setItem('booki11_token', response.token)
          setToken(response.token)
        }
        
        // Store minimal, non-sensitive user data for UI purposes
        const safeUserData: SafeUserData = {
          id: response.user.id,
          firstName: response.user.firstName,
          lastName: response.user.lastName,
          email: response.user.email,
          emailVerified: response.user.emailVerified,
          isActive: response.user.isActive,
        }
        
        localStorage.setItem('booki11_user', JSON.stringify(safeUserData))
        
        // Update state (this will trigger session initialization)
        setUser(safeUserData)
        sessionInitializedRef.current = false // Reset to allow re-initialization
        
        // Request notification permission
        if (typeof window !== 'undefined' && 'Notification' in window) {
          if (Notification.permission === 'default') {
            Notification.requestPermission()
          }
        }
      }
    } catch (error) {
      console.error('Login failed:', error)
      throw error
    }
  }, [])

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    // SECURITY FIX: User is authenticated if we have user data
    // Token may be null in cookie-recovery case, but user can still make API calls via cookie
    isAuthenticated: !!user,
    remainingSessionTime
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
      
      {/* Session Warning Modal */}
      {showSessionWarning && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4 shadow-xl">
            <h3 className="text-lg font-bold text-red-600 mb-2">⚠️ Session Expiring Soon</h3>
            <p className="text-gray-700 mb-4">
              Your session will expire in {formatRemainingTime(remainingSessionTime)} due to inactivity.
              Please save your work.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  sessionManager.extendSession()
                  setShowSessionWarning(false)
                }}
                className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                Stay Logged In
              </button>
              <button
                onClick={logout}
                className="flex-1 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors font-medium"
              >
                Logout Now
              </button>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
