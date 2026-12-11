import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { useNavigate } from "react-router-dom";

type LoginResponse = {
  data?: {
    session?: {
      access_token: string;
      refresh_token: string;
    };
  };
  error?: {
    code?: string;
    message?: string;
  };
};

export default function LoginPage() {
  const navigate = useNavigate();
  const { establishSession } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const contentType = response.headers.get("content-type") ?? "";

      if (!contentType.includes("application/json")) {
        setError(
          `Authentication service returned an unexpected response (${response.status}).`,
        );
        return;
      }

      const result = (await response.json()) as LoginResponse;

      if (!response.ok) {
        setError(
          result.error?.message ??
            `Unable to sign in. Authentication service returned ${response.status}.`,
        );
        return;
      }

      const session = result.data?.session;

      if (!session?.access_token || !session.refresh_token) {
        setError("Login succeeded but no session was created.");
        return;
      }

      const sessionError = await establishSession({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      });

      if (sessionError) {
        setError(sessionError);
        return;
      }

      navigate("/", { replace: true });
    } catch {
      setError(
        "Unable to reach the Build Me authentication service. Please check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      className="flex min-h-screen items-center justify-center bg-white px-4"
      style={{
        color: "var(--brand-black)",
        fontFamily: "var(--font-dashboard)",
      }}
    >
      <section className="w-full max-w-md rounded-xl border border-black bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-black">Sign in</h1>

        <p className="mt-2 text-sm text-black">
          Sign in to access the Build Me dashboard.
        </p>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-black"
            >
              Email
            </label>

            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 block w-full rounded-md border border-black bg-white px-3 py-2 text-black placeholder-black focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-black"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 block w-full rounded-md border border-black bg-white px-3 py-2 text-black placeholder-black focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md bg-blue-100 px-3 py-2 text-sm font-medium text-black"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-blue-700 px-4 py-2.5 font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </section>
    </main>
  );
}
