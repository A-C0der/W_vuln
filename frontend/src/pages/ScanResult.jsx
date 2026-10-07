import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import SecurityReport from "../components/SecurityReport";

function ScanResult() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadResult();
  }, [id]);

  const loadResult = async () => {
    try {
      setLoading(true);
      setError("");

      // =====================================================
      // ONLY LOAD EXISTING SCAN
      // =====================================================
      //
      // IMPORTANT:
      // We DO NOT call:
      //
      // POST /ai/analyze/<id>/
      //
      // because this is an existing scan result page.
      //
      // The AI analysis should already be saved in:
      //
      // scan.ai_analysis
      //
      // =====================================================

      const response = await api.get(
        `/scans/${id}/`
      );

      console.log(
        "========== EXISTING SCAN =========="
      );

      console.log(response.data);

      console.log(
        "========== EXISTING AI ANALYSIS =========="
      );

      console.log(
        response.data?.ai_analysis
      );

      // =====================================================
      // Use saved database result directly
      // =====================================================

      setReport(response.data);

    } catch (err) {
      console.error(
        "Failed to load scan result:",
        err
      );

      console.error(
        "Response:",
        err.response?.data
      );

      setError(
        err.response?.data?.detail ||
          "Failed to load scan result."
      );

    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // LOADING
  // =========================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white">

        <Sidebar />

        <main className="ml-64 min-h-screen">

          <div className="flex min-h-screen items-center justify-center">

            <div className="text-center">

              <div className="mx-auto mb-5 h-12 w-12 animate-spin rounded-full border-4 border-slate-800 border-t-cyan-400" />

              <div className="text-sm text-slate-500">
                Loading security report...
              </div>

            </div>

          </div>

        </main>

      </div>
    );
  }

  // =========================================================
  // ERROR
  // =========================================================

  if (error) {
    return (
      <div className="min-h-screen bg-[#020617] text-white">

        <Sidebar />

        <main className="ml-64 min-h-screen">

          <div className="mx-auto max-w-4xl p-8">

            <button
              onClick={() =>
                navigate("/history")
              }
              className="mb-6 text-sm text-slate-400 hover:text-cyan-400"
            >
              ← Back to History
            </button>

            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6">

              <div className="text-sm font-semibold text-red-400">
                Failed to load security report
              </div>

              <div className="mt-2 text-sm text-red-300">
                {error}
              </div>

            </div>

          </div>

        </main>

      </div>
    );
  }

  // =========================================================
  // NO REPORT
  // =========================================================

  if (!report) {
    return null;
  }

  // =========================================================
  // EXISTING SECURITY REPORT
  // =========================================================

  return (
    <div className="min-h-screen bg-[#020617]">

      <Sidebar />

      <main className="ml-64">

        <SecurityReport
          report={report}
          onBack={() =>
            navigate("/history")
          }
        />

      </main>

    </div>
  );
}

export default ScanResult;