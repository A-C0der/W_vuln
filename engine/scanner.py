import shutil
import subprocess
import time

from zapv2 import ZAPv2


# =========================================================
# Generic Command Runner
# =========================================================

def run_command(command, timeout=180):
    if not command:
        return {
            "status": "error",
            "output": "",
            "error": "No command was provided.",
        }

    if not shutil.which(command[0]):
        return {
            "status": "error",
            "output": "",
            "error": f"{command[0]} is not installed.",
        }

    try:
        process = subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=timeout,
            check=False,
        )

        if process.returncode != 0:
            return {
                "status": "error",
                "output": process.stdout.strip(),
                "error": (
                    process.stderr.strip()
                    or f"{command[0]} scan failed."
                ),
            }

        return {
            "status": "completed",
            "output": process.stdout.strip(),
            "error": "",
        }

    except subprocess.TimeoutExpired:
        return {
            "status": "error",
            "output": "",
            "error": (
                f"{command[0]} scan timed out."
            ),
        }

    except Exception as exc:
        return {
            "status": "error",
            "output": "",
            "error": str(exc),
        }


# =========================================================
# Target Helpers
# =========================================================

def normalize_target(target):
    target = target.strip()

    if target.startswith(
        ("http://", "https://")
    ):
        return target

    return f"http://{target}"


def get_hostname(target):
    target = target.strip()

    if target.startswith(
        ("http://", "https://")
    ):
        target = target.split(
            "://",
            1
        )[1]

    return (
        target
        .split("/", 1)[0]
        .split(":", 1)[0]
    )


# =========================================================
# WhatWeb
# =========================================================

def run_whatweb(target):
    return run_command(
        [
            "whatweb",
            "--color=never",
            normalize_target(target),
        ],
       
    )


# =========================================================
# Nmap
# =========================================================

def run_nmap(target):
    hostname = get_hostname(target)

    return run_command(
        [
            "nmap",
            "-Pn",
            "-sV",
            hostname,
        ],
       
    )


# =========================================================
# DNSenum
# =========================================================

def run_dnsenum(target):
    hostname = get_hostname(target)

    return run_command(
        [
            "dnsenum",
            "--noreverse",
            hostname,
        ],
       
    )


# =========================================================
# DIRB
# =========================================================

def run_dirb(target):
    return run_command(
        [
            "dirb",
            normalize_target(target),
        ],
       
    )


# =========================================================
# WAFW00F
# =========================================================

def run_wafw00f(target):
    return run_command(
        [
            "wafw00f",
            normalize_target(target),
        ],
      
    )


# =========================================================
# Nuclei
# =========================================================

def run_nuclei(target):
    return run_command(
        [
            "nuclei",
            "-u",
            normalize_target(target),
        ],
       
    )


# =========================================================
# Nikto
# =========================================================

def run_nikto(target):
    return run_command(
        [
            "nikto",
            "-h",
            normalize_target(target),
        ],
       
    )


# =========================================================
# OWASP ZAP
# =========================================================

def run_zap(target, api_key):
    """
    OWASP ZAP flow:

    1. Spider
    2. Wait for Spider completion
    3. Active Scan
    4. Wait for Active Scan completion
    5. Retrieve Alerts

    If no API key is supplied, ZAP is skipped.
    """

    if not api_key or not api_key.strip():
        return {
            "status": "skipped",
            "output": "",
            "error": (
                "ZAP API key was not provided."
            ),
            "alerts": [],
        }

    try:
        zap = ZAPv2(
            apikey=api_key.strip(),
            proxies={
                "http": "http://127.0.0.1:8080",
                "https": "http://127.0.0.1:8080",
            },
        )

        # -------------------------------------------------
        # Spider Scan
        # -------------------------------------------------

        scan_id = zap.spider.scan(target)

        while int(
            zap.spider.status(scan_id)
        ) < 100:
            time.sleep(1)

        # -------------------------------------------------
        # Active Scan
        # -------------------------------------------------

        active_scan_id = zap.ascan.scan(target)

        while int(
            zap.ascan.status(active_scan_id)
        ) < 100:
            time.sleep(5)

        # -------------------------------------------------
        # Alerts
        # -------------------------------------------------

        alerts = zap.core.alerts(
            baseurl=target
        )

        return {
            "status": "completed",
            "output": "",
            "error": "",
            "alerts": alerts,
        }

    except Exception as exc:
        return {
            "status": "error",
            "output": "",
            "error": str(exc),
            "alerts": [],
        }


# =========================================================
# Complete Vulnerability Assessment
# =========================================================

def run_scan(
    target,
    zap_api_key="",
):
    """
    Run the vulnerability assessment.

    Scanner order:

    1. WhatWeb
    2. Nmap
    3. DNSenum
    4. DIRB
    5. WAFW00F
    6. Nuclei
    7. ZAP
    8. Nikto
    """

    whatweb = run_whatweb(target)

    nmap = run_nmap(target)

    dnsenum = run_dnsenum(target)

    dirb = run_dirb(target)

    wafw00f = run_wafw00f(target)

    nuclei = run_nuclei(target)

    zap = run_zap(
        normalize_target(target),
        zap_api_key,
    )

    nikto = run_nikto(target)

    scanners = {
        "whatweb": whatweb,
        "nmap": nmap,
        "dnsenum": dnsenum,
        "dirb": dirb,
        "wafw00f": wafw00f,
        "nuclei": nuclei,
        "zap": zap,
        "nikto": nikto,
    }

    failed = []

    for name, scanner_result in scanners.items():

        if scanner_result.get(
            "status"
        ) == "error":
            failed.append(name)

    if failed:
        overall_status = (
            "completed_with_errors"
        )
    else:
        overall_status = "completed"

    return {
        "target": target,

        "status": overall_status,

        "whatweb": whatweb,

        "nmap": nmap,

        "dnsenum": dnsenum,

        "dirb": dirb,

        "wafw00f": wafw00f,

        "nuclei": nuclei,

        "zap": zap,

        "nikto": nikto,

        "errors": failed,
    }