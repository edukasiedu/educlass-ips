import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { Profile } from '../types';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: (explicitUserId?: string) => Promise<Profile | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const currentUserIdRef = useRef<string | null>(null);
  const hasProfileRef = useRef<boolean>(false);

  const fetchProfile = async (userId: string): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (!error && data) {
      const prof = data as Profile;
      setProfile(prof);
      hasProfileRef.current = true;
      return prof;
    }
    setProfile(null);
    hasProfileRef.current = false;
    return null;
  };

  const refreshProfile = async (explicitUserId?: string): Promise<Profile | null> => {
    let targetId = explicitUserId || currentUserIdRef.current;
    if (!targetId) {
      const { data } = await supabase.auth.getSession();
      targetId = data.session?.user?.id || null;
      if (data.session) {
        setSession(data.session);
        setUser(data.session.user);
        currentUserIdRef.current = data.session.user.id;
      }
    }
    if (targetId) {
      return await fetchProfile(targetId);
    }
    return null;
  };

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      currentUserIdRef.current = session?.user?.id ?? null;
      if (session?.user) {
        fetchProfile(session.user.id).finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        window.location.hash = '#/reset-password';
      }
      const nextUid = nextSession?.user?.id ?? null;
      const prevUid = currentUserIdRef.current;

      setSession(nextSession);

      // Jika user yang sama kembali dari aplikasi/tab lain (TOKEN_REFRESHED / SIGNED_IN),
      // JANGAN ubah loading menjadi true dan jangan unmount halaman agar isian form tidak hilang.
      if (nextUid && nextUid === prevUid && hasProfileRef.current) {
        return;
      }

      currentUserIdRef.current = nextUid;
      setUser(nextSession?.user ?? null);

      if (nextUid) {
        if (!hasProfileRef.current) setLoading(true);
        fetchProfile(nextUid).finally(() => {
          if (mounted) setLoading(false);
        });
      } else if (event === 'SIGNED_OUT' || !nextSession) {
        setProfile(null);
        hasProfileRef.current = false;
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    currentUserIdRef.current = null;
    hasProfileRef.current = false;
    setProfile(null);
    setSession(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ session, user, profile, loading, refreshProfile, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
