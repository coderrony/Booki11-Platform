/**
 * User Edit Dialog
 * Dialog for editing user information
 */

'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Loader2, Save } from 'lucide-react';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  isActive: boolean;
  emailVerified: boolean;
  country: string | null;
}

interface Props {
  user: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function UserEditDialog({ user, open, onOpenChange, onSuccess }: Props) {
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    country: user.country || '',
    isActive: user.isActive,
    emailVerified: user.emailVerified,
    password: '', // For password reset
  });

  // Reset form when user changes
  useEffect(() => {
    setFormData({
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      country: user.country || '',
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      password: '',
    });
  }, [user]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updateData: any = {
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        country: formData.country || null,
        isActive: formData.isActive,
        emailVerified: formData.emailVerified,
      };

      // Only include password if it's been entered
      if (formData.password.trim()) {
        updateData.password = formData.password;
      }

      const response = await fetch(`/api/backend-proxy/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('User Updated', {
          description: formData.password.trim() 
            ? 'User information and password updated successfully' 
            : 'User information updated successfully'
        });
        onSuccess();
      } else {
        toast.error('Update Failed', {
          description: data.message || 'Unable to update user'
        });
      }
    } catch (error) {
      console.error('Update error:', error);
      toast.error('Update Failed', {
        description: 'Network error. Please try again.'
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] bg-slate-900 border-slate-800 text-slate-100">
        <DialogHeader>
          <DialogTitle className="text-white">Edit User Information</DialogTitle>
          <DialogDescription className="text-slate-400">
            Update user details. Leave password blank to keep current password.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* User Email (Now Editable) */}
          <div>
            <Label htmlFor="email" className="text-slate-300">
              Email Address <span className="text-red-400">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="bg-slate-800 border-slate-700 text-slate-100 mt-2"
            />
            <p className="text-xs text-yellow-400 mt-1 flex items-center gap-1">
              ⚠️ Changing email will reset verification status and send notification
            </p>
          </div>

          {/* Name Fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="firstName" className="text-slate-300">
                First Name <span className="text-red-400">*</span>
              </Label>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                className="bg-slate-800 border-slate-700 text-slate-100 mt-2"
              />
            </div>
            <div>
              <Label htmlFor="lastName" className="text-slate-300">
                Last Name <span className="text-red-400">*</span>
              </Label>
              <Input
                id="lastName"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                className="bg-slate-800 border-slate-700 text-slate-100 mt-2"
              />
            </div>
          </div>

          {/* Phone and Country */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phone" className="text-slate-300">
                Phone <span className="text-red-400">*</span>
              </Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="bg-slate-800 border-slate-700 text-slate-100 mt-2"
              />
            </div>
            <div>
              <Label htmlFor="country" className="text-slate-300">Country</Label>
              <Input
                id="country"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                placeholder="e.g., Bangladesh"
                className="bg-slate-800 border-slate-700 text-slate-100 mt-2"
              />
            </div>
          </div>

          {/* Password Reset */}
          <div>
            <Label htmlFor="password" className="text-slate-300">
              New Password (Optional)
            </Label>
            <Input
              id="password"
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="Leave blank to keep current password"
              className="bg-slate-800 border-slate-700 text-slate-100 mt-2"
            />
            <p className="text-xs text-slate-500 mt-1">
              Enter a new password only if you want to reset it
            </p>
          </div>

          {/* Status Toggles */}
          <div className="space-y-4 p-4 bg-slate-800/50 rounded-lg border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="isActive" className="text-slate-300 font-medium">
                  Account Active
                </Label>
                <p className="text-xs text-slate-500 mt-1">
                  Inactive users cannot login
                </p>
              </div>
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="emailVerified" className="text-slate-300 font-medium">
                  Email Verified
                </Label>
                <p className="text-xs text-slate-500 mt-1">
                  Verified users have confirmed their email
                </p>
              </div>
              <Switch
                id="emailVerified"
                checked={formData.emailVerified}
                onCheckedChange={(checked) => setFormData({ ...formData, emailVerified: checked })}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
            className="border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || !formData.email || !formData.firstName || !formData.lastName || !formData.phone}
            className="bg-blue-600 hover:bg-blue-700 text-white transition-colors"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

