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
    attachments=None,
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

    # =====================================================
    # ATTACHMENTS
    # =====================================================

    if attachments:

        for attachment in attachments:

            filename = attachment[0]
            file_content = attachment[1]
            content_type = attachment[2]

            if not file_content:
                continue

            maintype, subtype = (
                content_type.split(
                    "/",
                    1,
                )
            )

            message.add_attachment(
                file_content,
                maintype=maintype,
                subtype=subtype,
                filename=filename,
            )

    # =====================================================
    # SMTP
    # =====================================================

    try:

        with smtplib.SMTP(
            smtp_host,
            smtp_port,
            timeout=600,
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

    analysis = (
        scan.ai_analysis or {}
    )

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

    critical = 0
    high = 0
    medium = 0
    low = 0
    informational = 0

    for finding in findings:
        if not isinstance(finding, dict):
            continue

        severity = (
        finding.get("severity")
        or "Informational"
    ).strip().lower()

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
    lines = [
        "W-VULN SECURITY ASSESSMENT REPORT",
        "",
        f"Target: {target}",
        f"Risk Level: {risk}",
        f"Total Findings: {len(findings)}",
        "",
        "SEVERITY SUMMARY",
    "---------------",
    f"🔴 Critical: {critical}",
    f"🟠 High: {high}",
    f"🟡 Medium: {medium}",
    f"🔵 Low: {low}",
    f"⚪ Informational: {informational}",
        "SUMMARY",
        "-------",
        summary,
        "",
        "FINDINGS",
        "--------",
    ]
    return "\n".join(lines)