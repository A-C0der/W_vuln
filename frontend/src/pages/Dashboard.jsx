import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import api from "../services/api";
import Sidebar from "../components/Sidebar";

/* =========================================================
   CONSTANTS
========================================================= */

const SEVERITIES = [
  {
    key: "critical",
    label: "Critical",
    color: "#f43f5e",
  },
  {
    key: "high",
    label: "High",
    color: "#f97316",
  },
  {
    key: "medium",
    label: "Medium",
    color: "#facc15",
  },
  {
    key: "low",
    label: "Low",
    color: "#22d3ee",
  },
  {
    key: "informational",
    label: "Informational",
    color: "#818cf8",
  },
];

/* =========================================================
   HELPERS
========================================================= */

function getItems(data) {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.results)) {
    return data.results;
  }

  return [];
}


/*
 * Get AI analysis regardless of whether the backend returns:
 *
 * {
 *   findings: [...]
 * }
 *
 * or:
 *
 * {
 *   analysis: {
 *      findings: [...]
 *   }
 * }
 *
 * or:
 *
 * {
 *   data: {
 *      analysis: {
 *          findings: [...]
 *      }
 *   }
 * }
 */

function getAnalysis(scan) {
  const analysis = scan?.ai_analysis;

  if (
    !analysis ||
    typeof analysis !== "object"
  ) {
    return {};
  }

  if (
    analysis.analysis &&
    typeof analysis.analysis === "object"
  ) {
    return analysis.analysis;
  }

  if (
    analysis.data &&
    typeof analysis.data === "object"
  ) {
    if (
      analysis.data.analysis &&
      typeof analysis.data.analysis === "object"
    ) {
      return analysis.data.analysis;
    }

    return analysis.data;
  }

  return analysis;
}


/*
 * Extract findings from saved AI analysis.
 *
 * Primary:
 *     ai_analysis.findings
 *
 * Fallback:
 *     ai_analysis.vulnerabilities
 *
 * Last fallback:
 *     ZAP alerts
 */

function getFindings(scan) {
  const analysis = getAnalysis(scan);

  if (
    Array.isArray(
      analysis?.findings
    )
  ) {
    return analysis.findings;
  }

  if (
    Array.isArray(
      analysis?.vulnerabilities
    )
  ) {
    return analysis.vulnerabilities;
  }

  const zapAlerts =
    scan?.result?.zap?.alerts;

  if (
    Array.isArray(zapAlerts)
  ) {
    return zapAlerts;
  }

  return [];
}


function normalizeSeverity(value) {
  const severity = String(
    value || ""
  )
    .trim()
    .toLowerCase();

  if (
    severity.includes("critical")
  ) {
    return "critical";
  }

  if (
    severity.includes("high")
  ) {
    return "high";
  }

  if (
    severity.includes("medium")
  ) {
    return "medium";
  }

  if (
    severity.includes("low")
  ) {
    return "low";
  }

  return "informational";
}


function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "—";
  }

  return date.toLocaleDateString(
    undefined,
    {
      month: "short",
      day: "numeric",
    }
  );
}


/* =========================================================
   LAST 7 DAYS
========================================================= */

function getLastSevenDays(scans) {
  const days = [];

  for (
    let offset = 6;
    offset >= 0;
    offset -= 1
  ) {
    const date = new Date();

    date.setHours(
      0,
      0,
      0,
      0
    );

    date.setDate(
      date.getDate() - offset
    );

    const key = [
      date.getFullYear(),
      String(
        date.getMonth() + 1
      ).padStart(2, "0"),
      String(
        date.getDate()
      ).padStart(2, "0"),
    ].join("-");

    days.push({
      key,

      label:
        date.toLocaleDateString(
          undefined,
          {
            weekday: "short",
          }
        ),

      count: 0,
    });
  }

  const dayMap = new Map(
    days.map((day) => [
      day.key,
      day,
    ])
  );

  scans.forEach((scan) => {
    if (!scan.created_at) {
      return;
    }

    const date = new Date(
      scan.created_at
    );

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return;
    }

    const key = [
      date.getFullYear(),
      String(
        date.getMonth() + 1
      ).padStart(2, "0"),
      String(
        date.getDate()
      ).padStart(2, "0"),
    ].join("-");

    const day =
      dayMap.get(key);

    if (day) {
      day.count += 1;
    }
  });

  return days;
}


/* =========================================================
   STAT CARD
========================================================= */

function StatCard({
  title,
  value,
  description,
  icon,
  accent,
  loading,
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0d172a] p-6 transition duration-300 hover:-translate-y-1 hover:border-cyan-500/30 hover:bg-[#101d33]">

      {/* Glow */}

      <div
        className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full opacity-[0.08] blur-3xl transition group-hover:opacity-20"
        style={{
          background: accent,
        }}
      />

      <div className="relative flex items-start justify-between">

        <div>
          <div className="text-sm font-medium text-slate-400">
            {title}
          </div>

          <div className="mt-5 text-4xl font-semibold tracking-tight text-white">
            {loading ? (
              <div className="h-10 w-16 animate-pulse rounded bg-slate-800" />
            ) : (
              value.toLocaleString()
            )}
          </div>

          <div className="mt-3 text-sm text-slate-500">
            {description}
          </div>
        </div>

        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl border text-lg"
          style={{
            color: accent,
            borderColor:
              `${accent}35`,
            background:
              `${accent}10`,
          }}
        >
          {icon}
        </div>
      </div>

      {/* Bottom line */}

      <div
        className="absolute bottom-0 left-0 h-[2px] w-0 transition-all duration-500 group-hover:w-full"
        style={{
          background: accent,
        }}
      />
    </div>
  );
}


/* =========================================================
   DASHBOARD
========================================================= */

function Dashboard() {
  const navigate =
    useNavigate();

  const [
    targets,
    setTargets,
  ] = useState([]);

  const [
    scans,
    setScans,
  ] = useState([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");


  /* =======================================================
     LOAD DATA
  ======================================================= */

  const loadDashboard =
    async () => {
      try {
        setLoading(true);
        setError("");

        const [
          targetsResponse,
          scansResponse,
        ] = await Promise.all([
          api.get("/targets/"),
          api.get("/scans/"),
        ]);

        console.log(
          "========== DASHBOARD =========="
        );

        console.log(
          "Targets:",
          targetsResponse.data
        );

        console.log(
          "Scans:",
          scansResponse.data
        );

        const targetItems =
          getItems(
            targetsResponse.data
          );

        const scanItems =
          getItems(
            scansResponse.data
          );

        setTargets(
          targetItems
        );

        setScans(
          scanItems
        );

      } catch (err) {
        console.error(
          "Dashboard loading failed:",
          err
        );

        console.error(
          "API response:",
          err.response?.data
        );

        setError(
          err.response?.data?.detail ||
            "Unable to load dashboard data."
        );

      } finally {
        setLoading(false);
      }
    };


  useEffect(() => {
    loadDashboard();
  }, []);


  /* =======================================================
     ALL FINDINGS
  ======================================================= */

  const findings =
    useMemo(() => {
      const allFindings = [];

      scans.forEach(
        (scan) => {
          const scanFindings =
            getFindings(scan);

          if (
            !Array.isArray(
              scanFindings
            )
          ) {
            return;
          }

          scanFindings.forEach(
            (finding) => {
              allFindings.push({
                ...finding,

                scanId:
                  scan.id,

                targetName:
                  scan.target_name ||
                  scan.result?.target ||
                  "Unknown target",

                createdAt:
                  scan.created_at,
              });
            }
          );
        }
      );

      return allFindings;
    }, [scans]);


  /* =======================================================
     TOTAL VULNERABILITIES
  ======================================================= */

  const totalVulnerabilities =
    findings.length;


  /* =======================================================
     SEVERITY COUNTS
  ======================================================= */

  const severityCounts =
    useMemo(() => {
      const counts = {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        informational: 0,
      };

      findings.forEach(
        (finding) => {
          const severity =
            normalizeSeverity(
              finding?.severity ||
              finding?.risk ||
              finding?.risk_level
            );

          counts[
            severity
          ] += 1;
        }
      );

      return counts;
    }, [findings]);


  /* =======================================================
     SCAN ACTIVITY
  ======================================================= */

  const scanActivity =
    useMemo(
      () =>
        getLastSevenDays(
          scans
        ),
      [scans]
    );


  const maxActivity =
    Math.max(
      1,
      ...scanActivity.map(
        (day) =>
          day.count
      )
    );


  /* =======================================================
     RECENT SCANS
  ======================================================= */

  const recentScans =
    useMemo(() => {
      return [
        ...scans,
      ]
        .sort(
          (a, b) =>
            new Date(
              b.created_at || 0
            ) -
            new Date(
              a.created_at || 0
            )
        )
        .slice(0, 5);
    }, [scans]);


  /* =======================================================
     SCAN STATUS
  ======================================================= */

  const completedScans =
    scans.filter(
      (scan) =>
        [
          "completed",
          "completed_with_errors",
        ].includes(
          String(
            scan.status || ""
          ).toLowerCase()
        )
    ).length;


  const runningScans =
    scans.filter(
      (scan) =>
        [
          "pending",
          "running",
        ].includes(
          String(
            scan.status || ""
          ).toLowerCase()
        )
    ).length;


  /* =======================================================
     OPEN RESULT
  ======================================================= */

  const handleScanClick =
    (scan) => {
      navigate(
        `/history/${scan.id}`
      );
    };


  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="min-h-screen bg-[#050b18] text-slate-100">

      <Sidebar />

      <main className="ml-64 min-h-screen">

        {/* =================================================
            HEADER
        ================================================== */}

        <header className="border-b border-slate-800/80 bg-[#050b18] px-8 py-6">

          <div className="flex items-center justify-between">

            <div>

              <div className="flex items-center gap-3">

                <div className="h-7 w-1 rounded-full bg-cyan-400" />

                <h1 className="text-2xl font-semibold">
                  Dashboard
                </h1>

              </div>

              <p className="mt-2 pl-4 text-sm text-slate-500">
                Security assessment overview
              </p>

            </div>


            <div className="flex items-center gap-3">

              <div className="hidden text-right sm:block">

                <div className="text-sm font-medium text-slate-200">
                  Admin
                </div>

                <div className="mt-1 text-xs text-slate-500">
                  Security Administrator
                </div>

              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-cyan-400/20 bg-cyan-400/10 font-semibold text-cyan-300">
                A
              </div>

            </div>

          </div>

        </header>


        {/* =================================================
            CONTENT
        ================================================== */}

        <div className="space-y-9 p-8">

          {/* =================================================
              OVERVIEW
          ================================================== */}

          <section>

            <div className="mb-6 flex items-end justify-between">

              <div>

                <h2 className="text-xl font-semibold">
                  Overview
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Vulnerability assessment activity and security status
                </p>

              </div>

              <button
                type="button"
                onClick={
                  loadDashboard
                }
                className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-400 transition hover:border-cyan-500/40 hover:text-cyan-300"
              >
                ↻ Refresh
              </button>

            </div>


            {/* ERROR */}

            {error && (
              <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/5 px-5 py-4 text-sm text-red-300">
                {error}
              </div>
            )}


            {/* STAT CARDS */}

            <div className="grid gap-5 md:grid-cols-3">

              <StatCard
                title="Total Targets"
                value={
                  targets.length
                }
                description="Registered targets"
                icon="◎"
                accent="#22d3ee"
                loading={loading}
              />


              <StatCard
                title="Total Scans"
                value={
                  scans.length
                }
                description={`${completedScans} completed · ${runningScans} running`}
                icon="⌁"
                accent="#818cf8"
                loading={loading}
              />


              <StatCard
                title="Total Vulnerabilities"
                value={
                  totalVulnerabilities
                }
                description="Findings identified from assessments"
                icon="△"
                accent="#fb7185"
                loading={loading}
              />

            </div>

          </section>


          {/* =================================================
              SECURITY ANALYTICS
          ================================================== */}

          <section>

            <div className="mb-5">

              <h2 className="text-xl font-semibold">
                Security Analytics
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Assessment activity and vulnerability severity
              </p>

            </div>


            <div className="grid gap-5 xl:grid-cols-2">

              {/* =============================================
                  SCAN ACTIVITY
              ============================================== */}

              <div className="rounded-2xl border border-slate-800/90 bg-[#0b1426] p-6">

                <div className="flex items-start justify-between">

                  <div>

                    <h3 className="font-semibold text-slate-200">
                      Scan Activity
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Assessments during the last 7 days
                    </p>

                  </div>

                  <span className="rounded-lg border border-cyan-400/20 bg-cyan-400/5 px-3 py-1 text-xs text-cyan-300">
                    7 Days
                  </span>

                </div>


                <div className="mt-8 flex h-48 items-end gap-3">

                  {scanActivity.map(
                    (day) => {

                      const height =
                        day.count === 0
                          ? 4
                          : Math.max(
                              12,
                              (
                                day.count /
                                maxActivity
                              ) * 100
                            );

                      return (
                        <div
                          key={
                            day.key
                          }
                          className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                        >

                          <span className="text-xs text-slate-500">
                            {day.count ||
                              ""}
                          </span>

                          <div className="flex h-full w-full items-end rounded-t-lg bg-slate-900/80">

                            <div
                              className="w-full rounded-t-lg bg-gradient-to-t from-indigo-600/80 to-cyan-300 transition-all duration-500"
                              style={{
                                height: `${height}%`,
                                opacity:
                                  day.count ===
                                  0
                                    ? 0.18
                                    : 1,
                              }}
                            />

                          </div>

                          <span className="text-xs text-slate-600">
                            {day.label}
                          </span>

                        </div>
                      );
                    }
                  )}

                </div>

              </div>


              {/* =============================================
                  SEVERITY
              ============================================== */}

              <div className="rounded-2xl border border-slate-800/90 bg-[#0b1426] p-6">

                <div>

                  <h3 className="font-semibold text-slate-200">
                    Vulnerability Severity
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Distribution of identified findings
                  </p>

                </div>


                <div className="mt-7 space-y-5">

                  {SEVERITIES.map(
                    (severity) => {

                      const count =
                        severityCounts[
                          severity.key
                        ];

                      const percentage =
                        totalVulnerabilities >
                        0
                          ? (
                              count /
                              totalVulnerabilities
                            ) *
                            100
                          : 0;

                      return (
                        <div
                          key={
                            severity.key
                          }
                        >

                          <div className="mb-2 flex items-center justify-between">

                            <div className="flex items-center gap-2">

                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{
                                  background:
                                    severity.color,
                                }}
                              />

                              <span className="text-sm text-slate-400">
                                {
                                  severity.label
                                }
                              </span>

                            </div>

                            <span className="text-sm font-medium text-slate-200">
                              {count}
                            </span>

                          </div>


                          <div className="h-2 overflow-hidden rounded-full bg-slate-800">

                            <div
                              className="h-full rounded-full transition-all duration-700"
                              style={{
                                width: `${percentage}%`,
                                background:
                                  severity.color,
                              }}
                            />

                          </div>

                        </div>
                      );
                    }
                  )}

                </div>


                {totalVulnerabilities ===
                  0 &&
                  !loading && (
                    <div className="mt-6 rounded-lg border border-slate-800 bg-slate-900/40 px-4 py-3 text-xs text-slate-600">
                      No vulnerability findings are available yet.
                    </div>
                  )}

              </div>

            </div>

          </section>


          {/* =================================================
              QUICK ACTIONS
          ================================================== */}

          <section>

            <div className="mb-5">

              <h2 className="text-xl font-semibold">
                Quick Actions
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Start an assessment or manage your targets
              </p>

            </div>


            <div className="grid gap-5 lg:grid-cols-2">

              {/* ADD TARGET */}

              <button
                type="button"
                onClick={() =>
                  navigate(
                    "/targets"
                  )
                }
                className="group flex items-center gap-5 rounded-2xl border border-slate-800 bg-[#0d172a] p-6 text-left transition duration-300 hover:border-cyan-500/40 hover:bg-[#101d33]"
              >

                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-xl text-cyan-300 transition group-hover:scale-105">
                  +
                </div>

                <div>

                  <div className="font-semibold text-slate-100">
                    Add Target
                  </div>

                  <p className="mt-1 text-sm text-slate-500">
                    Register a domain, IP address or URL
                  </p>

                </div>

                <span className="ml-auto text-slate-600 transition group-hover:translate-x-1 group-hover:text-cyan-300">
                  →
                </span>

              </button>


              {/* START SCAN */}

              <button
                type="button"
                onClick={() =>
                  navigate(
                    "/scans"
                  )
                }
                className="group flex items-center gap-5 rounded-2xl border border-slate-800 bg-[#0d172a] p-6 text-left transition duration-300 hover:border-indigo-400/40 hover:bg-[#101d33]"
              >

                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-400/10 text-xl text-indigo-300 transition group-hover:scale-105">
                  ⌁
                </div>

                <div>

                  <div className="font-semibold text-slate-100">
                    Start Assessment
                  </div>

                  <p className="mt-1 text-sm text-slate-500">
                    Start a vulnerability assessment
                  </p>

                </div>

                <span className="ml-auto text-slate-600 transition group-hover:translate-x-1 group-hover:text-indigo-300">
                  →
                </span>

              </button>

            </div>

          </section>


          {/* =================================================
              RECENT ASSESSMENTS
          ================================================== */}

          <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0b1426]">

            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">

              <div>

                <h2 className="font-semibold">
                  Recent Assessments
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Latest vulnerability assessments
                </p>

              </div>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    "/history"
                  )
                }
                className="text-sm text-cyan-300 transition hover:text-cyan-200"
              >
                View History →
              </button>

            </div>


            {recentScans.length ===
              0 &&
            !loading ? (
              <div className="px-6 py-12 text-center">

                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-xl text-slate-500">
                  ⌁
                </div>

                <p className="mt-4 text-sm text-slate-400">
                  No assessments yet
                </p>

                <p className="mt-1 text-xs text-slate-600">
                  Start an assessment to see activity here.
                </p>

              </div>
            ) : (

              <div className="divide-y divide-slate-800/80">

                {recentScans.map(
                  (scan) => {

                    const findingCount =
                      getFindings(
                        scan
                      ).length;

                    const status =
                      String(
                        scan.status ||
                          "unknown"
                      ).toLowerCase();

                    let statusClass =
                      "border-slate-700 bg-slate-800/60 text-slate-400";

                    if (
                      status ===
                      "completed"
                    ) {
                      statusClass =
                        "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
                    }

                    if (
                      status ===
                        "running" ||
                      status ===
                        "pending"
                    ) {
                      statusClass =
                        "border-amber-400/20 bg-amber-400/10 text-amber-300";
                    }

                    if (
                      status ===
                      "failed"
                    ) {
                      statusClass =
                        "border-red-400/20 bg-red-400/10 text-red-300";
                    }

                    return (
                      <button
                        type="button"
                        key={
                          scan.id
                        }
                        onClick={() =>
                          handleScanClick(
                            scan
                          )
                        }
                        className="flex w-full items-center gap-4 px-6 py-4 text-left transition hover:bg-slate-900/60"
                      >

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-cyan-300">
                          ⌁
                        </div>


                        <div className="min-w-0 flex-1">

                          <div className="truncate text-sm font-medium text-slate-200">

                            {scan.target_name ||
                              scan.result?.target ||
                              `Scan #${scan.id}`}

                          </div>

                          <div className="mt-1 text-xs text-slate-500">
                            {formatDate(
                              scan.created_at
                            )}

                            {" · "}

                            {findingCount}{" "}
                            finding
                            {findingCount !==
                            1
                              ? "s"
                              : ""}
                          </div>

                        </div>


                        <span
                          className={`rounded-full border px-3 py-1 text-xs capitalize ${statusClass}`}
                        >
                          {status.replaceAll(
                            "_",
                            " "
                          )}
                        </span>


                        <span className="text-slate-600">
                          →
                        </span>

                      </button>
                    );
                  }
                )}

              </div>
            )}

          </section>


          {/* =================================================
              WELCOME
          ================================================== */}

          <section className="rounded-2xl border border-slate-800/90 bg-gradient-to-br from-[#0e1b30] via-[#0b1426] to-[#09111f] p-7">

            <div className="flex items-start justify-between gap-6">

              <div>

                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/5 px-3 py-1.5 text-xs text-cyan-300">

                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />

                  W-Vuln Security Platform

                </div>


                <h2 className="text-2xl font-semibold">
                  Welcome to W-Vuln
                </h2>


                <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">
                  Red Team Vulnerability Assessment
                  Platform for authorized security
                  testing, vulnerability discovery,
                  security analysis, and automated
                  reporting.
                </p>

              </div>


              <div className="hidden h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/15 bg-cyan-400/5 text-3xl text-cyan-300 md:flex">
                ◈
              </div>

            </div>


            {/* WORKFLOW */}

            <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">

              {[
                [
                  "01",
                  "Register Target",
                  "Manage authorized assets",
                ],
                [
                  "02",
                  "Run Assessment",
                  "Execute security scanners",
                ],
                [
                  "03",
                  "Analyze Findings",
                  "Review AI-assisted results",
                ],
                [
                  "04",
                  "Review Result",
                  "Inspect saved assessment",
                ],
              ].map(
                ([
                  number,
                  title,
                  description,
                ]) => (
                  <div
                    key={
                      number
                    }
                    className="rounded-xl border border-slate-800/90 bg-[#070f1e]/70 p-4 transition hover:border-slate-700"
                  >

                    <div className="mb-4 flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/70 text-xs font-semibold text-cyan-300">
                      {number}
                    </div>

                    <div className="text-sm font-medium text-slate-200">
                      {title}
                    </div>

                    <p className="mt-1.5 text-xs leading-5 text-slate-500">
                      {description}
                    </p>

                  </div>
                )
              )}

            </div>

          </section>

        </div>
      </main>
    </div>
  );
}

export default Dashboard;