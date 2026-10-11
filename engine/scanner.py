import shutil
import subprocess
import time

from zapv2 import ZAPv2
from concurrent.futures import ThreadPoolExecutor, as_completed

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


from concurrent.futures import ThreadPoolExecutor, as_completed


def run_scan(target, zap_api_key=""):
    normalized_target = normalize_target(target)

    scanner_groups = [
        {
            "nikto": lambda: run_nikto(target),
            "whatweb": lambda: run_whatweb(target),
            "dnsenum": lambda: run_dnsenum(target),
        },
        {
            "wafw00f": lambda: run_wafw00f(target),
            "dirb": lambda: run_dirb(target),
            "nuclei": lambda: run_nuclei(target),
        },
        {
            "zap": lambda: run_zap(
                normalized_target, zap_api_key
            ),
            "nmap": lambda: run_nmap(target),
        },
    ]

    results = {}

    for group in scanner_groups:
        with ThreadPoolExecutor(
            max_workers=len(group)
        ) as executor:
            futures = {
                executor.submit(func): name
                for name, func in group.items()
            }

            for future in as_completed(futures):
                name = futures[future]

                try:
                    results[name] = future.result()
                except Exception as exc:
                    results[name] = {
                        "status": "error",
                        "output": "",
                        "error": str(exc),
                    }

    # Preserve a predictable order in the final JSON.
    scanner_order = [
        "whatweb", "nmap", "dnsenum", "dirb",
        "wafw00f", "nuclei", "zap", "nikto",
    ]

    results = {
        name: results[name]
        for name in scanner_order
    }

    failed = [
        name for name, result in results.items()
        if result.get("status") == "error"
    ]

    # Skipped tools are not treated as scan failures.
    overall_status = (
        "completed_with_errors" if failed else "completed"
    )

    return {
        "target": target,
        "status": overall_status,
        **results,
        "errors": failed,
    }
