import html

import requests

from .reports import (
    build_word_report,
    build_excel_report,
)


class TelegramError(Exception):
    pass


# ============================================================
# TELEGRAM MESSAGE
# ============================================================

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
            timeout=180,
        )

        data = response.json()

    except Exception as exc:
        raise TelegramError(str(exc))

    if not response.ok or not data.get("ok"):
        raise TelegramError(
            data.get(
                "description",
                "Telegram message failed.",
            )
        )

    return data


# ============================================================
# TELEGRAM DOCUMENT
# ============================================================

def send_telegram_document(
    bot_token,
    chat_id,
    file_content,
    filename,
    content_type,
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
        f"bot{bot_token}/sendDocument"
    )

    try:

        response = requests.post(
            url,
            data={
                "chat_id": chat_id,
            },
            files={
                "document": (
                    filename,
                    file_content,
                    content_type,
                )
            },
            timeout=180,
        )

        data = response.json()

    except Exception as exc:
        raise TelegramError(str(exc))

    if not response.ok or not data.get("ok"):
        raise TelegramError(
            data.get(
                "description",
                "Telegram document upload failed.",
            )
        )

    return data


# ============================================================
# BUILD SHORT TELEGRAM SUMMARY
# ============================================================

def build_telegram_report(scan):

    analysis = scan.ai_analysis or {}

    target = (
        analysis.get("target")
        or scan.target.name
        or "Unknown Target"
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

    # --------------------------------------------------------
    # Count findings by severity
    # --------------------------------------------------------

    critical = 0
    high = 0
    medium = 0
    low = 0
    informational = 0

    for finding in findings:

        severity = (
            finding.get("severity")
            or "Informational"
        ).lower()

        if severity == "critical":
            critical += 1

        elif severity == "high":
            high += 1

        elif severity == "medium":
            medium += 1

        elif severity == "low":
            low += 1

        else:
            informational += 1

    # --------------------------------------------------------
    # Short summary
    # --------------------------------------------------------

    lines = [
        "<b>🔐 W-VULN SECURITY REPORT</b>",
        "",
        f"<b>Target:</b> "
        f"{html.escape(str(target))}",
        f"<b>Risk:</b> "
        f"{html.escape(str(risk))}",
        f"<b>Total Vulnerabilities:</b> "
        f"{len(findings)}",
        "",
        "<b>📊 Severity Summary</b>",
        f"🔴 Critical: {critical}",
        f"🟠 High: {high}",
        f"🟡 Medium: {medium}",
        f"🔵 Low: {low}",
        f"⚪ Informational: {informational}",
        "",
        "<b>📝 Summary</b>",
        html.escape(
            str(summary)
        ),
        "",
        
    ]

    # --------------------------------------------------------
    # Finding details
    # --------------------------------------------------------


    message = "\n".join(lines)

    # Telegram message limit
    return message[:3900]


# ============================================================
# SEND COMPLETE TELEGRAM REPORT
# ============================================================

def send_telegram_report(
    scan,
    bot_token,
    chat_id,
):
    """
    Send:

    1. Short summary + findings
    2. Word report
    3. Excel report
    """

    if not scan.ai_analysis:
        raise TelegramError(
            "AI analysis is not available."
        )

    # --------------------------------------------------------
    # 1. Send summary message
    # --------------------------------------------------------

    message = build_telegram_report(
        scan
    )

    send_telegram_message(
        bot_token=bot_token,
        chat_id=chat_id,
        message=message,
    )

    # --------------------------------------------------------
    # 2. Generate existing Word report
    # --------------------------------------------------------

    word_file = build_word_report(
        scan.ai_analysis
    )

    word_file.seek(0)

    send_telegram_document(
        bot_token=bot_token,
        chat_id=chat_id,
        file_content=word_file,
        filename=(
            f"{scan.target.name}"
            f"-security-report.docx"
        ),
        content_type=(
            "application/vnd.openxmlformats-officedocument."
            "wordprocessingml.document"
        ),
    )

    # --------------------------------------------------------
    # 3. Generate existing Excel report
    # --------------------------------------------------------

    excel_file = build_excel_report(
        scan.ai_analysis
    )

    excel_file.seek(0)

    send_telegram_document(
        bot_token=bot_token,
        chat_id=chat_id,
        file_content=excel_file,
        filename=(
            f"{scan.target.name}"
            f"-security-report.xlsx"
        ),
        content_type=(
            "application/vnd.openxmlformats-officedocument."
            "spreadsheetml.sheet"
        ),
    )

    return {
        "status": "sent",
        "message": True,
        "word": True,
        "excel": True,
    }