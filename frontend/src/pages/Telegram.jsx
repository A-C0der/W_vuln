import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../services/api";

function Telegram() {
  const [config, setConfig] = useState({
    bot_token: "",
    chat_id: "",
    auto_send: false,
    enabled: true,
  });

  const [hasBotToken, setHasBotToken] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const loadConfig = async () => {
    try {
      const response =
        await api.get(
          "/integrations/telegram/"
        );

      setConfig({
        bot_token: "",
        chat_id:
          response.data.chat_id || "",
        auto_send:
          response.data.auto_send || false,
        enabled:
          response.data.enabled ?? true,
      });

      setHasBotToken(
        response.data.has_bot_token
      );

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const saveConfig = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const payload = {
        chat_id: config.chat_id,
        auto_send: config.auto_send,
        enabled: config.enabled,
      };

      if (config.bot_token.trim()) {
        payload.bot_token =
          config.bot_token.trim();
      }

      await api.put(
        "/integrations/telegram/",
        payload
      );

      setConfig({
        ...config,
        bot_token: "",
      });

      setHasBotToken(true);

      alert(
        "Telegram configuration saved."
      );

    } catch (error) {
      alert(
        error.response?.data?.detail ||
          "Failed to save Telegram configuration."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white">
        <Sidebar />
        <main className="ml-64 p-8">
          Loading...
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-white">

      <Sidebar />

      <main className="ml-64 p-8">

        <div className="max-w-3xl">

          <h1 className="text-3xl font-bold">
            Telegram Integration
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Configure Telegram report delivery.
          </p>

          <form
            onSubmit={saveConfig}
            className="mt-8 rounded-2xl border border-slate-800 bg-slate-950/70 p-6"
          >

            <label className="text-sm text-slate-400">
              Bot Token
            </label>

            <input
              type="password"
              value={config.bot_token}
              onChange={(e) =>
                setConfig({
                  ...config,
                  bot_token:
                    e.target.value,
                })
              }
              placeholder={
                hasBotToken
                  ? "Bot token already configured"
                  : "Enter Telegram bot token"
              }
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm outline-none focus:border-cyan-500"
            />

            <label className="mt-6 block text-sm text-slate-400">
              Channel / Group ID
            </label>

            <input
              value={config.chat_id}
              onChange={(e) =>
                setConfig({
                  ...config,
                  chat_id:
                    e.target.value,
                })
              }
              placeholder="-100123456789"
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm outline-none focus:border-cyan-500"
            />

            <label className="mt-6 flex items-center gap-3">

              <input
                type="checkbox"
                checked={
                  config.auto_send
                }
                onChange={(e) =>
                  setConfig({
                    ...config,
                    auto_send:
                      e.target.checked,
                  })
                }
              />

              <span className="text-sm text-slate-300">
                Automatically send report after AI analysis
              </span>

            </label>

            <label className="mt-4 flex items-center gap-3">

              <input
                type="checkbox"
                checked={
                  config.enabled
                }
                onChange={(e) =>
                  setConfig({
                    ...config,
                    enabled:
                      e.target.checked,
                  })
                }
              />

              <span className="text-sm text-slate-300">
                Enable Telegram integration
              </span>

            </label>

            <button
              type="submit"
              disabled={saving}
              className="mt-8 rounded-lg bg-cyan-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : "Save Configuration"}
            </button>

          </form>

        </div>

      </main>

    </div>
  );
}

export default Telegram;