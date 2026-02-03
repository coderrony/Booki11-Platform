import NextAuth from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';

import { prisma } from './lib/prisma';
import authConfig from './auth.config';
import { getUserById } from './query/user';

declare module 'next-auth' {
  interface User {
    role: string;
    status: string;
  }
  
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: string;
      status: string;
      accessToken?: string;
    };
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  session: { strategy: 'jwt' },
  trustHost: true,

  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== 'credentials') return true;

      if (!user.id) {
        return false;
      }
      return true;
    },

    async jwt({ token, user, account }) {
      if (user) {
        token.role = (user as any).role;
        token.status = (user as any).status;
      }

      // Store access token for API calls
      if (account?.access_token) {
        token.accessToken = account.access_token;
      }

      if (token.sub && (!token.role || !token.status)) {
        const existingUser = await getUserById(token.sub);
        if (existingUser) {
          token.role = existingUser.role;
          token.status = existingUser.status;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? '';
        session.user.name = token.name ?? '';
        session.user.email = token.email ?? '';
        session.user.role = (token.role as string) ?? 'PARTNER'; 
        session.user.status = (token.status as string) ?? 'PENDING';
        // Add access token to session for API authentication
        session.user.accessToken = (token.accessToken as string) ?? token.sub ?? '';
      }

      return session;
    },
  },

  adapter: PrismaAdapter(prisma),
  ...authConfig,
});
