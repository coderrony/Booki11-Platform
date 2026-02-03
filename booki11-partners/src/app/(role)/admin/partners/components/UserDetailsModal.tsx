'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  X,
  User,
  Mail,
  Phone,
  Globe,
  MessageCircle,
  Calendar,
  Shield,
  CheckCircle,
  XCircle,
  AlertCircle,
  Save
} from "lucide-react";
import { Logger } from '@/utils/logger';

/**
 * Interface for User data
 */
interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'PENDING' | 'APPROVED' | 'RESTRICTED';
  contact?: string;
  contactUrl?: string;
  website?: string;
  phone?: string;
  promoCode?: string | null;
  emailVerified?: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface UserDetailsModalProps {
  user: User | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (userId: string, updates: Partial<User>) => Promise<void>;
}

/**
 * UserDetailsModal Component
 * Modal for viewing and editing user details
 * Allows admin to modify user information and status
 */
export function UserDetailsModal({ user, isOpen, onClose, onUpdate }: UserDetailsModalProps) {
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Partial<User>>({});
  const logger = new Logger('UserDetailsModal');

  // Initialize form data when user changes or edit mode is enabled
  const initializeForm = (userData: User) => {
    setFormData({
      name: userData.name,
      phone: userData.phone || '',
      website: userData.website || '',
      contactUrl: userData.contactUrl || '',
      contact: userData.contact || '',
      promoCode: userData.promoCode || '',
      status: userData.status,
      role: userData.role,
    });
  };

  // Handle form input changes
  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Split full name into first and last name
  const getFirstName = (fullName: string) => {
    return fullName.split(' ')[0] || '';
  };

  const getLastName = (fullName: string) => {
    const parts = fullName.split(' ');
    return parts.slice(1).join(' ') || '';
  };

  // Handle first/last name changes and combine them
  const handleNameChange = (type: 'first' | 'last', value: string) => {
    const currentName = formData.name || user?.name || '';
    let firstName = getFirstName(currentName);
    let lastName = getLastName(currentName);

    if (type === 'first') {
      firstName = value;
    } else {
      lastName = value;
    }

    const fullName = `${firstName} ${lastName}`.trim();
    setFormData(prev => ({
      ...prev,
      name: fullName
    }));
  };

  // Handle save changes
  const handleSave = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Normalize promoCode: empty string becomes null to clear
      const normalized: Partial<User> = { ...formData };
      if ('promoCode' in normalized) {
        const val = (normalized as any).promoCode as string | null | undefined;
        (normalized as any).promoCode = !val ? null : val.toUpperCase();
      }
      await onUpdate(user.id, normalized);
      setEditMode(false);
      logger.info(`User details updated: ${user.id}`);
    } catch (error) {
      logger.error(`Failed to update user details: ${user.id}`, error);
      // Error toast is already shown in parent component
    } finally {
      setLoading(false);
    }
  };

  // Handle edit mode toggle
  const handleEditToggle = () => {
    if (user && !editMode) {
      initializeForm(user);
    }
    setEditMode(!editMode);
  };

  // Format date for display
  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    return d.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Get status badge component
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <Badge className="bg-green-100 text-green-800">
          <CheckCircle className="w-3 h-3 mr-1" />
          Approved
        </Badge>;
      case 'PENDING':
        return <Badge className="bg-yellow-100 text-yellow-800">
          <AlertCircle className="w-3 h-3 mr-1" />
          Pending
        </Badge>;
      case 'RESTRICTED':
        return <Badge className="bg-red-100 text-red-800">
          <XCircle className="w-3 h-3 mr-1" />
          Restricted
        </Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <User className="w-6 h-6 text-white" />
            <h2 className="text-xl font-semibold text-white">
              {editMode ? 'Edit User Details' : 'User Details'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {!editMode && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleEditToggle}
                className="border-gray-600 text-white hover:bg-gray-700 bg-gray-800"
              >
                Edit
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-white hover:bg-gray-700 bg-gray-800"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* First Name */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-white/80 flex items-center gap-2">
                <User className="w-4 h-4" />
                First Name
              </label>
              {editMode ? (
                <Input
                  value={getFirstName(formData.name || user.name)}
                  onChange={(e) => handleNameChange('first', e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
                  placeholder="Enter first name"
                />
              ) : (
                <p className="text-white bg-white/5 p-2 rounded border border-white/10">
                  {getFirstName(user.name)}
                </p>
              )}
            </div>

            {/* Last Name */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-white/80 flex items-center gap-2">
                <User className="w-4 h-4" />
                Last Name
              </label>
              {editMode ? (
                <Input
                  value={getLastName(formData.name || user.name)}
                  onChange={(e) => handleNameChange('last', e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
                  placeholder="Enter last name"
                />
              ) : (
                <p className="text-white bg-white/5 p-2 rounded border border-white/10">
                  {getLastName(user.name) || 'Not provided'}
                </p>
              )}
            </div>
          </div>

          {/* Email Section - Full Width */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-white/80 flex items-center gap-2">
              <Mail className="w-4 h-4" />
              Email Address
            </label>
            <div className="space-y-1">
              <p className="text-white bg-white/5 p-2 rounded border border-white/10">
                {user.email}
              </p>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-1 rounded ${
                  user.emailVerified 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {user.emailVerified ? 'Verified' : 'Not Verified'}
                </span>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Phone */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-white/80 flex items-center gap-2">
                <Phone className="w-4 h-4" />
                Phone Number
              </label>
              {editMode ? (
                <Input
                  value={formData.phone || ''}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  placeholder="Enter phone number"
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
                />
              ) : (
                <p className="text-white bg-white/5 p-2 rounded border border-white/10">
                  {user.phone || 'Not provided'}
                </p>
              )}
            </div>

            {/* Website */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-white/80 flex items-center gap-2">
                <Globe className="w-4 h-4" />
                Website
              </label>
              {editMode ? (
                <Input
                  value={formData.website || ''}
                  onChange={(e) => handleInputChange('website', e.target.value)}
                  placeholder="Enter website URL"
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
                />
              ) : (
                <p className="text-white bg-white/5 p-2 rounded border border-white/10">
                  {user.website ? (
                    <a 
                      href={user.website} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      {user.website}
                    </a>
                  ) : (
                    'Not provided'
                  )}
                </p>
              )}
            </div>

            {/* Contact Method */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-white/80 flex items-center gap-2">
                <MessageCircle className="w-4 h-4" />
                Contact Method
              </label>
                {editMode ? (
                  <select
                    value={formData.contact || ''}
                    onChange={(e) => handleInputChange('contact', e.target.value)}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white"
                    style={{
                      backgroundColor: '#1f2937',
                      borderColor: '#4b5563',
                      color: 'white'
                    }}
                  >
                    <option value="" style={{ backgroundColor: '#1f2937', color: 'white' }}>Select contact method</option>
                    <option value="telegram" style={{ backgroundColor: '#1f2937', color: 'white' }}>Telegram</option>
                    <option value="facebook" style={{ backgroundColor: '#1f2937', color: 'white' }}>Facebook</option>
                  </select>
              ) : (
                <p className="text-white bg-white/5 p-2 rounded border border-white/10 capitalize">
                  {user.contact || 'Not provided'}
                </p>
              )}
            </div>

            {/* Contact URL */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-white/80">
                Contact URL
              </label>
              {editMode ? (
                <Input
                  value={formData.contactUrl || ''}
                  onChange={(e) => handleInputChange('contactUrl', e.target.value)}
                  placeholder="Enter contact URL"
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
                />
              ) : (
                <p className="text-white bg-white/5 p-2 rounded border border-white/10">
                  {user.contactUrl ? (
                    <a 
                      href={user.contactUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      {user.contactUrl}
                    </a>
                  ) : (
                    'Not provided'
                  )}
                </p>
              )}
            </div>
          </div>

          {/* Promo Code */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-white/80 flex items-center gap-2">
              Promo Code
            </label>
            {editMode ? (
              <div className="flex gap-2">
                <Input
                  value={(formData as any).promoCode ?? ''}
                  onChange={(e) => handleInputChange('promoCode', e.target.value.toUpperCase())}
                  placeholder="e.g., BARA2025"
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/40 uppercase"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleInputChange('promoCode', '')}
                  className="border-gray-600 text-white hover:bg-gray-700 bg-gray-800"
                >
                  Clear
                </Button>
              </div>
            ) : (
              <p className="text-white bg-white/5 p-2 rounded border border-white/10">
                {user.promoCode ?? 'Not set'}
              </p>
            )}
          </div>

          {/* Status and Role Management */}
          <div className="border-t border-white/10 pt-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Account Management
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Status */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-white/80">Account Status</label>
                {editMode ? (
                  <select
                    value={formData.status || ''}
                    onChange={(e) => handleInputChange('status', e.target.value)}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white"
                    style={{
                      backgroundColor: '#1f2937',
                      borderColor: '#4b5563',
                      color: 'white'
                    }}
                  >
                    <option value="PENDING" style={{ backgroundColor: '#1f2937', color: 'white' }}>Pending</option>
                    <option value="APPROVED" style={{ backgroundColor: '#1f2937', color: 'white' }}>Approved</option>
                    <option value="RESTRICTED" style={{ backgroundColor: '#1f2937', color: 'white' }}>Restricted</option>
                  </select>
                ) : (
                  <div className="flex items-center gap-2">
                    {getStatusBadge(user.status)}
                  </div>
                )}
              </div>

              {/* Role */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-white/80">User Role</label>
                {editMode ? (
                  <select
                    value={formData.role || ''}
                    onChange={(e) => handleInputChange('role', e.target.value)}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white"
                    style={{
                      backgroundColor: '#1f2937',
                      borderColor: '#4b5563',
                      color: 'white'
                    }}
                  >
                    <option value="PARTNER" style={{ backgroundColor: '#1f2937', color: 'white' }}>Partner</option>
                    <option value="ADMIN" style={{ backgroundColor: '#1f2937', color: 'white' }}>Admin</option>
                    <option value="SUPPORT" style={{ backgroundColor: '#1f2937', color: 'white' }}>Support</option>
                  </select>
                ) : (
                  <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                    {user.role}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Timestamps */}
          <div className="border-t border-white/10 pt-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Timeline
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div>
                <p className="text-white/60 mb-1">Account Created</p>
                <p className="text-white">{formatDate(user.createdAt)}</p>
              </div>
              <div>
                <p className="text-white/60 mb-1">Last Updated</p>
                <p className="text-white">{formatDate(user.updatedAt)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        {editMode && (
          <div className="flex items-center justify-end gap-3 p-6 border-t border-white/10">
            <Button
              variant="outline"
              onClick={() => {
                setEditMode(false);
                setFormData({});
              }}
              disabled={loading}
              className="border-gray-600 text-white hover:bg-gray-700 bg-gray-800"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white border-0"
            >
              <Save className="w-4 h-4 mr-2" />
              {loading ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
