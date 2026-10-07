import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import api from "../services/api";

// ============================================================
// HELPERS
// ============================================================

function displayValue(value, fallback = "-") {
  if (
    value === null ||
    value === undefined
  ) {
    return fallback;
  }

  if (
    typeof value === "string" &&
    value.trim() === ""
  ) {
    return fallback;
  }

  if (
    typeof value === "object"
  ) {
    try {
      return JSON.stringify(
        value,
        null,
        2
      );
    } catch {
      return fallback;
    }
  }

  return String(value);
}

function formatFieldName(key) {
  return String(key)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) =>
      char.toUpperCase()
    );
}

function severityClass(severity) {
  const value = String(
    severity || ""
  ).toLowerCase();

  if (value === "critical") {
    return "border-red-500/30 bg-red-500/15 text-red-400";
  }

  if (value === "high") {
    return "border-orange-500/30 bg-orange-500/15 text-orange-400";
  }

  if (value === "medium") {
    return "border-yellow-500/30 bg-yellow-500/15 text-yellow-400";
  }

  if (value === "low") {
    return "border-blue-500/30 bg-blue-500/15 text-blue-400";
  }

  if (
    value === "info" ||
    value === "informational"
  ) {
    return "border-slate-500/30 bg-slate-500/15 text-slate-400";
  }

  return "border-slate-500/30 bg-slate-500/15 text-slate-400";
}

function InfoItem({ label, value }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">

      <div className="text-xs uppercase tracking-wider text-slate-500">
        {label}
      </div>

      <div className="mt-1 break-words text-sm text-slate-200">
        {displayValue(value)}
      </div>

    </div>
  );
}

// ============================================================
// SECURITY REPORT
// ============================================================

function SecurityReport({
  report: initialReport = null,
  onBack,
}) {

  const navigate = useNavigate();
  const { id } = useParams();

  const [report, setReport] = useState(
    initialReport
  );

  const [loading, setLoading] = useState(
    !initialReport
  );

  const [error, setError] = useState("");

  const [downloading, setDownloading] =
    useState("");

  const [sending, setSending] =
    useState("");

  // ==========================================================
  // LOAD REPORT
  // ==========================================================

  useEffect(() => {

    /*
     * If a report prop already exists,
     * don't fetch again.
     */

    if (initialReport) {
      setReport(initialReport);
      setLoading(false);
      return;
    }

    if (!id) {
      setError(
        "Security report ID is missing."
      );

      setLoading(false);

      return;
    }

    const loadReport = async () => {

      try {

        setLoading(true);
        setError("");

        console.log(
          "Loading security report:",
          id
        );

        const response = await api.get(
  `/ai/analyze/${id}/`
);

        console.log(
          "Security report API response:",
          response.data
        );

        setReport(
          response.data
        );

      } catch (err) {

        console.error(
          "Failed to load security report:",
          err
        );

        setError(
          err.response?.data?.detail ||
          err.response?.data?.message ||
          "Failed to load security assessment report."
        );

      } finally {

        setLoading(false);

      }

    };

    loadReport();

  }, [id, initialReport]);

  // ==========================================================
  // BACK
  // ==========================================================

  const handleBack = () => {

    if (onBack) {
      onBack();
      return;
    }

    navigate("/history");

  };

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {

    return (
      <div className="min-h-screen bg-[#020617] text-white">

        <div className="flex min-h-screen items-center justify-center">

          <div className="text-center">

            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-2 border-slate-700 border-t-cyan-400" />

            <div className="mt-5 text-sm text-cyan-400">
              Loading security assessment report...
            </div>

          </div>

        </div>

      </div>
    );

  }

  // ==========================================================
  // ERROR
  // ==========================================================

  if (error) {

    return (
      <div className="min-h-screen bg-[#020617] text-white">

        <div className="mx-auto max-w-3xl p-8">

          <button
            onClick={handleBack}
            className="mb-6 text-sm text-slate-400 transition hover:text-cyan-400"
          >
            ← Back to History
          </button>

          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-8">

            <div className="text-lg font-semibold text-red-400">
              Failed to Load Report
            </div>

            <div className="mt-3 whitespace-pre-wrap text-sm text-slate-300">
              {error}
            </div>

            <button
              onClick={() => window.location.reload()}
              className="mt-6 rounded-lg bg-red-500/20 px-4 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/30"
            >
              Retry
            </button>

          </div>

        </div>

      </div>
    );

  }

  // ==========================================================
  // RAW SCAN DATA
  // ==========================================================

  const scan =
    report &&
    typeof report === "object"
      ? report
      : {};

  /*
   * Some API responses may wrap the scan:
   *
   * {
   *   data: {...}
   * }
   */

  const scanData =
    scan.data &&
    typeof scan.data === "object"
      ? scan.data
      : scan;

  // ==========================================================
  // AI ANALYSIS
  // ==========================================================

  let analysis =
    scanData.ai_analysis ||
    scanData.analysis ||
    scanData.ai_result ||
    scanData.ai_report ||
    {};

  /*
   * AI analysis may arrive as JSON string.
   */

  if (
    typeof analysis === "string"
  ) {

    try {

      analysis = JSON.parse(
        analysis
      );

    } catch {

      /*
       * If AI analysis is plain text,
       * keep it as summary.
       */

      analysis = {
        summary: analysis,
      };

    }

  }

  if (
    !analysis ||
    typeof analysis !== "object" ||
    Array.isArray(analysis)
  ) {

    analysis = {};

  }

  // ==========================================================
  // SCANNER RESULT
  // ==========================================================

  const scannerResult =
    scanData.result &&
    typeof scanData.result === "object"
      ? scanData.result
      : {};

  // ==========================================================
  // FINDINGS
  // ==========================================================

  let findings = [];

  /*
   * Supported structures:
   *
   * analysis.findings
   * scan.findings
   * scan.result.findings
   * scan.vulnerabilities
   * analysis.vulnerabilities
   */

  if (
    Array.isArray(
      analysis.findings
    )
  ) {

    findings =
      analysis.findings;

  } else if (
    Array.isArray(
      scanData.findings
    )
  ) {

    findings =
      scanData.findings;

  } else if (
    Array.isArray(
      scannerResult.findings
    )
  ) {

    findings =
      scannerResult.findings;

  } else if (
    Array.isArray(
      scanData.vulnerabilities
    )
  ) {

    findings =
      scanData.vulnerabilities;

  } else if (
    Array.isArray(
      analysis.vulnerabilities
    )
  ) {

    findings =
      analysis.vulnerabilities;

  }

  // ==========================================================
  // TARGET
  // ==========================================================

  const targetName =
    analysis.target ||
    analysis.target_name ||
    scanData.target_name ||
    scanData.target?.name ||
    scanData.target ||
    scannerResult.target_name ||
    scannerResult.target ||
    "-";

  // ==========================================================
  // TARGET INFORMATION
  // ==========================================================

  const ip =
    analysis.ip ||
    analysis.ip_address ||
    scanData.ip ||
    scanData.ip_address ||
    scannerResult.ip ||
    scannerResult.ip_address ||
    "-";

  const port =
    analysis.port ||
    scanData.port ||
    scannerResult.port ||
    "-";

  const server =
    analysis.server ||
    scanData.server ||
    scannerResult.server ||
    "-";

  const language =
    analysis.language ||
    scanData.language ||
    scannerResult.language ||
    "-";

  const firewall =
    analysis.firewall ||
    analysis.waf ||
    scanData.firewall ||
    scanData.waf ||
    scannerResult.firewall ||
    scannerResult.waf ||
    "-";

  const riskLevel =
    analysis.risk_level ||
    analysis.risk ||
    scanData.risk_level ||
    scanData.risk ||
    "-";

  const summary =
    analysis.summary ||
    analysis.executive_summary ||
    scanData.summary ||
    "-";

  const provider =
    scanData.ai_provider ||
    scanData.provider ||
    analysis.provider ||
    "-";

  // ==========================================================
  // DOWNLOAD REPORT
  // ==========================================================

  const downloadReport = async (
    type
  ) => {

    if (!scanData.id) {

      alert(
        "Report ID is missing."
      );

      return;

    }

    try {

      setDownloading(type);

      const response =
        await api.get(
          `/reports/${scanData.id}/${type}/`,
          {
            responseType: "blob",
          }
        );

      const blob =
        new Blob([
          response.data,
        ]);

      const url =
        window.URL.createObjectURL(
          blob
        );

      const link =
        document.createElement(
          "a"
        );

      link.href = url;

      link.download =
        type === "word"
          ? `${targetName}-security-report.docx`
          : `${targetName}-security-report.xlsx`;

      document.body.appendChild(
        link
      );

      link.click();

      link.remove();

      window.URL.revokeObjectURL(
        url
      );

    } catch (err) {

      console.error(
        "Report download error:",
        err
      );

      alert(
        err.response?.data?.detail ||
        `Failed to download ${type} report.`
      );

    } finally {

      setDownloading("");

    }

  };

  // ==========================================================
  // TELEGRAM
  // ==========================================================

  const sendTelegram = async () => {

    if (!scanData.id) {

      alert(
        "Report ID is missing."
      );

      return;

    }

    try {

      setSending("telegram");

      const response =
        await api.post(
          `/reports/${scanData.id}/telegram/`
        );

      alert(
        response.data?.detail ||
        "Telegram report delivery completed."
      );

    } catch (err) {

      console.error(
        "Telegram error:",
        err
      );

      alert(
        err.response?.data?.detail ||
        "Telegram report delivery failed."
      );

    } finally {

      setSending("");

    }

  };

  // ==========================================================
  // EMAIL
  // ==========================================================

  const sendEmail = async () => {

    if (!scanData.id) {

      alert(
        "Report ID is missing."
      );

      return;

    }

    try {

      setSending("email");

      const response =
        await api.post(
          `/reports/${scanData.id}/email/`
        );

      alert(
        response.data?.detail ||
        "Email report delivery completed."
      );

    } catch (err) {

      console.error(
        "Email error:",
        err
      );

      alert(
        err.response?.data?.detail ||
        "Email report delivery failed."
      );

    } finally {

      setSending("");

    }

  };

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="min-h-screen bg-[#020617] text-white">

      {/* ====================================================
          BACKGROUND GRID
      ===================================================== */}

      <div className="pointer-events-none fixed inset-0 opacity-[0.035]">

        <div
          className="h-full w-full"
          style={{
            backgroundImage:
              "linear-gradient(#38bdf8 1px, transparent 1px), linear-gradient(90deg, #38bdf8 1px, transparent 1px)",
            backgroundSize:
              "40px 40px",
          }}
        />

      </div>

      <div className="relative mx-auto max-w-[1600px] p-8">

        {/* ==================================================
            BACK
        ================================================== */}

        <button
          onClick={handleBack}
          className="mb-5 text-sm text-slate-400 transition hover:text-cyan-400"
        >
          ← Back to History
        </button>

        {/* ==================================================
            HEADER
        ================================================== */}

        <div className="mb-6">

          <div className="flex flex-wrap items-start justify-between gap-4">

            <div>

              <h1 className="text-3xl font-bold">
                Security Assessment Report
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Vulnerability assessment result and AI analysis
              </p>

            </div>

            <div className="flex gap-3">

              <button
                onClick={() =>
                  downloadReport("word")
                }
                disabled={
                  downloading === "word"
                }
                className="rounded-lg border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-400 disabled:opacity-50"
              >
                {downloading === "word"
                  ? "Downloading..."
                  : "Word"}
              </button>

              <button
                onClick={() =>
                  downloadReport("excel")
                }
                disabled={
                  downloading === "excel"
                }
                className="rounded-lg border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-400 disabled:opacity-50"
              >
                {downloading === "excel"
                  ? "Downloading..."
                  : "Excel"}
              </button>

            </div>

          </div>

        </div>

        {/* ==================================================
            TARGET INFORMATION
        ================================================== */}

        <div className="mb-6 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/70">

          <div className="grid lg:grid-cols-[190px_1fr_240px]">

            {/* TARGET */}

            <div className="flex items-center justify-center border-b border-slate-800 bg-slate-950 p-8 lg:border-b-0 lg:border-r">

              <div className="flex h-36 w-36 items-center justify-center rounded-full border border-cyan-500/30 bg-cyan-500/5 text-center">

                <div>

                  <div className="text-[10px] uppercase tracking-[0.2em] text-cyan-400">
                    Target
                  </div>

                  <div className="mt-2 max-w-[110px] break-words text-sm font-semibold text-white">
                    {displayValue(
                      targetName
                    )}
                  </div>

                </div>

              </div>

            </div>

            {/* INFORMATION */}

            <div className="p-6">

              <div className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
                Target Information
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

                <InfoItem
                  label="Target"
                  value={targetName}
                />

                <InfoItem
                  label="IP"
                  value={ip}
                />

                <InfoItem
                  label="Port"
                  value={port}
                />

                <InfoItem
                  label="Server"
                  value={server}
                />

                <InfoItem
                  label="Language"
                  value={language}
                />

                <InfoItem
                  label="Firewall / WAF"
                  value={firewall}
                />

              </div>

            </div>

            {/* DELIVERY */}

            <div className="flex flex-col justify-center gap-3 border-t border-slate-800 p-6 lg:border-l lg:border-t-0">

              <div className="mb-1 text-xs uppercase tracking-widest text-slate-500">
                Report Delivery
              </div>

              <button
                onClick={sendTelegram}
                disabled={
                  sending === "telegram"
                }
                className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-5 py-3 text-left text-sm font-semibold text-sky-400 transition hover:bg-sky-500/20 disabled:opacity-50"
              >

                {sending === "telegram"
                  ? "Sending..."
                  : "Telegram Report Delivery"}

                <div className="mt-1 text-xs font-normal text-slate-500">
                  Send assessment report
                </div>

              </button>

              <button
                onClick={sendEmail}
                disabled={
                  sending === "email"
                }
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-5 py-3 text-left text-sm font-semibold text-emerald-400 transition hover:bg-emerald-500/20 disabled:opacity-50"
              >

                {sending === "email"
                  ? "Sending..."
                  : "Email Report Delivery"}

                <div className="mt-1 text-xs font-normal text-slate-500">
                  Send assessment report
                </div>

              </button>

            </div>

          </div>

        </div>

        {/* ==================================================
            AI SUMMARY + RISK
        ================================================== */}

        <div className="mb-6 grid gap-6 lg:grid-cols-[1fr_220px]">

          {/* SUMMARY */}

          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6">

            <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              AI Security Summary
            </div>

            <div className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">
              {displayValue(summary)}
            </div>

          </div>

          {/* RISK */}

          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6">

            <div className="text-xs font-semibold uppercase tracking-widest text-slate-500">
              Overall Risk
            </div>

            <div
              className={`mt-5 inline-flex rounded-full border px-4 py-2 text-sm font-bold ${severityClass(
                riskLevel
              )}`}
            >
              {displayValue(
                riskLevel,
                "Informational"
              )}
            </div>

            <div className="mt-5 text-xs text-slate-600">
              AI Provider
            </div>

            <div className="mt-1 text-sm text-slate-400">
              {displayValue(provider)}
            </div>

          </div>

        </div>

        {/* ==================================================
            AI ANALYSIS DETAILS
        ================================================== */}

        <div className="mb-6 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/70">

          <div className="border-b border-slate-800 p-6">

            <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              AI Security Analysis
            </div>

            <h2 className="mt-1 text-xl font-bold">
              Analysis Details
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Final AI-generated assessment results
            </p>

          </div>

          <div className="overflow-x-auto">

            <table className="w-full">

              <thead className="bg-slate-950">

                <tr>

                  <th className="w-[280px] border-r border-slate-800 px-6 py-4 text-left text-xs uppercase tracking-wider text-slate-500">
                    Field
                  </th>

                  <th className="px-6 py-4 text-left text-xs uppercase tracking-wider text-slate-500">
                    AI Analysis Result
                  </th>

                </tr>

              </thead>

              <tbody>

                {Object.entries(
                  analysis
                )
                  .filter(
                    ([key]) =>
                      key !== "findings" &&
                      key !== "vulnerabilities" &&
                      key !== "provider"
                  )
                  .map(
                    ([key, value]) => {

                      let formattedValue =
                        value;

                      if (
                        typeof value ===
                          "object" &&
                        value !== null
                      ) {

                        formattedValue =
                          JSON.stringify(
                            value,
                            null,
                            2
                          );

                      }

                      return (
                        <tr
                          key={key}
                          className="border-t border-slate-800 align-top"
                        >

                          <td className="border-r border-slate-800 px-6 py-5">

                            <div className="font-semibold text-slate-300">
                              {formatFieldName(
                                key
                              )}
                            </div>

                            <div className="mt-1 font-mono text-[10px] text-slate-600">
                              {key}
                            </div>

                          </td>

                          <td className="px-6 py-5">

                            <div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">
                              {displayValue(
                                formattedValue
                              )}
                            </div>

                          </td>

                        </tr>
                      );

                    }
                  )}

              </tbody>

            </table>

          </div>

        </div>

        {/* ==================================================
            FINDINGS
        ================================================== */}

        <div className="mb-6 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/70">

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-6">

            <div>

              <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                Vulnerability Findings
              </div>

              <h2 className="mt-1 text-xl font-bold">
                Assessment Findings
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Vulnerabilities identified from the assessment
              </p>

            </div>

            <div className="rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-xs text-slate-400">
              {findings.length} Findings
            </div>

          </div>

          {findings.length === 0 ? (

            <div className="p-14 text-center">

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/5 text-emerald-400">
                ✓
              </div>

              <div className="mt-5 text-sm text-slate-400">
                No vulnerability findings were returned.
              </div>

            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full min-w-[1500px]">

                <thead className="bg-slate-950">

                  <tr>

                    <th className="px-4 py-4 text-left text-xs uppercase text-slate-500">
                      No
                    </th>

                    <th className="px-4 py-4 text-left text-xs uppercase text-slate-500">
                      Title
                    </th>

                    <th className="px-4 py-4 text-left text-xs uppercase text-slate-500">
                      Severity
                    </th>

                    <th className="px-4 py-4 text-left text-xs uppercase text-slate-500">
                      Affected URL / Path
                    </th>

                    <th className="px-4 py-4 text-left text-xs uppercase text-slate-500">
                      Description
                    </th>

                    <th className="px-4 py-4 text-left text-xs uppercase text-slate-500">
                      CVE
                    </th>

                    <th className="px-4 py-4 text-left text-xs uppercase text-slate-500">
                      Impact
                    </th>

                    <th className="px-4 py-4 text-left text-xs uppercase text-slate-500">
                      Recommendation
                    </th>

                    <th className="px-4 py-4 text-left text-xs uppercase text-slate-500">
                      Status
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {findings.map(
                    (finding, index) => {

                      const urlPath =
                        finding?.url_path ||
                        finding?.affected_url ||
                        finding?.affected_path ||
                        finding?.url ||
                        finding?.path ||
                        "N/A";

                      return (
                        <tr
                          key={
                            finding?.id ||
                            index
                          }
                          className="border-t border-slate-800 align-top hover:bg-slate-800/20"
                        >

                          <td className="px-4 py-5 text-sm text-slate-500">
                            {finding?.no ||
                              index + 1}
                          </td>

                          <td className="px-4 py-5 font-semibold text-white">
                            {displayValue(
                              finding?.title
                            )}
                          </td>

                          <td className="px-4 py-5">

                            <span
                              className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${severityClass(
                                finding?.severity
                              )}`}
                            >
                              {displayValue(
                                finding?.severity,
                                "Informational"
                              )}
                            </span>

                          </td>

                          <td className="px-4 py-5">

                            <div className="max-w-[260px] break-all font-mono text-xs text-cyan-400">
                              {displayValue(
                                urlPath,
                                "N/A"
                              )}
                            </div>

                          </td>

                          <td className="px-4 py-5">

                            <div className="min-w-[260px] max-w-[400px] whitespace-pre-wrap text-sm leading-6 text-slate-300">
                              {displayValue(
                                finding?.description
                              )}
                            </div>

                          </td>

                          <td className="px-4 py-5 font-mono text-xs text-slate-400">
                            {displayValue(
                              finding?.cve,
                              "N/A"
                            )}
                          </td>

                          <td className="px-4 py-5">

                            <div className="min-w-[220px] max-w-[320px] whitespace-pre-wrap text-sm leading-6 text-slate-300">
                              {displayValue(
                                finding?.impact
                              )}
                            </div>

                          </td>

                          <td className="px-4 py-5">

                            <div className="min-w-[220px] max-w-[320px] whitespace-pre-wrap text-sm leading-6 text-slate-300">
                              {displayValue(
                                finding?.recommendation
                              )}
                            </div>

                          </td>

                          <td className="px-4 py-5">

                            <span className="inline-flex rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-400">
                              {displayValue(
                                finding?.status,
                                "Open"
                              )}
                            </span>

                          </td>

                        </tr>
                      );

                    }
                  )}

                </tbody>

              </table>

            </div>

          )}

        </div>

        {/* ==================================================
            DEBUG INFORMATION
        ================================================== */}

        <div className="mb-8 rounded-xl border border-slate-800 bg-slate-950/50 p-4">

          <div className="text-xs uppercase tracking-wider text-slate-600">
            Assessment ID
          </div>

          <div className="mt-1 font-mono text-xs text-slate-500">
            {displayValue(
              scanData.id || id
            )}
          </div>

        </div>

      </div>

    </div>
  );
}

export default SecurityReport;