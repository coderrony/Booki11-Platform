import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';

// Lightweight auth config for Edge middleware (no Prisma)
const authConfig = {
  providers: [
    Credentials({
      async authorize() {
        // This is only used for middleware, actual auth happens in auth.ts
        return null;
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }: { token: any; user: any }) {
      if (user) {
        token.role = user.role;
        token.status = user.status;
      }
      return token;
    },
    session({ session, token }: { session: any; token: any }) {
      if (session.user) {
        session.user.id = token.sub ?? '';
        session.user.role = token.role ?? 'PARTNER';
        session.user.status = token.status ?? 'PENDING';
      }
      return session;
    },
  },
  secret: process.env.AUTH_SECRET,
  session: { strategy: 'jwt' as const },
  trustHost: true,
};

export const { auth } = NextAuth(authConfig);
