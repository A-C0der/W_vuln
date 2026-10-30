
import requests
from zapv2 import ZAPv2

ZAP_PROXY = "http://127.0.0.1:8080"
TARGET = "http://127.0.0.1:9090"
API_KEY = "78knoeuh090u33s7h4afd1l7qd"

proxies = {
    "http": ZAP_PROXY,
    "https": ZAP_PROXY,
}

# ZAP API connection
zap = ZAPv2(
    apikey=API_KEY,
    proxies=proxies,
)

# Send target request through ZAP proxy
try:
    response = requests.get(
        TARGET,
        proxies=proxies,
        timeout=15,
    )
    print("Target status:", response.status_code)
    print("Final URL:", response.url)

except requests.RequestException as exc:
    print("Target request failed:", exc)

# Check sites known to ZAP
print("Sites in ZAP:", zap.core.sites)
