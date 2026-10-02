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
]