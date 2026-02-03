
import { NextResponse, NextRequest } from 'next/server';
import { verifyJwtToken } from '@/lib/auth';
import { authRoutes, authenticatedRoutes, DEFAULT_LOGIN_REDIRECT } from '@/routes';

export async function middleware(req: NextRequest) {
  const { nextUrl } = req;
  const pathname = nextUrl.pathname;

  const token = req.cookies.get('booki11_token')?.value;

  let isAuthenticated = false;
  if (token) {
    const verification = await verifyJwtToken(token);
    isAuthenticated = verification.valid && verification.payload?.isActive === true;
  }

  const isAuthRoute = authRoutes.includes(pathname);
  
  const isAuthenticatedRoute = authenticatedRoutes.some(route => 
    pathname.startsWith(route.href)
  );



  if (isAuthenticated && isAuthRoute) {
    return NextResponse.redirect(new URL(DEFAULT_LOGIN_REDIRECT, nextUrl));
  }

  if (!isAuthenticated && isAuthenticatedRoute) {
    const loginUrl = new URL('/login', nextUrl);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
