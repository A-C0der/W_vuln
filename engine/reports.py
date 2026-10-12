from io import BytesIO
from datetime import datetime

from openpyxl import Workbook
from openpyxl.styles import (
    Font,
    Alignment,
    Border,
    Side,
)
from openpyxl.utils import get_column_letter

from docx import Document
from docx.shared import Pt, Inches
from docx.enum.text import (
    WD_ALIGN_PARAGRAPH,
)
from docx.enum.table import (
    WD_TABLE_ALIGNMENT,
    WD_CELL_VERTICAL_ALIGNMENT,
)
from docx.enum.section import WD_SECTION
from docx.oxml import OxmlElement
from docx.oxml.ns import qn


# =========================================================
# HELPERS
# =========================================================

def safe_value(value, default="N/A"):
    """
    Convert empty/null values into a readable value.
    """

    if value is None:
        return default

    if isinstance(value, str):
        value = value.strip()

        if not value:
            return default

    return value


def get_target_data(analysis):
    """
    Return target information from AI analysis.
    """

    if not isinstance(analysis, dict):
        return {}

    target = analysis.get("target", {})

    if isinstance(target, str):
        return {
            "name": target
        }

    if not isinstance(target, dict):
        return {}

    return target


def get_findings(analysis):
    """
    Return vulnerability findings.
    """

    if not isinstance(analysis, dict):
        return []

    findings = analysis.get("findings", [])

    if not isinstance(findings, list):
        return []

    return findings


def get_risk_level(analysis):
    """
    Get overall risk level.
    """

    if not isinstance(analysis, dict):
        return "Informational"

    return safe_value(
        analysis.get("risk_level")
        or analysis.get("risk")
        or analysis.get("overall_risk"),
        "Informational",
    )

def get_ip_address(analysis):
    if not isinstance(analysis, dict):
            return "IP Not Found"
    
    return safe_value(
            analysis.get("ip")
           
        )

def get_ports_info(analysis):
    if not isinstance(analysis, dict):
            return " "
    
    return safe_value(
            analysis.get("port")
           
        )

def get_server_info(analysis):
    if not isinstance(analysis, dict):
            return "Server not found "
    
    return safe_value(
            analysis.get("server")
           
        )

def get_tech_info(analysis):
    if not isinstance(analysis, dict):
            return "Not Detected"
    
    return safe_value(
            analysis.get("language")
           
        )

def get_firewall_info(analysis):
    if not isinstance(analysis, dict):
            return "Not Detected"
    
    return safe_value(
            analysis.get("firewall")
           
        )


def get_summary(analysis):
    """
    Get AI-generated security summary.
    """

    if not isinstance(analysis, dict):
        return "No security summary was provided."

    return safe_value(
        analysis.get("summary")
        or analysis.get("executive_summary")
        or analysis.get("overview"),
        "No security summary was provided.",
    )


def get_provider(analysis):
    """
    Get AI provider information.
    """

    if not isinstance(analysis, dict):
        return "N/A"

    return safe_value(
        analysis.get("provider"),
        "N/A",
    )


def get_severity_counts(findings):
    """
    Calculate severity statistics.
    """

    counts = {
        "Critical": 0,
        "High": 0,
        "Medium": 0,
        "Low": 0,
        "Informational": 0,
    }

    for finding in findings:

        if not isinstance(finding, dict):
            continue

        severity = str(
            finding.get(
                "severity",
                "Informational",
            )
        ).strip().title()

        if severity not in counts:
            severity = "Informational"

        counts[severity] += 1

    return counts


def set_cell_shading(cell, fill):
    """
    Apply background color to a Word table cell.
    """

    tc_pr = cell._tc.get_or_add_tcPr()

    shd = tc_pr.find(
        qn("w:shd")
    )

    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)

    shd.set(
        qn("w:fill"),
        fill,
    )


def set_cell_text_color(cell, color):
    """
    Apply font color to all text in a cell.
    """

    for paragraph in cell.paragraphs:

        for run in paragraph.runs:
            run.font.color.rgb = (
                __import__("docx")
                .shared.RGBColor.from_string(
                    color
                )
            )


def set_cell_margins(
    cell,
    top=100,
    start=120,
    bottom=100,
    end=120,
):
    """
    Set Word table cell margins.
    """

    tc = cell._tc

    tc_pr = tc.get_or_add_tcPr()

    tc_mar = tc_pr.first_child_found_in(
        "w:tcMar"
    )

    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)

    for margin, value in (
        ("top", top),
        ("start", start),
        ("bottom", bottom),
        ("end", end),
    ):
        node = tc_mar.find(
            qn(f"w:{margin}")
        )

        if node is None:
            node = OxmlElement(
                f"w:{margin}"
            )
            tc_mar.append(node)

        node.set(
            qn("w:w"),
            str(value),
        )

        node.set(
            qn("w:type"),
            "dxa",
        )


def set_repeat_table_header(row):
    """
    Repeat table header row on every page.
    """

    tr_pr = row._tr.get_or_add_trPr()

    tbl_header = OxmlElement(
        "w:tblHeader"
    )

    tbl_header.set(
        qn("w:val"),
        "true",
    )

    tr_pr.append(tbl_header)


def set_keep_with_next(paragraph):
    """
    Keep heading with following content.
    """

    p_pr = paragraph._p.get_or_add_pPr()

    keep_next = OxmlElement(
        "w:keepNext"
    )

    p_pr.append(keep_next)


def add_page_number(paragraph):
    """
    Add dynamic Word page number.
    """

    paragraph.alignment = (
        WD_ALIGN_PARAGRAPH.RIGHT
    )

    run = paragraph.add_run()

    fld_char1 = OxmlElement(
        "w:fldChar"
    )

    fld_char1.set(
        qn("w:fldCharType"),
        "begin",
    )

    instr_text = OxmlElement(
        "w:instrText"
    )

    instr_text.set(
        qn("xml:space"),
        "preserve",
    )

    instr_text.text = "PAGE"

    fld_char2 = OxmlElement(
        "w:fldChar"
    )

    fld_char2.set(
        qn("w:fldCharType"),
        "end",
    )

    run._r.append(
        fld_char1
    )

    run._r.append(
        instr_text
    )

    run._r.append(
        fld_char2
    )


def add_heading(
    document,
    text,
    level=1,
):
    """
    Add professional heading.
    """

    paragraph = document.add_heading(
        text,
        level=level,
    )

    set_keep_with_next(
        paragraph
    )

    return paragraph


def add_info_table(
    document,
    rows,
):
    """
    Create professional two-column information table.
    """

    table = document.add_table(
        rows=0,
        cols=2,
    )

    table.style = "Table Grid"

    table.alignment = (
        WD_TABLE_ALIGNMENT.CENTER
    )

    for label, value in rows:

        cells = table.add_row().cells

        cells[0].text = str(label)
        cells[1].text = str(
            safe_value(value)
        )

        cells[0].vertical_alignment = (
            WD_CELL_VERTICAL_ALIGNMENT.CENTER
        )

        cells[1].vertical_alignment = (
            WD_CELL_VERTICAL_ALIGNMENT.CENTER
        )

        set_cell_shading(
            cells[0],
            "E8EEF7",
        )

        set_cell_margins(
            cells[0]
        )

        set_cell_margins(
            cells[1]
        )

        for run in (
            cells[0]
            .paragraphs[0]
            .runs
        ):
            run.bold = True

    return table


def add_findings_summary_table(
    document,
    counts,
):
    """
    Add vulnerability severity summary.
    """

    table = document.add_table(
        rows=1,
        cols=3,
    )

    table.style = "Table Grid"

    table.alignment = (
        WD_TABLE_ALIGNMENT.CENTER
    )

    headers = [
        "Severity",
        "Count",
        "Risk Classification",
    ]

    header_cells = table.rows[0].cells

    for index, header in enumerate(
        headers
    ):

        header_cells[index].text = header

        set_cell_shading(
            header_cells[index],
            "1F2937",
        )

        for run in (
            header_cells[index]
            .paragraphs[0]
            .runs
        ):
            run.bold = True
            run.font.color.rgb = (
                __import__("docx")
                .shared.RGBColor(
                    255,
                    255,
                    255,
                )
            )

    set_repeat_table_header(
        table.rows[0]
    )

    severity_order = [
        "Critical",
        "High",
        "Medium",
        "Low",
        "Informational",
    ]

    for severity in severity_order:

        row = table.add_row()

        row.cells[0].text = severity
        row.cells[1].text = str(
            counts.get(
                severity,
                0,
            )
        )

        if severity == "Critical":
            classification = (
                "Immediate attention"
            )
        elif severity == "High":
            classification = (
                "High priority"
            )
        elif severity == "Medium":
            classification = (
                "Priority remediation"
            )
        elif severity == "Low":
            classification = (
                "Routine remediation"
            )
        else:
            classification = (
                "Informational"
            )

        row.cells[2].text = classification

        for cell in row.cells:
            set_cell_margins(cell)

    return table


def add_finding_detail(
    document,
    index,
    finding,
):
    """
    Add one detailed vulnerability finding.
    """

    title = safe_value(
        finding.get(
            "title"
        ),
        "Untitled Finding",
    )

    severity = safe_value(
        finding.get(
            "severity"
        ),
        "Informational",
    )

    status = safe_value(
        finding.get(
            "status"
        ),
        "Open",
    )

    url_path = (
        finding.get(
            "url_path"
        )
        or finding.get(
            "affected_url"
        )
        or finding.get(
            "url"
        )
        or "/*"
    )

    description = safe_value(
        finding.get(
            "description"
        )
    )

    cve = safe_value(
        finding.get(
            "cve"
        )
    )

    impact = safe_value(
        finding.get(
            "impact"
        )
    )

    recommendation = safe_value(
        finding.get(
            "recommendation"
        )
    )

    # -----------------------------------------------------
    # Finding heading
    # -----------------------------------------------------

    heading = add_heading(
        document,
        f"Finding {index:02d} — {title}",
        level=2,
    )

    heading.paragraph_format.space_before = Pt(
        14
    )

    heading.paragraph_format.space_after = Pt(
        6
    )

    # -----------------------------------------------------
    # Finding metadata
    # -----------------------------------------------------

    table = document.add_table(
        rows=0,
        cols=2,
    )

    table.style = "Table Grid"

    fields = [
        ("Title", title),
        ("Severity", severity),
        ("Status", status),
        ("Affected URL / Path", url_path),
        ("CVE", cve),
    ]

    for label, value in fields:

        cells = table.add_row().cells

        cells[0].text = label
        cells[1].text = str(value)

        set_cell_shading(
            cells[0],
            "E8EEF7",
        )

        for run in (
            cells[0]
            .paragraphs[0]
            .runs
        ):
            run.bold = True

        set_cell_margins(
            cells[0]
        )

        set_cell_margins(
            cells[1]
        )

    # -----------------------------------------------------
    # Description
    # -----------------------------------------------------

    paragraph = document.add_paragraph()

    run = paragraph.add_run(
        "Description"
    )

    run.bold = True

    paragraph.paragraph_format.space_before = Pt(
        8
    )

    document.add_paragraph(
        description
    )

    # -----------------------------------------------------
    # Impact
    # -----------------------------------------------------

    paragraph = document.add_paragraph()

    run = paragraph.add_run(
        "Impact"
    )

    run.bold = True

    paragraph.paragraph_format.space_before = Pt(
        6
    )

    document.add_paragraph(
        impact
    )

    # -----------------------------------------------------
    # Recommendation
    # -----------------------------------------------------

    paragraph = document.add_paragraph()

    run = paragraph.add_run(
        "Recommendation"
    )

    run.bold = True

    paragraph.paragraph_format.space_before = Pt(
        6
    )

    document.add_paragraph(
        recommendation
    )

    document.add_paragraph("")


# =========================================================
# WORD REPORT
# =========================================================

def build_word_report(
    analysis
):
    """
    Generate a professional Word security assessment report.
    """
 
    if not isinstance(
        analysis,
        dict
    ):
        analysis = {}

    document = Document()

    target = get_target_data(
        analysis
    )

    findings = get_findings(
        analysis
    )

    target_name = safe_value(
        target.get(
            "name"
        ),
        "Security Assessment",
    )


    

    risk_level = get_risk_level(
        analysis
    )

    ip_address = get_ip_address(analysis)

    summary = get_summary(
        analysis
    )

    get_ports = get_ports_info(analysis)

    get_server = get_server_info(analysis)


    get_tech = get_tech_info(analysis)

    get_firewall = get_firewall_info(analysis)
    provider = get_provider(
        analysis
    )

    severity_counts = (
        get_severity_counts(
            findings
        )
    )

    # -----------------------------------------------------
    # PAGE SETUP
    # -----------------------------------------------------

    section = document.sections[0]

    section.top_margin = Inches(
        0.65
    )

    section.bottom_margin = Inches(
        0.65
    )

    section.left_margin = Inches(
        0.75
    )

    section.right_margin = Inches(
        0.75
    )

    # -----------------------------------------------------
    # DEFAULT FONT
    # -----------------------------------------------------

    styles = document.styles

    normal_style = styles["Normal"]

    normal_style.font.name = (
        "Aptos"
    )

    normal_style.font.size = Pt(
        10
    )

    # -----------------------------------------------------
    # HEADER
    # -----------------------------------------------------

    header = section.header

    header_paragraph = (
        header.paragraphs[0]
    )

    header_paragraph.text = (
        "W-VULN  |  SECURITY ASSESSMENT"
    )

    header_paragraph.alignment = (
        WD_ALIGN_PARAGRAPH.RIGHT
    )

    for run in (
        header_paragraph.runs
    ):
        run.font.size = Pt(8)
        run.bold = True

    # -----------------------------------------------------
    # FOOTER
    # -----------------------------------------------------

    footer = section.footer

    footer_paragraph = (
        footer.paragraphs[0]
    )

    footer_paragraph.text = (
        "Confidential  |  W-VULN Security Assessment"
    )

    footer_paragraph.alignment = (
        WD_ALIGN_PARAGRAPH.LEFT
    )

    for run in (
        footer_paragraph.runs
    ):
        run.font.size = Pt(8)

    footer_page = footer.add_paragraph()

    footer_page.add_run(
        "Page "
    )

    add_page_number(
        footer_page
    )

    # -----------------------------------------------------
    # COVER PAGE
    # -----------------------------------------------------

    document.add_paragraph("")
    document.add_paragraph("")
    document.add_paragraph("")

    title = document.add_paragraph()

    title.alignment = (
        WD_ALIGN_PARAGRAPH.CENTER
    )

    run = title.add_run(
        "W-VULN"
    )

    run.bold = True
    run.font.size = Pt(30)

    subtitle = document.add_paragraph()

    subtitle.alignment = (
        WD_ALIGN_PARAGRAPH.CENTER
    )

    run = subtitle.add_run(
        "SECURITY ASSESSMENT REPORT"
    )

    run.bold = True
    run.font.size = Pt(18)

    document.add_paragraph("")

    target_paragraph = (
        document.add_paragraph()
    )

    target_paragraph.alignment = (
        WD_ALIGN_PARAGRAPH.CENTER
    )

    run = target_paragraph.add_run(
        target_name
    )

    run.bold = True
    run.font.size = Pt(20)

    document.add_paragraph("")
    document.add_paragraph("")

    metadata = document.add_table(
        rows=0,
        cols=2,
    )

    metadata.style = "Table Grid"

    metadata.alignment = (
        WD_TABLE_ALIGNMENT.CENTER
    )

    report_date = datetime.now().strftime(
        "%d %B %Y"
    )

    cover_data = [
        (
            "Assessment Date",
            report_date,
        ),
        (
            "Assessment Type",
            "Automated Web Security Assessment",
        ),
        (
            "Overall Risk",
            risk_level,
        ),
        (
            "Total Findings",
            len(findings),
        ),
    ]

    for label, value in cover_data:

        cells = metadata.add_row().cells

        cells[0].text = label
        cells[1].text = str(value)

        set_cell_shading(
            cells[0],
            "E8EEF7",
        )

        for run in (
            cells[0]
            .paragraphs[0]
            .runs
        ):
            run.bold = True

        set_cell_margins(
            cells[0]
        )

        set_cell_margins(
            cells[1]
        )

    document.add_paragraph("")
    document.add_paragraph("")

    confidentiality = document.add_paragraph()

    confidentiality.alignment = (
        WD_ALIGN_PARAGRAPH.CENTER
    )

    run = confidentiality.add_run(
        "CONFIDENTIAL"
    )

    run.bold = True
    run.font.size = Pt(11)

    note = document.add_paragraph()

    note.alignment = (
        WD_ALIGN_PARAGRAPH.CENTER
    )

    run = note.add_run(
        "This report contains security assessment "
        "information intended for authorized use only."
    )

    run.font.size = Pt(9)

    # -----------------------------------------------------
    # PAGE BREAK
    # -----------------------------------------------------

    document.add_page_break()

    # -----------------------------------------------------
    # 1. EXECUTIVE SUMMARY
    # -----------------------------------------------------

    add_heading(
        document,
        "1. Executive Summary",
        level=1,
    )

    document.add_paragraph(
        summary
    )

    document.add_paragraph(
        "The assessment findings presented in this "
        "report were generated from the available "
        "scanner evidence and AI-assisted security "
        "analysis. Each finding should be validated "
        "by an authorized security professional before "
        "production remediation decisions are made."
    )

    # -----------------------------------------------------
    # 2. RISK OVERVIEW
    # -----------------------------------------------------

    add_heading(
        document,
        "2. Risk Overview",
        level=1,
    )

    risk_paragraph = (
        document.add_paragraph()
    )

    risk_paragraph.add_run(
        "Overall Risk Level: "
    ).bold = True

    risk_paragraph.add_run(
        str(risk_level)
    )

    document.add_paragraph(
        "The following table summarizes the identified "
        "findings by severity."
    )

    add_findings_summary_table(
        document,
        severity_counts,
    )

    document.add_paragraph("")

    # -----------------------------------------------------
    # 3. TARGET INFORMATION
    # -----------------------------------------------------

    add_heading(
        document,
        "3. Target Information",
        level=1,
    )

    technologies = (get_tech,
        [],
    )

    if not isinstance(
        technologies,
        list,
    ):
        technologies = [
            str(technologies)
        ]

    ports = get_ports
    

    if not isinstance(
        ports,
        list,
    ):
        ports = []

    port_items = []

    for item in ports:

        if not isinstance(
            item,
            dict,
        ):
            continue

        port = item

        protocol = item.get(
            "protocol",
            "tcp",
        )

        service = item.get(
            "service",
            "unknown",
        )

        if port:
            port_items.append(
                f"{port}/{protocol} - {service}"
            )

    port_text = ", ".join(
        port_items
    )

    target_information = [
        (
            "Target",
            target_name,
        ),
        (
            "IP Address",
            ip_address,
        ),
        (
            "Ports / Services",
            get_ports,
        ),
        (
            "Server",
           get_server,
        ),
        (
            "Technologies",
                get_tech,
        ),
        (
            "Firewall",
            get_firewall,
        ),
    ]

    add_info_table(
        document,
        target_information,
    )

    document.add_paragraph("")

    # -----------------------------------------------------
    # 4. VULNERABILITY FINDINGS
    # -----------------------------------------------------

    add_heading(
        document,
        "4. Vulnerability Findings",
        level=1,
    )

    if not findings:

        document.add_paragraph(
            "No vulnerability findings were identified "
            "from the available assessment evidence."
        )

    else:

        document.add_paragraph(
            f"A total of {len(findings)} finding(s) "
            "were identified during the assessment."
        )

        for index, finding in enumerate(
            findings,
            start=1,
        ):

            if not isinstance(
                finding,
                dict,
            ):
                continue

            add_finding_detail(
                document,
                index,
                finding,
            )

    # -----------------------------------------------------
    # 5. REMEDIATION SUMMARY
    # -----------------------------------------------------

    add_heading(
        document,
        "5. Remediation Summary",
        level=1,
    )

    if findings:

        document.add_paragraph(
            "The following remediation actions are "
            "recommended based on the identified findings:"
        )

        for finding in findings:

            if not isinstance(
                finding,
                dict,
            ):
                continue

            recommendation = (
                finding.get(
                    "recommendation"
                )
            )

            if recommendation:

                paragraph = (
                    document.add_paragraph(
                        style="List Bullet"
                    )
                )

                paragraph.add_run(
                    str(recommendation)
                )

    else:

        document.add_paragraph(
            "No remediation actions were generated."
        )

    # -----------------------------------------------------
    # 6. ASSESSMENT NOTES
    # -----------------------------------------------------

    add_heading(
        document,
        "6. Assessment Notes",
        level=1,
    )

    notes = [
        "The assessment results are based on the "
        "scanner evidence available at the time of testing.",

        "Automated findings may require manual validation "
        "to confirm exploitability and business impact.",

        "Remediation should be prioritized according to "
        "severity, business impact, exposure, and "
        "organizational risk acceptance.",

        "The assessment should be repeated after remediation "
        "to verify that identified security weaknesses "
        "have been adequately addressed.",
    ]

    for note in notes:

        paragraph = document.add_paragraph(
            style="List Bullet"
        )

        paragraph.add_run(
            note
        )

    # -----------------------------------------------------
    # 7. CONCLUSION
    # -----------------------------------------------------

    add_heading(
        document,
        "7. Conclusion",
        level=1,
    )

    if findings:

        conclusion = (
            f"The assessment identified {len(findings)} "
            "security finding(s) affecting the assessed "
            "target. Remediation should be prioritized "
            "based on the severity and potential impact "
            "of each finding. A follow-up assessment is "
            "recommended after remediation."
        )

    else:

        conclusion = (
            "No security findings were identified from "
            "the available assessment evidence. Continued "
            "security monitoring and periodic assessment "
            "are recommended."
        )

    document.add_paragraph(
        conclusion
    )

    # -----------------------------------------------------
    # END OF REPORT
    # -----------------------------------------------------

    document.add_paragraph("")
    document.add_paragraph("")

    end = document.add_paragraph()

    end.alignment = (
        WD_ALIGN_PARAGRAPH.CENTER
    )

    run = end.add_run(
        "END OF SECURITY ASSESSMENT REPORT"
    )

    run.bold = True
    run.font.size = Pt(9)

    # -----------------------------------------------------
    # OUTPUT
    # -----------------------------------------------------

    output = BytesIO()

    document.save(
        output
    )

    output.seek(0)

    return output


# =========================================================
# EXCEL REPORT
# =========================================================

def build_excel_report(
    analysis
):
    """
    Generate Excel security assessment report.
    """

    if not isinstance(
        analysis,
        dict
    ):
        analysis = {}

    workbook = Workbook()

    sheet = workbook.active

    sheet.title = (
        "Security Report"
    )

    target = get_target_data(
        analysis
    )

    findings = get_findings(
        analysis
    )

    target_name = safe_value(
        target.get(
            "name"
        ),
        "Security Assessment",
    )

    risk_level = get_risk_level(
        analysis
    )

    ip_address = get_ip_address(analysis)
    get_ports = get_ports_info(analysis)
    get_server = get_server_info(analysis)
    get_tech = get_tech_info(analysis)
    get_firewall = get_firewall_info(analysis)

    # -----------------------------------------------------
    # TITLE
    # -----------------------------------------------------

    sheet.merge_cells(
        "A1:I1"
    )

    title_cell = sheet["A1"]

    title_cell.value = (
        target_name
    )

    title_cell.font = Font(
        bold=True,
        size=18,
    )

    title_cell.alignment = Alignment(
        horizontal="center",
        vertical="center",
    )

    sheet.row_dimensions[
        1
    ].height = 30

    # -----------------------------------------------------
    # REPORT INFORMATION
    # -----------------------------------------------------

    sheet["A3"] = (
        "Assessment Date"
    )

    sheet["B3"] = (
        datetime.now().strftime(
            "%d %B %Y"
        )
    )

    sheet["A4"] = (
        "Overall Risk"
    )

    sheet["B4"] = risk_level

    sheet["A5"] = (
        "IP Address"
    )

    sheet["B5"] = ip_address

    sheet["A6"] = (
        "Server"
    )

    sheet["B6"] = get_server

    sheet["A7"] = (
        "Firewall"
    )

    sheet["B7"] = get_firewall

    technologies = target.get(
        "technologies",
        [],
    )

    if not isinstance(
        technologies,
        list,
    ):
        technologies = [
            str(technologies)
        ]

    sheet["A8"] = (
        "Technologies"
    )

    sheet["B8"] = get_tech or "N/A"

    for cell in [
        sheet["A3"],
        sheet["A4"],
        sheet["A5"],
        sheet["A6"],
        sheet["A7"],
        sheet["A8"],
    ]:

        cell.font = Font(
            bold=True
        )

    # -----------------------------------------------------
    # FINDINGS TABLE
    # -----------------------------------------------------

    header_row = 10

    headers = [
        "No",
        "Title",
        "Severity",
        "Status",
        "Affected URL / Path",
        "Description",
        "CVE",
        "Impact",
        "Recommendation",
    ]

    thin_border = Border(
        left=Side(
            style="thin"
        ),
        right=Side(
            style="thin"
        ),
        top=Side(
            style="thin"
        ),
        bottom=Side(
            style="thin"
        ),
    )

    for column, header in enumerate(
        headers,
        start=1,
    ):

        cell = sheet.cell(
            row=header_row,
            column=column,
            value=header,
        )

        cell.font = Font(
            bold=True
        )

        cell.alignment = Alignment(
            horizontal="center",
            vertical="center",
            wrap_text=True,
        )

        cell.border = thin_border

    # -----------------------------------------------------
    # FINDINGS
    # -----------------------------------------------------

    row = (
        header_row + 1
    )

    for index, finding in enumerate(
        findings,
        start=1,
    ):

        if not isinstance(
            finding,
            dict,
        ):
            continue
        url_excel = safe_value(
                        finding.get(
                            "url_path"
                        )
                        or finding.get(
                            "affected_url"
                        )
                        or finding.get(
                            "url"
                        ) 
                    )
        if url_excel == "N/A":
            url_excel="/*"
        else:
            safe_value(
                        finding.get(
                            "url_path"
                        )
                        or finding.get(
                            "affected_url"
                        )
                        or finding.get(
                            "url"
                        ) 
                    )
        values = [
            finding.get(
                "no",
                index,
            ),

            safe_value(
                finding.get(
                    "title"
                ),
                "Untitled Finding",
            ),

            safe_value(
                finding.get(
                    "severity"
                ),
                "Informational",
            ),

            safe_value(
                finding.get(
                    "status"
                ),
                "Open",
            ),

            url_excel,

            safe_value(
                finding.get(
                    "description"
                )
            ),

            safe_value(
                finding.get(
                    "cve"
                )
            ),

            safe_value(
                finding.get(
                    "impact"
                )
            ),

            safe_value(
                finding.get(
                    "recommendation"
                )
            ),
        ]

        for column, value in enumerate(
            values,
            start=1,
        ):

            cell = sheet.cell(
                row=row,
                column=column,
                value=value,
            )

            cell.alignment = Alignment(
                vertical="top",
                wrap_text=True,
            )

            cell.border = thin_border

        row += 1

    # -----------------------------------------------------
    # COLUMN WIDTHS
    # -----------------------------------------------------

    widths = {
        "A": 8,
        "B": 34,
        "C": 15,
        "D": 12,
        "E": 50,
        "F": 45,
        "G": 18,
        "H": 45,
        "I": 50,
    }

    for column, width in widths.items():

        sheet.column_dimensions[
            column
        ].width = width

    # -----------------------------------------------------
    # FREEZE
    # -----------------------------------------------------

    sheet.freeze_panes = (
        "A11"
    )

    # -----------------------------------------------------
    # OUTPUT
    # -----------------------------------------------------

    output = BytesIO()

    workbook.save(
        output
    )

    output.seek(0)

    return output