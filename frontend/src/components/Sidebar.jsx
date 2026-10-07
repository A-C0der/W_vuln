import { useNavigate, useLocation } from "react-router-dom";

function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");

    navigate("/login");
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  const NavItem = ({ label, path }) => {
    return (
      <button
        onClick={() => navigate(path)}
        className={`mb-1 w-full rounded-lg px-4 py-3 text-left text-sm transition ${
          isActive(path)
            ? "bg-cyan-500/10 text-cyan-400"
            : "text-slate-400 hover:bg-slate-800/70 hover:text-white"
        }`}
      >
        {label}
      </button>
    );
  };

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-slate-800 bg-[#050b17]">

      {/* Logo */}
      <div className="border-b border-slate-800 p-6">
        <div className="text-xl font-bold tracking-wide text-cyan-400">
          W-Vuln
        </div>

        <div className="mt-1 text-xs text-slate-400">
          Security Assessment Platform
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-4">

        <div className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">
          Main Menu
        </div>

        <NavItem
          label="Dashboard"
          path="/dashboard"
        />

        <NavItem
          label="Targets"
          path="/targets"
        />

        <NavItem
          label="Scans"
          path="/scans"
        />

        <NavItem
          label="History"
          path="/history"
        />


        <div className="mb-3 mt-7 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">
          Integrations
        </div>

        <NavItem
          label="Telegram"
          path="/telegram"
        />

        <NavItem
          label="Viber"
          path="/viber"
        />

        <NavItem
          label="AI Integration"
          path="/ai"
        />

        <div className="mb-3 mt-7 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">
          System
        </div>

        <NavItem
          label="Settings"
          path="/settings"
        />

      </nav>

      {/* Logout */}
      <div className="border-t border-slate-800 p-4">
        <button
          onClick={logout}
          className="w-full rounded-lg px-4 py-3 text-left text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
        >
          Logout
        </button>
      </div>

    </aside>
  );
}

export default Sidebar;