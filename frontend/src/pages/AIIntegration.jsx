import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import api from "../services/api";


const PROVIDERS = [
  {
    value: "openai",
    label: "OpenAI",
  },
  {
    value: "gemini",
    label: "Gemini",
  },
];


function AIIntegration() {

  const navigate = useNavigate();


  const [provider, setProvider] =
    useState("openai");

  const [apiKey, setApiKey] =
    useState("");

  const [models, setModels] =
    useState([]);

  const [model, setModel] =
    useState("");

  const [enabled, setEnabled] =
    useState(true);

  const [configurations, setConfigurations] =
    useState([]);

  const [editingId, setEditingId] =
    useState(null);

  const [loadingModels, setLoadingModels] =
    useState(false);

  const [loadingConfigs, setLoadingConfigs] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [deletingId, setDeletingId] =
    useState(null);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");


  const loadConfigurations = async () => {

    try {

      setLoadingConfigs(true);

      const response =
        await api.get("/ai/config/");

      setConfigurations(
        response.data
      );

    } catch (error) {

      console.error(
        "Load AI Configurations:",
        error.response?.data || error
      );

      setError(
        "Failed to load AI configurations."
      );

    } finally {

      setLoadingConfigs(false);
    }
  };


  useEffect(() => {

    loadConfigurations();

  }, []);


  const resetForm = () => {

    setProvider("openai");
    setApiKey("");
    setModels([]);
    setModel("");
    setEnabled(true);
    setEditingId(null);

  };


  const handleProviderChange = (e) => {

    setProvider(e.target.value);

    setApiKey("");
    setModels([]);
    setModel("");

    setError("");
    setSuccess("");
  };


  const handleLoadModels = async () => {

    setError("");
    setSuccess("");
    setModels([]);
    setModel("");

    if (!apiKey.trim()) {

      setError(
        "API key is required."
      );

      return;
    }


    setLoadingModels(true);

    try {

      const response =
        await api.post(
          "/ai/models/",
          {
            provider,
            api_key: apiKey,
          }
        );


      const loadedModels =
        response.data.models || [];


      setModels(
        loadedModels
      );


      if (loadedModels.length === 0) {

        setError(
          "No models available."
        );

        return;
      }


      setSuccess(
        "Models loaded successfully."
      );

    } catch (error) {

      console.error(
        "Load Models:",
        error.response?.data || error
      );

      setError(
        error.response?.data?.detail ||
        "Unable to load models."
      );

    } finally {

      setLoadingModels(false);
    }
  };


  const handleEdit = (config) => {

    setEditingId(config.id);

    setProvider(config.provider);

    setModel(config.model);

    setEnabled(config.enabled);

    setApiKey("");

    setModels([]);

    setError("");

    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };


  const handleSave = async (e) => {

    e.preventDefault();

    setError("");
    setSuccess("");


    if (!editingId && !apiKey.trim()) {

      setError(
        "API key is required."
      );

      return;
    }


    if (!model) {

      setError(
        "Please select a model."
      );

      return;
    }


    setSaving(true);


    try {

      const payload = {
        provider,
        model,
        temperature: 0.2,
        enabled,
      };


      if (apiKey.trim()) {
        payload.api_key = apiKey;
      }


      if (editingId) {

        await api.put(
          `/ai/config/${editingId}/`,
          payload
        );

        setSuccess(
          "AI configuration updated."
        );

      } else {

        await api.post(
          "/ai/config/",
          {
            ...payload,
            api_key: apiKey,
          }
        );

        setSuccess(
          "AI configuration created."
        );
      }


      resetForm();

      await loadConfigurations();

    } catch (error) {

      console.error(
        "Save AI Configuration:",
        error.response?.data || error
      );

      setError(
        error.response?.data?.detail ||
        error.response?.data?.provider?.[0] ||
        "Failed to save configuration."
      );

    } finally {

      setSaving(false);
    }
  };


  const handleDelete = async (id) => {

    const confirmed =
      window.confirm(
        "Delete this AI configuration?"
      );

    if (!confirmed) {
      return;
    }


    setDeletingId(id);

    setError("");
    setSuccess("");


    try {

      await api.delete(
        `/ai/config/${id}/`
      );


      setConfigurations(
        (current) =>
          current.filter(
            (item) => item.id !== id
          )
      );


      if (editingId === id) {
        resetForm();
      }


      setSuccess(
        "AI configuration deleted."
      );

    } catch (error) {

      console.error(
        "Delete AI Configuration:",
        error.response?.data || error
      );

      setError(
        "Failed to delete configuration."
      );

    } finally {

      setDeletingId(null);
    }
  };


  const handleLogout = () => {

    localStorage.removeItem(
      "access_token"
    );

    localStorage.removeItem(
      "refresh_token"
    );

    navigate("/login");
  };


  return (

    <div className="min-h-screen w-full bg-slate-950 text-white">

      <div className="flex min-h-screen w-full">


        {/* Sidebar */}

        <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900">

          <div className="flex h-20 items-center border-b border-slate-800 px-5">

            <div>

              <h1 className="text-lg font-bold">
                W-Vuln
              </h1>

              <p className="text-xs text-slate-500">
                Security Platform
              </p>

            </div>

          </div>


          <nav className="flex-1 px-3 py-5">

            <button
              onClick={() =>
                navigate("/dashboard")
              }
              className="mb-1 w-full rounded-lg px-3 py-3 text-left text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              Dashboard
            </button>


            <button
              onClick={() =>
                navigate("/targets")
              }
              className="mb-1 w-full rounded-lg px-3 py-3 text-left text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              Targets
            </button>


            <button
              onClick={() =>
                navigate("/scans")
              }
              className="mb-1 w-full rounded-lg px-3 py-3 text-left text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              Scans
            </button>


            <button
              onClick={() =>
                navigate("/reports")
              }
              className="mb-1 w-full rounded-lg px-3 py-3 text-left text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              Reports
            </button>


            <button
              onClick={() =>
                navigate("/ai")
              }
              className="w-full rounded-lg bg-blue-600 px-3 py-3 text-left text-sm font-medium text-white"
            >
              AI Integration
            </button>

          </nav>


          <div className="border-t border-slate-800 p-4">

            <button
              onClick={handleLogout}
              className="w-full rounded-lg px-3 py-3 text-left text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              Logout
            </button>

          </div>

        </aside>


        {/* Main */}

        <main className="min-w-0 flex-1 overflow-y-auto">

          <header className="flex h-20 items-center border-b border-slate-800 px-8">

            <h2 className="text-xl font-semibold">
              AI Integration
            </h2>

          </header>


          <div className="p-8">

            <div className="max-w-4xl">


              {/* Configuration Form */}

              <form
                onSubmit={handleSave}
                className="rounded-xl border border-slate-800 bg-slate-900 p-6"
              >

                <div className="flex items-center justify-between">

                  <h3 className="text-lg font-semibold">

                    {editingId
                      ? "Edit AI Configuration"
                      : "AI Configuration"}

                  </h3>


                  {editingId && (

                    <button
                      type="button"
                      onClick={resetForm}
                      className="text-sm text-slate-400 hover:text-white"
                    >
                      Cancel
                    </button>

                  )}

                </div>


                {/* Provider */}

                <div className="mt-6">

                  <label className="mb-2 block text-sm font-medium">
                    Provider
                  </label>

                  <select
                    value={provider}
                    onChange={
                      handleProviderChange
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >

                    {PROVIDERS.map(
                      (item) => (

                        <option
                          key={item.value}
                          value={item.value}
                        >
                          {item.label}
                        </option>

                      )
                    )}

                  </select>

                </div>


                {/* API Key */}

                <div className="mt-5">

                  <label className="mb-2 block text-sm font-medium">
                    API Key
                  </label>

                  <div className="flex gap-3">

                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => {

                        setApiKey(
                          e.target.value
                        );

                        setModels([]);
                        setModel("");

                      }}
                      placeholder="API Key"
                      className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />


                    <button
                      type="button"
                      onClick={
                        handleLoadModels
                      }
                      disabled={
                        loadingModels ||
                        !apiKey.trim()
                      }
                      className="shrink-0 rounded-lg bg-slate-700 px-5 py-3 text-sm font-medium hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >

                      {loadingModels
                        ? "Loading..."
                        : "Load Models"}

                    </button>

                  </div>

                </div>


                {/* Model */}

                <div className="mt-5">

                  <label className="mb-2 block text-sm font-medium">
                    Model
                  </label>

                  <select
                    value={model}
                    onChange={(e) =>
                      setModel(
                        e.target.value
                      )
                    }
                    disabled={
                      models.length === 0
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >

                    <option value="">
                      {models.length === 0
                        ? "Load Models"
                        : "Select Model"}
                    </option>


                    {models.map(
                      (item) => (

                        <option
                          key={item.id}
                          value={item.id}
                        >
                          {item.name}
                        </option>

                      )
                    )}

                  </select>

                </div>


                {/* Enable */}

                <div className="mt-5 flex items-center gap-3">

                  <input
                    id="ai-enabled"
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) =>
                      setEnabled(
                        e.target.checked
                      )
                    }
                    className="h-4 w-4"
                  />

                  <label
                    htmlFor="ai-enabled"
                    className="text-sm"
                  >
                    Enable AI Analysis
                  </label>

                </div>


                {/* Messages */}

                {error && (

                  <div className="mt-5 rounded-lg border border-red-900 bg-red-950/30 px-4 py-3 text-sm text-red-400">
                    {error}
                  </div>

                )}


                {success && (

                  <div className="mt-5 rounded-lg border border-green-900 bg-green-950/30 px-4 py-3 text-sm text-green-400">
                    {success}
                  </div>

                )}


                {/* Save */}

                <div className="mt-6 flex justify-end">

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-medium hover:bg-blue-500 disabled:opacity-50"
                  >

                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Update"
                        : "Save"}

                  </button>

                </div>

              </form>


              {/* Configurations */}

              <div className="mt-8">

                <h3 className="mb-4 text-lg font-semibold">
                  Configured Providers
                </h3>


                <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">

                  {loadingConfigs ? (

                    <div className="p-6 text-sm text-slate-500">
                      Loading...
                    </div>

                  ) : configurations.length === 0 ? (

                    <div className="p-6 text-sm text-slate-500">
                      No AI configuration.
                    </div>

                  ) : (

                    configurations.map(
                      (config) => (

                        <div
                          key={config.id}
                          className="flex items-center justify-between border-b border-slate-800 px-6 py-5 last:border-b-0"
                        >

                          <div>

                            <p className="font-medium">
                              {config.provider === "openai"
                                ? "OpenAI"
                                : "Gemini"}
                            </p>

                            <p className="mt-1 text-sm text-slate-500">
                              {config.model}
                            </p>

                          </div>


                          <div className="flex items-center gap-3">

                            <span
                              className={
                                config.enabled
                                  ? "rounded-full bg-green-950 px-3 py-1 text-xs text-green-400"
                                  : "rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-500"
                              }
                            >
                              {config.enabled
                                ? "Enabled"
                                : "Disabled"}
                            </span>


                            <button
                              onClick={() =>
                                handleEdit(
                                  config
                                )
                              }
                              className="rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
                            >
                              Edit
                            </button>


                            <button
                              onClick={() =>
                                handleDelete(
                                  config.id
                                )
                              }
                              disabled={
                                deletingId ===
                                config.id
                              }
                              className="rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-950/40 disabled:opacity-50"
                            >
                              {deletingId ===
                              config.id
                                ? "Deleting..."
                                : "Delete"}
                            </button>

                          </div>

                        </div>

                      )
                    )

                  )}

                </div>

              </div>

            </div>

          </div>

        </main>

      </div>

    </div>
  );
}


export default AIIntegration;