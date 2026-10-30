
import logging
import shutil
import subprocess
import time
import requests
from concurrent.futures import ThreadPoolExecutor, as_completed
from zapv2 import ZAPv2


logger = logging.getLogger(__name__)


# =========================================================
# Standard Result
# =========================================================

def make_result(status, output="", error="", **extra):
    return {
        "status": status,
        "output": output or "",
        "error": error or "",
        **extra,
    }


# =========================================================
# Generic Command Runner
# No fixed execution timeout
# =========================================================

def run_command(command):
    if not command:
        return make_result(
            "error",
            error="No command provided.",
        )

    if not shutil.which(command[0]):
        return make_result(
            "error",
            error=f"{command[0]} is not installed.",
        )

    try:
        logger.info("Starting command: %s", command[0])

        # Wait until the command finishes or returns an error.
        # No fixed timeout is applied.
        process = subprocess.run(
            command,
            capture_output=True,
            text=True,
            check=False,
        )

        stdout = process.stdout or ""
        stderr = process.stderr or ""

        if process.returncode != 0:
            error_text = stderr.strip() or (
                f"{command[0]} exited with code "
                f"{process.returncode}."
            )

            logger.error(
                "%s failed (exit code %s): %s",
                command[0],
                process.returncode,
                error_text,
            )

            return make_result(
                "error",
                output=stdout.strip(),
                error=error_text,
            )

        logger.info("Completed command: %s", command[0])

        return make_result(
            "completed",
            output=stdout.strip(),
        )

    except Exception as exc:
        logger.exception(
            "Unexpected error running %s",
            command[0],
        )

        return make_result(
            "error",
            error=f"{command[0]}: {exc}",
        )


# =========================================================
# Target Helpers
# =========================================================

def normalize_target(target):
    target = target.strip()

    if target.startswith(("http://", "https://")):
        return target

    return f"http://{target}"


def get_hostname(target):
    from urllib.parse import urlsplit

    normalized = normalize_target(target)
    return urlsplit(normalized).hostname or ""


# =========================================================
# Scanner Functions
# =========================================================

def run_whatweb(target):
    return run_command([
        "whatweb",
        "--color=never",
        normalize_target(target),
    ])


def run_nmap(target):
    hostname = get_hostname(target)

    if not hostname:
        return make_result(
            "error",
            error="Invalid target hostname.",
        )

    return run_command([
        "nmap",
        "-Pn",
        "-sV",
        hostname,
    ])


def run_dnsenum(target):
    hostname = get_hostname(target)

    if not hostname:
        return make_result(
            "error",
            error="Invalid target hostname.",
        )

    return run_command([
        "dnsenum",
        "--noreverse",
        hostname,
    ])


def run_dirb(target):
    return run_command([
        "dirb",
        normalize_target(target),
    ])


def run_wafw00f(target):
    return run_command([
        "wafw00f",
        normalize_target(target),
    ])


def run_nuclei(target):
    return run_command([
        "nuclei",
        "-u",
        normalize_target(target),
    ])


def run_nikto(target):
    return run_command([
        "nikto",
        "-h",
        normalize_target(target),
    ])


# =========================================================
# OWASP ZAP
# No fixed Spider or Active Scan timeout
# =========================================================

def run_zap(target, api_key):
    """
    OWASP ZAP scan flow:
    1. Connect to ZAP API
    2. Send target request through ZAP proxy
    3. Verify target is visible in ZAP Sites
    4. Run Spider Scan
    5. Run Active Scan
    6. Retrieve alerts

    Returns:
        {
            "status": "completed" | "error" | "skipped",
            "output": str,
            "error": str,
            "alerts": list,
        }
    """

    if not api_key or not api_key.strip():
        return {
            "status": "skipped",
            "output": "",
            "error": "ZAP API key was not provided.",
            "alerts": [],
        }

    target = (target or "").strip().rstrip("/")

    if not target.startswith(("http://", "https://")):
        return {
            "status": "error",
            "output": "",
            "error": f"Invalid target URL: {target!r}",
            "alerts": [],
        }

    zap_proxy = "http://127.0.0.1:8080"

    proxies = {
        "http": zap_proxy,
        "https": zap_proxy,
    }

    poll_interval = 3
    max_wait_seconds = 900

    def wait_for_scan(get_status, scan_id, scan_name):
        start_time = time.monotonic()

        while True:
            if time.monotonic() - start_time > max_wait_seconds:
                raise TimeoutError(
                    f"{scan_name} exceeded "
                    f"{max_wait_seconds} seconds."
                )

            raw_status = get_status(scan_id)

            logger.info(
                "ZAP %s progress: %r%%",
                scan_name,
                raw_status,
            )

            if not str(raw_status).isdigit():
                raise RuntimeError(
                    f"Invalid ZAP {scan_name} status: "
                    f"{raw_status!r}"
                )

            progress = int(raw_status)

            if progress >= 100:
                logger.info("ZAP %s completed.", scan_name)
                return

            time.sleep(poll_interval)

    try:
        # 1. Connect to ZAP API
        logger.info("Connecting to ZAP API: %s", zap_proxy)

        zap = ZAPv2(
            apikey=api_key.strip(),
            proxies=proxies,
        )

        version = zap.core.version
        logger.info("Connected to ZAP version: %s", version)

        # 2. Send target request through the ZAP proxy
        logger.info("Checking target through ZAP proxy: %s", target)

        response = requests.get(
            target,
            proxies=proxies,
            timeout=15,
            allow_redirects=True,
        )

        logger.info(
            "ZAP target response: HTTP %s, final URL: %s",
            response.status_code,
            response.url,
        )

        # 3. Verify target appears in ZAP Sites
        sites = zap.core.sites
        logger.info("ZAP sites before Spider: %r", sites)

        target_origin = (
            response.url.split("/", 3)[0]
            + "//"
            + response.url.split("/", 3)[2]
        )

        site_found = any(
            site.rstrip("/") == target.rstrip("/")
            or site.rstrip("/") == target_origin.rstrip("/")
            for site in sites
        )

        if not site_found:
            raise RuntimeError(
                f"Target not found in ZAP Sites. "
                f"Target={target!r}, sites={sites!r}"
            )

        # 4. Start Spider Scan
        logger.info("Starting ZAP Spider: %s", target)

        spider_id = zap.spider.scan(target)

        logger.info("ZAP Spider ID: %r", spider_id)

        if not str(spider_id).isdigit():
            raise RuntimeError(
                f"ZAP Spider could not start. "
                f"Returned ID: {spider_id!r}"
            )

        wait_for_scan(
            zap.spider.status,
            spider_id,
            "Spider",
        )

        logger.info(
            "ZAP sites after Spider: %r",
            zap.core.sites,
        )

        # 5. Start Active Scan
        logger.info("Starting ZAP Active Scan: %s", target)

        active_scan_id = zap.ascan.scan(target)

        logger.info(
            "ZAP Active Scan ID: %r",
            active_scan_id,
        )

        if not str(active_scan_id).isdigit():
            raise RuntimeError(
                f"ZAP Active Scan could not start. "
                f"Returned ID: {active_scan_id!r}. "
                f"Target: {target!r}. "
                f"Sites: {zap.core.sites!r}"
            )

        wait_for_scan(
            zap.ascan.status,
            active_scan_id,
            "Active Scan",
        )

        logger.info("ZAP Active Scan completed: %s", target)

        # 6. Retrieve alerts
        alerts = zap.core.alerts(baseurl=target)

        logger.info(
            "Retrieved %s ZAP alerts for %s",
            len(alerts),
            target,
        )

        return {
            "status": "completed",
            "output": "",
            "error": "",
            "alerts": alerts,
        }

    except Exception as exc:
        logger.exception("ZAP scan failed for %s", target)

        return {
            "status": "error",
            "output": "",
            "error": str(exc),
            "alerts": [],
        }

# =========================================================
# Complete Vulnerability Assessment
# Run only 2 scanners concurrently per group
# =========================================================

def run_scan(target, zap_api_key=""):
    normalized_target = normalize_target(target)

    scanner_groups = [
        {
            
            "whatweb": lambda: run_whatweb(normalized_target),
             "zap": lambda: run_zap(
                            normalized_target,
                            zap_api_key,
                        ),
        },
        {
            "dnsenum": lambda: run_dnsenum(normalized_target),
            "wafw00f": lambda: run_wafw00f(normalized_target),
        },
        {
            "dirb": lambda: run_dirb(normalized_target),
            "nuclei": lambda: run_nuclei(normalized_target),
        },
        {
           
            "nmap": lambda: run_nmap(normalized_target),
            "nikto": lambda: run_nikto(normalized_target),
        },
    ]

    results = {}

    # Only two scanners run concurrently.
    # The next group starts after both current tasks finish.
    for group_index, group in enumerate(
        scanner_groups,
        start=1,
    ):
        logger.info(
            "Starting scanner group %s",
            group_index,
        )

        with ThreadPoolExecutor(
            max_workers=2,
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
                    logger.exception(
                        "Scanner %s failed unexpectedly.",
                        name,
                    )

                    results[name] = make_result(
                        "error",
                        error=str(exc),
                        **(
                            {"alerts": []}
                            if name == "zap"
                            else {}
                        ),
                    )

        logger.info(
            "Finished scanner group %s",
            group_index,
        )

    # Keep output in a predictable order.
    scanner_order = [
        "whatweb",
        "nmap",
        "dnsenum",
        "dirb",
        "wafw00f",
        "nuclei",
        "zap",
        "nikto",
    ]

    results = {
        name: results.get(
            name,
            make_result(
                "error",
                error="No result returned.",
                **(
                    {"alerts": []}
                    if name == "zap"
                    else {}
                ),
            ),
        )
        for name in scanner_order
    }

    # Collect scanner errors without discarding
    # successful results from other scanners.
    failed = [
        name
        for name, result in results.items()
        if result.get("status") == "error"
    ]

    overall_status = (
        "completed_with_errors"
        if failed
        else "completed"
    )

    return {
        "target": target,
        "status": overall_status,
        **results,
        "errors": failed,
    }
