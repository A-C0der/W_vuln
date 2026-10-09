import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Targets from "./pages/Targets";
import ScanResult from "./pages/ScanResult";
import History from "./pages/History";
import SecurityReport from "./components/SecurityReport";

import ProtectedRoute from "./components/ProtectedRoute";
import AIIntegration from "./pages/AIIntegration";
import VulnScan from "./pages/VulnScan";
import Telegram from "./pages/Telegram";
import Email from "./pages/Email";
import ZAPProxy from "./pages/ZAPProxy";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* =====================================================
            PROTECTED APPLICATION ROUTES
        ====================================================== */}

        <Route element={<ProtectedRoute />}>

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/targets"
            element={<Targets />}
          />

          <Route
            path="/scans"
            element={<VulnScan />}
          />

          <Route
            path="/scan-result/:id"
            element={<ScanResult />}
          />

          <Route
            path="/history"
            element={<History />}
          />

          {/* History detail / Security Assessment Report */}
          <Route
            path="/history/:id"
            element={<SecurityReport />}
          />

          <Route
            path="/ai"
            element={<AIIntegration />}
          />

          <Route
            path="/ai/analyze/:id"
            element={<SecurityReport />}
          />

        </Route>

        {/* =====================================================
            LOGIN
        ====================================================== */}

        <Route
          path="/login"
          element={<Login />}
        />

        {/* =====================================================
            DEFAULT
        ====================================================== */}

        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route
  path="/telegram"
  element={<Telegram />}
/>

<Route
  path="/zap-proxy"
  element={<ZAPProxy />}
/>

<Route
  path="/email"
  element={<Email />}
/>

        {/* =====================================================
            UNKNOWN URL
        ====================================================== */}

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />

          
      </Routes>
    </BrowserRouter>
  );
}

export default App;