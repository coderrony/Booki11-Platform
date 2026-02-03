import { NextRequest, NextResponse } from 'next/server';

/**
 * Search user by email
 * GET /api/admin/users/search?email=user@example.com
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const email = searchParams.get('email');

    if (!email) {
      return NextResponse.json(
        { success: false, error: 'Email is required' },
        { status: 400 }
      );
    }

    // Call backend API to search user
    const BACKEND_API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
    const response = await fetch(`${BACKEND_API_URL}/api/v1/auth/check-email?email=${encodeURIComponent(email)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    const data = await response.json();

    if (response.ok && data.exists) {
      return NextResponse.json({
        success: true,
        user: { email },
      });
    }

    return NextResponse.json(
      { success: false, error: 'User not found' },
      { status: 404 }
    );
  } catch (error) {
    console.error('Error searching user:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to search user' },
      { status: 500 }
    );
  }
}
