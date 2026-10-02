import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

/* =========================================================
   SCANNING ANIMATION
========================================================= */

function ScanAnimation({ target, progress }) {
  const scanners = [
    "WhatWeb",
    "Nmap",
    "DNSenum",
    "DIRB",
    "WAFW00F",
    "Nuclei",
    "ZAP",
    "Nikto",
  ];

  const completedCount = Math.floor(
    (progress / 100) * scanners.length
  );

  return (
    <div className="mt-8 overflow-hidden rounded-2xl border border-emerald-500/20 bg-slate-950">
      <div className="relative px-6 py-14 text-center">

        {/* Background glow */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/5 blur-3xl" />

        <div className="relative z-10">

          <div className="flex items-center justify-center gap-3">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />

            <h2 className="text-xl font-bold tracking-[0.25em] text-emerald-400">
              SCANNING
            </h2>

            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          </div>

          <p className="mt-3 text-sm text-slate-500">
            Running vulnerability assessment
          </p>

          <p className="mt-1 font-mono text-sm text-slate-300">
            {target}
          </p>

          {/* Hacker */}
          <div className="relative mx-auto my-10 flex h-64 w-64 items-center justify-center">

            {/* Outer rotating ring */}
            <div
              className="absolute inset-0 animate-spin rounded-full border border-emerald-500/20 border-t-emerald-400"
              style={{ animationDuration: "3s" }}
            />

            {/* Second rotating ring */}
            <div
              className="absolute inset-4 rounded-full border border-cyan-500/10 border-b-cyan-400"
              style={{
                animation: "spin 2s linear infinite reverse",
              }}
            />

            {/* Pulse */}
            <div className="absolute inset-10 animate-pulse rounded-full bg-emerald-500/5" />

            {/* Hacker icon */}
            <div className="relative flex h-44 w-44 items-center justify-center rounded-full border border-emerald-500/30 bg-slate-900 shadow-[0_0_70px_rgba(16,185,129,0.15)]">

              <div className="text-center">
                <div className="text-7xl">
                  🧑‍💻
                </div>

                <p className="mt-2 font-mono text-[10px] tracking-[0.2em] text-emerald-400">
                  SECURITY SCAN
                </p>
              </div>

            </div>
          </div>

          {/* Progress */}
          <div className="mx-auto max-w-xl">

            <div className="mb-2 flex justify-between text-xs">
              <span className="font-mono text-slate-500">
                RUNNING SECURITY TOOLS...
              </span>

              <span className="font-mono font-semibold text-emerald-400">
                {progress}%
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-700"
                style={{
                  width: `${progress}%`,
                }}
              />
            </div>

          </div>

          {/* Scanner status */}
          <div className="mx-auto mt-8 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">

            {scanners.map((scanner, index) => {

              const completed = index < completedCount;

              const running =
                index === completedCount &&
                progress < 100;

              return (
                <div
                  key={scanner}
                  className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-3"
                >
                  <div className="flex items-center justify-center gap-2">

                    {completed ? (
                      <span className="text-emerald-400">
                        ✓
                      </span>
                    ) : running ? (
                      <span className="h-3 w-3 animate-spin rounded-full border border-slate-600 border-t-emerald-400" />
                    ) : (
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                    )}

                    <span className="text-xs text-slate-300">
                      {scanner}
                    </span>

                  </div>

                  <p className="mt-1 text-[10px] text-slate-600">
                    {completed
                      ? "Completed"
                      : running
                      ? "Running..."
                      : "Waiting"}
                  </p>
                </div>
              );
            })}

          </div>

          <p className="mt-8 font-mono text-xs text-slate-600">
            Initializing security modules...
          </p>

        </div>
      </div>
    </div>
  );
}


/* =========================================================
   FINISHED ANIMATION
========================================================= */

function FinishedAnimation() {
  return (
    <div className="mt-8 overflow-hidden rounded-2xl border border-emerald-500/20 bg-slate-950">

      <div className="relative px-6 py-20 text-center">

        <div className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative z-10">

          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/10 shadow-[0_0_60px_rgba(16,185,129,0.25)]">

            <span className="text-5xl font-bold text-emerald-400">
              ✓
            </span>

          </div>

          <h2 className="mt-8 text-4xl font-black tracking-[0.18em] text-emerald-400">
            FINISHED
          </h2>

          <p className="mt-3 text-sm text-slate-400">
            Vulnerability assessment completed successfully
          </p>

          <div className="mx-auto mt-6 h-px max-w-md bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent" />

          <p className="mt-5 font-mono text-xs text-slate-600">
            Preparing security assessment report...
          </p>

        </div>
      </div>
    </div>
  );
}


/* =========================================================
   AI ANALYSIS LOADING
========================================================= */

function AIAnalysisLoading() {
  return (
    <div className="mt-8 rounded-2xl border border-cyan-500/20 bg-slate-950 px-6 py-16 text-center">

      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-500/10">

        <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-700 border-t-cyan-400" />

      </div>

      <h2 className="mt-6 text-lg font-semibold tracking-wider text-cyan-400">
        AI ANALYSIS
      </h2>

      <p className="mt-2 text-sm text-slate-500">
        Analyzing scanner evidence and preparing vulnerability findings...
      </p>

    </div>
  );
}


/* =========================================================
   SEVERITY
========================================================= */

function SeverityBadge({ severity }) {
  const value = severity || "Informational";

  const classes = {
    Critical:
      "bg-red-500/20 text-red-400 border-red-500/30",

    High:
      "bg-orange-500/20 text-orange-400 border-orange-500/30",

    Medium:
      "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",

    Low:
      "bg-blue-500/20 text-blue-400 border-blue-500/30",

    Informational:
      "bg-slate-800 text-slate-400 border-slate-700",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${
        classes[value] || classes.Informational
      }`}
    >
      {value}
    </span>
  );
}


/* =========================================================
   SECURITY REPORT
========================================================= */

function SecurityReport({
  analysis,
  onWordReport,
  onExcelReport,
  onTelegramDelivery,
  onViberDelivery,
}) {
  if (!analysis) {
    return null;
  }

  const target = analysis.target || {};
  const findings = analysis.findings || [];

  const ports = target.ports || [];
  const technologies = target.technologies || [];

  return (
    <div className="mt-8 space-y-6">

      {/* =================================================
          REPORT HEADER
      ================================================= */}

      <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950">

        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr_230px]">

          {/* Target Circle */}

          <div className="flex items-center justify-center border-b border-slate-700 p-8 lg:border-b-0 lg:border-r">

            <div className="flex h-52 w-52 items-center justify-center rounded-full border border-slate-500 text-center">

              <div className="px-5">

                <p className="text-xs uppercase tracking-[0.2em] text-slate-600">
                  Target
                </p>

                <p className="mt-4 break-all text-lg font-semibold text-white">
                  {target.name || "Unknown"}
                </p>

              </div>

            </div>

          </div>


          {/* Target Information */}

          <div className="flex items-center p-8">

            <div className="w-full">

              <div className="grid grid-cols-1 gap-3 text-sm">

                <div>
                  <span className="font-semibold text-white">
                    IP:
                  </span>

                  <span className="ml-2 text-slate-400">
                    {target.ip || "N/A"}
                  </span>
                </div>


                <div>
                  <span className="font-semibold text-white">
                    Port:
                  </span>

                  <span className="ml-2 text-slate-400">
                    {ports.length > 0
                      ? ports
                          .map(
                            (port) =>
                              `${port.port}: ${
                                port.service || "service"
                              }`
                          )
                          .join(", ")
                      : "N/A"}
                  </span>
                </div>


                <div>
                  <span className="font-semibold text-white">
                    Server:
                  </span>

                  <span className="ml-2 text-slate-400">
                    {target.server || "N/A"}
                  </span>
                </div>


                <div>
                  <span className="font-semibold text-white">
                    Technology:
                  </span>

                  <span className="ml-2 text-slate-400">
                    {technologies.length > 0
                      ? technologies.join(", ")
                      : "N/A"}
                  </span>
                </div>


                <div>
                  <span className="font-semibold text-white">
                    Firewall:
                  </span>

                  <span className="ml-2 text-slate-400">
                    {target.firewall || "N/A"}
                  </span>
                </div>

              </div>

            </div>

          </div>


          {/* =================================================
              REPORT ACTIONS
          ================================================= */}

          <div className="flex flex-col justify-center gap-3 border-t border-slate-700 p-6 lg:border-l lg:border-t-0">

            {/* Telegram */}

            <button
              type="button"
              onClick={onTelegramDelivery}
              className="w-full rounded-lg border border-slate-600 px-4 py-3 text-sm font-medium text-white transition hover:border-slate-400 hover:bg-slate-800"
            >
              Telegram Report Delivery
            </button>


            {/* Viber */}

            <button
              type="button"
              onClick={onViberDelivery}
              className="w-full rounded-lg border border-slate-600 px-4 py-3 text-sm font-medium text-white transition hover:border-slate-400 hover:bg-slate-800"
            >
              Viber Report Delivery
            </button>


            {/* Word / Excel */}

            <div className="mt-2 grid grid-cols-2 gap-3">

              <button
                type="button"
                onClick={onWordReport}
                className="rounded-lg border border-slate-600 px-4 py-3 text-sm font-semibold text-white transition hover:border-slate-400 hover:bg-slate-800"
              >
                Word
              </button>


              <button
                type="button"
                onClick={onExcelReport}
                className="rounded-lg border border-slate-600 px-4 py-3 text-sm font-semibold text-white transition hover:border-slate-400 hover:bg-slate-800"
              >
                Excel
              </button>

            </div>

          </div>

        </div>
      </div>


      {/* =================================================
          FINDINGS TABLE
      ================================================= */}

      <div className="overflow-x-auto rounded-xl border border-slate-700 bg-slate-950">

        <table className="w-full min-w-[1200px] border-collapse text-sm">

          <thead>

            <tr className="border-b border-slate-700 bg-slate-900">

              <th className="border-r border-slate-700 px-4 py-4 text-left">
                No
              </th>

              <th className="border-r border-slate-700 px-4 py-4 text-left">
                Title
              </th>

              <th className="border-r border-slate-700 px-4 py-4 text-left">
                Severity
              </th>

              <th className="border-r border-slate-700 px-4 py-4 text-left">
                Description
              </th>

              <th className="border-r border-slate-700 px-4 py-4 text-left">
                CVE
              </th>

              <th className="border-r border-slate-700 px-4 py-4 text-left">
                Impact
              </th>

              <th className="px-4 py-4 text-left">
                Recommendation
              </th>

            </tr>

          </thead>


          <tbody>

            {findings.length === 0 ? (

              <tr>

                <td
                  colSpan="7"
                  className="px-6 py-12 text-center text-sm text-slate-500"
                >
                  No vulnerability findings were identified.
                </td>

              </tr>

            ) : (

              findings.map((finding, index) => (

                <tr
                  key={`${finding.no || index}-${finding.title}`}
                  className="border-b border-slate-800 align-top transition hover:bg-slate-900/40"
                >

                  {/* No */}

                  <td className="border-r border-slate-800 px-4 py-5 text-slate-400">
                    {finding.no || index + 1}
                  </td>


                  {/* Title */}

                  <td className="border-r border-slate-800 px-4 py-5 font-medium text-white">
                    {finding.title || "Untitled Finding"}

                    <div className="mt-2">

                      <span className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-slate-500">
                        Status: {finding.status || "Open"}
                      </span>

                    </div>
                  </td>


                  {/* Severity */}

                  <td className="border-r border-slate-800 px-4 py-5">
                    <SeverityBadge
                      severity={finding.severity}
                    />
                  </td>


                  {/* Description */}

                  <td className="border-r border-slate-800 px-4 py-5 leading-6 text-slate-400">
                    {finding.description || "N/A"}
                  </td>


                  {/* CVE */}

                  <td className="border-r border-slate-800 px-4 py-5 font-mono text-xs text-slate-400">
                    {finding.cve || "N/A"}
                  </td>


                  {/* Impact */}

                  <td className="border-r border-slate-800 px-4 py-5 leading-6 text-slate-400">
                    {finding.impact || "N/A"}
                  </td>


                  {/* Recommendation */}

                  <td className="px-4 py-5 leading-6 text-slate-400">
                    {finding.recommendation || "N/A"}
                  </td>

                </tr>

              ))

            )}

          </tbody>

        </table>

      </div>

    </div>
  );
}


/* =========================================================
   MAIN PAGE
========================================================= */

function VulnScan() {

  const [targets, setTargets] = useState([]);

  const [selectedTarget, setSelectedTarget] =
    useState("");

  const [loadingTargets, setLoadingTargets] =
    useState(true);

  const [scanning, setScanning] =
    useState(false);

  const [scanProgress, setScanProgress] =
    useState(0);

  const [showFinished, setShowFinished] =
    useState(false);

  const [analyzing, setAnalyzing] =
    useState(false);

  const [analysis, setAnalysis] =
    useState(null);

  const [scanId, setScanId] =
    useState(null);

  const [error, setError] =
    useState("");

  const [showZapModal, setShowZapModal] =
    useState(false);

  const [zapApiKey, setZapApiKey] =
    useState("");

  const [savingZapKey, setSavingZapKey] =
    useState(false);


  /* =====================================================
     LOAD TARGETS
  ===================================================== */

  const loadTargets = async () => {

    setLoadingTargets(true);
    setError("");

    try {

      const response =
        await api.get("/targets/");

      const activeTargets =
        response.data.filter(
          (target) =>
            target.status === "active"
        );

      setTargets(activeTargets);

    } catch (err) {

      setError(
        err.response?.data?.detail ||
        "Unable to load registered targets."
      );

    } finally {

      setLoadingTargets(false);

    }
  };


  useEffect(() => {

    loadTargets();

  }, []);


  /* =====================================================
     AI ANALYSIS
  ===================================================== */

  const analyzeScan = async (id) => {

    setAnalyzing(true);
    setError("");

    try {

      const response =
        await api.post(
          `/ai/analyze/${id}/`
        );

      setAnalysis(
        response.data.analysis || null
      );

    } catch (err) {

      setError(
        err.response?.data?.detail ||
        "AI analysis failed."
      );

    } finally {

      setAnalyzing(false);

    }
  };


  /* =====================================================
     EXECUTE SCAN
  ===================================================== */

  const executeScan = async () => {

    if (!selectedTarget) {

      setError(
        "Please select a target."
      );

      return;
    }

    setScanning(true);
    setShowFinished(false);
    setAnalyzing(false);

    setScanProgress(5);
    setAnalysis(null);
    setScanId(null);
    setError("");


    /* -----------------------------------------------
       VISUAL PROGRESS
    ------------------------------------------------ */

    const progressTimer =
      setInterval(() => {

        setScanProgress((current) => {

          if (current >= 90) {
            return current;
          }

          const increment =
            Math.floor(
              Math.random() * 7
            ) + 2;

          return Math.min(
            current + increment,
            90
          );

        });

      }, 900);


    try {

      const response =
        await api.post(
          "/scans/",
          {
            target:
              Number(selectedTarget),
          }
        );


      clearInterval(
        progressTimer
      );


      const scan =
        response.data;


      setScanId(scan.id);

      setScanProgress(100);

      /*
       * Show FINISHED first.
       */
      setShowFinished(true);


      /*
       * Wait before moving to AI analysis.
       */
      setTimeout(
        async () => {

          setScanning(false);
          setShowFinished(false);

          /*
           * AI analysis starts here.
           */
          await analyzeScan(
            scan.id
          );

        },
        1800
      );


    } catch (err) {

      clearInterval(
        progressTimer
      );

      setScanning(false);
      setShowFinished(false);
      setAnalyzing(false);
      setScanProgress(0);

      setError(
        err.response?.data?.detail ||
        "Vulnerability assessment failed."
      );

    }

  };


  /* =====================================================
     START SCAN
  ===================================================== */

  const startScan = async () => {

    if (!selectedTarget) {

      setError(
        "Please select a target."
      );

      return;
    }

    setError("");

    try {

      const response =
        await api.get(
          "/scanner/config/"
        );

      const config =
        response.data;


      if (
        !config.has_zap_api_key
      ) {

        setShowZapModal(true);

        return;
      }


      await executeScan();

    } catch (err) {

      setError(
        err.response?.data?.detail ||
        "Unable to check scanner configuration."
      );

    }

  };


  /* =====================================================
     SAVE ZAP KEY
  ===================================================== */

  const saveZapKeyAndRun =
    async () => {

      const key =
        zapApiKey.trim();

      if (!key) {
        return;
      }

      setSavingZapKey(true);
      setError("");

      try {

        await api.patch(
          "/scanner/config/",
          {
            zap_api_key: key,
          }
        );

        setShowZapModal(false);
        setZapApiKey("");

        await executeScan();

      } catch (err) {

        setError(
          err.response?.data?.detail ||
          "Unable to save ZAP API key."
        );

      } finally {

        setSavingZapKey(false);

      }

    };


  /* =====================================================
     SKIP ZAP
  ===================================================== */

  const skipZap = async () => {

    setShowZapModal(false);
    setZapApiKey("");

    await executeScan();

  };


  /* =====================================================
     REPORT ACTIONS
  ===================================================== */

  const handleWordReport = () => {

    if (!scanId) {
      return;
    }

    window.open(
      `${api.defaults.baseURL}/reports/${scanId}/word/`,
      "_blank"
    );

  };


  const handleExcelReport = () => {

    if (!scanId) {
      return;
    }

    window.open(
      `${api.defaults.baseURL}/reports/${scanId}/excel/`,
      "_blank"
    );

  };


  const handleTelegramDelivery = () => {

    if (!scanId) {
      return;
    }

    /*
     * Telegram integration endpoint will be connected here.
     */
    console.log(
      "Telegram report delivery:",
      scanId
    );

  };


  const handleViberDelivery = () => {

    if (!scanId) {
      return;
    }

    /*
     * Viber integration endpoint will be connected here.
     */
    console.log(
      "Viber report delivery:",
      scanId
    );

  };


  /* =====================================================
     LOGOUT
  ===================================================== */

  const logout = () => {

    localStorage.removeItem(
      "access_token"
    );

    localStorage.removeItem(
      "refresh_token"
    );

    window.location.href =
      "/login";

  };


  const selectedTargetData =
    targets.find(
      (target) =>
        String(target.id) ===
        String(selectedTarget)
    );


  /* =====================================================
     RENDER
  ===================================================== */

  return (

    <div className="flex min-h-screen w-full bg-slate-950 text-white">


      {/* =================================================
          SIDEBAR
      ================================================= */}

      <aside className="fixed left-0 top-0 flex h-screen w-64 flex-col border-r border-slate-800 bg-slate-950">

        <div className="border-b border-slate-800 px-6 py-5">

          <h1 className="text-xl font-bold">
            W-Vuln
          </h1>

          <p className="mt-1 text-xs text-slate-500">
            Security Assessment Platform
          </p>

        </div>


        <nav className="flex-1 overflow-y-auto px-4 py-5">

          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            Main Menu
          </p>

          <div className="space-y-1">

            <Link
              to="/dashboard"
              className="block rounded-lg px-3 py-2.5 text-sm text-slate-400 transition hover:bg-slate-900 hover:text-white"
            >
              Dashboard
            </Link>

            <Link
              to="/targets"
              className="block rounded-lg px-3 py-2.5 text-sm text-slate-400 transition hover:bg-slate-900 hover:text-white"
            >
              Targets
            </Link>

            <Link
              to="/scans"
              className="block rounded-lg bg-slate-900 px-3 py-2.5 text-sm font-medium text-white"
            >
              Scans
            </Link>

            <Link
              to="/vulnerabilities"
              className="block rounded-lg px-3 py-2.5 text-sm text-slate-400 transition hover:bg-slate-900 hover:text-white"
            >
              Vulnerabilities
            </Link>

            <Link
              to="/reports"
              className="block rounded-lg px-3 py-2.5 text-sm text-slate-400 transition hover:bg-slate-900 hover:text-white"
            >
              Reports
            </Link>

          </div>


          <p className="mb-3 mt-8 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            Integrations
          </p>

          <div className="space-y-1">

            <Link
              to="/telegram"
              className="block rounded-lg px-3 py-2.5 text-sm text-slate-400 transition hover:bg-slate-900 hover:text-white"
            >
              Telegram
            </Link>

            <Link
              to="/viber"
              className="block rounded-lg px-3 py-2.5 text-sm text-slate-400 transition hover:bg-slate-900 hover:text-white"
            >
              Viber
            </Link>

            <Link
              to="/ai-integration"
              className="block rounded-lg px-3 py-2.5 text-sm text-slate-400 transition hover:bg-slate-900 hover:text-white"
            >
              AI Integration
            </Link>

          </div>


          <p className="mb-3 mt-8 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            System
          </p>

          <Link
            to="/settings"
            className="block rounded-lg px-3 py-2.5 text-sm text-slate-400 transition hover:bg-slate-900 hover:text-white"
          >
            Settings
          </Link>

        </nav>


        <div className="border-t border-slate-800 p-4">

          <button
            type="button"
            onClick={logout}
            className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-400 transition hover:bg-slate-900 hover:text-white"
          >
            Logout
          </button>

        </div>

      </aside>


      {/* =================================================
          MAIN
      ================================================= */}

      <main className="ml-64 min-h-screen flex-1">

        <div className="border-b border-slate-800 bg-slate-950 px-8 py-6">

          <div className="mx-auto max-w-[1600px]">

            <h2 className="text-2xl font-semibold">
              Vulnerability Assessment
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Run security assessment against a registered target.
            </p>

          </div>

        </div>


        <div className="mx-auto max-w-[1600px] px-8 py-8">


          {/* =================================================
              TARGET SELECT
          ================================================= */}

          {!scanning &&
            !showFinished &&
            !analyzing &&
            !analysis && (

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_auto] lg:items-end">

                  <div>

                    <label
                      htmlFor="target"
                      className="mb-2 block text-sm font-medium text-slate-300"
                    >
                      Target
                    </label>

                    <select
                      id="target"
                      value={selectedTarget}
                      onChange={(e) => {

                        setSelectedTarget(
                          e.target.value
                        );

                        setAnalysis(null);
                        setError("");

                      }}
                      disabled={
                        loadingTargets ||
                        scanning
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-slate-500 disabled:cursor-not-allowed disabled:opacity-50"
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
                            {target.name}
                          </option>

                        )
                      )}

                    </select>

                    {!loadingTargets &&
                      targets.length === 0 && (

                        <p className="mt-2 text-xs text-slate-500">
                          No active registered targets found.
                        </p>

                      )}

                  </div>


                  <button
                    type="button"
                    onClick={startScan}
                    disabled={
                      !selectedTarget ||
                      scanning ||
                      loadingTargets
                    }
                    className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Start Scan
                  </button>

                </div>

              </div>

            )}


          {/* =================================================
              ERROR
          ================================================= */}

          {error && (

            <div className="mt-6 rounded-xl border border-red-900/50 bg-red-950/20 p-5">

              <p className="text-sm text-red-400">
                {error}
              </p>

            </div>

          )}


          {/* =================================================
              SCANNING
          ================================================= */}

          {scanning && (

            <ScanAnimation
              target={
                selectedTargetData?.name ||
                "Selected Target"
              }
              progress={scanProgress}
            />

          )}


          {/* =================================================
              FINISHED
          ================================================= */}

          {showFinished && (

            <FinishedAnimation />

          )}


          {/* =================================================
              AI ANALYSIS
          ================================================= */}

          {analyzing && !showFinished && (

            <AIAnalysisLoading />

          )}


          {/* =================================================
              FINAL REPORT

              NO RAW TOOL RESULTS HERE
          ================================================= */}

          {!scanning &&
            !showFinished &&
            !analyzing &&
            analysis && (

              <SecurityReport
                analysis={analysis}
                onWordReport={
                  handleWordReport
                }
                onExcelReport={
                  handleExcelReport
                }
                onTelegramDelivery={
                  handleTelegramDelivery
                }
                onViberDelivery={
                  handleViberDelivery
                }
              />

            )}


          {/* =================================================
              INITIAL STATE
          ================================================= */}

          {!scanning &&
            !showFinished &&
            !analyzing &&
            !analysis &&
            !error && (

              <div className="mt-8 rounded-xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">

                <h3 className="text-lg font-medium text-slate-300">
                  Ready for Assessment
                </h3>

                <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
                  Select a registered target and start the vulnerability assessment.
                </p>

              </div>

            )}

        </div>

      </main>


      {/* =====================================================
          ZAP API MODAL
      ===================================================== */}

      {showZapModal && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">

          <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 shadow-2xl">

            <div className="border-b border-slate-800 px-6 py-5">

              <h2 className="text-lg font-semibold text-white">
                OWASP ZAP API Key
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                ZAP scanning requires an API key. Enter the API key to enable ZAP scanning, or skip ZAP and continue the assessment.
              </p>

            </div>


            <div className="p-6">

              <label
                htmlFor="zap-api-key"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                API Key
              </label>

              <input
                id="zap-api-key"
                type="password"
                value={zapApiKey}
                onChange={(e) =>
                  setZapApiKey(
                    e.target.value
                  )
                }
                placeholder="Enter ZAP API key"
                autoComplete="off"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-slate-500"
              />

              <p className="mt-2 text-xs text-slate-600">
                The API key is stored as the scanner configuration for your account.
              </p>


              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  onClick={skipZap}
                  disabled={
                    savingZapKey ||
                    scanning
                  }
                  className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Skip ZAP
                </button>


                <button
                  type="button"
                  onClick={
                    saveZapKeyAndRun
                  }
                  disabled={
                    !zapApiKey.trim() ||
                    savingZapKey ||
                    scanning
                  }
                  className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {savingZapKey
                    ? "Saving..."
                    : "Save & Run ZAP"}
                </button>

              </div>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}

export default VulnScan;