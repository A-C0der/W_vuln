import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Targets from "./pages/Targets";

import ProtectedRoute from "./components/ProtectedRoute";
import AIIntegration from "./pages/AIIntegration";
import VulnScan from "./pages/VulnScan";

function App() {
  return (
    <BrowserRouter>
    
      <Routes>

          <Route element={<ProtectedRoute />}>


          <Route
  path="/scans"
  element={<VulnScan />}
/>

  <Route
    path="/dashboard"
    element={<Dashboard />}
  />

  <Route
    path="/targets"
    element={<Targets />}
  />

  <Route
    path="/ai"
    element={<AIIntegration />}
  />

</Route>
        {/* Default */}
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />


        {/* Login */}
        <Route
          path="/login"
          element={<Login />}
        />


        {/* Dashboard */}
        <Route
          path="/dashboard"
          element={<Dashboard />}
        />


        {/* Targets */}
        <Route
          path="/targets"
          element={<Targets />}
        />


        {/* Temporary routes */}
        <Route
          path="/scans"
          element={
            <div className="min-h-screen bg-slate-950 p-10 text-white">
              Scans
            </div>
          }
        />

        <Route
          path="/vulnerabilities"
          element={
            <div className="min-h-screen bg-slate-950 p-10 text-white">
              Vulnerabilities
            </div>
          }
        />

        <Route
          path="/reports"
          element={
            <div className="min-h-screen bg-slate-950 p-10 text-white">
              Reports
            </div>
          }
        />


        {/* Unknown URL */}
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />

      </Routes>

    </BrowserRouter>
  );
}


export default App;