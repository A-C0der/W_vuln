import { useEffect, useState } from "react";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import SecurityReport from "../components/SecurityReport";

function VulnScan() {
  const [targets, setTargets] = useState([]);
  const [selectedTarget, setSelectedTarget] = useState("");

  const [aiProvider, setAiProvider] = useState("openai");

  const [loadingTargets, setLoadingTargets] = useState(true);

  const [scanning, setScanning] = useState(false);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);

  const [scanStep, setScanStep] = useState("");
  const [error, setError] = useState("");

  const [report, setReport] = useState(null);

  // Prevent duplicate assessments
  const [startingAssessment, setStartingAssessment] =
    useState(false);

  useEffect(() => {
    loadTargets();
  }, []);

  // =========================================================
  // LOAD REGISTERED TARGETS
  // =========================================================

  const loadTargets = async () => {
    try {
      setLoadingTargets(true);
      setError("");

      const response = await api.get("/targets/");

      const data = response.data;

      // Support both array and paginated API responses
      const targetList = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : [];

      setTargets(targetList);
    } catch (err) {
      console.error("Failed to load targets:", err);

      setError(
        err.response?.data?.detail ||
          "Failed to load targets."
      );
    } finally {
      setLoadingTargets(false);
    }
  };

  // =========================================================
  // START ASSESSMENT
  // No ZAP configuration check or modal
  // =========================================================

  const startAssessment = async () => {
    if (startingAssessment) return;

    if (!selectedTarget) {
      setError("Please select a target.");
      return;
    }

    setStartingAssessment(true);
    setError("");
    setReport(null);

    try {
      // -----------------------------------------------------
      // STEP 1: SCANNING
      // -----------------------------------------------------

      setScanning(true);
      setAiAnalyzing(false);

      setScanStep("Initializing vulnerability scanners...");

      const scanResponse = await api.post("/scans/", {
        target: Number(selectedTarget),
      });

      const scan = scanResponse.data;

      if (!scan?.id) {
        throw new Error("Scan ID was not returned by the server.");
      }

      // The backend scanner request is synchronous.
      // When this request returns, scanning has finished.

      setScanStep("Vulnerability assessment completed.");
      setScanning(false);

      // -----------------------------------------------------
      // STEP 2: AI ANALYSIS
      // -----------------------------------------------------

      setAiAnalyzing(true);

      const providerName =
        aiProvider === "gemini" ? "Gemini" : "OpenAI";

      setScanStep(`Analyzing scan results with ${providerName}...`);

      await api.post(`/ai/analyze/${scan.id}/`, {
        provider: aiProvider,
      });

      // -----------------------------------------------------
      // STEP 3: LOAD FINAL REPORT
      // -----------------------------------------------------

      setScanStep("Loading the final security report...");

      const finalResponse = await api.get(
        `/scans/${scan.id}/`
      );

      setReport(finalResponse.data);
    } catch (err) {
      console.error("Assessment failed:", err);

      setError(
        err.response?.data?.detail ||
          err.response?.data?.error ||
          err.message ||
          "Assessment failed. Please try again."
      );
    } finally {
      setScanning(false);
      setAiAnalyzing(false);
      setStartingAssessment(false);
    }
  };

  // =========================================================
  // BACK FROM REPORT
  // =========================================================

  const handleBack = () => {
    setReport(null);
    setError("");
    setScanStep("");
    setSelectedTarget("");
  };

  // =========================================================
  // REPORT SCREEN
  // =========================================================

  if (report) {
    return (
      <div className="min-h-screen bg-[#020617]">
        <Sidebar />

        <main className="ml-64">
          <SecurityReport
            report={report}
            onBack={handleBack}
          />
        </main>
      </div>
    );
  }

  // =========================================================
  // MAIN SCREEN
  // =========================================================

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
              Run an authorized vulnerability assessment
              against a registered target.
            </p>
          </div>

          {/* ERROR */}

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
            >
              {error}
            </div>
          )}

          {/* SCANNING */}

          {scanning && (
            <ProcessingScreen
              title="SCANNING"
              message={scanStep}
            />
          )}

          {/* AI ANALYSIS */}

          {aiAnalyzing && (
            <ProcessingScreen
              title="AI ANALYSIS"
              message={scanStep}
              ai
            />
          )}

          {/* ASSESSMENT CONFIGURATION */}

          {!scanning &&
            !aiAnalyzing &&
            !report && (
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

                  {/* TARGET */}

                  <div>
                    <label
                      htmlFor="scan-target"
                      className="mb-2 block text-sm font-medium text-slate-300"
                    >
                      Target
                    </label>

                    <select
                      id="scan-target"
                      value={selectedTarget}
                      onChange={(e) =>
                        setSelectedTarget(e.target.value)
                      }
                      disabled={
                        loadingTargets || startingAssessment
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-500 disabled:opacity-50"
                    >
                      <option value="">
                        {loadingTargets
                          ? "Loading targets..."
                          : targets.length > 0
                            ? "Select registered target"
                            : "No registered targets found"}
                      </option>

                      {targets.map((target) => (
                        <option
                          key={target.id}
                          value={target.id}
                        >
                          {target.name} ({target.target_type})
                        </option>
                      ))}
                    </select>

                    {!loadingTargets &&
                      targets.length === 0 && (
                        <p className="mt-2 text-xs text-amber-400">
                          Register a target before starting
                          an assessment.
                        </p>
                      )}
                  </div>

                  {/* AI PROVIDER */}

                  <div>
                    <label
                      htmlFor="ai-provider"
                      className="mb-2 block text-sm font-medium text-slate-300"
                    >
                      AI Provider
                    </label>

                    <select
                      id="ai-provider"
                      value={aiProvider}
                      onChange={(e) =>
                        setAiProvider(e.target.value)
                      }
                      disabled={startingAssessment}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-500 disabled:opacity-50"
                    >
                      <option value="openai">OpenAI</option>
                      <option value="gemini">Gemini</option>
                    </select>
                  </div>
                </div>

                {/* START BUTTON */}

                <div className="mt-8 flex justify-end">
                  <button
                    type="button"
                    onClick={startAssessment}
                    disabled={
                      !selectedTarget ||
                      loadingTargets ||
                      startingAssessment
                    }
                    className="rounded-lg bg-cyan-600 px-7 py-3 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {startingAssessment
                      ? "Assessment in progress..."
                      : "Start Assessment"}
                  </button>
                </div>
              </div>
            )}
        </div>
      </main>
    </div>
  );
}

// =============================================================
// PROCESSING SCREEN
// =============================================================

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
            <div
              className={`h-12 w-12 animate-spin rounded-full border-4 border-slate-800 ${
                ai
                  ? "border-t-purple-400"
                  : "border-t-cyan-400"
              }`}
            />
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
