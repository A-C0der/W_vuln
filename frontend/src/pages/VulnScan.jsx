import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import SecurityReport from "../components/SecurityReport";

function VulnScan() {
  const navigate = useNavigate();

  const [targets, setTargets] = useState([]);
  const [selectedTarget, setSelectedTarget] = useState("");

  const [aiProvider, setAiProvider] = useState("openai");

  const [loadingTargets, setLoadingTargets] = useState(true);

  const [scanning, setScanning] = useState(false);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);

  const [scanStep, setScanStep] = useState("");

  const [error, setError] = useState("");

  const [report, setReport] = useState(null);

  const [showZapModal, setShowZapModal] = useState(false);
  const [zapApiKey, setZapApiKey] = useState("");

  useEffect(() => {
    loadTargets();
  }, []);

  const loadTargets = async () => {
    try {
      setLoadingTargets(true);

      const response = await api.get("/targets/");

      setTargets(response.data || []);

    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.detail ||
          "Failed to load targets."
      );

    } finally {
      setLoadingTargets(false);
    }
  };

  /*
   * Check ZAP configuration first.
   */

  const startAssessment = async () => {

    if (!selectedTarget) {
      setError("Please select a target.");
      return;
    }

    try {
      setError("");

      const response = await api.get(
        "/scanner/config/"
      );

      const hasZapApiKey =
        response.data?.has_zap_api_key;

      if (!hasZapApiKey) {
        setShowZapModal(true);
        return;
      }

      await executeScan();

    } catch (err) {

      console.error(err);

      /*
       * If scanner config cannot be loaded,
       * still show the ZAP configuration modal.
       */

      setShowZapModal(true);
    }
  };

  /*
   * Save ZAP API key and start scan.
   */

  const handleUseZap = async () => {

    if (!zapApiKey.trim()) {
      setError("Please enter the ZAP API key.");
      return;
    }

    try {

      setError("");

      await api.patch(
        "/scanner/config/",
        {
          zap_api_key: zapApiKey.trim(),
        }
      );

      setShowZapModal(false);

      await executeScan();

    } catch (err) {

      console.error(err);

      setError(
        err.response?.data?.detail ||
          "Failed to save ZAP API key."
      );
    }
  };

  /*
   * Skip ZAP.
   *
   * Since no ZAP key exists, scanner backend
   * will return ZAP as skipped.
   */

  const handleSkipZap = async () => {

    setShowZapModal(false);

    setZapApiKey("");

    await executeScan();
  };

  /*
   * Main scan + AI flow.
   */

  const executeScan = async () => {

    if (!selectedTarget) {
      setError("Please select a target.");
      return;
    }

    try {

      setError("");

      setReport(null);

      /*
       * SCANNING
       */

      setScanning(true);
      setAiAnalyzing(false);

      setScanStep(
        "Initializing vulnerability scanners..."
      );

      const scanResponse = await api.post(
        "/scans/",
        {
          target: Number(selectedTarget),
        }
      );

      const scan = scanResponse.data;

      if (!scan?.id) {
        throw new Error(
          "Scan ID was not returned."
        );
      }

      setScanStep(
        "Running vulnerability assessment..."
      );

      /*
       * Backend scanner is synchronous.
       * When the request returns, scanning is finished.
       */

      setScanning(false);

      /*
       * AI ANALYSIS
       */

      setAiAnalyzing(true);

      setScanStep(
        `Analyzing scan results with ${aiProvider === "gemini" ? "Gemini" : "OpenAI"}...`
      );

      await api.post(
        `/ai/analyze/${scan.id}/`,
        {
          provider: aiProvider,
        }
      );

      /*
       * Fetch the final saved result.
       *
       * This is important:
       * Result page always uses the latest
       * AI analysis stored in database.
       */

      const finalResponse = await api.get(
        `/scans/${scan.id}/`
      );

      setReport(finalResponse.data);

      setAiAnalyzing(false);

    } catch (err) {

      console.error(
        "Assessment failed:",
        err
      );

      setScanning(false);
      setAiAnalyzing(false);

      setError(
        err.response?.data?.detail ||
          err.message ||
          "Assessment failed."
      );
    }
  };

  /*
   * Result screen
   */

  if (report) {
    return (
      <div className="min-h-screen bg-[#020617]">

        <Sidebar />

        <main className="ml-64">

          <SecurityReport
            report={report}
            onBack={() => {
              setReport(null);
              setSelectedTarget("");
            }}
          />

        </main>

      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-white">

      <Sidebar />

      <main className="ml-64 min-h-screen">

        <div className="mx-auto max-w-[1500px] p-8">

          {/* HEADER */}

          <div className="mb-8">

            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
              Vulnerability Assessment
            </div>

            <h1 className="mt-2 text-3xl font-bold">
              Security Scan
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Run an authorized vulnerability assessment against a registered target.
            </p>

          </div>

          {/* ERROR */}

          {error && (

            <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
              {error}
            </div>

          )}

          {/* ==================================================
              SCANNING
          =================================================== */}

          {scanning && (

            <ProcessingScreen
              title="SCANNING"
              message={scanStep}
            />

          )}

          {/* ==================================================
              AI ANALYSIS
          =================================================== */}

          {aiAnalyzing && (

            <ProcessingScreen
              title="AI ANALYSIS"
              message={scanStep}
              ai
            />

          )}

          {/* ==================================================
              CONFIGURATION
          =================================================== */}

          {!scanning &&
            !aiAnalyzing && (

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-7">

                <div className="mb-6">

                  <h2 className="text-xl font-semibold">
                    Assessment Configuration
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Select a registered target and AI provider.
                  </p>

                </div>

                <div className="grid gap-6 md:grid-cols-2">

                  {/* Target */}

                  <div>

                    <label className="mb-2 block text-sm font-medium text-slate-300">
                      Target
                    </label>

                    <select
                      value={selectedTarget}
                      onChange={(e) =>
                        setSelectedTarget(
                          e.target.value
                        )
                      }
                      disabled={loadingTargets}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-500"
                    >

                      <option value="">
                        {loadingTargets
                          ? "Loading targets..."
                          : "Select registered target"}
                      </option>

                      {targets.map(
                        (target) => (
                          <option
                            key={target.id}
                            value={target.id}
                          >
                            {target.name} (
                            {target.target_type}
                            )
                          </option>
                        )
                      )}

                    </select>

                  </div>

                  {/* AI Provider */}

                  <div>

                    <label className="mb-2 block text-sm font-medium text-slate-300">
                      AI Provider
                    </label>

                    <select
                      value={aiProvider}
                      onChange={(e) =>
                        setAiProvider(
                          e.target.value
                        )
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-500"
                    >

                      <option value="openai">
                        OpenAI
                      </option>

                      <option value="gemini">
                        Gemini
                      </option>

                    </select>

                  </div>

                </div>

                <div className="mt-8 flex justify-end">

                  <button
                    onClick={startAssessment}
                    disabled={
                      !selectedTarget
                    }
                    className="rounded-lg bg-cyan-600 px-7 py-3 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Start Assessment
                  </button>

                </div>

              </div>

            )}

        </div>

      </main>

      {/* =====================================================
          ZAP MODAL
      ====================================================== */}

      {showZapModal && (

        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm">

          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#08101f] p-7 shadow-2xl">

            <div className="mb-6">

              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
                OWASP ZAP
              </div>

              <h2 className="mt-2 text-xl font-bold text-white">
                ZAP API Key
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                Enter your ZAP API key to include ZAP Spider and Active Scan in this assessment, or skip ZAP.
              </p>

            </div>

            <input
              type="password"
              value={zapApiKey}
              onChange={(e) =>
                setZapApiKey(
                  e.target.value
                )
              }
              placeholder="Enter ZAP API key"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-500"
            />

            <div className="mt-6 flex justify-end gap-3">

              <button
                onClick={handleSkipZap}
                className="rounded-lg border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800"
              >
                Skip
              </button>

              <button
                onClick={handleUseZap}
                className="rounded-lg bg-cyan-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-500"
              >
                Use ZAP
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}


/* =============================================================
   PROCESSING SCREEN
============================================================= */

function ProcessingScreen({
  title,
  message,
  ai = false,
}) {
  return (
    <div className="flex min-h-[650px] items-center justify-center">

      <div className="w-full max-w-3xl text-center">

        <div className="relative mx-auto mb-10 h-48 w-48">

          <div className="absolute inset-0 animate-ping rounded-full border border-cyan-500/20" />

          <div className="absolute inset-5 rounded-full border border-cyan-500/30" />

          <div className="absolute inset-10 rounded-full border border-cyan-400/40" />

          <div className="absolute inset-[58px] flex items-center justify-center rounded-full bg-cyan-500/10">

            <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-800 border-t-cyan-400" />

          </div>

        </div>

        <div className="text-xs font-semibold tracking-[0.4em] text-cyan-400">
          {title}
        </div>

        <h2 className="mt-4 text-2xl font-bold text-white">
          {message}
        </h2>

        <p className="mt-3 text-sm text-slate-500">
          Please wait while the assessment is being processed.
        </p>

        <div className="mt-8 flex justify-center gap-2">

          <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />

          <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400 [animation-delay:200ms]" />

          <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400 [animation-delay:400ms]" />

        </div>

      </div>

    </div>
  );
}

export default VulnScan;