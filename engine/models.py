from django.db import models

# Create your models here.
from django.conf import settings
from django.db import models


class Target(models.Model):

    TARGET_TYPES = [
        ("domain", "Domain"),
        ("ip", "IP Address"),
        ("url", "URL"),
    ]

    STATUS_CHOICES = [
        ("active", "Active"),
        ("inactive", "Inactive"),
    ]

    name = models.CharField(max_length=255)

    target_type = models.CharField(
        max_length=20,
        choices=TARGET_TYPES,
    )

    description = models.TextField(
        blank=True,
        default="",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="active",
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="targets",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.name
