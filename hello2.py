

import os
import sys
import time
import requests
from zapv2 import ZAPv2

# -----------------------------
# Configuration
# -----------------------------
ZAP_PROXY = "http://127.0.0.1:8080"
TARGET = "http://127.0.0.1:9090"
API_KEY = os.environ.get("ZAP_API_KEY", "").strip()

PROXIES = {
    "http": ZAP_PROXY,
    "https": ZAP_PROXY,
}

POLL_INTERVAL = 3
MAX_WAIT_SECONDS = 900


def wait_for_scan(get_status, scan_id, scan_name):
    """Wait for a ZAP scan to finish, with a timeout."""
    start = time.monotonic()

    while True:
        if time.monotonic() - start > MAX_WAIT_SECONDS:
            raise TimeoutError(
                f"{scan_name} exceeded {MAX_WAIT_SECONDS} seconds"
            )

        raw_status = get_status(scan_id)
        print(f"{scan_name} progress: {raw_status}%")

        if not str(raw_status).isdigit():
            raise RuntimeError(
                f"Invalid {scan_name} status: {raw_status!r}"
            )

        progress = int(raw_status)

        if progress >= 100:
            print(f"{scan_name} completed.")
            return

        time.sleep(POLL_INTERVAL)


def main():
    if not API_KEY:
        sys.exit(
            "ERROR: Set the ZAP_API_KEY environment variable first."
        )

    # 1. Connect to ZAP
    print("\n[1] Connecting to ZAP...")

    zap = ZAPv2(
        apikey=API_KEY,
        proxies=PROXIES,
    )

    version = zap.core.version
    print("ZAP version:", version)

    # 2. Check target through ZAP proxy
    print("\n[2] Checking target through ZAP proxy...")

    try:
        response = requests.get(
            TARGET,
            proxies=PROXIES,
            timeout=15,
        )
        print("HTTP status:", response.status_code)
        print("Final URL:", response.url)
    except requests.RequestException as exc:
        raise RuntimeError(
            f"Cannot reach target through ZAP proxy: {exc}"
        ) from exc

    # 3. Confirm ZAP has observed the target
    print("\n[3] Checking ZAP Sites...")

    sites = zap.core.sites
    print("Sites:", sites)

    if not any(
        site.rstrip("/") == TARGET.rstrip("/")
        for site in sites
    ):
        raise RuntimeError(
            f"Target not found in ZAP Sites: {TARGET}. "
            f"Sites returned: {sites!r}"
        )

    # 4. Start Spider
    print("\n[4] Starting Spider...")

    spider_id = zap.spider.scan(TARGET)
    print("Spider ID:", repr(spider_id))

    if not str(spider_id).isdigit():
        raise RuntimeError(
            f"Spider could not start: {spider_id!r}"
        )

    wait_for_scan(
        zap.spider.status,
        spider_id,
        "Spider",
    )

    print("Sites after Spider:", zap.core.sites)

    # 5. Start Active Scan
    print("\n[5] Starting Active Scan...")

    active_scan_id = zap.ascan.scan(TARGET)
    print("Active Scan ID:", repr(active_scan_id))

    if not str(active_scan_id).isdigit():
        raise RuntimeError(
            f"Active Scan could not start: "
            f"{active_scan_id!r}. Target={TARGET!r}"
        )

    wait_for_scan(
        zap.ascan.status,
        active_scan_id,
        "Active Scan",
    )

    # 6. Retrieve alerts
    print("\n[6] Retrieving alerts...")

    alerts = zap.core.alerts(baseurl=TARGET)
    print("Total alerts:", len(alerts))

    for index, alert in enumerate(alerts, start=1):
        print(f"\n--- Alert {index} ---")
        print("Name:", alert.get("name"))
        print("Risk:", alert.get("risk"))
        print("URL:", alert.get("url"))
        print("Description:", alert.get("description"))

    print("\nZAP test completed successfully.")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"\nTEST FAILED: {exc}", file=sys.stderr)
        sys.exit(1)

