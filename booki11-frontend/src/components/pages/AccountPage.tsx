'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  User, 
  Shield, 
  Eye,
  EyeOff,
  Save,
  CheckCircle,
  AlertTriangle,
  Lock,
  Mail,
  Phone,
  Calendar,
  MapPin,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { authApi } from '@/lib/apis/auth';

/**
 * User data type from database
 */
interface UserData {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  dateOfBirth?: Date | string | null;
  country?: string | null;
  referralCode?: string | null;
  emailVerified?: boolean;
  isActive?: boolean;
  createdAt?: Date | string;
}

/**
 * Account page component for managing user profile and settings
 * Focuses on Profile Information and Security (Password Change)
 */
export function AccountPage({ userData }: { userData: UserData }) {
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  /**
   * Calculate password strength
   */
  const getPasswordStrength = (password: string): { strength: number; label: string; color: string } => {
    if (!password) return { strength: 0, label: '', color: '' };
    
    let strength = 0;
    
    if (password.length >= 8) strength += 25;
    if (password.length >= 12) strength += 15;
    if (/[a-z]/.test(password)) strength += 15;
    if (/[A-Z]/.test(password)) strength += 15;
    if (/[0-9]/.test(password)) strength += 15;
    if (/[^a-zA-Z0-9]/.test(password)) strength += 15;
    
    if (strength < 40) return { strength, label: 'Weak', color: 'bg-red-500' };
    if (strength < 70) return { strength, label: 'Medium', color: 'bg-yellow-500' };
    return { strength, label: 'Strong', color: 'bg-green-500' };
  };

  /**
   * Format date to readable string
   */
  const formatDate = (date: Date | string | null | undefined): string => {
    if (!date) return 'Not provided';
    try {
      const dateObj = typeof date === 'string' ? new Date(date) : date;
      return dateObj.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    } catch {
      return 'Not provided';
    }
  };

  /**
   * Handle password change
   */
  const handlePasswordChange = async () => {
    // Validation
    if (!currentPassword.trim()) {
      toast.error('Validation Error', {
        description: 'Current password is required'
      });
      return;
    }

    if (!newPassword.trim()) {
      toast.error('Validation Error', {
        description: 'New password is required'
      });
      return;
    }

    if (newPassword.length < 8) {
      toast.error('Validation Error', {
        description: 'New password must be at least 8 characters long'
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('Validation Error', {
        description: 'New password and confirm password do not match'
      });
      return;
    }

    if (currentPassword === newPassword) {
      toast.error('Validation Error', {
        description: 'New password must be different from current password'
      });
      return;
    }

    try {
      setIsChangingPassword(true);

      const result = await authApi.changePassword(currentPassword, newPassword) as any;

      if (result.success) {
        // Clear form
        setNewPassword('');
        setConfirmPassword('');
        setCurrentPassword('');
        
        toast.success('Password Changed!', {
          description: result.message || 'Your password has been changed successfully',
          duration: 5000
        });
      } else {
        // Show detailed errors if available
        let errorMessage = result.message || 'Failed to change password';
        
        if (result.errors && Array.isArray(result.errors) && result.errors.length > 0) {
          errorMessage = result.errors.map((err: string, index: number) => `${index + 1}. ${err}`).join('\n');
        }
        
        toast.error('Password Change Failed', {
          description: errorMessage,
          duration: 8000,
          style: {
            whiteSpace: 'pre-line'
          }
        });
      }
    } catch (error: any) {
      console.error('Error changing password:', error);
      
      // Check if error has detailed validation errors
      let errorMessage = error.message || 'An unexpected error occurred. Please try again.';
      let errorTitle = 'Password Change Failed';
      
      // Handle rate limiting error specifically
      if (error.status === 429 || errorMessage.toLowerCase().includes('too many requests')) {
        errorTitle = 'Too Many Attempts';
        errorMessage = 'You have made too many password change attempts. Please wait a few minutes and try again.';
      } else {
        // Try to get errors from different possible locations
        const errorList = error.errors || error.data?.errors;
        
        if (errorList && Array.isArray(errorList) && errorList.length > 0) {
          // Show each error on a separate line
          errorMessage = errorList.map((err, index) => `${index + 1}. ${err}`).join('\n');
        }
      }
      
      toast.error(errorTitle, {
        description: errorMessage,
        duration: 8000,
        style: {
          whiteSpace: 'pre-line'
        }
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 md:py-8 max-w-6xl">
      <div className="mb-6 md:mb-8">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2">My Account</h1>
        <p className="text-sm sm:text-base text-gray-400">View your profile information and manage security settings</p>
      </div>

      {/* Tab Navigation - Responsive */}
      <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-1 mb-6 md:mb-8 bg-gray-800/50 p-2 sm:p-1 rounded-lg">
        {[
          { id: 'profile', label: 'Profile Information', shortLabel: 'Profile', icon: User },
          { id: 'security', label: 'Security', shortLabel: 'Security', icon: Shield }
        ].map(tab => {
          const IconComponent = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center sm:justify-start gap-2 px-3 sm:px-4 py-2.5 sm:py-2 rounded-md transition-colors text-sm sm:text-base ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-green-600 to-green-700 text-white'
                  : 'text-gray-300 hover:text-white hover:bg-gray-700'
              }`}
            >
              <IconComponent className="w-4 h-4" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>

        {/* Profile Information Tab */}
        {activeTab === 'profile' && (
        <div className="space-y-6">
          {/* Account Status Card */}
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2 text-lg sm:text-xl">
                <User className="w-4 h-4 sm:w-5 sm:h-5" />
                Account Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 sm:space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0">
                <span className="text-gray-300 text-sm sm:text-base">Email Verification:</span>
                <Badge className={`flex items-center gap-1 px-3 py-1 font-medium ${
                  userData.emailVerified 
                    ? 'bg-gradient-to-r from-green-500 to-green-600 text-white border-green-500' 
                    : 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white border-yellow-500'
                }`}>
                  {userData.emailVerified ? (
                    <>
                      <CheckCircle className="w-3 h-3" />
                      Verified
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3 h-3" />
                      Pending
                    </>
                  )}
                </Badge>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0">
                <span className="text-gray-300 text-sm sm:text-base">Account Status:</span>
                <Badge className={`flex items-center gap-1 px-3 py-1 font-medium ${
                  userData.isActive 
                    ? 'bg-gradient-to-r from-green-500 to-green-600 text-white border-green-500' 
                    : 'bg-gradient-to-r from-red-500 to-red-600 text-white border-red-500'
                }`}>
                  {userData.isActive ? (
                    <>
                      <CheckCircle className="w-3 h-3" />
                      Active
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3 h-3" />
                      Inactive
                    </>
                  )}
                </Badge>
              </div>
              {userData.createdAt && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0">
                  <span className="text-gray-300 text-sm sm:text-base">Member Since:</span>
                  <span className="text-gray-300 text-sm sm:text-base">{formatDate(userData.createdAt)}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Personal Information Card - Read Only */}
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2 text-lg sm:text-xl">
                <User className="w-4 h-4 sm:w-5 sm:h-5" />
                Personal Information
              </CardTitle>
              <p className="text-gray-400 text-xs sm:text-sm mt-1">
                This information was provided during registration and cannot be modified. Contact support if you need to update your details.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName" className="text-gray-300 text-xs sm:text-sm flex items-center gap-2">
                    <User className="w-3 h-3 sm:w-4 sm:h-4" />
                    First Name
                  </Label>
                  <Input
                    id="firstName"
                    value={userData.firstName || 'Not provided'}
                    readOnly
                    className="bg-gray-700/50 border-gray-600 text-gray-300 cursor-not-allowed mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="lastName" className="text-gray-300 text-xs sm:text-sm flex items-center gap-2">
                    <User className="w-3 h-3 sm:w-4 sm:h-4" />
                    Last Name
                  </Label>
                  <Input
                    id="lastName"
                    value={userData.lastName || 'Not provided'}
                    readOnly
                    className="bg-gray-700/50 border-gray-600 text-gray-300 cursor-not-allowed mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="email" className="text-gray-300 text-xs sm:text-sm flex items-center gap-2">
                    <Mail className="w-3 h-3 sm:w-4 sm:h-4" />
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={userData.email}
                    readOnly
                    className="bg-gray-700/50 border-gray-600 text-gray-300 cursor-not-allowed mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="phone" className="text-gray-300 text-xs sm:text-sm flex items-center gap-2">
                    <Phone className="w-3 h-3 sm:w-4 sm:h-4" />
                    Phone Number
                  </Label>
                  <Input
                    id="phone"
                    value={userData.phone || 'Not provided'}
                    readOnly
                    className="bg-gray-700/50 border-gray-600 text-gray-300 cursor-not-allowed mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="dateOfBirth" className="text-gray-300 text-xs sm:text-sm flex items-center gap-2">
                    <Calendar className="w-3 h-3 sm:w-4 sm:h-4" />
                    Date of Birth
                  </Label>
                  <Input
                    id="dateOfBirth"
                    value={formatDate(userData.dateOfBirth)}
                    readOnly
                    className="bg-gray-700/50 border-gray-600 text-gray-300 cursor-not-allowed mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="country" className="text-gray-300 text-xs sm:text-sm flex items-center gap-2">
                    <MapPin className="w-3 h-3 sm:w-4 sm:h-4" />
                    Country
                  </Label>
                  <Input
                    id="country"
                    value={userData.country || 'Not provided'}
                    readOnly
                    className="bg-gray-700/50 border-gray-600 text-gray-300 cursor-not-allowed mt-1"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

        {/* Security Tab */}
        {activeTab === 'security' && (
        <div className="space-y-6">
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2 text-lg sm:text-xl">
                <Shield className="w-4 h-4 sm:w-5 sm:h-5" />
                Change Password
              </CardTitle>
              <p className="text-gray-400 text-xs sm:text-sm mt-1">
                Update your password to keep your account secure
              </p>
              <div className="mt-3 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <p className="text-blue-300 text-xs font-semibold mb-1">Password Requirements:</p>
                <ul className="text-blue-200 text-xs space-y-1 list-disc list-inside">
                  <li>At least 8 characters long</li>
                  <li>One uppercase letter (A-Z)</li>
                  <li>One lowercase letter (a-z)</li>
                  <li>One number (0-9)</li>
                </ul>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div>
                <Label htmlFor="currentPassword" className="text-gray-300 text-xs sm:text-sm flex items-center gap-2">
                  <Lock className="w-3 h-3 sm:w-4 sm:h-4" />
                  Current Password
                </Label>
                <div className="relative mt-1">
                  <Input
                    id="currentPassword"
                    type={showCurrentPassword ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="bg-gray-700 border-gray-600 text-white pr-10"
                    placeholder="Enter your current password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

                <div>
                <Label htmlFor="newPassword" className="text-gray-300 text-xs sm:text-sm flex items-center gap-2">
                  <Lock className="w-3 h-3 sm:w-4 sm:h-4" />
                  New Password
                </Label>
                <div className="relative mt-1">
                  <Input
                    id="newPassword"
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="bg-gray-700 border-gray-600 text-white pr-10"
                    placeholder="Enter new password (min 8 characters)"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                  {newPassword && (
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${getPasswordStrength(newPassword).color}`}
                            style={{ width: `${getPasswordStrength(newPassword).strength}%` }}
                          />
                        </div>
                        <span className={`text-xs font-medium ${
                          getPasswordStrength(newPassword).strength < 40 ? 'text-red-400' :
                          getPasswordStrength(newPassword).strength < 70 ? 'text-yellow-400' :
                          'text-green-400'
                        }`}>
                          {getPasswordStrength(newPassword).label}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400">
                        Password must meet all security requirements listed above
                      </p>
                    </div>
                  )}
                </div>

                <div>
                <Label htmlFor="confirmPassword" className="text-gray-300 text-xs sm:text-sm flex items-center gap-2">
                  <Lock className="w-3 h-3 sm:w-4 sm:h-4" />
                  Confirm New Password
                </Label>
                <div className="relative mt-1">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-gray-700 border-gray-600 text-white pr-10"
                    placeholder="Confirm your new password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                  {confirmPassword && newPassword && (
                    <p className={`text-xs mt-1 ${
                      confirmPassword === newPassword ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {confirmPassword === newPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                    </p>
                  )}
                </div>

              <div className="pt-4">
                <Button 
                  onClick={handlePasswordChange}
                  className="w-full sm:w-auto bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold shadow-lg cursor-pointer text-sm sm:text-base"
                  disabled={!currentPassword || !newPassword || !confirmPassword || isChangingPassword}
                >
                  {isChangingPassword ? (
                    <>
                      <Lock className="w-4 h-4 mr-2 animate-spin" />
                      Changing Password...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Change Password
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Security Tips Card */}
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2 text-lg sm:text-xl">
                <Shield className="w-4 h-4 sm:w-5 sm:h-5" />
                Security Tips
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3 p-3 bg-gray-700/50 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="text-white font-medium text-sm">Use a Strong Password</h4>
                  <p className="text-gray-400 text-xs mt-1">Combine uppercase, lowercase, numbers, and special characters</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-gray-700/50 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="text-white font-medium text-sm">Change Password Regularly</h4>
                  <p className="text-gray-400 text-xs mt-1">Update your password every 3-6 months for better security</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-gray-700/50 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="text-white font-medium text-sm">Never Share Your Password</h4>
                  <p className="text-gray-400 text-xs mt-1">Keep your password private and don&apos;t share it with anyone</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

