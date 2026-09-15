from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import Target
from .serializers import TargetSerializer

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