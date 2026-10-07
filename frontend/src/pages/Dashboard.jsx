import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";

function Dashboard() {
  const navigate = useNavigate();

  const menuItems = [
    {
      name: "Dashboard",
      icon: "▦",
      path: "/dashboard",
    },
    {
      name: "Targets",
      icon: "◎",
      path: "/targets",
    },
    {
      name: "Scans",
      icon: "⌁",
      path: "/scans",
    },
    {
      name: "History",
      icon: "▤",
      path: "/history",
    },
  ];

  const integrationItems = [
    {
      name: "Telegram",
      icon: "➤",
      path: "/telegram",
    },
    {
      name: "Viber",
      icon: "◈",
      path: "/viber",
    },
    {
      name: "AI Integration",
      icon: "✦",
      path: "/ai",
    },
  ];

  const handleMenuClick = (path) => {
    if (path === "/dashboard") {
      navigate(path);
    } else {
      // Pages will be created later
      navigate(path);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");

    navigate("/login");
  };

  return (
    
    <div className="min-h-screen bg-[#050b17] text-white">
        <Sidebar/>

    

        {/* =====================================================
            MAIN CONTENT
        ====================================================== */}
        <main className="ml-74 min-h-screen  ">

          {/* Header */}
          <header className="flex min-h-24 items-center justify-between border-b border-slate-800 px-8">

            <div>

              <h2 className="text-xl font-semibold">
                Dashboard
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Security assessment overview
              </p>

            </div>


            {/* User */}
            <div className="flex items-center gap-3">

              <div className="text-right">

                <p className="text-sm font-medium">
                  Admin
                </p>

                <p className="text-xs text-slate-500">
                  Security Administrator
                </p>

              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-700 text-sm font-medium">
                A
              </div>

            </div>

          </header>


          {/* =================================================
              DASHBOARD BODY
          ================================================== */}
          <div className="p-8">

            {/* Overview */}
            <div className="mb-6">

              <h3 className="text-lg font-semibold">
                Overview
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Vulnerability assessment activity and security status
              </p>

            </div>


            {/* =================================================
                STATISTICS
            ================================================== */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

              {/* Targets */}
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">

                <div className="flex items-center justify-between">

                  <p className="text-sm text-slate-500">
                    Total Targets
                  </p>

                  <span className="text-slate-600">
                    ◎
                  </span>

                </div>

                <p className="mt-3 text-3xl font-bold">
                  0
                </p>

                <p className="mt-2 text-xs text-slate-600">
                  Registered targets
                </p>

              </div>


              {/* Scans */}
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">

                <div className="flex items-center justify-between">

                  <p className="text-sm text-slate-500">
                    Total Scans
                  </p>

                  <span className="text-slate-600">
                    ⌁
                  </span>

                </div>

                <p className="mt-3 text-3xl font-bold">
                  0
                </p>

                <p className="mt-2 text-xs text-slate-600">
                  Completed and running scans
                </p>

              </div>


              {/* Vulnerabilities */}
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">

                <div className="flex items-center justify-between">

                  <p className="text-sm text-slate-500">
                    Vulnerabilities
                  </p>

                  <span className="text-slate-600">
                    ⚠
                  </span>

                </div>

                <p className="mt-3 text-3xl font-bold">
                  0
                </p>

                <p className="mt-2 text-xs text-slate-600">
                  Detected vulnerabilities
                </p>

              </div>


              {/* Reports */}
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">

                <div className="flex items-center justify-between">

                  <p className="text-sm text-slate-500">
                    Reports
                  </p>

                  <span className="text-slate-600">
                    ▤
                  </span>

                </div>

                <p className="mt-3 text-3xl font-bold">
                  0
                </p>

                <p className="mt-2 text-xs text-slate-600">
                  Generated reports
                </p>

              </div>

            </div>


            {/* =================================================
                QUICK ACTIONS
            ================================================== */}
            <div className="mt-8">

              <h3 className="mb-5 text-lg font-semibold">
                Quick Actions
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                {/* Add Target */}
                <button
                  onClick={() => navigate("/targets")}
                  className="
                    group rounded-xl
                    border border-slate-800
                    bg-slate-900
                    p-6
                    text-left
                    transition
                    hover:border-blue-600/50
                    hover:bg-slate-900/80
                  "
                >

                  <div className="flex items-center gap-4">

                    <div className="
                      flex h-11 w-11
                      items-center justify-center
                      rounded-lg
                      bg-blue-600/10
                      text-blue-400
                      transition
                      group-hover:bg-blue-600
                      group-hover:text-white
                    ">
                      +
                    </div>

                    <div>

                      <h4 className="font-semibold">
                        Add Target
                      </h4>

                      <p className="mt-1 text-sm text-slate-500">
                        Register a domain, IP address or URL
                      </p>

                    </div>

                  </div>

                </button>


                {/* New Scan */}
                <button
                  onClick={() => navigate("/scans")}
                  className="
                    group rounded-xl
                    border border-slate-800
                    bg-slate-900
                    p-6
                    text-left
                    transition
                    hover:border-blue-600/50
                    hover:bg-slate-900/80
                  "
                >

                  <div className="flex items-center gap-4">

                    <div className="
                      flex h-11 w-11
                      items-center justify-center
                      rounded-lg
                      bg-blue-600/10
                      text-blue-400
                      transition
                      group-hover:bg-blue-600
                      group-hover:text-white
                    ">
                      ⌁
                    </div>

                    <div>

                      <h4 className="font-semibold">
                        Start Assessment
                      </h4>

                      <p className="mt-1 text-sm text-slate-500">
                        Start a vulnerability assessment
                      </p>

                    </div>

                  </div>

                </button>

              </div>

            </div>


            {/* =================================================
                WELCOME
            ================================================== */}
            <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-8">

              <h3 className="text-xl font-semibold">
                Welcome to W-Vuln
              </h3>

              <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">
                Red Team Vulnerability Assessment Platform for
                authorized security testing, vulnerability
                discovery, security analysis, and automated
                reporting.
              </p>

            </div>


            {/* =================================================
                ASSESSMENT WORKFLOW
            ================================================== */}
            <div className="mt-8">

              <h3 className="mb-5 text-lg font-semibold">
                Assessment Workflow
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">

                {/* Step 1 */}
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">

                  <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-sm font-semibold">
                    01
                  </div>

                  <h4 className="font-semibold">
                    Add Target
                  </h4>

                  <p className="mt-2 text-sm leading-5 text-slate-500">
                    Register the authorized target for assessment.
                  </p>

                </div>


                {/* Step 2 */}
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">

                  <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-sm font-semibold">
                    02
                  </div>

                  <h4 className="font-semibold">
                    Run Scan
                  </h4>

                  <p className="mt-2 text-sm leading-5 text-slate-500">
                    Execute the selected assessment modules.
                  </p>

                </div>


                {/* Step 3 */}
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">

                  <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-sm font-semibold">
                    03
                  </div>

                  <h4 className="font-semibold">
                    Analyze Findings
                  </h4>

                  <p className="mt-2 text-sm leading-5 text-slate-500">
                    Review and analyze discovered vulnerabilities.
                  </p>

                </div>


                {/* Step 4 */}
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">

                  <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-sm font-semibold">
                    04
                  </div>

                  <h4 className="font-semibold">
                    Generate Report
                  </h4>

                  <p className="mt-2 text-sm leading-5 text-slate-500">
                    Generate and distribute the assessment report.
                  </p>

                </div>

              </div>

            </div>

          </div>

        </main>

   

    </div>
  );
}

export default Dashboard;