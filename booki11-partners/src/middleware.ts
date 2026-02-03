import { auth } from './auth.edge';
import {
  apiAuthPrefix,
  authRoutes,
  partnerRoutes,
  adminRoutes,
  supportRoutes,
  DEFAULT_LOGIN_PARTNER_REDIRECT,
  DEFAULT_LOGIN_ADMIN_REDIRECT,
  DEFAULT_LOGIN_SUPPORT_REDIRECT,
  publicRoutes,
} from './routes';

export default auth(req => {
  const { nextUrl } = req;
  const pathname = nextUrl.pathname;
  const isLoggedIn = !!req.auth;

  const role = req.auth?.user?.role;
  
  // Log authentication status for debugging (only in development)
  if (process.env.NODE_ENV === 'development') {
    // console.log(`[Auth] Role: ${role || 'None'}, Path: ${pathname}, Logged In: ${isLoggedIn}`);
  }

  if (publicRoutes.includes(pathname)) {
    return;
  }

  if(pathname === '/' && !isLoggedIn){
   return;
  }

  if (pathname.startsWith(apiAuthPrefix)) {
    return;
  }
  // Handle root path redirects
  if (pathname === '/') {
    if (!isLoggedIn) {
      // Redirect unauthenticated users to sign-in
      return Response.redirect(new URL('/sign-in', req.url));
    } else {
      // Redirect authenticated users to their role-specific dashboard
      if (role === 'PARTNER') {
        return Response.redirect(new URL(DEFAULT_LOGIN_PARTNER_REDIRECT, req.url));
      }
      if (role === 'ADMIN') {
        return Response.redirect(new URL(DEFAULT_LOGIN_ADMIN_REDIRECT, req.url));
      }
      if (role === 'SUPPORT') {
        return Response.redirect(new URL(DEFAULT_LOGIN_SUPPORT_REDIRECT, req.url));
      }
      // Fallback to partner dashboard if role is undefined
      return Response.redirect(new URL(DEFAULT_LOGIN_PARTNER_REDIRECT, req.url));
    }
  }

  

  // Redirect based on role
  if (authRoutes.includes(pathname)) {
    if (isLoggedIn) {
      if (role === 'PARTNER') {
        return Response.redirect(
          new URL(DEFAULT_LOGIN_PARTNER_REDIRECT, req.url),
        );
      }
      if (role === 'ADMIN') {
        return Response.redirect(
          new URL(DEFAULT_LOGIN_ADMIN_REDIRECT, req.url),
        );
      }

      if (role === 'SUPPORT') {
        return Response.redirect(
          new URL(DEFAULT_LOGIN_SUPPORT_REDIRECT, req.url),
        );
      }
    }
    return;
  }

  if (isLoggedIn) {
    if (
      adminRoutes.some(route => pathname.startsWith(route.href)) &&
      role !== 'ADMIN'
    ) {
      if (process.env.NODE_ENV === 'development') {
        // console.log(`[Auth] Access denied: ${role} trying to access admin route ${pathname}`);
      }
      return Response.redirect(new URL('/not-found', req.url));
    }

    if (
      supportRoutes.some(route => pathname.startsWith(route.href)) &&
      role !== 'SUPPORT'
    ) {
      return Response.redirect(new URL('/not-found', req.url));
    }

    if (
      partnerRoutes.some(route => pathname.startsWith(route.href)) &&
      role !== 'PARTNER'
    ) {
      return Response.redirect(new URL('/not-found', req.url));
    }
    return;
  }

  if (!isLoggedIn) {
    return Response.redirect(new URL('/sign-in', req.url));
  }

  return;
});

export const config = {
  matcher: ['/((?!.+\\.[\\w]+$|_next).*)', '/', '/(api|trpc)(.*)'],
};
