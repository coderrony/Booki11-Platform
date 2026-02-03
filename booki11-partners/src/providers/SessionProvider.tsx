'use client';
import { createContext } from 'react';

export type MySessionType = {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
    accessToken?: string;
  };
  expires: string;
};

export const MySession = createContext<MySessionType | null>(null);

export default function SessionProvider({
  children,
  session,
}: {
  children: React.ReactNode;
  session: MySessionType | null;
}) {
  return <MySession.Provider value={session}>{children}</MySession.Provider>;
}
