import { useQuery } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiClient, setAccessToken } from './api-client';
import { supabase } from './supabase';

export interface SessionUser {
  id: string;
  employeeId: string;
  email: string;
  role: 'EMPLOYEE' | 'MANAGER' | 'SYSTEM_ADMIN';
}

interface SessionContextValue {
  session: Session | null;
  isLoading: boolean;
  user: SessionUser | null;
  isConfigured: boolean;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

async function fetchCurrentUser(): Promise<SessionUser> {
  const { data } = await apiClient.get<SessionUser>('/me');
  return data;
}

export function SessionProvider({ children }: { children: ReactNode }): ReactNode {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(supabase));
  const userQuery = useQuery({
    queryKey: ['me'],
    queryFn: fetchCurrentUser,
    enabled: Boolean(session),
    retry: false,
  });

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      setAccessToken(null);
      return undefined;
    }

    let mounted = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setAccessToken(data.session?.access_token ?? null);
      setIsLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAccessToken(nextSession?.access_token ?? null);
    });
    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      session,
      isLoading: isLoading || userQuery.isLoading,
      user: userQuery.data ?? null,
      isConfigured: Boolean(supabase),
      signOut: async () => {
        if (supabase) await supabase.auth.signOut();
        setSession(null);
        setAccessToken(null);
      },
    }),
    [isLoading, session, userQuery.data, userQuery.isLoading],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider.');
  return value;
}
