from django.urls import path

from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from .views import (
    TargetListCreateView,
    TargetDetailView,
)


urlpatterns = [

    # Authentication
    path(
        "login/",
        TokenObtainPairView.as_view(),
        name="login",
    ),

    path(
        "token/refresh/",
        TokenRefreshView.as_view(),
        name="token_refresh",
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
]