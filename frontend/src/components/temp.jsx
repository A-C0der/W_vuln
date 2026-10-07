import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";


function Sidebar({ active }) {
  const navigate = useNavigate();

  const menu = [
    { name: "Dashboard", path: "/dashboard" },
    { name: "Targets", path: "/targets" },
    { name: "Scans", path: "/scans" },
    { name: "History", path: "/history" },
    { name: "Reports", path: "/reports" },
  ];

  const integrations = [
    { name: "Telegram", path: "/telegram" },
    { name: "Viber", path: "/viber" },
    { name: "AI Integration", path: "/ai-integration" },
  ];

  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-64 flex-col border-r border-slate-800 bg-slate-950 text-white">

      <div className="border-b border-slate-800 px-6 py-6">
        <h1 className="text-xl font-bold tracking-wide text-cyan-400">
          W-Vuln
        </h1>

        <p className="mt-1 text-xs text-slate-500">
          Security Assessment Platform
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">

        <p className="px-3 text-[10px] font-semibold tracking-widest text-slate-600">
          MAIN MENU
        </p>

        <div className="mt-3 space-y-1">
          {menu.map((item) => (
            <button
              key={item.name}
              onClick={() => navigate(item.path)}
              className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition ${
                active === item.name
                  ? "bg-cyan-500/10 text-cyan-400"
                  : "text-slate-400 hover:bg-slate-900 hover:text-white"
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>

        <p className="mt-8 px-3 text-[10px] font-semibold tracking-widest text-slate-600">
          INTEGRATIONS
        </p>

        <div className="mt-3 space-y-1">
          {integrations.map((item) => (
            <button
              key={item.name}
              onClick={() => navigate(item.path)}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-400 transition hover:bg-slate-900 hover:text-white"
            >
              {item.name}
            </button>
          ))}
        </div>

        <p className="mt-8 px-3 text-[10px] font-semibold tracking-widest text-slate-600">
          SYSTEM
        </p>

        <button
          onClick={() => navigate("/settings")}
          className="mt-3 w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-400 hover:bg-slate-900 hover:text-white"
        >
          Settings
        </button>

      </div>

      <div className="border-t border-slate-800 p-3">
        <button
          onClick={() => {
            localStorage.removeItem("access_token");
            localStorage.removeItem("refresh_token");
            navigate("/login");
          }}
          className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-red-400 hover:bg-red-500/10"
        >
          Logout
        </button>
      </div>
    </aside>
  );
}


function InfoItem({ label, value }) {
  const display =
    value === null ||
    value === undefined ||
    String(value).trim() === ""
      ? "-"
      : value;

  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-slate-500">
        {label}
      </p>

      <p className="mt-1 break-all text-sm text-slate-200">
        {display}
      </p>
    </div>
  );
}


function SeverityBadge({ severity }) {
  const value = String(severity || "Unknown").toLowerCase();

  let style =
    "border-slate-700 bg-slate-800 text-slate-300";

  if (value === "critical") {
    style =
      "border-red-500/30 bg-red-500/10 text-red-400";
  } else if (value === "high") {
    style =
      "border-orange-500/30 bg-orange-500/10 text-orange-400";
  } else if (value === "medium") {
    style =
      "border-yellow-500/30 bg-yellow-500/10 text-yellow-400";
  } else if (value === "low") {
    style =
      "border-blue-500/30 bg-blue-500/10 text-blue-400";
  } else if (value === "informational") {
    style =
      "border-cyan-500/30 bg-cyan-500/10 text-cyan-400";
  }

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${style}`}
    >
      {severity || "-"}
    </span>
  );
}


function SecurityReport({
  report,
  onBack,
}) {
  const [downloading, setDownloading] = useState("");

  const findings = Array.isArray(report?.ai_analysis?.findings)
    ? report.ai_analysis.findings
    : [];

  const analysis = report?.ai_analysis || {};

  const displayValue = (value) => {
    if (
      value === null ||
      value === undefined ||
      String(value).trim() === ""
    ) {
      return "-";
    }

    return value;
  };


  const downloadReport = async (type) => {
    try {
      setDownloading(type);

      const response = await api.get(
        `/reports/${report.id}/${type}/`,
        {
          responseType: "blob",
        }
      );

      const blob = new Blob(
        [response.data],
        {
          type:
            type === "word"
              ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }
      );

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;

      link.download =
        type === "word"
          ? `${report.target_name || "security-report"}.docx`
          : `${report.target_name || "security-report"}.xlsx`;

      document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(url);

    } catch (error) {
      console.error(error);

      alert(
        error?.response?.data?.detail ||
        `Failed to download ${type} report.`
      );

    } finally {
      setDownloading("");
    }
  };


  const deliverReport = async (provider) => {
    try {

      const response = await api.post(
        `/reports/${report.id}/${provider}/`
      );

      alert(
        response.data?.detail ||
        `${provider} report delivery completed.`
      );

    } catch (error) {

      console.error(error);

      alert(
        error?.response?.data?.detail ||
        `${provider} report delivery failed.`
      );
    }
  };


  return (
    <div className="min-h-screen bg-[#020617] text-white">

      <Sidebar active="Scans" />

      <main className="ml-64 min-h-screen p-8">

        {/* Header */}

        <div className="mb-6 flex items-center justify-between">

          <div>
            <button
              onClick={onBack}
              className="mb-3 text-sm text-slate-500 hover:text-cyan-400"
            >
              ← Back to Scan
            </button>

            <h1 className="text-2xl font-bold">
              Security Assessment Report
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Vulnerability assessment result and AI analysis
            </p>
          </div>

          <div className="flex gap-2">

            <button
              onClick={() => downloadReport("word")}
              disabled={downloading === "word"}
              className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 transition hover:border-cyan-500 hover:text-cyan-400 disabled:opacity-50"
            >
              {downloading === "word"
                ? "Downloading..."
                : "Word"}
            </button>

            <button
              onClick={() => downloadReport("excel")}
              disabled={downloading === "excel"}
              className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 transition hover:border-cyan-500 hover:text-cyan-400 disabled:opacity-50"
            >
              {downloading === "excel"
                ? "Downloading..."
                : "Excel"}
            </button>

          </div>

        </div>


        {/* Target / AI / Delivery */}

        <section className="rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl">

          <div className="grid gap-6 xl:grid-cols-[180px_1fr_250px]">

            {/* Target badge */}

            <div className="flex items-center justify-center">

              <div className="flex h-36 w-36 flex-col items-center justify-center rounded-full border border-cyan-500/30 bg-cyan-500/5 text-center shadow-[0_0_50px_rgba(6,182,212,0.08)]">

                <span className="text-[10px] uppercase tracking-widest text-slate-500">
                  Target
                </span>

                <span className="mt-2 max-w-[110px] break-all text-sm font-semibold text-cyan-400">
                  {displayValue(report.target_name)}
                </span>

              </div>

            </div>


            {/* Target details */}

            <div>

              <div className="mb-5 flex items-center justify-between">

                <div>
                  <h2 className="text-lg font-semibold text-white">
                    Target Information
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Information identified during the assessment
                  </p>
                </div>

                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                  {displayValue(report.status)}
                </span>

              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-3">

                <InfoItem
                  label="IP"
                  value={analysis.ip}
                />

                <InfoItem
                  label="Port"
                  value={analysis.port}
                />

                <InfoItem
                  label="Server"
                  value={analysis.server}
                />

                <InfoItem
                  label="Language"
                  value={analysis.language}
                />

                <InfoItem
                  label="Firewall / WAF"
                  value={analysis.firewall}
                />

                <InfoItem
                  label="AI Provider"
                  value={report.ai_provider}
                />

              </div>

            </div>


            {/* Delivery */}

            <div className="flex flex-col justify-center gap-3">

              <p className="mb-1 text-xs uppercase tracking-widest text-slate-500">
                Report Delivery
              </p>

              <button
                onClick={() => deliverReport("telegram")}
                className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-left text-sm text-slate-200 transition hover:border-cyan-500 hover:bg-cyan-500/5"
              >
                <span className="block font-medium">
                  Telegram Report Delivery
                </span>

                <span className="mt-1 block text-xs text-slate-500">
                  Send assessment report
                </span>
              </button>

              <button
                onClick={() => deliverReport("viber")}
                className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-left text-sm text-slate-200 transition hover:border-purple-500 hover:bg-purple-500/5"
              >
                <span className="block font-medium">
                  Viber Report Delivery
                </span>

                <span className="mt-1 block text-xs text-slate-500">
                  Send assessment report
                </span>
              </button>

            </div>

          </div>

        </section>


        {/* Summary */}

        <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_220px]">

          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6">

            <p className="text-xs uppercase tracking-widest text-slate-500">
              AI Security Summary
            </p>

            <p className="mt-4 text-sm leading-7 text-slate-300">
              {displayValue(analysis.summary)}
            </p>

          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6">

            <p className="text-xs uppercase tracking-widest text-slate-500">
              Overall Risk
            </p>

            <p className="mt-4 text-2xl font-bold text-cyan-400">
              {displayValue(analysis.risk_level)}
            </p>

          </div>

        </section>


        {/* Findings */}

        <section className="mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">

          <div className="border-b border-slate-800 px-6 py-5">

            <div className="flex items-center justify-between">

              <div>
                <h2 className="text-lg font-semibold">
                  Security Findings
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Vulnerabilities identified from the assessment
                </p>
              </div>

              <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-400">
                {findings.length} Findings
              </span>

            </div>

          </div>


          {findings.length === 0 ? (

            <div className="px-6 py-16 text-center">

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/20 bg-emerald-500/5 text-emerald-400">
                ✓
              </div>

              <p className="mt-4 text-sm text-slate-300">
                No vulnerabilities were identified.
              </p>

              <p className="mt-1 text-xs text-slate-600">
                The AI analysis did not identify reportable findings.
              </p>

            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full min-w-[1200px] text-left">

                <thead className="bg-slate-900/60">

                  <tr className="border-b border-slate-800">

                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      No
                    </th>

                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      Title
                    </th>

                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      Severity
                    </th>

                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      Affected URL / Path
                    </th>

                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      Description
                    </th>

                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      CVE
                    </th>

                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      Impact
                    </th>

                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      Recommendation
                    </th>

                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      Status
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {findings.map((finding, index) => (

                    <tr
                      key={index}
                      className="border-b border-slate-800/70 transition hover:bg-slate-900/50"
                    >

                      <td className="px-5 py-5 align-top text-sm text-slate-500">
                        {String(index + 1).padStart(2, "0")}
                      </td>

                      <td className="max-w-[220px] px-5 py-5 align-top">

                        <p className="text-sm font-medium text-slate-200">
                          {displayValue(finding.title)}
                        </p>

                      </td>

                      <td className="px-5 py-5 align-top">
                        <SeverityBadge
                          severity={finding.severity}
                        />
                      </td>

                      <td className="max-w-[280px] px-5 py-5 align-top">

                        <div className="rounded-lg border border-cyan-500/10 bg-cyan-500/5 px-3 py-2">

                          <p className="break-all font-mono text-xs text-cyan-400">
                            {displayValue(finding.url_path)}
                          </p>

                        </div>

                      </td>

                      <td className="max-w-[300px] px-5 py-5 align-top">

                        <p className="text-sm leading-6 text-slate-400">
                          {displayValue(finding.description)}
                        </p>

                      </td>

                      <td className="px-5 py-5 align-top">

                        <span className="font-mono text-xs text-slate-400">
                          {displayValue(finding.cve)}
                        </span>

                      </td>

                      <td className="max-w-[250px] px-5 py-5 align-top">

                        <p className="text-sm leading-6 text-slate-400">
                          {displayValue(finding.impact)}
                        </p>

                      </td>

                      <td className="max-w-[280px] px-5 py-5 align-top">

                        <p className="text-sm leading-6 text-slate-400">
                          {displayValue(finding.recommendation)}
                        </p>

                      </td>

                      <td className="px-5 py-5 align-top">

                        <span className="rounded-full border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-xs text-red-400">
                          {displayValue(finding.status) || "Open"}
                        </span>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </section>

      </main>

    </div>
  );
}


function ScanningScreen({ stage }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#020617] text-white">

      <div className="text-center">

        <div className="relative mx-auto h-32 w-32">

          <div className="absolute inset-0 animate-ping rounded-full border border-cyan-500/20" />

          <div className="absolute inset-3 animate-pulse rounded-full border border-cyan-500/40" />

          <div className="absolute inset-7 flex items-center justify-center rounded-full bg-cyan-500/10">

            <span className="font-mono text-xl text-cyan-400">
              {"</>"}
            </span>

          </div>

        </div>

        <h2 className="mt-8 font-mono text-2xl font-bold tracking-[0.35em] text-cyan-400">
          {stage === "ai"
            ? "ANALYZING"
            : "SCANNING"}
        </h2>

        <p className="mt-3 text-sm text-slate-500">
          {stage === "ai"
            ? "AI is analyzing the security assessment results..."
            : "Security assessment is in progress..."}
        </p>

        <div className="mx-auto mt-6 h-1 w-64 overflow-hidden rounded-full bg-slate-800">

          <div className="h-full w-1/2 animate-[scanbar_1.5s_ease-in-out_infinite] rounded-full bg-cyan-400" />

        </div>

      </div>

      <style>
        {`
          @keyframes scanbar {
            0% {
              transform: translateX(-100%);
            }

            100% {
              transform: translateX(200%);
            }
          }
        `}
      </style>

    </div>
  );
}


function ZapModal({
  apiKey,
  setApiKey,
  onUse,
  onSkip,
  loading,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">

      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl">

        <h2 className="text-lg font-semibold text-white">
          OWASP ZAP Configuration
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          ZAP requires an API key for the vulnerability assessment.
          You can enter the key or skip the ZAP assessment.
        </p>

        <label className="mt-6 block text-xs font-medium uppercase tracking-wider text-slate-500">
          ZAP API Key
        </label>

        <input
          type="password"
          value={apiKey}
          onChange={(event) => setApiKey(event.target.value)}
          placeholder="Enter ZAP API key"
          className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
        />

        <div className="mt-6 flex justify-end gap-3">

          <button
            onClick={onSkip}
            disabled={loading}
            className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-400 hover:bg-slate-900"
          >
            Skip ZAP
          </button>

          <button
            onClick={onUse}
            disabled={loading || !apiKey.trim()}
            className="rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-medium text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
          >
            {loading ? "Saving..." : "Use ZAP"}
          </button>

        </div>

      </div>

    </div>
  );
}


export default function VulnScan() {

  const navigate = useNavigate();

  const [targets, setTargets] = useState([]);

  const [selectedTarget, setSelectedTarget] =
    useState("");

  const [aiProvider, setAiProvider] =
    useState("openai");

  const [scanning, setScanning] =
    useState(false);

  const [stage, setStage] =
    useState("scan");

  const [report, setReport] =
    useState(null);

  const [showZapModal, setShowZapModal] =
    useState(false);

  const [zapApiKey, setZapApiKey] =
    useState("");

  const [savingZap, setSavingZap] =
    useState(false);

  const [error, setError] =
    useState("");


  useEffect(() => {
    loadTargets();
  }, []);


  const loadTargets = async () => {

    try {

      const response =
        await api.get("/targets/");

      setTargets(response.data || []);

    } catch (err) {

      console.error(err);

      setError(
        err?.response?.data?.detail ||
        "Failed to load targets."
      );

    }
  };


  const checkZapConfiguration = async () => {

    try {

      const response =
        await api.get("/scanner/config/");

      return Boolean(
        response.data?.has_zap_api_key
      );

    } catch (err) {

      console.error(err);

      return false;
    }
  };


  const startScan = async () => {

    setError("");

    if (!selectedTarget) {
      setError("Please select a registered target.");
      return;
    }

    const hasZapKey =
      await checkZapConfiguration();

    if (!hasZapKey) {
      setShowZapModal(true);
      return;
    }

    await executeScan();

  };


  const executeScan = async () => {

    setShowZapModal(false);

    setScanning(true);

    setStage("scan");

    setReport(null);

    try {

      const scanResponse =
        await api.post("/scans/", {
          target: Number(selectedTarget),
        });

      const scan = scanResponse.data;

      setStage("ai");

      const analysisResponse =
        await api.post(
          `/ai/analyze/${scan.id}/`,
          {
            provider: aiProvider,
          }
        );

      const analysis =
        analysisResponse.data;

      setReport({
        ...scan,
        ai_analysis:
          analysis.ai_analysis ||
          analysis.analysis ||
          {},
        ai_provider:
          analysis.provider ||
          aiProvider,
      });

    } catch (err) {

      console.error(err);

      setError(
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        "Security assessment failed."
      );

    } finally {

      setScanning(false);

    }
  };


  const handleUseZap = async () => {

    if (!zapApiKey.trim()) {
      return;
    }

    setSavingZap(true);

    try {

      await api.patch(
        "/scanner/config/",
        {
          zap_api_key: zapApiKey.trim(),
        }
      );

      await executeScan();

    } catch (err) {

      console.error(err);

      setError(
        err?.response?.data?.detail ||
        "Failed to save ZAP API key."
      );

    } finally {

      setSavingZap(false);

    }
  };


  const handleSkipZap = async () => {

    setShowZapModal(false);

    await executeScan();

  };


  if (scanning) {
    return <ScanningScreen stage={stage} />;
  }


  if (report) {

    return (
      <SecurityReport
        report={report}
        onBack={() => setReport(null)}
      />
    );

  }


  return (
    <div className="min-h-screen bg-[#020617] text-white">

      <Sidebar active="Scans" />

      <main className="ml-64 min-h-screen p-8">

        <div className="mb-8">

          <h1 className="text-2xl font-bold">
            Vulnerability Assessment
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Perform an authorized security assessment
            against a registered target.
          </p>

        </div>


        {/* Assessment Configuration */}

        <section className="max-w-5xl rounded-2xl border border-slate-800 bg-slate-950 p-7 shadow-xl">

          <div className="mb-7 flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-500/20 bg-cyan-500/5 text-cyan-400">
              ⚙
            </div>

            <div>

              <h2 className="font-semibold">
                Assessment Configuration
              </h2>

              <p className="text-xs text-slate-500">
                Select the target and AI analysis provider
              </p>

            </div>

          </div>


          <div className="grid gap-5 md:grid-cols-2">

            {/* Target */}

            <div>

              <label className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Registered Target
              </label>

              <select
                value={selectedTarget}
                onChange={(event) =>
                  setSelectedTarget(event.target.value)
                }
                className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
              >

                <option value="">
                  Select target
                </option>

                {targets.map((target) => (

                  <option
                    key={target.id}
                    value={target.id}
                  >
                    {target.name} — {target.target_type}
                  </option>

                ))}

              </select>

              <p className="mt-2 text-xs text-slate-600">
                Only registered targets can be assessed.
              </p>

            </div>


            {/* AI */}

            <div>

              <label className="text-xs font-medium uppercase tracking-wider text-slate-500">
                AI Analysis Provider
              </label>

              <select
                value={aiProvider}
                onChange={(event) =>
                  setAiProvider(event.target.value)
                }
                className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
              >

                <option value="openai">
                  OpenAI
                </option>

                <option value="gemini">
                  Gemini
                </option>

              </select>

              <p className="mt-2 text-xs text-slate-600">
                AI will analyze the completed scanner result.
              </p>

            </div>

          </div>


          {error && (

            <div className="mt-5 rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-400">
              {error}
            </div>

          )}


         

        </section>


        {/* Information */}

   
      </main>


      {showZapModal && (

        <ZapModal
          apiKey={zapApiKey}
          setApiKey={setZapApiKey}
          onUse={handleUseZap}
          onSkip={handleSkipZap}
          loading={savingZap}
        />

      )}

    </div>
  );
}