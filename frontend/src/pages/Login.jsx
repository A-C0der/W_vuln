import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function Login() {
  const navigate = useNavigate();

  // Form states
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      // Send login request to Django JWT API
      const response = await api.post("/login/", {
        username,
        password,
      });

      console.log("LOGIN RESPONSE:", response.data);

      const { access, refresh } = response.data;

      // Make sure JWT tokens exist
      if (!access || !refresh) {
        throw new Error("JWT tokens were not returned by the server.");
      }

      // Save JWT tokens
      localStorage.setItem("access_token", access);
      localStorage.setItem("refresh_token", refresh);

      console.log(
        "ACCESS TOKEN SAVED:",
        !!localStorage.getItem("access_token")
      );

      // Go to dashboard
      navigate("/dashboard");
    } catch (error) {
      console.error(
        "LOGIN ERROR:",
        error.response?.data || error.message
      );

      if (error.response?.data?.detail) {
        setError(error.response.data.detail);
      } else {
        setError("Invalid username or password.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 text-white">
      <div className="flex min-h-screen w-full items-center justify-center px-4">

        <div className="w-full max-w-md">

          {/* Logo / Header */}
          <div className="mb-8 text-center">

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 shadow-lg shadow-blue-600/20">
              <span className="text-xl font-bold">
                RT
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight">
              W-Vuln
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Red Team Vulnerability Assessment Platform
            </p>

          </div>

          {/* Login Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">

            <div className="mb-7">
              <h2 className="text-xl font-semibold">
                Sign in
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Sign in to access the security assessment platform.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >

              {/* Username */}
              <div>
                <label
                  htmlFor="username"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Username
                </label>

                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  autoComplete="username"
                  required
                  disabled={loading}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Password
                </label>

                <div className="relative">

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    disabled={loading}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 pr-20 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loading}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>

                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3">
                  <p className="text-sm text-red-400">
                    {error}
                  </p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <span>Signing in...</span>
                  </div>
                ) : (
                  "Sign In"
                )}
              </button>

            </form>

            {/* Security Information */}
            <div className="mt-7 border-t border-slate-800 pt-5">
              <div className="flex items-start gap-3">

                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-sm">
                  🔒
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-300">
                    Authorized Access Only
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    This platform is restricted to authorized
                    security assessment activities.
                  </p>
                </div>

              </div>
            </div>

          </div>

          {/* Footer */}
          <p className="mt-6 text-center text-xs text-slate-600">
            W-Vuln Security Platform
          </p>

        </div>
      </div>
    </div>
  );
}

export default Login;