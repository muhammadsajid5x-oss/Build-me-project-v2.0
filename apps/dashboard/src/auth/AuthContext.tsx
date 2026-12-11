import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@build-me/services/integrations";

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  error: string | null;
  establishSession: (
    tokens: Pick<Session, "access_token" | "refresh_token">,
  ) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type AuthProviderProps = {
  readonly children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const authStateVersion = useRef(0);

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) {
        return;
      }

      authStateVersion.current += 1;
      setSession(nextSession);
      setError(null);
    });

    const initialAuthStateVersion = authStateVersion.current;

    const loadSession = async () => {
      try {
        const { data, error: sessionError } = await supabase.auth.getSession();

        if (!mounted) {
          return;
        }

        if (authStateVersion.current === initialAuthStateVersion) {
          setSession(data.session ?? null);
          setError(sessionError?.message ?? null);
        }
      } catch {
        if (
          mounted &&
          authStateVersion.current === initialAuthStateVersion
        ) {
          setError("Unable to retrieve authentication session.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void loadSession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const establishSession = async (
    tokens: Pick<Session, "access_token" | "refresh_token">,
  ): Promise<string | null> => {
    const { data, error: sessionError } =
      await supabase.auth.setSession(tokens);

    if (sessionError) {
      return sessionError.message;
    }

    if (!data.session) {
      return "Login succeeded but no session was created.";
    }

    authStateVersion.current += 1;
    setSession(data.session);
    setError(null);

    return null;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
  };

  const value: AuthContextValue = {
    session,
    user: session?.user ?? null,
    loading,
    error,
    establishSession,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return context;
}
