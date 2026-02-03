'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  User, 
  Link as LinkIcon,
  Copy,
  RefreshCw,
  CreditCard, 
  Shield, 
  Eye,
  EyeOff,
  Edit,
  Save,
  X,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { dashboardLogger } from '@/utils/logger';
import { updatePromoCode, checkPromoCodeAvailability } from '@/actions/user/update-promo-code';
import { changePassword } from '@/actions/user/change-password';

/**
 * User data type from database
 */
interface UserData {
  id: string;
  name: string;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  image?: string | null;
  emailVerified?: Date | null;
  password?: string | null;
  role: 'PARTNER' | 'ADMIN' | 'SUPPORT';
  status: 'PENDING' | 'APPROVED' | 'RESTRICTED';
  otp?: string | null;
  otpExpires?: Date | null;
  contact?: string | null;
  contactUrl?: string | null;
  website?: string | null;
  phone?: string | null;
  promoCode?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Interface for Partner Account Data
 * Simplified to focus on user profile information without earnings/referrals
 */
interface PartnerAccountData {
  personalInfo: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    contact?: string;
    contactUrl?: string;
    website?: string;
    image?: string;
    promoCode?: string;
    joinDate: string;
  };
  booki11AccountInfo: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    isSubmitted?: boolean;
  };
  accountStatus: {
    verified: boolean;
    status: 'PENDING' | 'APPROVED' | 'RESTRICTED';
    role: 'PARTNER' | 'ADMIN' | 'SUPPORT';
  };
}

/**
 * Partner Account page component for managing partner profile and settings
 * Focuses on Profile Information, Payment Settings, and Security
 */
export function PartnerAccountPage({ userData }: { userData: UserData }) {
  const [showSensitiveInfo, setShowSensitiveInfo] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [customPromoCode, setCustomPromoCode] = useState('');
  const [isSettingPromoCode, setIsSettingPromoCode] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSetting, setIsSetting] = useState(false);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [showSetDialog, setShowSetDialog] = useState(false);
  const [pendingPromoCode, setPendingPromoCode] = useState('');
  const [showPaymentConfirmDialog, setShowPaymentConfirmDialog] = useState(false);
  const [isSavingPayment, setIsSavingPayment] = useState(false);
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

  // Partner account data - initialized with actual user data from database
  const [accountData, setAccountData] = useState<PartnerAccountData>({
    personalInfo: {
      firstName: userData.firstName || userData.name.split(' ')[0] || '',
      lastName: userData.lastName || userData.name.split(' ').slice(1).join(' ') || '',
      email: userData.email,
      phone: userData.phone || undefined,
      contact: userData.contact || undefined,
      contactUrl: userData.contactUrl || undefined,
      website: userData.website || undefined,
      image: userData.image || undefined,
      promoCode: userData.promoCode || undefined,
      joinDate: userData.createdAt.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })
    },
    booki11AccountInfo: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      isSubmitted: false
    },
    accountStatus: {
      verified: !!userData.emailVerified,
      status: userData.status,
      role: userData.role
    }
  });

  // Log page access
  useState(() => {
    dashboardLogger.info('Partner account page accessed');
    dashboardLogger.business('Account data loaded', 'page-access');
  });

  /**
   * Prepare to set custom promo code - shows confirmation dialog
   */
  const handleSetPromoCode = async () => {
    if (!customPromoCode.trim()) return;
    
    try {
      setIsSetting(true);
      
      // First check if promo code is available
      const availabilityCheck = await checkPromoCodeAvailability(customPromoCode.trim());
      
      if (!availabilityCheck.success) {
        toast.error('Failed to check promo code', {
          description: availabilityCheck.error || 'Failed to check promo code availability'
        });
        return;
      }
      
      if (!availabilityCheck.available) {
        toast.error('Promo code unavailable', {
          description: 'This promo code is already taken by another user. Please choose a different one.'
        });
        return;
      }
      
      // Show confirmation dialog
      setPendingPromoCode(customPromoCode.trim().toUpperCase());
      setShowSetDialog(true);
      
    } catch (error) {
      console.error('Error checking promo code:', error);
      toast.error('Error', {
        description: 'Failed to check promo code. Please try again.'
      });
    } finally {
      setIsSetting(false);
    }
  };

  /**
   * Confirm and set the promo code
   */
  const confirmSetPromoCode = async () => {
    try {
      setIsSetting(true);
      const result = await updatePromoCode(pendingPromoCode);
      
      if (result.success) {
        // Update local state with the new promo code
        setAccountData(prev => ({
          ...prev,
          personalInfo: {
            ...prev.personalInfo,
            promoCode: result.promoCode
          }
        }));
        setCustomPromoCode('');
        setIsSettingPromoCode(false);
        setShowSetDialog(false);
        setPendingPromoCode('');
        dashboardLogger.business('Custom promo code set', 'promo-code-custom-set');
        toast.success('Success!', {
          description: 'Promo code set successfully!'
        });
      } else {
        toast.error('Failed to set promo code', {
          description: result.error || 'An error occurred'
        });
      }
    } catch (error) {
      console.error('Error setting promo code:', error);
      toast.error('Error', {
        description: 'Failed to set promo code. Please try again.'
      });
    } finally {
      setIsSetting(false);
    }
  };

  /**
   * Cancel setting promo code
   */
  const handleCancelPromoCode = () => {
    setCustomPromoCode('');
    setIsSettingPromoCode(false);
  };

  /**
   * Prepare to generate random promo code - shows confirmation dialog
   */
  const generatePromoCode = async () => {
    try {
      setIsGenerating(true);
      
      // Generate a unique code
      let code;
      let isUnique = false;
      let attempts = 0;
      
      while (!isUnique && attempts < 10) {
        code = 'PARTNER' + Math.random().toString(36).substr(2, 6).toUpperCase();
        const availabilityCheck = await checkPromoCodeAvailability(code);
        
        if (availabilityCheck.success && availabilityCheck.available) {
          isUnique = true;
        }
        attempts++;
      }
      
      if (!isUnique) {
        toast.error('Generation failed', {
          description: 'Failed to generate a unique promo code. Please try again.'
        });
        return;
      }
      
      // Show confirmation dialog
      setPendingPromoCode(code!);
      setShowGenerateDialog(true);
      
    } catch (error) {
      console.error('Error generating promo code:', error);
      toast.error('Error', {
        description: 'Failed to generate promo code. Please try again.'
      });
    } finally {
      setIsGenerating(false);
    }
  };

  /**
   * Confirm and generate the random promo code
   */
  const confirmGeneratePromoCode = async () => {
    try {
      setIsGenerating(true);
      const result = await updatePromoCode(pendingPromoCode);
      
      if (result.success) {
        // Update local state with the new promo code
        setAccountData(prev => ({
          ...prev,
          personalInfo: {
            ...prev.personalInfo,
            promoCode: result.promoCode
          }
        }));
        setShowGenerateDialog(false);
        setPendingPromoCode('');
        dashboardLogger.business('Random promo code generated', 'promo-code-generation');
        toast.success('Success!', {
          description: 'Promo code generated successfully!'
        });
      } else {
        toast.error('Failed to generate promo code', {
          description: result.error || 'An error occurred'
        });
      }
    } catch (error) {
      console.error('Error generating promo code:', error);
      toast.error('Error', {
        description: 'Failed to generate promo code. Please try again.'
      });
    } finally {
      setIsGenerating(false);
    }
  };

  /**
   * Copy promo code to clipboard with visual feedback
   */
  const copyPromoCode = async () => {
    if (accountData.personalInfo.promoCode) {
      try {
        await navigator.clipboard.writeText(accountData.personalInfo.promoCode);
        setIsCopied(true);
        dashboardLogger.info('Promo code copied to clipboard');
        
        // Reset copied state after 2 seconds
        setTimeout(() => {
          setIsCopied(false);
        }, 2000);
      } catch (error) {
        console.error('Failed to copy promo code:', error);
        toast.error('Copy failed', {
          description: 'Failed to copy promo code to clipboard'
        });
      }
    }
  };

  /**
   * Validate Booki11 account info
   */
  const validateBooki11AccountInfo = () => {
    const { firstName, lastName, email, phone } = accountData.booki11AccountInfo;
    
    if (!firstName?.trim()) {
      toast.error('Validation Error', {
        description: 'First name is required'
      });
      return false;
    }
    if (!lastName?.trim()) {
      toast.error('Validation Error', {
        description: 'Last name is required'
      });
      return false;
    }
    if (!email?.trim()) {
      toast.error('Validation Error', {
        description: 'Email is required'
      });
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Validation Error', {
        description: 'Please enter a valid email address'
      });
      return false;
    }
    if (!phone?.trim()) {
      toast.error('Validation Error', {
        description: 'Phone number is required'
      });
      return false;
    }
    if (!/^\d{10,15}$/.test(phone.replace(/[-\s]/g, ''))) {
      toast.error('Validation Error', {
        description: 'Please enter a valid phone number (10-15 digits)'
      });
      return false;
    }
    
    return true;
  };

  /**
   * Handle save payment details button click
   */
  const handleSavePaymentDetails = () => {
    if (!validateBooki11AccountInfo()) {
      return;
    }
    setShowPaymentConfirmDialog(true);
  };

  /**
   * Confirm and save Booki11 account info
   */
  const confirmSavePaymentDetails = async () => {
    try {
      setIsSavingPayment(true);
      
      // TODO: API call to save booki11 account info
      // For now, just update local state
      setAccountData(prev => ({
        ...prev,
        booki11AccountInfo: {
          ...prev.booki11AccountInfo,
          isSubmitted: true
        }
      }));
      
      setShowPaymentConfirmDialog(false);
      dashboardLogger.business('Booki11 account info saved', 'payment-settings');
      toast.success('Success!', {
        description: 'Payment details saved successfully! You cannot change this information later.',
        duration: 5000
      });
      
    } catch (error) {
      console.error('Error saving payment details:', error);
      toast.error('Error', {
        description: 'Failed to save payment details. Please try again.'
      });
    } finally {
      setIsSavingPayment(false);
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

    try {
      setIsChangingPassword(true);

      const result = await changePassword(currentPassword, newPassword);

      if (result.success) {
        // Clear form
        setNewPassword('');
        setConfirmPassword('');
        setCurrentPassword('');
        
        dashboardLogger.business('Password changed', 'security-update');
        
        toast.success('Password Changed!', {
          description: result.success,
          duration: 5000
        });
      } else {
        toast.error('Password Change Failed', {
          description: result.error || 'Failed to change password'
        });
      }
    } catch (error) {
      console.error('Error changing password:', error);
      toast.error('Error', {
        description: 'An unexpected error occurred. Please try again.'
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  /**
   * Get status badge styling with enhanced colors
   */
  const getStatusBadge = (status: string) => {
    const statusConfig = {
      APPROVED: { 
        className: 'bg-gradient-to-r from-green-500 to-green-600 text-white border-green-500 shadow-lg shadow-green-500/25 animate-pulse', 
        icon: CheckCircle,
        bgClass: 'bg-green-50 border-green-200'
      },
      PENDING: { 
        className: 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white border-yellow-500 shadow-lg shadow-yellow-500/25', 
        icon: AlertTriangle,
        bgClass: 'bg-yellow-50 border-yellow-200'
      },
      RESTRICTED: { 
        className: 'bg-gradient-to-r from-red-500 to-red-600 text-white border-red-500 shadow-lg shadow-red-500/25', 
        icon: AlertTriangle,
        bgClass: 'bg-red-50 border-red-200'
      }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig];
    const IconComponent = config?.icon || AlertTriangle;
    
    return (
      <Badge className={`flex items-center gap-1 px-3 py-1 font-medium ${config?.className || 'bg-gray-500 text-white'}`}>
        <IconComponent className="w-3 h-3" />
        {status}
      </Badge>
    );
  };

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 md:py-8 max-w-6xl">
      <div className="mb-6 md:mb-8">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2">Account Settings</h1>
        <p className="text-sm sm:text-base text-gray-400">Manage your profile, payment settings, and security preferences</p>
      </div>

      {/* Tab Navigation - Responsive */}
      <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-1 mb-6 md:mb-8 bg-gray-800/50 p-2 sm:p-1 rounded-lg">
        {[
          { id: 'profile', label: 'Profile Information', shortLabel: 'Profile', icon: User },
          { id: 'payment', label: 'Payment Settings', shortLabel: 'Payment', icon: CreditCard },
          { id: 'security', label: 'Security', shortLabel: 'Security', icon: Shield }
        ].map(tab => {
          const IconComponent = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center sm:justify-start gap-2 px-3 sm:px-4 py-2.5 sm:py-2 rounded-md transition-colors text-sm sm:text-base ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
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
                <span className="text-gray-300 text-sm sm:text-base">Account Status:</span>
                {getStatusBadge(accountData.accountStatus.status)}
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0">
                <span className="text-gray-300 text-sm sm:text-base">Role:</span>
                <Badge variant="outline" className="border-blue-500 text-blue-400 text-xs sm:text-sm">
                  {accountData.accountStatus.role}
                </Badge>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0">
                <span className="text-gray-300 text-sm sm:text-base">Member Since:</span>
                <span className="text-gray-300 text-sm sm:text-base">{accountData.personalInfo.joinDate}</span>
              </div>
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
                This information was provided during registration and cannot be modified.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName" className="text-gray-300 text-xs sm:text-sm">First Name</Label>
                  <Input
                    id="firstName"
                    value={accountData.personalInfo.firstName}
                    readOnly
                    className="bg-gray-700/50 border-gray-600 text-gray-300 cursor-not-allowed"
                  />
                </div>
                <div>
                  <Label htmlFor="lastName" className="text-gray-300 text-xs sm:text-sm">Last Name</Label>
                  <Input
                    id="lastName"
                    value={accountData.personalInfo.lastName}
                    readOnly
                    className="bg-gray-700/50 border-gray-600 text-gray-300 cursor-not-allowed"
                  />
                </div>
                <div>
                  <Label htmlFor="email" className="text-gray-300 text-xs sm:text-sm">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={accountData.personalInfo.email}
                    readOnly
                    className="bg-gray-700/50 border-gray-600 text-gray-300 cursor-not-allowed"
                  />
                </div>
                <div>
                  <Label htmlFor="phone" className="text-gray-300 text-xs sm:text-sm">Phone</Label>
                  <Input
                    id="phone"
                    value={accountData.personalInfo.phone || 'Not provided'}
                    readOnly
                    className="bg-gray-700/50 border-gray-600 text-gray-300 cursor-not-allowed"
                  />
                </div>
                <div>
                  <Label htmlFor="contact" className="text-gray-300 text-xs sm:text-sm">Contact Email</Label>
                  <Input
                    id="contact"
                    type="email"
                    value={accountData.personalInfo.contact || 'Not provided'}
                    readOnly
                    className="bg-gray-700/50 border-gray-600 text-gray-300 cursor-not-allowed"
                  />
                </div>
                <div>
                  <Label htmlFor="website" className="text-gray-300 text-xs sm:text-sm">Website</Label>
                  <Input
                    id="website"
                    value={accountData.personalInfo.website || 'Not provided'}
                    readOnly
                    className="bg-gray-700/50 border-gray-600 text-gray-300 cursor-not-allowed"
                  />
                </div>
                <div>
                  <Label htmlFor="contactUrl" className="text-gray-300 text-xs sm:text-sm">Contact URL</Label>
                  <Input
                    id="contactUrl"
                    value={accountData.personalInfo.contactUrl || 'Not provided'}
                    readOnly
                    className="bg-gray-700/50 border-gray-600 text-gray-300 cursor-not-allowed"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Promo Code Management Card */}
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2 text-lg sm:text-xl">
                <LinkIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                Promo Code Management
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-400 text-xs sm:text-sm">
                Set your unique promo code for referrals and promotions. Once set, it cannot be changed.
              </p>
              
              {accountData.personalInfo.promoCode ? (
                <div className="space-y-3">
                  <div>
                    <Label className="text-gray-300 text-xs sm:text-sm">Your Promo Code</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Input
                        value={accountData.personalInfo.promoCode}
                        readOnly
                        className="bg-gray-700 border-gray-600 text-white font-mono"
                      />
                      <Button
                        variant={isCopied ? "default" : "outline"}
                        size="sm"
                        onClick={copyPromoCode}
                        className={isCopied 
                          ? "bg-green-600 hover:bg-green-700 text-white border-green-600 cursor-pointer" 
                          : "border-blue-500 text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-600 cursor-pointer"
                        }
                        disabled={!accountData.personalInfo.promoCode}
                      >
                        {isCopied ? (
                          <CheckCircle className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                    <p className="text-gray-500 text-xs mt-2">
                      ✓ Your promo code has been set and cannot be modified.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {isSettingPromoCode ? (
                    <div className="space-y-3">
                      <div>
                        <Label htmlFor="customPromoCode" className="text-gray-300 text-xs sm:text-sm">
                          Enter Your Custom Promo Code
                        </Label>
                        <Input
                          id="customPromoCode"
                          value={customPromoCode}
                          onChange={(e) => setCustomPromoCode(e.target.value.toUpperCase())}
                          className="bg-gray-700 border-gray-600 text-white font-mono"
                          placeholder="ENTER_YOUR_CODE"
                          maxLength={20}
                        />
                        <p className="text-gray-500 text-xs mt-1">
                          Use only letters and numbers. This will be permanent once set.
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                        <Button
                          onClick={handleSetPromoCode}
                          disabled={!customPromoCode.trim() || isSetting}
                          className="w-full sm:w-auto bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer text-sm sm:text-base"
                        >
                          {isSetting ? (
                            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <Save className="w-4 h-4 mr-2" />
                          )}
                          {isSetting ? 'Setting...' : 'Set Promo Code'}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={handleCancelPromoCode}
                          disabled={isSetting}
                          className="w-full sm:w-auto border-red-500 text-red-400 hover:bg-red-600 hover:text-white hover:border-red-600 font-medium disabled:opacity-50 cursor-pointer text-sm sm:text-base"
                        >
                          <X className="w-4 h-4 mr-2" />
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-6 space-y-4">
                      <p className="text-gray-400 mb-4">You don&apos;t have a promo code yet.</p>
                      <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Button
                          onClick={() => setIsSettingPromoCode(true)}
                          className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium shadow-lg px-6 py-2 cursor-pointer"
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          Set Custom Code
                        </Button>
                        <Button
                          onClick={generatePromoCode}
                          disabled={isGenerating}
                          className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white font-medium shadow-lg px-6 py-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {isGenerating ? (
                            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <RefreshCw className="w-4 h-4 mr-2" />
                          )}
                          {isGenerating ? 'Generating...' : 'Generate Random Promo'}
                        </Button>
                      </div>
                      <p className="text-gray-500 text-xs">
                        Choose a custom code or generate a random one. Once set, it cannot be changed.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Payment Settings Tab */}
      {activeTab === 'payment' && (
        <div className="space-y-6">
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2 text-lg sm:text-xl">
                <User className="w-4 h-4 sm:w-5 sm:h-5" />
                Booki11 Player Account Information
              </CardTitle>
              <p className="text-gray-400 text-xs sm:text-sm mt-2">
                Admin will send your commission to this Booki11 player account. All fields are required.
              </p>
              {accountData.booki11AccountInfo.isSubmitted && (
                <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-2 sm:p-3 mt-3">
                  <p className="text-yellow-300 text-xs sm:text-sm flex items-center gap-2">
                    <AlertTriangle className="w-3 h-3 sm:w-4 sm:h-4" />
                    This information has been submitted and cannot be changed.
                  </p>
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="booki11FirstName" className="text-gray-300 text-xs sm:text-sm">
                    First Name <span className="text-red-400">*</span>
                  </Label>
                  <Input
                    id="booki11FirstName"
                    value={accountData.booki11AccountInfo.firstName || ''}
                    onChange={(e) => setAccountData(prev => ({
                      ...prev,
                      booki11AccountInfo: { ...prev.booki11AccountInfo, firstName: e.target.value }
                    }))}
                    className={`border-gray-600 text-white ${
                      accountData.booki11AccountInfo.isSubmitted
                        ? 'bg-gray-700/50 cursor-not-allowed'
                        : 'bg-gray-700'
                    }`}
                    placeholder="Enter your first name"
                    required
                    disabled={accountData.booki11AccountInfo.isSubmitted}
                  />
                </div>
                <div>
                  <Label htmlFor="booki11LastName" className="text-gray-300 text-xs sm:text-sm">
                    Last Name <span className="text-red-400">*</span>
                  </Label>
                  <Input
                    id="booki11LastName"
                    value={accountData.booki11AccountInfo.lastName || ''}
                    onChange={(e) => setAccountData(prev => ({
                      ...prev,
                      booki11AccountInfo: { ...prev.booki11AccountInfo, lastName: e.target.value }
                    }))}
                    className={`border-gray-600 text-white ${
                      accountData.booki11AccountInfo.isSubmitted
                        ? 'bg-gray-700/50 cursor-not-allowed'
                        : 'bg-gray-700'
                    }`}
                    placeholder="Enter your last name"
                    required
                    disabled={accountData.booki11AccountInfo.isSubmitted}
                  />
                </div>
                <div>
                  <Label htmlFor="booki11Email" className="text-gray-300 text-xs sm:text-sm">
                    Email <span className="text-red-400">*</span>
                  </Label>
                  <Input
                    id="booki11Email"
                    type="email"
                    value={accountData.booki11AccountInfo.email || ''}
                    onChange={(e) => setAccountData(prev => ({
                      ...prev,
                      booki11AccountInfo: { ...prev.booki11AccountInfo, email: e.target.value }
                    }))}
                    className={`border-gray-600 text-white ${
                      accountData.booki11AccountInfo.isSubmitted
                        ? 'bg-gray-700/50 cursor-not-allowed'
                        : 'bg-gray-700'
                    }`}
                    placeholder="Enter your email address"
                    required
                    disabled={accountData.booki11AccountInfo.isSubmitted}
                  />
                </div>
                <div>
                  <Label htmlFor="booki11Phone" className="text-gray-300 text-xs sm:text-sm">
                    Phone Number <span className="text-red-400">*</span>
                  </Label>
                  <Input
                    id="booki11Phone"
                    type="tel"
                    value={accountData.booki11AccountInfo.phone || ''}
                    onChange={(e) => setAccountData(prev => ({
                      ...prev,
                      booki11AccountInfo: { ...prev.booki11AccountInfo, phone: e.target.value }
                    }))}
                    className={`border-gray-600 text-white ${
                      accountData.booki11AccountInfo.isSubmitted
                        ? 'bg-gray-700/50 cursor-not-allowed'
                        : 'bg-gray-700'
                    }`}
                    placeholder="Enter your phone number"
                    required
                    disabled={accountData.booki11AccountInfo.isSubmitted}
                  />
                </div>
              </div>
              
              {!accountData.booki11AccountInfo.isSubmitted && (
                <div className="pt-4">
                  <Button 
                    onClick={handleSavePaymentDetails}
                    className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 cursor-pointer text-sm sm:text-base"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Save Payment Details
                  </Button>
                </div>
              )}
              
              {accountData.booki11AccountInfo.isSubmitted && (
                <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center gap-2 text-green-400">
                  <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="font-medium text-sm sm:text-base">Payment details saved successfully</span>
                </div>
              )}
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
            </CardHeader>
            <CardContent className="space-y-4">
                <div>
                <Label htmlFor="currentPassword" className="text-gray-300 text-xs sm:text-sm">Current Password</Label>
                <div className="relative">
                  <Input
                    id="currentPassword"
                    type={showSensitiveInfo ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="bg-gray-700 border-gray-600 text-white pr-10"
                    placeholder="Enter current password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSensitiveInfo(!showSensitiveInfo)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    {showSensitiveInfo ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

                <div>
                <Label htmlFor="newPassword" className="text-gray-300 text-xs sm:text-sm">New Password</Label>
                  <Input
                  id="newPassword"
                    type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="bg-gray-700 border-gray-600 text-white"
                    placeholder="Enter new password (min 8 characters)"
                  />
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
                        Use at least 8 characters with mix of letters, numbers & symbols
                      </p>
                    </div>
                  )}
                </div>

                <div>
                <Label htmlFor="confirmPassword" className="text-gray-300 text-xs sm:text-sm">Confirm New Password</Label>
                  <Input
                  id="confirmPassword"
                    type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="bg-gray-700 border-gray-600 text-white"
                    placeholder="Confirm new password"
                  />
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
                  className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 cursor-pointer text-sm sm:text-base"
                  disabled={!currentPassword || !newPassword || !confirmPassword || isChangingPassword}
                >
                  {isChangingPassword ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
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

          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2 text-lg sm:text-xl">
                <Shield className="w-4 h-4 sm:w-5 sm:h-5" />
                Account Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0 p-3 sm:p-4 bg-gray-700/50 rounded-lg">
                <div>
                  <h4 className="text-white font-medium text-sm sm:text-base">Email Verification</h4>
                  <p className="text-gray-400 text-xs sm:text-sm">Your email address is verified</p>
                </div>
                <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-500" />
              </div>
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0 p-3 sm:p-4 bg-gray-700/50 rounded-lg">
                <div>
                  <h4 className="text-white font-medium text-sm sm:text-base">Account Status</h4>
                  <p className="text-gray-400 text-xs sm:text-sm">Your account is active and in good standing</p>
                </div>
                {getStatusBadge(accountData.accountStatus.status)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Generate Promo Code Confirmation Dialog */}
      <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
        <DialogContent className="sm:max-w-md bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2 text-lg sm:text-xl">
              <RefreshCw className="w-4 h-4 sm:w-5 sm:h-5 text-purple-500" />
              Generate Random Promo Code
            </DialogTitle>
            <DialogDescription className="text-gray-300 text-xs sm:text-sm">
              Are you sure you want to generate this random promo code?
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex items-center justify-center py-4">
            <div className="bg-gray-700 border border-gray-600 rounded-lg px-3 sm:px-4 py-2 sm:py-3">
              <code className="text-base sm:text-lg font-mono text-white">{pendingPromoCode}</code>
            </div>
          </div>
          
          <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-2 sm:p-3">
            <p className="text-yellow-300 text-xs sm:text-sm flex items-center gap-2">
              <AlertTriangle className="w-3 h-3 sm:w-4 sm:h-4" />
              Once set, this promo code cannot be changed later.
            </p>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowGenerateDialog(false);
                setPendingPromoCode('');
              }}
              className="w-full sm:w-auto border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white cursor-pointer text-sm sm:text-base"
              disabled={isGenerating}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmGeneratePromoCode}
              disabled={isGenerating}
              className="w-full sm:w-auto bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white cursor-pointer text-sm sm:text-base"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirm Generate
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Set Custom Promo Code Confirmation Dialog */}
      <Dialog open={showSetDialog} onOpenChange={setShowSetDialog}>
        <DialogContent className="sm:max-w-md bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2 text-lg sm:text-xl">
              <Edit className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />
              Set Custom Promo Code
            </DialogTitle>
            <DialogDescription className="text-gray-300 text-xs sm:text-sm">
              Are you sure you want to set this as your promo code?
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex items-center justify-center py-4">
            <div className="bg-gray-700 border border-gray-600 rounded-lg px-4 py-3">
              <code className="text-lg font-mono text-white">{pendingPromoCode}</code>
            </div>
          </div>
          
          <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-3">
            <p className="text-yellow-300 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Once set, this promo code cannot be changed later.
            </p>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowSetDialog(false);
                setPendingPromoCode('');
              }}
              className="w-full sm:w-auto border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white cursor-pointer text-sm sm:text-base"
              disabled={isSetting}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmSetPromoCode}
              disabled={isSetting}
              className="w-full sm:w-auto bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white cursor-pointer text-sm sm:text-base"
            >
              {isSetting ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Setting...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirm Set
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Details Confirmation Dialog */}
      <Dialog open={showPaymentConfirmDialog} onOpenChange={setShowPaymentConfirmDialog}>
        <DialogContent className="sm:max-w-md bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2 text-lg sm:text-xl">
              <User className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />
              Confirm Payment Details
            </DialogTitle>
            <DialogDescription className="text-gray-300 text-xs sm:text-sm">
              Please verify your Booki11 account information carefully.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-3 py-4">
            <div className="bg-gray-700/50 rounded-lg p-3 space-y-2">
              <div className="flex flex-col sm:flex-row justify-between gap-1 sm:gap-0">
                <span className="text-gray-400 text-xs sm:text-sm">First Name:</span>
                <span className="text-white font-medium text-sm sm:text-base break-all">{accountData.booki11AccountInfo.firstName}</span>
              </div>
              <div className="flex flex-col sm:flex-row justify-between gap-1 sm:gap-0">
                <span className="text-gray-400 text-xs sm:text-sm">Last Name:</span>
                <span className="text-white font-medium text-sm sm:text-base break-all">{accountData.booki11AccountInfo.lastName}</span>
              </div>
              <div className="flex flex-col sm:flex-row justify-between gap-1 sm:gap-0">
                <span className="text-gray-400 text-xs sm:text-sm">Email:</span>
                <span className="text-white font-medium text-sm sm:text-base break-all">{accountData.booki11AccountInfo.email}</span>
              </div>
              <div className="flex flex-col sm:flex-row justify-between gap-1 sm:gap-0">
                <span className="text-gray-400 text-xs sm:text-sm">Phone:</span>
                <span className="text-white font-medium text-sm sm:text-base break-all">{accountData.booki11AccountInfo.phone}</span>
              </div>
            </div>
          </div>
          
          <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-2 sm:p-3">
            <p className="text-red-300 text-xs sm:text-sm flex items-start gap-2">
              <AlertTriangle className="w-3 h-3 sm:w-4 sm:h-4 mt-0.5" />
              <span><span className="font-medium">Warning:</span> This information cannot be changed after submission. Make sure all details are correct.</span>
            </p>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <Button
              variant="outline"
              onClick={() => setShowPaymentConfirmDialog(false)}
              className="w-full sm:w-auto border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white cursor-pointer text-sm sm:text-base"
              disabled={isSavingPayment}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmSavePaymentDetails}
              disabled={isSavingPayment}
              className="w-full sm:w-auto bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white cursor-pointer text-sm sm:text-base"
            >
              {isSavingPayment ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirm & Save
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}