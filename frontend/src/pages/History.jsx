import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import Sidebar from "../components/Sidebar";

function History() {
  const navigate = useNavigate();

  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  // ============================================================
  // Load Assessment History
  // ============================================================

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/scans/");

      setScans(response.data || []);
    } catch (err) {
      console.error(
        "Failed to load scan history:",
        err
      );

      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Failed to load scan history."
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // View Security Report
  // ============================================================

  const openReport = (scan) => {
    if (!scan?.id) {
      console.error(
        "Cannot open report: scan ID is missing.",
        scan
      );
      return;
    }

    navigate(`/ai/analyze/${scan.id}`);
  };

  // ============================================================
  // Delete Assessment
  // ============================================================

  const handleDelete = async (scanId) => {
    if (!scanId) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this assessment?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setDeletingId(scanId);

      await api.delete(`/scans/${scanId}/`);

      // Remove deleted assessment from UI
      setScans((prevScans) =>
        prevScans.filter(
          (scan) => scan.id !== scanId
        )
      );
    } catch (err) {
      console.error(
        "Failed to delete assessment:",
        err
      );

      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Failed to delete assessment."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================================
  // Format Date
  // ============================================================

  const formatDate = (date) => {
    if (!date) {
      return "-";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "-";
    }

    return parsedDate.toLocaleString();
  };

  // ============================================================
  // Status Color
  // ============================================================

  const getStatusClass = (status) => {
    if (status === "completed") {
      return "text-emerald-400";
    }

    if (status === "completed_with_errors") {
      return "text-yellow-400";
    }

    if (status === "failed") {
      return "text-red-400";
    }

    if (status === "running") {
      return "text-cyan-400";
    }

    return "text-slate-400";
  };

  // ============================================================
  // UI
  // ============================================================

  return (
    <div className="min-h-screen bg-[#050b17] text-white">

      <Sidebar />

      <main className="ml-74 min-h-screen p-6">

        {/* ================================================== */}
        {/* Header */}
        {/* ================================================== */}

        <div className="flex items-center justify-between mb-6">

          <div>
            <h1 className="text-2xl font-bold">
              Assessment History
            </h1>

            <p className="text-sm text-slate-400 mt-1">
              View previous vulnerability assessments
            </p>
          </div>

          <button
            onClick={() => navigate("/scans")}
            className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 transition"
          >
            New Assessment
          </button>

        </div>

        {/* ================================================== */}
        {/* Error */}
        {/* ================================================== */}

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-red-400">
            {error}
          </div>
        )}

        {/* ================================================== */}
        {/* Loading */}
        {/* ================================================== */}

        {loading ? (

          <div className="flex items-center justify-center py-20">
            <div className="text-cyan-400 animate-pulse">
              Loading assessment history...
            </div>
          </div>

        ) : scans.length === 0 ? (

          /* ================================================== */
          /* Empty State */
          /* ================================================== */

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center">

            <p className="text-slate-400">
              No assessment history found.
            </p>

            <button
              onClick={() => navigate("/scans")}
              className="mt-4 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 transition"
            >
              Start Assessment
            </button>

          </div>

        ) : (

          /* ================================================== */
          /* Assessment History Table */
          /* ================================================== */

          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">

            <table className="w-full">

              {/* ================================================== */}
              {/* Table Header */}
              {/* ================================================== */}

              <thead className="bg-slate-800">

                <tr>

                  <th className="px-5 py-4 text-left text-sm font-semibold text-slate-300">
                    No
                  </th>

                  <th className="px-5 py-4 text-left text-sm font-semibold text-slate-300">
                    Date
                  </th>

                  <th className="px-5 py-4 text-left text-sm font-semibold text-slate-300">
                    Target
                  </th>

                  <th className="px-5 py-4 text-left text-sm font-semibold text-slate-300">
                    Status
                  </th>

                  <th className="px-5 py-4 text-right text-sm font-semibold text-slate-300">
                    Action
                  </th>

                </tr>

              </thead>

              {/* ================================================== */}
              {/* Table Body */}
              {/* ================================================== */}

              <tbody>

                {scans.map((scan, index) => (

                  <tr
                    key={scan.id}
                    className="border-t border-slate-800 hover:bg-slate-800/50 transition"
                  >

                    {/* No */}

                    <td className="px-5 py-4 text-slate-400">
                      {index + 1}
                    </td>

                    {/* Date */}

                    <td className="px-5 py-4 text-sm text-slate-300">
                      {formatDate(scan.created_at)}
                    </td>

                    {/* Target */}

                    <td className="px-5 py-4">

                      <div className="font-medium text-white">
                        {scan.target_name ||
                          scan.target?.name ||
                          "-"}
                      </div>

                    </td>

                    {/* Status */}

                    <td className="px-5 py-4">

                      <span
                        className={`font-medium ${getStatusClass(
                          scan.status
                        )}`}
                      >
                        {scan.status || "Unknown"}
                      </span>

                    </td>

                    {/* ================================================== */}
                    {/* Actions */}
                    {/* ================================================== */}

                    <td className="px-5 py-4">

                      <div className="flex items-center justify-end gap-2">

                        {/* View Report */}

                        <button
                          type="button"
                          onClick={() => openReport(scan)}
                          className="px-3 py-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 hover:text-cyan-300 transition"
                        >
                          View Report
                        </button>

                        {/* Delete */}

                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(scan.id)
                          }
                          disabled={
                            deletingId === scan.id
                          }
                          className="px-3 py-1.5 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300 transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {deletingId === scan.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>

                      </div>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </main>

    </div>
  );
}

export default History;