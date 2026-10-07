from openai import OpenAI
from google import genai
from google.genai import types


class AIProviderError(Exception):
    pass


# ============================================================
# REPORT SCHEMA
# ============================================================

REPORT_SCHEMA = {
    "type": "object",
    "properties": {
        "summary": {
            "type": "string",
            "description": "Short overall security assessment summary."
        },
        "risk_level": {
            "type": "string",
            "description": "Overall risk level such as Low, Medium, High, or Critical."
        },
        "target": {
            "type": "string",
            "description": "Scanned target."
        },
        "ip": {
            "type": "string",
            "description": "Target IP address if available, otherwise empty string."
        },
        "port": {
            "type": "string",
            "description": "Relevant port information if available, otherwise empty string."
        },
        "server": {
            "type": "string",
            "description": "Detected server information if available."
        },
        "language": {
            "type": "string",
            "description": "Detected programming language or frontend technology."
        },
        "firewall": {
            "type": "string",
            "description": "Firewall or WAF information if available."
        },
        "findings": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "title": {
                        "type": "string",
                        "description": "Vulnerability title."
                    },
                    "severity": {
                        "type": "string",
                        "description": "Severity such as Informational, Low, Medium, High, or Critical."
                    },
                    "status": {
                        "type": "string",
                        "description": "Finding status. Use Open for discovered vulnerabilities."
                    },
                    "url_path": {
                        "type": "string",
                        "description": "Affected URL or URL path where the vulnerability/effect was observed. Empty string if unavailable."
                    },
                    "description": {
                        "type": "string",
                        "description": "Description of the finding."
                    },
                    "cve": {
                        "type": "string",
                        "description": "CVE identifier if available. Empty string if unavailable."
                    },
                    "impact": {
                        "type": "string",
                        "description": "Potential security impact."
                    },
                    "recommendation": {
                        "type": "string",
                        "description": "Recommended remediation."
                    }
                },
                "required": [
                    "title",
                    "severity",
                    "status",
                    "url_path",
                    "description",
                    "cve",
                    "impact",
                    "recommendation"
                ],
                
            }
        }
    },
    "required": [
        "summary",
        "risk_level",
        "target",
        "ip",
        "port",
        "server",
        "language",
        "firewall",
        "findings"
    ],
   
}


# ============================================================
# HELPERS
# ============================================================

def clean_string(value):
    """
    Convert None / missing values into an empty string.
    This keeps the report schema safe for both OpenAI and Gemini.
    """
    if value is None:
        return ""

    if isinstance(value, str):
        return value.strip()

    return str(value).strip()


def normalize_analysis(data):
    """
    Make AI response safe for the frontend/report generator.

    All scalar fields become strings.
    Missing/null values become "".
    """

    if not isinstance(data, dict):
        data = {}

    findings = data.get("findings", [])

    if not isinstance(findings, list):
        findings = []

    normalized_findings = []

    for finding in findings:
        if not isinstance(finding, dict):
            continue

        normalized_findings.append({
            "title": clean_string(finding.get("title")),
            "severity": clean_string(finding.get("severity")),
            "status": clean_string(finding.get("status")) or "Open",
            "url_path": clean_string(
                finding.get("url_path")
                or finding.get("affected_url")
                or finding.get("path")
            ),
            "description": clean_string(finding.get("description")),
            "cve": clean_string(finding.get("cve")),
            "impact": clean_string(finding.get("impact")),
            "recommendation": clean_string(
                finding.get("recommendation")
            ),
        })

    return {
        "summary": clean_string(data.get("summary")),
        "risk_level": clean_string(data.get("risk_level")),
        "target": clean_string(data.get("target")),
        "ip": clean_string(data.get("ip")),
        "port": clean_string(data.get("port")),
        "server": clean_string(data.get("server")),
        "language": clean_string(data.get("language")),
        "firewall": clean_string(data.get("firewall")),
        "findings": normalized_findings,
    }


def build_analysis_prompt(scan_result):
    return f"""
You are a cybersecurity vulnerability assessment analyst.

Analyze the following authorized vulnerability scanner results.

IMPORTANT RULES:

1. Only report findings supported by the scanner data.
2. Do not invent vulnerabilities.
3. If information is unavailable, return an empty string "".
4. Every finding must contain all required fields.
5. The "status" of discovered vulnerabilities should normally be "Open".
6. The "url_path" field is very important.
7. If a vulnerability affects a specific URL, endpoint, directory,
   parameter, or path, put that URL/path in "url_path".
8. If the exact affected URL/path cannot be determined, return "".
9. Do not put a guessed URL/path into the field.
10. CVE must be "" if no CVE is available.
11. Keep descriptions concise and professional.
12. Return JSON only.

Scanner results:

{scan_result}
"""


# ============================================================
# OPENAI
# ============================================================

class OpenAIProvider:

    @staticmethod
    def get_models(api_key):
        try:
            client = OpenAI(api_key=api_key)

            response = client.models.list()

            models = []

            for item in response.data:
                model_id = getattr(item, "id", None)

                if not model_id:
                    continue

                models.append({
                    "id": model_id,
                    "name": model_id,
                })

            return models

        except Exception as exc:
            raise AIProviderError(str(exc))

    @staticmethod
    def analyze(api_key, model, prompt):
        try:
            client = OpenAI(api_key=api_key)

            response = client.responses.create(
                model=model,
                input=prompt,
                text={
                    "format": {
                        "type": "json_schema",
                        "name": "security_report",
                        "strict": True,
                        "schema": REPORT_SCHEMA,
                    }
                },
            )

            output_text = response.output_text

            if not output_text:
                raise AIProviderError(
                    "OpenAI returned an empty response."
                )

            import json

            data = json.loads(output_text)

            return normalize_analysis(data)

        except AIProviderError:
            raise

        except Exception as exc:
            raise AIProviderError(str(exc))


# ============================================================
# GEMINI
# ============================================================

class GeminiProvider:

    @staticmethod
    def get_models(api_key):
        try:
            client = genai.Client(api_key=api_key)

            models = []

            for item in client.models.list():

                model_name = getattr(item, "name", None)

                if not model_name:
                    continue

                if model_name.startswith("models/"):
                    model_id = model_name.replace(
                        "models/",
                        "",
                        1,
                    )
                else:
                    model_id = model_name

                models.append({
                    "id": model_id,
                    "name": model_id,
                })

            return models

        except Exception as exc:
            raise AIProviderError(str(exc))

    @staticmethod
    def analyze(
    api_key,
    model,
    prompt,
   
):
        try:
            client = genai.Client(api_key=api_key)

            # Gemini uses STRING fields instead of
            # ["string", "null"] unions.
            # Missing information is represented as "".

            response_schema = {
                "type": "OBJECT",
                "properties": {
                    "summary": {
                        "type": "STRING",
                    },
                    "risk_level": {
                        "type": "STRING",
                    },
                    "target": {
                        "type": "STRING",
                    },
                    "ip": {
                        "type": "STRING",
                    },
                    "port": {
                        "type": "STRING",
                    },
                    "server": {
                        "type": "STRING",
                    },
                    "language": {
                        "type": "STRING",
                    },
                    "firewall": {
                        "type": "STRING",
                    },
                    "findings": {
                        "type": "ARRAY",
                        "items": {
                            "type": "OBJECT",
                            "properties": {
                                "title": {
                                    "type": "STRING",
                                },
                                "severity": {
                                    "type": "STRING",
                                },
                                "status": {
                                    "type": "STRING",
                                },
                                "url_path": {
                                    "type": "STRING",
                                },
                                "description": {
                                    "type": "STRING",
                                },
                                "cve": {
                                    "type": "STRING",
                                },
                                "impact": {
                                    "type": "STRING",
                                },
                                "recommendation": {
                                    "type": "STRING",
                                },
                            },
                            "required": [
                                "title",
                                "severity",
                                "status",
                                "url_path",
                                "description",
                                "cve",
                                "impact",
                                "recommendation",
                            ],
                        },
                    },
                },
                "required": [
                    "summary",
                    "risk_level",
                    "target",
                    "ip",
                    "port",
                    "server",
                    "language",
                    "firewall",
                    "findings",
                ],
            }

            response = client.models.generate_content(
                model=model,
                contents=prompt,
               
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=response_schema,
                    
                ),
            )

            output_text = response.text

            if not output_text:
                raise AIProviderError(
                    "Gemini returned an empty response."
                )

            import json

            data = json.loads(output_text)

            return normalize_analysis(data)

        except AIProviderError:
            raise

        except Exception as exc:
            raise AIProviderError(str(exc))


# ============================================================
# COMMON FUNCTIONS
# ============================================================

def get_provider_models(provider, api_key):

    providers = {
        "openai": OpenAIProvider,
        "gemini": GeminiProvider,
    }

    provider_class = providers.get(provider)

    if not provider_class:
        raise AIProviderError(
            "Unsupported AI provider."
        )

    return provider_class.get_models(api_key)


def analyze_with_provider(
    provider,
    api_key,
    model,
    scan_result,
 
):
    prompt = build_analysis_prompt(scan_result)

    if provider == "openai":
        return OpenAIProvider.analyze(
            api_key=api_key,
            model=model,
            prompt=prompt,
        
        )

    if provider == "gemini":
        return GeminiProvider.analyze(
            api_key=api_key,
            model=model,
            prompt=prompt,
          
        )

    raise AIProviderError(
        "Unsupported AI provider."
    )