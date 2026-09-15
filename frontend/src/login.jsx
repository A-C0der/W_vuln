import { useState } from "react";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e) => {
  e.preventDefault();

  setError("");
  setLoading(true);

  try {
    const response = await api.post("/login/", {
      username,
      password,
    });

    console.log("Login response:", response.data);

    const { access, refresh } = response.data;

    localStorage.setItem("access_token", access);
    localStorage.setItem("refresh_token", refresh);

    navigate("/dashboard");
  } catch (error) {
    console.error("Login error:", error.response?.data || error);

    setError(
      error.response?.data?.detail ||
      "Invalid username or password."
    );
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-white">
            Red Team Assessment
          </h1>

          <p className="mt-2 text-slate-400">
            Vulnerability Scanning Platform
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900 p-8 shadow-xl">
          <h2 className="text-xl font-semibold text-white">
            Sign in
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Sign in to access your security dashboard.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Username
              </label>

              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                className="w-full rounded-lg border border-slate-700
                           bg-slate-800 px-4 py-3 text-white
                           outline-none focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Password
              </label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-slate-700
                           bg-slate-800 px-4 py-3 text-white
                           outline-none focus:border-blue-500"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 px-4 py-3
                         font-medium text-white transition
                         hover:bg-blue-500"
            >
              Sign In
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Authorized users only
        </p>
      </div>
    </div>
  );
}

export default Login;