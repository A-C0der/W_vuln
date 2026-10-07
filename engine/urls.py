from django.urls import path

from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)


from .views import (
    TargetListCreateView,
    TargetDetailView,
    ScannerConfigurationView,
    AIConfigurationListCreateView,
    AIConfigurationDetailView,
    AIModelsView,
    ScanListCreateView,
    ScanDetailView,
    ScanAIAnalysisView,
    TelegramReportDeliveryView,
    WordReportView,
    ExcelReportView,
    EmailReportDeliveryView,
    EmailConfigurationView,
    TelegramReportDeliveryView,
    TelegramConfigurationView,
    ViberReportDeliveryView,
)


urlpatterns = [

    # Authentication

    path(
    "scanner/config/",
    ScannerConfigurationView.as_view(),
    name="scanner-config",
),

    path(
        "login/",
        TokenObtainPairView.as_view(),
        name="login",
    ),

    path(
        "token/refresh/",
        TokenRefreshView.as_view(),
        name="token-refresh",
    ),


    # Targets

    path(
        "targets/",
        TargetListCreateView.as_view(),
        name="target-list-create",
    ),

    path(
        "targets/<int:pk>/",
        TargetDetailView.as_view(),
        name="target-detail",
    ),


    # AI Configuration

    path(
        "ai/config/",
        AIConfigurationListCreateView.as_view(),
        name="ai-config-list-create",
    ),

    path(
        "ai/config/<int:pk>/",
        AIConfigurationDetailView.as_view(),
        name="ai-config-detail",
    ),


    # AI Models

    path(
        "ai/models/",
        AIModelsView.as_view(),
        name="ai-models",
    ),

    path(
    "scans/",
    ScanListCreateView.as_view(),
    name="scan-list-create",
),

    path(
    "scans/<int:pk>/",
    ScanDetailView.as_view(),
    name="scan-detail",
),

    path(
        "ai/analyze/<int:pk>/",
        ScanAIAnalysisView.as_view(),
        name="scan-ai-analysis",
        
    ),
    path(
        "reports/<int:pk>/word/",
        WordReportView.as_view(),
        name="word-report",
    ),

    path(
        "reports/<int:pk>/excel/",
        ExcelReportView.as_view(),
        name="excel-report",
    ),
    path(
        "reports/<int:pk>/telegram/",
        TelegramReportDeliveryView.as_view(),
        name="telegram-report-delivery",
    ),
    path(
    "integrations/telegram/",
    TelegramConfigurationView.as_view(),
    name="telegram-config",
),

path(
    "integrations/email/",
    EmailConfigurationView.as_view(),
    name="email-config",
),

path(
    "reports/<int:pk>/telegram/",
    TelegramReportDeliveryView.as_view(),
    name="telegram-report-delivery",
),

path(
    "reports/<int:pk>/email/",
    EmailReportDeliveryView.as_view(),
    name="email-report-delivery",
),

    path(
        "reports/<int:pk>/viber/",
        ViberReportDeliveryView.as_view(),
        name="viber-report-delivery",
    ),

]