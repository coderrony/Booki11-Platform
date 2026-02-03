/**
 * Admin Transfer Charges Statistics API
 * Returns total transfer charges collected from users
 */

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
// import { getCurrentMonthStart } from '@/utils/dateUtils'; // For future use

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Allow both ADMIN and SUPPORT roles
    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPPORT') {
      return NextResponse.json(
        { success: false, message: 'Unauthorized - Admin or Support access required' },
        { status: 403 }
      );
    }

    // Get backend API credentials from environment
    const backendApiUrl = process.env.BACKEND_API_BASE || 'http://localhost:8000';
    const backendApiKey = process.env.BACKEND_API_KEY || '';

    // Get current month start date
    // const monthStart = getCurrentMonthStart(); // For future use

    // Call backend API to get transfer charge statistics
    const response = await fetch(`${backendApiUrl}/api/v1/admin/transfer-charges/stats`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': backendApiKey,
        'X-Admin-User-Id': session.user.id
      }
    });

    if (!response.ok) {
      console.error('[Transfer Charges] Backend API error:', response.statusText);
      return NextResponse.json(
        { success: false, message: 'Failed to fetch transfer charge statistics' },
        { status: 500 }
      );
    }

    const data = await response.json();

    if (!data.success) {
      return NextResponse.json(
        { success: false, message: data.message || 'Failed to fetch transfer charge statistics' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        currentMonthCharges: data.data.currentMonthCharges || 0,
        totalCharges: data.data.totalCharges || 0,
        currency: 'coins',
      },
    });
  } catch (error: any) {
    console.error('[Transfer Charges] Error:', error?.message || error);
    console.error('[Transfer Charges] Error details:', {
      name: error?.name,
      code: error?.code,
      cause: error?.cause
    });
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to fetch transfer charge statistics',
        error: process.env.NODE_ENV === 'development' ? error?.message : undefined
      },
      { status: 500 }
    );
  }
}

