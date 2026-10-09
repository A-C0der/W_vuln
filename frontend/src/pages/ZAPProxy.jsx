
import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../services/api";

export default function ZAPProxy() {
  const [apiKey, setApiKey] = useState("");
  const [hasApiKey, setHasApiKey] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadConfiguration() {
      try {
        const response = await api.get(
          "/integrations/zap-proxy/"
        );

        setHasApiKey(
          Boolean(response.data.has_api_key)
        );
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Failed to load ZAP Proxy configuration."
        );
      } finally {
        setLoading(false);
      }
    }

    loadConfiguration();
  }, []);

  async function handleSave(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!apiKey.trim()) {
      setError("Please enter your ZAP API key.");
      return;
    }

    setSaving(true);

    try {
      await api.put(
        "/integrations/zap-proxy/",
        { api_key: apiKey.trim() }
      );

      setHasApiKey(true);
      setApiKey("");
      setMessage("ZAP Proxy API key saved successfully.");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Failed to save ZAP Proxy API key."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#020617] text-white">
      <Sidebar />

      <main className="ml-64 min-h-screen p-8">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-2xl font-bold">
            ZAP Proxy Integration
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Configure the API key used by OWASP ZAP
            during vulnerability assessments.
          </p>

          <form
            onSubmit={handleSave}
            className="mt-8 rounded-2xl border border-slate-800 bg-[#0b1220] p-6"
          >
            <label
              htmlFor="zap-api-key"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              ZAP API Key
            </label>

            <input
              id="zap-api-key"
              type="password"
              autoComplete="new-password"
              value={apiKey}
              onChange={(event) =>
                setApiKey(event.target.value)
              }
              placeholder={
                hasApiKey
                  ? "Enter a new key to replace the saved key"
                  : "Enter your ZAP API key"
              }
              className="w-full rounded-lg border border-slate-700 bg-[#050b17] px-4 py-3 text-sm outline-none focus:border-cyan-500"
              disabled={loading || saving}
            />

            <p className="mt-3 text-xs text-slate-500">
              {loading
                ? "Loading configuration..."
                : hasApiKey
                  ? "An API key is already saved. Enter another key only if you want to replace it."
                  : "No API key has been saved yet."}
            </p>

            {message && (
              <p className="mt-4 text-sm text-emerald-400">
                {message}
              </p>
            )}

            {error && (
              <p className="mt-4 text-sm text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || saving}
              className="mt-6 rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save API Key"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}