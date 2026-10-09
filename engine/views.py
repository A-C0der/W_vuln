from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.http import HttpResponse
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from .scanner import run_scan
from django.utils import timezone
from django.shortcuts import get_object_or_404
from .models import Scan
from .serializers import ScanSerializer
from .models import Target
from .serializers import TargetSerializer

from .models import Target, AIConfiguration
from .scanner import run_scan

from .models import (
    TelegramConfiguration,
    EmailConfiguration,
    ZAPProxyConfiguration,
)

from .email_service import (
    send_email_report,
    build_email_report,
    EmailDeliveryError,
)

from .serializers import (
    TelegramConfigurationSerializer,
    EmailConfigurationSerializer,
    ZAPProxyConfigurationSerializer,
)
from .telegram_service import (
    send_telegram_message,
    build_telegram_report,
    send_telegram_report,
    TelegramError,
)

from .ai import (
    analyze_with_provider,
    AIProviderError,
)

from .reports import (
    build_word_report,
    build_excel_report,
)
from .serializers import (
    TargetSerializer,
    AIConfigurationSerializer,
)

from .ai import (
    AIProviderError,
    get_provider_models,
)

    
def login_view(request):
    if request.user.is_authenticated:
        return redirect("dashboard")

    if request.method == "POST":
        username = request.POST.get("username")
        password = request.POST.get("password")

        user = authenticate(
            request,
            username=username,
            password=password
        )

        if user is not None:
            login(request, user)
            return redirect("dashboard")

        return render(
            request,
            "registration/login.html",
            {"error": "Invalid username or password."}
        )

    return render(request, "registration/login.html")


class TargetListCreateView(generics.ListCreateAPIView):

    serializer_class = ScanSerializer

    permission_classes = [
        IsAuthenticated
    ]


    def get_queryset(self):

        return Scan.objects.filter(
            target__created_by=self.request.user
        )


    def create(
        self,
        request,
        *args,
        **kwargs
    ):

        target_id = request.data.get(
            "target"
        )


        if not target_id:

            return Response(
                {
                    "detail":
                        "Please select a target."
                },
                status=status.HTTP_400_BAD_REQUEST
            )


        try:

            target = Target.objects.get(
                id=target_id,
                created_by=request.user,
                status="active",
            )

        except Target.DoesNotExist:

            return Response(
                {
                    "detail":
                        "Target not found."
                },
                status=status.HTTP_404_NOT_FOUND
            )



        configuration = ZAPProxyConfiguration.objects.filter(
            user=request.user
        ).first()

        zap_api_key = (
            configuration.api_key.strip()
            if configuration and configuration.api_key
            else ""
        )

        scan = Scan.objects.create(
            target=target,
            status="running"
        )



        try:

            result = run_scan(
                target.name,
                zap_api_key=zap_api_key
            )


            scan.result = result

            scan.status = result.get(
                "status",
                "completed"
            )

            scan.error_message = ""

            scan.completed_at = (
                timezone.now()
            )

            scan.save(
                update_fields=[
                    "result",
                    "status",
                    "error_message",
                    "completed_at",
                ]
            )


        except Exception as exc:

            scan.status = "failed"

            scan.error_message = str(
                exc
            )

            scan.completed_at = (
                timezone.now()
            )

            scan.save(
                update_fields=[
                    "status",
                    "error_message",
                    "completed_at",
                ]
            )


        serializer = self.get_serializer(
            scan
        )


        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


class TargetDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = TargetSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Target.objects.filter(
            created_by=self.request.user
        )


@login_required
def logout_view(request):
    logout(request)
    return redirect("login")


class TargetListCreateView(
    generics.ListCreateAPIView
):

    serializer_class = TargetSerializer

    permission_classes = [
        IsAuthenticated
    ]

    def get_queryset(self):

        return Target.objects.filter(
            created_by=self.request.user
        )

    def perform_create(
        self,
        serializer
    ):

        serializer.save(
            created_by=self.request.user
        )


class TargetDetailView(
    generics.RetrieveUpdateDestroyAPIView
):

    serializer_class = TargetSerializer

    permission_classes = [
        IsAuthenticated
    ]

    def get_queryset(self):

        return Target.objects.filter(
            created_by=self.request.user
        )


class AIConfigurationListCreateView(
    generics.ListCreateAPIView
):

    serializer_class = AIConfigurationSerializer

    permission_classes = [
        IsAuthenticated
    ]

    def get_queryset(self):

        return AIConfiguration.objects.filter(
            user=self.request.user
        )


class AIConfigurationDetailView(
    generics.RetrieveUpdateDestroyAPIView
):

    serializer_class = AIConfigurationSerializer

    permission_classes = [
        IsAuthenticated
    ]

    def get_queryset(self):

        return AIConfiguration.objects.filter(
            user=self.request.user
        )


class AIModelsView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def post(self, request):

        provider = request.data.get(
            "provider"
        )

        api_key = request.data.get(
            "api_key"
        )

        if not provider:

            return Response(
                {
                    "detail":
                        "Provider is required."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if not api_key:

            return Response(
                {
                    "detail":
                        "API key is required."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            models = get_provider_models(
                provider,
                api_key
            )

            return Response({
                "provider": provider,
                "models": models,
            })

        except AIProviderError as exc:

            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        except Exception:

            return Response(
                {
                    "detail":
                        "Unable to load models."
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
# ============================================================
# SCAN LIST / CREATE
# ============================================================

class ScanListCreateView(generics.ListCreateAPIView):
    serializer_class = ScanSerializer
    permission_classes = [IsAuthenticated]

    # Get the dedicated ZAP Proxy configuration.

    def get_queryset(self):
        return Scan.objects.filter(
            target__created_by=self.request.user
        ).select_related("target")

    def create(self, request, *args, **kwargs):
        target_id = request.data.get("target")

        # Validate target
        if not target_id:
            return Response(
                {"detail": "Please select a target."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            target = Target.objects.get(
                id=target_id,
                created_by=request.user,
                status="active",
            )
        except (Target.DoesNotExist, ValueError, TypeError):
            return Response(
                {"detail": "Target not found or inactive."},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Get scanner configuration
        # Get the dedicated ZAP Proxy configuration.
        zap_configuration = ZAPProxyConfiguration.objects.filter(
            user=request.user
        ).first()

        zap_api_key = (
            zap_configuration.api_key.strip()
            if zap_configuration and zap_configuration.api_key
            else ""
        )

        # Create scan
        scan = Scan.objects.create(
            target=target,
            status="running",
        )

        try:
            result = run_scan(
                target.name,
                zap_api_key=zap_api_key,
            )

            scan.result = result or {}
            scan.error_message = ""

            # Scanner completion does NOT mean the report is ready.
            # Keep running until AI analysis succeeds.
            scan.status = "running"

            scan.save(
                update_fields=[
                    "result",
                    "status",
                    "error_message",
                ]
            )

        except Exception as exc:
            scan.status = "Error"
            scan.error_message = str(exc)
            scan.completed_at = timezone.now()

            scan.save(
                update_fields=[
                    "status",
                    "error_message",
                    "completed_at",
                ]
            )

        serializer = self.get_serializer(scan)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
        )


# ============================================================
# SCAN DETAIL
# ============================================================

class ScanDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = ScanSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Scan.objects.filter(
            target__created_by=self.request.user
        ).select_related("target")


# ============================================================
# AI ANALYSIS
# ============================================================

class ScanAIAnalysisView(APIView):
    permission_classes = [IsAuthenticated]

    # --------------------------------------------------------
    # Internal helper: mark scan as Error
    # --------------------------------------------------------

    def mark_scan_error(self, scan, message):
        scan.status = "Error"
        scan.error_message = str(message)
        scan.completed_at = timezone.now()

        scan.save(
            update_fields=[
                "status",
                "error_message",
                "completed_at",
            ]
        )

    # --------------------------------------------------------
    # GET: Return saved analysis only
    # --------------------------------------------------------

    def get(self, request, pk):
        scan = get_object_or_404(
            Scan.objects.select_related("target"),
            pk=pk,
            target__created_by=request.user,
        )

        if (
            scan.status != "completed"
            or not isinstance(scan.ai_analysis, dict)
            or not scan.ai_analysis
        ):
            return Response(
                {
                    "detail": (
                        "AI analysis is not available for this scan."
                    ),
                    "status": scan.status,
                    "scan_id": scan.id,
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            {
                "id": scan.id,
                "scan_id": scan.id,
                "target_name": scan.target.name,
                "target": scan.target.name,
                "status": scan.status,
                "created_at": scan.created_at,
                "completed_at": scan.completed_at,
                "provider": scan.ai_analysis.get("provider"),
                "analysis": scan.ai_analysis,
                "ai_analysis": scan.ai_analysis,
                "result": scan.result or {},
            },
            status=status.HTTP_200_OK,
        )

    # --------------------------------------------------------
    # POST: Run AI analysis and deliver reports
    # --------------------------------------------------------

    def post(self, request, pk):
        scan = get_object_or_404(
            Scan.objects.select_related("target"),
            pk=pk,
            target__created_by=request.user,
        )

        # If a valid report already exists, do not analyse again.
        if (
            scan.status == "completed"
            and isinstance(scan.ai_analysis, dict)
            and scan.ai_analysis
        ):
            return Response(
                {
                    "id": scan.id,
                    "scan_id": scan.id,
                    "provider": scan.ai_analysis.get("provider"),
                    "analysis": scan.ai_analysis,
                    "ai_analysis": scan.ai_analysis,
                    "target_name": scan.target.name,
                    "target": scan.target.name,
                    "result": scan.result or {},
                    "status": scan.status,
                    "delivery": {
                        "telegram": "not_sent",
                        "email": "not_sent",
                    },
                    "detail": "Saved AI analysis returned.",
                },
                status=status.HTTP_200_OK,
            )

        # Selected provider
        provider = (
            request.data.get("provider") or ""
        ).strip().lower()

        if provider not in ("openai", "gemini"):
            return Response(
                {
                    "detail": "Please select either OpenAI or Gemini."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Provider configuration
        configuration = AIConfiguration.objects.filter(
            user=request.user,
            provider=provider,
            enabled=True,
        ).first()

        if not configuration:
            message = (
                f"No enabled {provider} configuration found. "
                "Please configure it first."
            )
            self.mark_scan_error(scan, message)

            return Response(
                {
                    "detail": message,
                    "status": scan.status,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        api_key = (configuration.api_key or "").strip()

        if not api_key:
            message = (
                f"{provider.title()} API key is not configured."
            )
            self.mark_scan_error(scan, message)

            return Response(
                {
                    "detail": message,
                    "status": scan.status,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Scanner output must exist
        if not scan.result:
            message = (
                "Scanner result is empty. Please complete the scan first."
            )
            self.mark_scan_error(scan, message)

            return Response(
                {
                    "detail": message,
                    "status": scan.status,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # AI analysis
        try:
            analysis = analyze_with_provider(
                provider=provider,
                api_key=api_key,
                model=configuration.model,
                scan_result=scan.result,
            )

            # Validate the returned report
            if not isinstance(analysis, dict) or not analysis:
                message = "AI analysis is not available for this scan."
                self.mark_scan_error(scan, message)

                return Response(
                    {
                        "detail": message,
                        "status": scan.status,
                    },
                    status=status.HTTP_502_BAD_GATEWAY,
                )

            # Save report and mark completed
            scan.ai_analysis = analysis
            scan.status = "completed"
            scan.error_message = ""
            scan.completed_at = timezone.now()

            scan.save(
                update_fields=[
                    "ai_analysis",
                    "status",
                    "error_message",
                    "completed_at",
                ]
            )

        except AIProviderError as exc:
            message = f"AI analysis failed: {exc}"
            self.mark_scan_error(scan, message)

            return Response(
                {
                    "detail": message,
                    "status": scan.status,
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )

        except Exception as exc:
            message = f"AI analysis failed: {exc}"
            self.mark_scan_error(scan, message)

            return Response(
                {
                    "detail": message,
                    "status": scan.status,
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        # Auto-send after the report has been saved.
        # Delivery failure must not change completed status.
        try:
            delivery = auto_send_scan_reports(
                scan=scan,
                user=request.user,
            )
        except Exception as exc:
            print(
                f"Report auto-delivery failed for scan "
                f"{scan.id}: {exc}"
            )
            delivery = {
                "telegram": "failed",
                "email": "failed",
            }

        return Response(
            {
                "id": scan.id,
                "scan_id": scan.id,
                "provider": provider,
                "analysis": scan.ai_analysis,
                "ai_analysis": scan.ai_analysis,
                "target_name": scan.target.name,
                "target": scan.target.name,
                "result": scan.result or {},
                "status": scan.status,
                "completed_at": scan.completed_at,
                "delivery": delivery,
            },
            status=status.HTTP_200_OK,
        )
class ExcelReportView(
    APIView
):

    permission_classes = [
        IsAuthenticated
    ]


    def get(
        self,
        request,
        pk
    ):

        try:

            scan = Scan.objects.get(
                id=pk,
                target__created_by=request.user
            )

        except Scan.DoesNotExist:

            return Response(
                {
                    "detail":
                        "Scan not found."
                },
                status=status.HTTP_404_NOT_FOUND
            )


        if not scan.ai_analysis:

            return Response(
                {
                    "detail":
                        "AI analysis is not available."
                },
                status=status.HTTP_400_BAD_REQUEST
            )


        workbook = build_excel_report(
            scan.ai_analysis
        )


        response = HttpResponse(
            workbook.getvalue(),
            content_type=(
                "application/vnd.openxmlformats-officedocument."
                "spreadsheetml.sheet"
            )
        )


        response[
            "Content-Disposition"
        ] = (
            "attachment; "
            f'filename="{scan.target.name}-'
            'security-report.xlsx"'
        )


        return response
class WordReportView(
    APIView
):

    permission_classes = [
        IsAuthenticated
    ]


    def get(
        self,
        request,
        pk
    ):

        try:

            scan = Scan.objects.get(
                id=pk,
                target__created_by=request.user
            )

        except Scan.DoesNotExist:

            return Response(
                {
                    "detail":
                        "Scan not found."
                },
                status=status.HTTP_404_NOT_FOUND
            )


        if not scan.ai_analysis:

            return Response(
                {
                    "detail":
                        "AI analysis is not available."
                },
                status=status.HTTP_400_BAD_REQUEST
            )


        document = build_word_report(
            scan.ai_analysis
        )


        response = HttpResponse(
            document.getvalue(),
            content_type=(
                "application/vnd.openxmlformats-officedocument."
                "wordprocessingml.document"
            )
        )


        response[
            "Content-Disposition"
        ] = (
            "attachment; "
            f'filename="{scan.target.name}-'
            'security-report.docx"'
        )


        return response
class TelegramReportDeliveryView(
    APIView
):

    permission_classes = [
        IsAuthenticated
    ]


    def post(
        self,
        request,
        pk
    ):

        try:

            scan = Scan.objects.get(
                id=pk,
                target__created_by=request.user
            )

        except Scan.DoesNotExist:

            return Response(
                {
                    "detail":
                        "Scan not found."
                },
                status=status.HTTP_404_NOT_FOUND
            )


        if not scan.ai_analysis:

            return Response(
                {
                    "detail":
                        "AI analysis is not available."
                },
                status=status.HTTP_400_BAD_REQUEST
            )


        return Response(
            {
                "detail":
                    "Telegram report delivery is ready for integration.",
                "scan_id": scan.id,
            },
            status=status.HTTP_200_OK
        )

class TelegramConfigurationView(
    generics.RetrieveUpdateAPIView
):
    serializer_class = (
        TelegramConfigurationSerializer
    )

    permission_classes = [
        IsAuthenticated
    ]

    def get_object(self):
        configuration, _ = (
            TelegramConfiguration.objects
            .get_or_create(
                user=self.request.user
            )
        )

        return configuration


class EmailConfigurationView(
    generics.RetrieveUpdateAPIView
):
    serializer_class = (
        EmailConfigurationSerializer
    )

    permission_classes = [
        IsAuthenticated
    ]

    def get_object(self):
        configuration, _ = (
            EmailConfiguration.objects
            .get_or_create(
                user=self.request.user
            )
        )

        return configuration

class TelegramReportDeliveryView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def post(
        self,
        request,
        pk,
    ):
        scan = get_object_or_404(
            Scan,
            pk=pk,
            target__created_by=request.user,
        )

        if not scan.ai_analysis:
            return Response(
                {
                    "detail":
                        "AI analysis is not available."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        configuration = (
            TelegramConfiguration.objects
            .filter(
                user=request.user,
                enabled=True,
            )
            .first()
        )

        if not configuration:
            return Response(
                {
                    "detail":
                        "Telegram is not configured."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:

            result = send_telegram_report(
                scan=scan,
                bot_token=configuration.bot_token,
                chat_id=configuration.chat_id,
            )

            return Response(
                {
                    "detail":
                        "Telegram report sent successfully.",
                    "message": result.get(
                        "message",
                        False,
                    ),
                    "word": result.get(
                        "word",
                        False,
                    ),
                    "excel": result.get(
                        "excel",
                        False,
                    ),
                },
                status=status.HTTP_200_OK,
            )

        except TelegramError as exc:

            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )
class EmailReportDeliveryView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def post(
        self,
        request,
        pk,
    ):
        scan = get_object_or_404(
            Scan,
            pk=pk,
            target__created_by=request.user,
        )

        if not scan.ai_analysis:
            return Response(
                {
                    "detail":
                        "AI analysis is not available."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        configuration = (
            EmailConfiguration.objects
            .filter(
                user=request.user,
                enabled=True,
            )
            .first()
        )

        if not configuration:
            return Response(
                {
                    "detail":
                        "Email is not configured."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not configuration.recipients:
            return Response(
                {
                    "detail":
                        "No email recipients configured."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:

            # ==========================================
            # EMAIL BODY
            # ==========================================

            body = build_email_report(
                scan
            )

            # ==========================================
            # WORD REPORT
            # ==========================================

            word_file = build_word_report(
                scan.ai_analysis
            )

            word_file.seek(0)

            # ==========================================
            # EXCEL REPORT
            # ==========================================

            excel_file = build_excel_report(
                scan.ai_analysis
            )

            excel_file.seek(0)

            # ==========================================
            # SEND EMAIL
            # ==========================================

            send_email_report(
                smtp_host=configuration.smtp_host,
                smtp_port=configuration.smtp_port,
                username=configuration.username,
                password=configuration.password,
                recipients=configuration.recipients,
                subject=(
                    f"Security Assessment Report - "
                    f"{scan.target.name}"
                ),
                body=body,
                use_tls=configuration.use_tls,

                attachments=[
                    (
                        f"{scan.target.name}"
                        "-security-report.docx",
                        word_file.getvalue(),
                        (
                            "application/"
                            "vnd.openxmlformats-officedocument."
                            "wordprocessingml.document"
                        ),
                    ),
                    (
                        f"{scan.target.name}"
                        "-security-report.xlsx",
                        excel_file.getvalue(),
                        (
                            "application/"
                            "vnd.openxmlformats-officedocument."
                            "spreadsheetml.sheet"
                        ),
                    ),
                ],
            )

            return Response(
                {
                    "detail":
                        "Email report sent successfully.",
                    "word": True,
                    "excel": True,
                },
                status=status.HTTP_200_OK,
            )

        except EmailDeliveryError as exc:

            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )



def auto_send_scan_reports(scan, user):
    """
    Send the completed AI report through Telegram and Email
    when each channel has auto_send enabled.
    """
    delivery = {
        "telegram": "not_enabled",
        "email": "not_enabled",
    }

    # --------------------------------------------------
    # TELEGRAM AUTO-SEND
    # --------------------------------------------------
    telegram_config = TelegramConfiguration.objects.filter(
        user=user,
        enabled=True,
        auto_send=True,
    ).first()

    if telegram_config:
        try:
            send_telegram_report(
                scan=scan,
                bot_token=telegram_config.bot_token,
                chat_id=telegram_config.chat_id,
            )
            delivery["telegram"] = "sent"
        except Exception as exc:
            delivery["telegram"] = "failed"
            print(
                f"Telegram auto-send failed for scan "
                f"{scan.id}: {exc}"
            )

    # --------------------------------------------------
    # EMAIL AUTO-SEND
    # --------------------------------------------------
    email_config = EmailConfiguration.objects.filter(
        user=user,
        enabled=True,
        auto_send=True,
    ).first()

    if email_config:
        try:
            if not email_config.recipients:
                raise ValueError(
                    "No email recipients configured."
                )

            word_file = build_word_report(scan.ai_analysis)
            excel_file = build_excel_report(scan.ai_analysis)

            send_email_report(
                smtp_host=email_config.smtp_host,
                smtp_port=email_config.smtp_port,
                username=email_config.username,
                password=email_config.password,
                recipients=email_config.recipients,
                subject=(
                    f"Security Assessment Report - "
                    f"{scan.target.name}"
                ),
                body=build_email_report(scan),
                use_tls=email_config.use_tls,
                attachments=[
                    (
                        f"{scan.target.name}-security-report.docx",
                        word_file.getvalue(),
                        (
                            "application/"
                            "vnd.openxmlformats-officedocument."
                            "wordprocessingml.document"
                        ),
                    ),
                    (
                        f"{scan.target.name}-security-report.xlsx",
                        excel_file.getvalue(),
                        (
                            "application/"
                            "vnd.openxmlformats-officedocument."
                            "spreadsheetml.sheet"
                        ),
                    ),
                ],
            )

            delivery["email"] = "sent"

        except Exception as exc:
            delivery["email"] = "failed"
            print(
                f"Email auto-send failed for scan "
                f"{scan.id}: {exc}"
            )

    return delivery

class ZAPProxyConfigurationView(
    generics.RetrieveUpdateAPIView
):
    serializer_class = ZAPProxyConfigurationSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        configuration, _ = (
            ZAPProxyConfiguration.objects.get_or_create(
                user=self.request.user
            )
        )
        return configuration