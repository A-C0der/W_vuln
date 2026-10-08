from rest_framework import serializers

from .models import Target, AIConfiguration
from .models import ScannerConfiguration
from .models import Scan
from .models import (
    TelegramConfiguration,
    EmailConfiguration,
)

class ScannerConfigurationSerializer(
    serializers.ModelSerializer
):
    has_zap_api_key = serializers.SerializerMethodField()

    class Meta:
        model = ScannerConfiguration

        fields = [
            "id",
            "has_zap_api_key",
            "zap_api_key",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "has_zap_api_key",
            "created_at",
            "updated_at",
        ]

        extra_kwargs = {
            "zap_api_key": {
                "write_only": True,
                "required": False,
            }
        }

    def get_has_zap_api_key(self, obj):
        return bool(
            obj.zap_api_key and
            obj.zap_api_key.strip()
        )
class TargetSerializer(serializers.ModelSerializer):

    created_by = serializers.ReadOnlyField(
        source="created_by.username"
    )

    class Meta:
        model = Target

        fields = [
            "id",
            "name",
            "target_type",
            "description",
            "status",
            "created_by",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_by",
            "created_at",
            "updated_at",
        ]


class AIConfigurationSerializer(
    serializers.ModelSerializer
):

    api_key_configured = serializers.SerializerMethodField()

    class Meta:
        model = AIConfiguration

        fields = [
            "id",
            "provider",
            "api_key",
            "api_key_configured",
            "model",
            "enabled",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "api_key_configured",
            "created_at",
            "updated_at",
        ]

        extra_kwargs = {
            "api_key": {
                "write_only": True,
                "required": False,
            }
        }


    def get_api_key_configured(self, obj):

        return bool(obj.api_key)


    def create(self, validated_data):

        user = self.context[
            "request"
        ].user

        provider = validated_data.get(
            "provider"
        )

        existing = AIConfiguration.objects.filter(
            user=user,
            provider=provider,
        ).first()

        if existing:

            raise serializers.ValidationError({
                "provider":
                    "This provider is already configured."
            })

        return AIConfiguration.objects.create(
            user=user,
            **validated_data
        )


    def update(
        self,
        instance,
        validated_data
    ):

        api_key = validated_data.get(
            "api_key",
            None
        )

        if not api_key:

            validated_data.pop(
                "api_key",
                None
            )

        return super().update(
            instance,
            validated_data
        )

class ScanSerializer(serializers.ModelSerializer):
    target_name = serializers.ReadOnlyField(
        source="target.name"
    )

    class Meta:
        model = Scan

        fields = [
            "id",
            "target",
            "target_name",
            "status",
            "result",
            "ai_analysis",
            "error_message",
            "created_at",
            "completed_at",
        ]

        read_only_fields = [
            "id",
            "target_name",
            "status",
            "result",
            "ai_analysis",
            "error_message",
            "created_at",
            "word_report_path",
            "excel_report_path",
            "completed_at",
        ]
   



class TelegramConfigurationSerializer(
    serializers.ModelSerializer
):
    has_bot_token = serializers.SerializerMethodField()

    class Meta:
        model = TelegramConfiguration

        fields = [
            "id",
            "has_bot_token",
            "bot_token",
            "chat_id",
            "auto_send",
            "enabled",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "has_bot_token",
            "created_at",
            "updated_at",
        ]

        extra_kwargs = {
            "bot_token": {
                "write_only": True,
                "required": False,
            }
        }

    def get_has_bot_token(self, obj):
        return bool(
            obj.bot_token and
            obj.bot_token.strip()
        )


class EmailConfigurationSerializer(
    serializers.ModelSerializer
):
    has_password = serializers.SerializerMethodField()

    class Meta:
        model = EmailConfiguration

        fields = [
            "id",
            "from_email",
            "provider",
            "smtp_host",
            "smtp_port",
            "username",
            "password",
            "has_password",
            "recipients",
            "auto_send",
            "enabled",
            "use_tls",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "has_password",
            "created_at",
            "updated_at",
        ]

        extra_kwargs = {
            "password": {
                "write_only": True,
                "required": False,
            }
        }

    def get_has_password(self, obj):
        return bool(
            obj.password and
            obj.password.strip()
        )