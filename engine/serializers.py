from rest_framework import serializers
from .models import Target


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