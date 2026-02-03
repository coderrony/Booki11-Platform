'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Eye,
  Edit,
  CheckCircle,
  XCircle,
  AlertCircle,
  Calendar,
  Phone,
  Globe,
  MessageCircle,
  Clock,
  Trash2
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Logger } from '@/utils/logger';

/**
 * Interface for User data from API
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

interface PartnersTableProps {
  users: User[];
  onUserUpdate: (userId: string, updates: Partial<User>) => Promise<void>;
  onUserView: (user: User) => void;
  onUserDelete: (userId: string) => Promise<void>;
}

/**
 * PartnersTable Component
 * Displays user data with status management functionality
 * Allows admin to approve, restrict, or view user details
 */
export function PartnersTable({ users, onUserUpdate, onUserView, onUserDelete }: PartnersTableProps) {
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    action: () => void;
  }>({ isOpen: false, title: '', description: '', action: () => {} });
  const logger = new Logger('PartnersTable');

  /**
   * Handles status change for a user with confirmation
   * Updates loading state and calls parent update function
   */
  const handleStatusChange = async (userId: string, newStatus: 'PENDING' | 'APPROVED' | 'RESTRICTED') => {
    setLoadingStates(prev => ({ ...prev, [userId]: true }));
    
    try {
      await onUserUpdate(userId, { status: newStatus });
      logger.info(`User status updated: ${userId} -> ${newStatus}`);
    } catch (error) {
      logger.error(`Failed to update user status: ${userId}`, error);
    } finally {
      setLoadingStates(prev => ({ ...prev, [userId]: false }));
    }
  };

  /**
   * Shows confirmation dialog for status changes
   */
  const showConfirmDialog = (
    userId: string, 
    newStatus: 'PENDING' | 'APPROVED' | 'RESTRICTED',
    userName: string
  ) => {
    const statusActions = {
      APPROVED: {
        title: 'Approve User Account',
        description: `Are you sure you want to approve ${userName}'s account? They will be able to login and access the platform immediately.`
      },
      RESTRICTED: {
        title: 'Restrict User Account', 
        description: `Are you sure you want to restrict ${userName}'s account? They will be unable to login and access the platform until the restriction is lifted.`
      },
      PENDING: {
        title: 'Set Account to Pending',
        description: `Are you sure you want to set ${userName}'s account back to pending status?`
      }
    };

    setConfirmDialog({
      isOpen: true,
      title: statusActions[newStatus].title,
      description: statusActions[newStatus].description,
      action: () => handleStatusChange(userId, newStatus)
    });
  };

  /**
   * Shows confirmation dialog for user deletion
   */
  const showDeleteConfirmDialog = (userId: string, userName: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Permanently Delete User',
      description: `Are you sure you want to permanently delete ${userName}'s account? This action cannot be undone, but they will be able to register again with the same email address.`,
      action: async () => {
        setLoadingStates(prev => ({ ...prev, [userId]: true }));
        try {
          await onUserDelete(userId);
          logger.info(`User permanently deleted: ${userId}`);
        } catch (error) {
          logger.error(`Failed to delete user: ${userId}`, error);
        } finally {
          setLoadingStates(prev => ({ ...prev, [userId]: false }));
        }
      }
    });
  };

  /**
   * Calculates time duration since registration
   */
  const getTimeDuration = (createdAt: Date | string) => {
    const now = new Date();
    const created = new Date(createdAt);
    const diffMs = now.getTime() - created.getTime();
    
    const minutes = Math.floor(diffMs / (1000 * 60));
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const months = Math.floor(days / 30);
    const years = Math.floor(days / 365);

    if (years > 0) return `${years} year${years > 1 ? 's' : ''} ago`;
    if (months > 0) return `${months} month${months > 1 ? 's' : ''} ago`;
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return 'Just now';
  };

  /**
   * Returns appropriate badge styling based on user status
   */
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
          <CheckCircle className="w-3 h-3 mr-1" />
          Approved
        </Badge>;
      case 'PENDING':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">
          <AlertCircle className="w-3 h-3 mr-1" />
          Pending
        </Badge>;
      case 'RESTRICTED':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-200">
          <XCircle className="w-3 h-3 mr-1" />
          Restricted
        </Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  /**
   * Formats date for display
   */
  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <TooltipProvider>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-white/10">
            <tr className="text-left">
              <th className="p-4 text-white/80 font-medium">Partner Details</th>
              <th className="p-4 text-white/80 font-medium">Contact Info</th>
              <th className="p-4 text-white/80 font-medium">Status</th>
              <th className="p-4 text-white/80 font-medium">Join Date & Duration</th>
              <th className="p-4 text-white/80 font-medium">Actions</th>
            </tr>
          </thead>
        <tbody>
          {users.map((user) => (
            <tr 
              key={user.id} 
              className="border-b border-white/5 hover:bg-white/10 transition-colors cursor-pointer group"
              onClick={() => onUserView(user)}
            >
              {/* Partner Details */}
              <td className="p-4">
                <div className="space-y-1">
                  <p className="text-white font-medium">{user.name}</p>
                  <p className="text-white/60 text-sm">{user.email}</p>
                  <div className="flex items-center gap-1 text-xs">
                    <span className={`px-2 py-1 rounded ${
                      user.emailVerified 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {user.emailVerified ? 'Verified' : 'Unverified'}
                    </span>
                    <span className="px-2 py-1 rounded bg-blue-100 text-blue-800">
                      {user.role}
                    </span>
                  </div>
                </div>
              </td>

              {/* Contact Info */}
              <td className="p-4">
                <div className="space-y-1 text-sm">
                  {user.phone && (
                    <div className="flex items-center gap-1 text-white/60">
                      <Phone className="w-3 h-3" />
                      {user.phone}
                    </div>
                  )}
                  {user.website && (
                    <div className="flex items-center gap-1 text-white/60">
                      <Globe className="w-3 h-3" />
                      <a 
                        href={user.website} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:text-blue-400 transition-colors"
                      >
                        Website
                      </a>
                    </div>
                  )}
                  {user.contact && user.contactUrl && (
                    <div className="flex items-center gap-1 text-white/60">
                      <MessageCircle className="w-3 h-3" />
                      <a 
                        href={user.contactUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:text-blue-400 transition-colors capitalize"
                      >
                        {user.contact}
                      </a>
                    </div>
                  )}
                </div>
              </td>

              {/* Status */}
              <td className="p-4">
                {getStatusBadge(user.status)}
              </td>

              {/* Join Date & Duration */}
              <td className="p-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-1 text-white/60 text-sm">
                    <Calendar className="w-3 h-3" />
                    {formatDate(user.createdAt)}
                  </div>
                  <div className="flex items-center gap-1 text-white/40 text-xs">
                    <Clock className="w-3 h-3" />
                    {getTimeDuration(user.createdAt)}
                  </div>
                </div>
              </td>

              {/* Actions */}
              <td className="p-4">
                <div className="flex items-center gap-1">
                  {/* View Details Button */}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="h-8 w-8 p-0 border-blue-500/50 text-blue-400 hover:bg-blue-500/20 hover:border-blue-400"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUserView(user);
                        }}
                      >
                        <Eye className="w-3 h-3" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>View Details</p>
                    </TooltipContent>
                  </Tooltip>

                  {/* Status Action Buttons */}
                  {user.status === 'PENDING' && (
                    <>
                      <Tooltip>
                        <TooltipTrigger asChild>
                        <Button 
                          size="sm" 
                          className="h-8 w-8 p-0 bg-green-600 hover:bg-green-700 text-white border-green-500"
                          onClick={(e) => {
                            e.stopPropagation();
                            showConfirmDialog(user.id, 'APPROVED', user.name);
                          }}
                          disabled={loadingStates[user.id]}
                        >
                            {loadingStates[user.id] ? (
                              <div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                              <CheckCircle className="w-3 h-3" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Approve User</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            size="sm" 
                            className="h-8 w-8 p-0 bg-red-600 hover:bg-red-700 text-white border-red-500"
                            onClick={(e) => {
                              e.stopPropagation();
                              showConfirmDialog(user.id, 'RESTRICTED', user.name);
                            }}
                            disabled={loadingStates[user.id]}
                          >
                            {loadingStates[user.id] ? (
                              <div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                              <XCircle className="w-3 h-3" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Restrict User</p>
                        </TooltipContent>
                      </Tooltip>
                    </>
                  )}

                  {user.status === 'APPROVED' && (
                    <>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="h-8 w-8 p-0 border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/20 hover:border-yellow-400"
                            onClick={(e) => {
                              e.stopPropagation();
                              showConfirmDialog(user.id, 'PENDING', user.name);
                            }}
                            disabled={loadingStates[user.id]}
                          >
                            {loadingStates[user.id] ? (
                              <div className="w-3 h-3 border border-yellow-400/30 border-t-yellow-400 rounded-full animate-spin" />
                            ) : (
                              <AlertCircle className="w-3 h-3" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Set to Pending</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            size="sm" 
                            className="h-8 w-8 p-0 bg-red-600 hover:bg-red-700 text-white border-red-500"
                            onClick={(e) => {
                              e.stopPropagation();
                              showConfirmDialog(user.id, 'RESTRICTED', user.name);
                            }}
                            disabled={loadingStates[user.id]}
                          >
                            {loadingStates[user.id] ? (
                              <div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                              <XCircle className="w-3 h-3" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Restrict User</p>
                        </TooltipContent>
                      </Tooltip>
                    </>
                  )}

                  {user.status === 'RESTRICTED' && (
                    <>
                      <Tooltip>
                        <TooltipTrigger asChild>
                        <Button 
                          size="sm" 
                          className="h-8 w-8 p-0 bg-green-600 hover:bg-green-700 text-white border-green-500"
                          onClick={(e) => {
                            e.stopPropagation();
                            showConfirmDialog(user.id, 'APPROVED', user.name);
                          }}
                          disabled={loadingStates[user.id]}
                        >
                            {loadingStates[user.id] ? (
                              <div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                              <CheckCircle className="w-3 h-3" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Approve User</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="h-8 w-8 p-0 border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/20 hover:border-yellow-400"
                            onClick={(e) => {
                              e.stopPropagation();
                              showConfirmDialog(user.id, 'PENDING', user.name);
                            }}
                            disabled={loadingStates[user.id]}
                          >
                            {loadingStates[user.id] ? (
                              <div className="w-3 h-3 border border-yellow-400/30 border-t-yellow-400 rounded-full animate-spin" />
                            ) : (
                              <AlertCircle className="w-3 h-3" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Set to Pending</p>
                        </TooltipContent>
                      </Tooltip>
                    </>
                  )}

                  {/* Edit Button */}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="h-8 w-8 p-0 border-gray-500/50 text-gray-400 hover:bg-gray-500/20 hover:border-gray-400"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUserView(user);
                        }}
                      >
                        <Edit className="w-3 h-3" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Edit User</p>
                    </TooltipContent>
                  </Tooltip>

                  {/* Delete Button - Only show for non-admin users */}
                  {user.role !== 'ADMIN' && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button 
                          size="sm" 
                          className="h-8 w-8 p-0 bg-red-700 hover:bg-red-800 text-white border-red-600"
                          onClick={(e) => {
                            e.stopPropagation();
                            showDeleteConfirmDialog(user.id, user.name);
                          }}
                          disabled={loadingStates[user.id]}
                        >
                          {loadingStates[user.id] ? (
                            <div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" />
                          ) : (
                            <Trash2 className="w-3 h-3" />
                          )}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Delete User Permanently</p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Empty State */}
      {users.length === 0 && (
        <div className="text-center py-12">
          <div className="text-white/60 text-lg mb-2">No partners found</div>
          <p className="text-white/40 text-sm">
            Partners will appear here once they register and need approval.
          </p>
        </div>
      )}
    </div>

    {/* Confirmation Dialog */}
    <AlertDialog open={confirmDialog.isOpen} onOpenChange={(open) => 
      setConfirmDialog(prev => ({ ...prev, isOpen: open }))
    }>
      <AlertDialogContent className="bg-gray-900 border border-gray-700">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-white">
            {confirmDialog.title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-gray-300">
            {confirmDialog.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="bg-gray-700 text-white hover:bg-gray-600 border-gray-600">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction 
            onClick={() => {
              confirmDialog.action();
              setConfirmDialog(prev => ({ ...prev, isOpen: false }));
            }}
            className={`text-white ${
              confirmDialog.title.includes('Delete') 
                ? 'bg-red-600 hover:bg-red-700' 
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {confirmDialog.title.includes('Delete') ? 'Delete Permanently' : 'Confirm'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </TooltipProvider>
  );
}
