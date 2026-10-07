import smtplib

from email.message import EmailMessage


class EmailDeliveryError(Exception):
    pass


def send_email_report(
    smtp_host,
    smtp_port,
    username,
    password,
    recipients,
    subject,
    body,
    use_tls=True,
):
    if not smtp_host:
        raise EmailDeliveryError(
            "SMTP host is not configured."
        )

    if not username:
        raise EmailDeliveryError(
            "SMTP username is not configured."
        )

    if not password:
        raise EmailDeliveryError(
            "SMTP password is not configured."
        )

    if not recipients:
        raise EmailDeliveryError(
            "No email recipients configured."
        )

    message = EmailMessage()

    message["Subject"] = subject
    message["From"] = username
    message["To"] = ", ".join(
        recipients
    )

    message.set_content(body)

    try:
        with smtplib.SMTP(
            smtp_host,
            smtp_port,
            timeout=30,
        ) as server:

            if use_tls:
                server.starttls()

            server.login(
                username,
                password,
            )

            server.send_message(
                message
            )

    except Exception as exc:
        raise EmailDeliveryError(
            str(exc)
        )
def build_email_report(scan):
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
        "W-VULN SECURITY ASSESSMENT REPORT",
        "",
        f"Target: {target}",
        f"Risk Level: {risk}",
        f"Total Findings: {len(findings)}",
        "",
        "SUMMARY",
        "-------",
        summary,
        "",
        "FINDINGS",
        "--------",
    ]

    for index, finding in enumerate(
        findings,
        start=1,
    ):
        lines.extend(
            [
                "",
                f"{index}. "
                f"{finding.get('title', '')}",
                f"Severity: "
                f"{finding.get('severity', 'Informational')}",
                f"Status: "
                f"{finding.get('status') or 'Open'}",
                f"Affected URL / Path: "
                f"{finding.get('url_path') or 'N/A'}",
                f"CVE: "
                f"{finding.get('cve') or 'N/A'}",
                "",
                "Description:",
                finding.get(
                    "description",
                    "",
                ),
                "",
                "Impact:",
                finding.get(
                    "impact",
                    "",
                ),
                "",
                "Recommendation:",
                finding.get(
                    "recommendation",
                    "",
                ),
            ]
        )

    return "\n".join(lines)