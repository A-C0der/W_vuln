import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../services/api";

function Email() {
  const [config, setConfig] = useState({
    provider: "gmail",
    smtp_host: "smtp.gmail.com",
    smtp_port: 587,
    username: "",
    password: "",
    recipients: [],
    auto_send: false,
    enabled: true,
    use_tls: true,
  });

  const [recipientInput, setRecipientInput] =
    useState("");

  const [hasPassword, setHasPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const response =
        await api.get(
          "/integrations/email/"
        );

      setConfig({
        provider:
          response.data.provider ||
          "gmail",

        smtp_host:
          response.data.smtp_host ||
          "smtp.gmail.com",

        smtp_port:
          response.data.smtp_port ||
          587,

        username:
          response.data.username ||
          "",

        password: "",

        recipients:
          response.data.recipients ||
          [],

        auto_send:
          response.data.auto_send ||
          false,

        enabled:
          response.data.enabled ??
          true,

        use_tls:
          response.data.use_tls ??
          true,
      });

      setHasPassword(
        response.data.has_password
      );

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const addRecipient = () => {
    const email =
      recipientInput.trim();

    if (!email) return;

    if (
      config.recipients.includes(
        email
      )
    ) {
      return;
    }

    setConfig({
      ...config,
      recipients: [
        ...config.recipients,
        email,
      ],
    });

    setRecipientInput("");
  };

  const removeRecipient = (
    email
  ) => {
    setConfig({
      ...config,
      recipients:
        config.recipients.filter(
          (item) =>
            item !== email
        ),
    });
  };

  const saveConfig = async (e) => {
    e.preventDefault();

    if (
      config.recipients.length ===
      0
    ) {
      alert(
        "Please add at least one recipient."
      );

      return;
    }

    try {
      setSaving(true);

      const payload = {
        provider:
          config.provider,

        smtp_host:
          config.smtp_host,

        smtp_port:
          Number(
            config.smtp_port
          ),

        username:
          config.username,

        recipients:
          config.recipients,

        auto_send:
          config.auto_send,

        enabled:
          config.enabled,

        use_tls:
          config.use_tls,
      };

      if (
        config.password.trim()
      ) {
        payload.password =
          config.password.trim();
      }

      await api.put(
        "/integrations/email/",
        payload
      );

      setConfig({
        ...config,
        password: "",
      });

      setHasPassword(true);

      alert(
        "Email configuration saved."
      );

    } catch (error) {
      alert(
        error.response?.data?.detail ||
          "Failed to save email configuration."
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

        <div className="max-w-4xl">

          <h1 className="text-3xl font-bold">
            Email Integration
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Configure SMTP report delivery.
          </p>

          <form
            onSubmit={saveConfig}
            className="mt-8 rounded-2xl border border-slate-800 bg-slate-950/70 p-6"
          >

            <label className="text-sm text-slate-400">
              SMTP Provider
            </label>

            <select
              value={
                config.provider
              }
              onChange={(e) => {
                const provider =
                  e.target.value;

                let host =
                  config.smtp_host;

                if (
                  provider ===
                  "gmail"
                ) {
                  host =
                    "smtp.gmail.com";
                }

                if (
                  provider ===
                  "microsoft"
                ) {
                  host =
                    "smtp.office365.com";
                }

                setConfig({
                  ...config,
                  provider,
                  smtp_host:
                    host,
                });
              }}
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3"
            >

              <option value="gmail">
                Gmail
              </option>

              <option value="microsoft">
                Microsoft
              </option>

              <option value="custom">
                Custom SMTP
              </option>

            </select>

            <div className="mt-6 grid gap-5 md:grid-cols-2">

              <div>

                <label className="text-sm text-slate-400">
                  SMTP Host
                </label>

                <input
                  value={
                    config.smtp_host
                  }
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      smtp_host:
                        e.target.value,
                    })
                  }
                  className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3"
                />

              </div>

              <div>

                <label className="text-sm text-slate-400">
                  SMTP Port
                </label>

                <input
                  type="number"
                  value={
                    config.smtp_port
                  }
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      smtp_port:
                        e.target.value,
                    })
                  }
                  className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3"
                />

              </div>

            </div>

            <label className="mt-6 block text-sm text-slate-400">
              Email / Username
            </label>

            <input
              type="email"
              value={
                config.username
              }
              onChange={(e) =>
                setConfig({
                  ...config,
                  username:
                    e.target.value,
                })
              }
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3"
            />

            <label className="mt-6 block text-sm text-slate-400">
              SMTP Password
            </label>

            <input
              type="password"
              value={
                config.password
              }
              onChange={(e) =>
                setConfig({
                  ...config,
                  password:
                    e.target.value,
                })
              }
              placeholder={
                hasPassword
                  ? "Password already configured"
                  : "Enter SMTP password"
              }
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3"
            />

            {/* RECIPIENTS */}

            <div className="mt-8">

              <label className="text-sm text-slate-400">
                Recipients
              </label>

              <div className="mt-2 flex gap-3">

                <input
                  type="email"
                  value={
                    recipientInput
                  }
                  onChange={(e) =>
                    setRecipientInput(
                      e.target.value
                    )
                  }
                  onKeyDown={(e) => {
                    if (
                      e.key ===
                      "Enter"
                    ) {
                      e.preventDefault();
                      addRecipient();
                    }
                  }}
                  placeholder="security@example.com"
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3"
                />

                <button
                  type="button"
                  onClick={
                    addRecipient
                  }
                  className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-5 text-sm font-semibold text-cyan-400"
                >
                  + Add
                </button>

              </div>

              <div className="mt-3 flex flex-wrap gap-2">

                {config.recipients.map(
                  (email) => (
                    <div
                      key={email}
                      className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300"
                    >

                      {email}

                      <button
                        type="button"
                        onClick={() =>
                          removeRecipient(
                            email
                          )
                        }
                        className="text-red-400 hover:text-red-300"
                      >
                        ×
                      </button>

                    </div>
                  )
                )}

              </div>

            </div>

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
                Enable email integration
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

export default Email;