import requests


class TelegramError(Exception):
    pass


def send_telegram_message(
    bot_token,
    chat_id,
    message,
):
    if not bot_token:
        raise TelegramError(
            "Telegram bot token is not configured."
        )

    if not chat_id:
        raise TelegramError(
            "Telegram chat ID is not configured."
        )

    url = (
        f"https://api.telegram.org/"
        f"bot{bot_token}/sendMessage"
    )

    payload = {
        "chat_id": chat_id,
        "text": message,
        "parse_mode": "HTML",
    }

    try:
        response = requests.post(
            url,
            json=payload,
            timeout=30,
        )

        data = response.json()

    except Exception as exc:
        raise TelegramError(
            str(exc)
        )

    if not response.ok or not data.get("ok"):
        raise TelegramError(
            data.get(
                "description",
                "Telegram message failed.",
            )
        )

    return data
def build_telegram_report(scan):
    analysis = scan.ai_analysis or {}

    target = (
        analysis.get("target")
        or scan.target.name
    )

    risk = (
        analysis.get("risk_level")
        or "N/A"
    )

    summary = (
        analysis.get("summary")
        or analysis.get("executive_summary")
        or "No summary available."
    )

    findings = (
        analysis.get("findings")
        or []
    )

    lines = [
        "<b>W-VULN SECURITY REPORT</b>",
        "",
        f"<b>Target:</b> {target}",
        f"<b>Risk:</b> {risk}",
        f"<b>Findings:</b> {len(findings)}",
        "",
        "<b>Summary</b>",
        summary,
        "",
    ]

    for index, finding in enumerate(
        findings,
        start=1,
    ):
        title = finding.get(
            "title",
            "Untitled finding",
        )

        severity = finding.get(
            "severity",
            "Informational",
        )

        status = finding.get(
            "status"
        ) or "Open"

        url_path = finding.get(
            "url_path"
        ) or "N/A"

        lines.extend(
            [
                f"<b>{index}. {title}</b>",
                f"Severity: {severity}",
                f"Status: {status}",
                f"Path: {url_path}",
                "",
            ]
        )

    message = "\n".join(lines)

    # Telegram message limit protection
    return message[:3900]