import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import Sidebar from "../components/Sidebar";

function Targets() {
  const navigate = useNavigate();

  const [targets, setTargets] = useState([]);
  const [showModal, setShowModal] = useState(false);

  const [name, setName] = useState("");
  const [targetType, setTargetType] = useState("domain");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(false);
  const [loadingTargets, setLoadingTargets] = useState(true);
  const [error, setError] = useState("");

  // =========================
  // Load Targets
  // =========================
  const loadTargets = async () => {
    try {
      setLoadingTargets(true);

      const response = await api.get("/targets/");

      setTargets(response.data);
    } catch (error) {
      console.error(
        "Load Targets Error:",
        error.response?.data || error
      );

      setError("Failed to load targets.");
    } finally {
      setLoadingTargets(false);
    }
  };

  // Load targets when page opens
  useEffect(() => {
    loadTargets();
  }, []);

  // =========================
  // Add Target
  // =========================
  const handleAddTarget = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await api.post("/targets/", {
        name: name,
        target_type: targetType,
        description: description,
      });

      console.log("Target Created:", response.data);

      // Add new target directly to current list
      setTargets((currentTargets) => [
        response.data,
        ...currentTargets,
      ]);

      // Clear form
      setName("");
      setTargetType("domain");
      setDescription("");

      // Close modal
      setShowModal(false);

    } catch (error) {
      console.error(
        "Add Target Error:",
        error.response?.data || error
      );

      setError(
        error.response?.data?.detail ||
        "Failed to add target."
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // Delete Target
  // =========================
  const handleDelete = async (id) => {
    try {
      await api.delete(`/targets/${id}/`);

      setTargets((currentTargets) =>
        currentTargets.filter((target) => target.id !== id)
      );

    } catch (error) {
      console.error(
        "Delete Target Error:",
        error.response?.data || error
      );

      setError("Failed to delete target.");
    }
  };

  // =========================
  // Logout
  // =========================
  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");

    navigate("/login");
  };

  return (
    
      <div className="min-h-screen bg-[#050b17] text-white">
        <div>

        <Sidebar/>
        {/* =========================
            Main Content
        ========================= */}
        <main className="ml-74 min-h-screen  ">

          {/* Header */}
          <header className="flex min-h-24 items-center justify-between border-b border-slate-800 px-8">

            <div>
              <h2 className="text-xl font-semibold">
                Targets
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Manage authorized assessment targets
              </p>
            </div>

            <button
              onClick={() => setShowModal(true)}
              className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              + Add Target
            </button>

          </header>

          {/* Content */}
          <div className="p-8">

            {/* Error */}
            {error && (
              <div className="mb-6 rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3">
                <p className="text-sm text-red-400">
                  {error}
                </p>
              </div>
            )}

            {/* Target List */}
            <div className="rounded-xl border border-slate-800 bg-slate-900">

              <div className="border-b border-slate-800 px-6 py-5">

                <h3 className="text-lg font-semibold">
                  Registered Targets
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Targets available for authorized security assessment
                </p>

              </div>

              {loadingTargets ? (

                <div className="px-6 py-12 text-center">
                  <p className="text-sm text-slate-500">
                    Loading targets...
                  </p>
                </div>

              ) : targets.length === 0 ? (

                <div className="px-6 py-16 text-center">

                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-xl text-slate-500">
                    ◎
                  </div>

                  <h4 className="font-medium">
                    No targets yet
                  </h4>

                  <p className="mt-2 text-sm text-slate-500">
                    Add an authorized domain, IP address or URL.
                  </p>

                </div>

              ) : (

                <div className="overflow-x-auto">

                  <table className="w-full text-left">

                    <thead className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">

                      <tr>
                        <th className="px-6 py-4">
                          Target
                        </th>

                        <th className="px-6 py-4">
                          Type
                        </th>

                        <th className="px-6 py-4">
                          Status
                        </th>

                        <th className="px-6 py-4">
                          Created By
                        </th>

                        <th className="px-6 py-4 text-right">
                          Action
                        </th>
                      </tr>

                    </thead>

                    <tbody className="divide-y divide-slate-800">

                      {targets.map((target) => (

                        <tr
                          key={target.id}
                          className="transition hover:bg-slate-800/40"
                        >

                          <td className="px-6 py-5">

                            <p className="font-medium text-white">
                              {target.name}
                            </p>

                            {target.description && (
                              <p className="mt-1 text-xs text-slate-500">
                                {target.description}
                              </p>
                            )}

                          </td>

                          <td className="px-6 py-5">

                            <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs text-slate-300">
                              {target.target_type}
                            </span>

                          </td>

                          <td className="px-6 py-5">

                            <span className="rounded-md bg-emerald-950/40 px-2.5 py-1 text-xs text-emerald-400">
                              {target.status}
                            </span>

                          </td>

                          <td className="px-6 py-5 text-sm text-slate-400">
                            {target.created_by}
                          </td>

                          <td className="px-6 py-5 text-right">

                            <button
                              onClick={() => handleDelete(target.id)}
                              className="text-sm text-red-400 transition hover:text-red-300"
                            >
                              Delete
                            </button>

                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              )}

            </div>

          </div>

        </main>
      </div>

      {/* =========================
          Add Target Modal
      ========================= */}
      {showModal && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">

          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">

            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">

              <div>
                <h3 className="text-lg font-semibold">
                  Add Target
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Add an authorized assessment target
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="text-xl text-slate-500 hover:text-white"
              >
                ×
              </button>

            </div>

            {/* Form */}
            <form
              onSubmit={handleAddTarget}
              className="space-y-5 p-6"
            >

              {/* Name */}
              <div>

                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Target Name
                </label>

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="example.com"
                  required
                  disabled={loading}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-500"
                />

              </div>

              {/* Type */}
              <div>

                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Target Type
                </label>

                <select
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value)}
                  disabled={loading}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
                >
                  <option value="domain">
                    Domain
                  </option>

                  <option value="ip">
                    IP Address
                  </option>

                  <option value="url">
                    URL
                  </option>
                </select>

              </div>

              {/* Description */}
              <div>

                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Description
                </label>

                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional description"
                  rows="3"
                  disabled={loading}
                  className="w-full resize-none rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-500"
                />

              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-2">

                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={loading}
                  className="rounded-lg border border-slate-700 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Adding..." : "Add Target"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default Targets;