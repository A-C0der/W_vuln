from django.db import models
from django.contrib.auth.models import User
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


class AIConfiguration(models.Model):

    PROVIDER_CHOICES = [
        ("openai", "OpenAI"),
        ("gemini", "Gemini"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ai_configurations",
    )

    provider = models.CharField(
        max_length=20,
        choices=PROVIDER_CHOICES,
    )

    api_key = models.TextField()

    model = models.CharField(
        max_length=150,
        blank=True,
        default="",
    )

    # Backend default temperature
    temperature = models.FloatField(
        default=0.7,
    )

    enabled = models.BooleanField(
        default=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        unique_together = ("user", "provider")
        ordering = ["provider"]

    def __str__(self):
        return f"{self.user.username} - {self.provider}"
#==========================
# SCAN
# =========================================================

class Scan(models.Model):

    STATUS_CHOICES = [
    ("running", "Running"),
    ("completed", "Completed"),
    ("Error", "Error"),
]

    target = models.ForeignKey(
        Target,
        on_delete=models.CASCADE,
        related_name="scans",
    )

    status = models.CharField(
    max_length=30,
    choices=STATUS_CHOICES,
    default="running",
)

    # Raw scanner result
    result = models.JSONField(
        default=dict,
        blank=True
    )

    # AI-generated structured report
    ai_analysis = models.JSONField(
        default=dict,
        blank=True
    )

    error_message = models.TextField(
        blank=True,
        default=""
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    completed_at = models.DateTimeField(
        null=True,
        blank=True
    )
    word_report_path = models.CharField(
    max_length=500,
    blank=True,
    default="",
)

    excel_report_path = models.CharField(
    max_length=500,
    blank=True,
    default="",
)


    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return (
            f"{self.target.name} - "
            f"{self.status}"
        )

class TelegramConfiguration(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="telegram_configuration",
    )

    bot_token = models.TextField()

    chat_id = models.CharField(
        max_length=255,
        help_text="Telegram group, channel or chat ID",
    )

    enabled = models.BooleanField(
        default=True
    )

    auto_send = models.BooleanField(
        default=False,
        help_text="Automatically send reports after AI analysis.",
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return f"{self.user.username} - Telegram"

class EmailConfiguration(models.Model):
    SMTP_CHOICES = [
        ("gmail", "Gmail"),
        ("microsoft", "Microsoft"),
        ("custom", "Custom SMTP"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="email_configuration",
    )

    provider = models.CharField(
        max_length=20,
        choices=SMTP_CHOICES,
        default="gmail",
    )

    smtp_host = models.CharField(
        max_length=255
    )

    smtp_port = models.PositiveIntegerField(
        default=587
    )

    username = models.EmailField()

    password = models.TextField()

    from_email = models.EmailField( default="email@example.com")

    recipients = models.JSONField(
        default=list,
        blank=True,
    )

    enabled = models.BooleanField(
        default=True
    )

    auto_send = models.BooleanField(
        default=False,
        help_text="Automatically send reports after AI analysis.",
    )

    use_tls = models.BooleanField(
        default=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return f"{self.user.username} - Email"

class ZAPProxyConfiguration(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="zap_proxy_configuration",
    )
    api_key = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} - ZAP Proxy"