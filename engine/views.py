from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from .scanner import run_scan
from django.utils import timezone
from .models import ScannerConfiguration
from .serializers import ScannerConfigurationSerializer
from .models import Scan
from .serializers import ScanSerializer
from .models import Target
from .serializers import TargetSerializer

from .models import Target, AIConfiguration

from .serializers import (
    TargetSerializer,
    AIConfigurationSerializer,
)

from .ai import (
    AIProviderError,
    get_provider_models,
)


class ScannerConfigurationView(
    generics.RetrieveUpdateAPIView
):
    serializer_class = (
        ScannerConfigurationSerializer
    )

    permission_classes = [
        IsAuthenticated
    ]

    def get_object(self):
        configuration, created = (
            ScannerConfiguration.objects.get_or_create(
                user=self.request.user
            )
        )

        return configuration
    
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

    serializer_class = TargetSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Target.objects.filter(
            created_by=self.request.user
        )

    def perform_create(self, serializer):
        serializer.save(
            created_by=self.request.user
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
class ScanListCreateView(
    generics.ListCreateAPIView
):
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

        # -------------------------------------------------
        # Validate target
        # -------------------------------------------------

        if not target_id:
            return Response(
                {
                    "detail": (
                        "Please select a target."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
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
                    "detail": (
                        "Target not found."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # -------------------------------------------------
        # Get user's scanner configuration
        # -------------------------------------------------

        configuration = (
            ScannerConfiguration.objects.filter(
                user=request.user
            ).first()
        )

        zap_api_key = ""

        if configuration:
            zap_api_key = (
                configuration.zap_api_key.strip()
            )

        # -------------------------------------------------
        # Create scan record
        # -------------------------------------------------

        scan = Scan.objects.create(
            target=target,
            status="running",
        )

        # -------------------------------------------------
        # Run assessment
        # -------------------------------------------------

        try:

            result = run_scan(
                target.name,
                zap_api_key=zap_api_key,
            )

            scan.result = result

            scan.status = result.get(
                "status",
                "completed",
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

        # -------------------------------------------------
        # Return scan
        # -------------------------------------------------

        serializer = self.get_serializer(
            scan
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
        )


class ScanDetailView(
    generics.RetrieveAPIView
):
    serializer_class = ScanSerializer

    permission_classes = [
        IsAuthenticated
    ]

    def get_queryset(self):
        return Scan.objects.filter(
            target__created_by=self.request.user
        )