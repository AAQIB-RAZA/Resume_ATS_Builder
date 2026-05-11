import json

from rest_framework import serializers
from rest_framework.renderers import JSONRenderer

from .models import CV

import json
from rest_framework import serializers
from .models import CV

class CVSerializer(serializers.ModelSerializer):
    data = serializers.JSONField()

    class Meta:
        model = CV
        fields = ['id', 'user', 'title', 'data', 'is_uploaded', 'created_at']
        read_only_fields = ['user', 'created_at', 'is_uploaded']

    def to_representation(self, instance):
        representation = super().to_representation(instance)
        data = instance.data
        if isinstance(data, str):
            data = json.loads(data)
        if isinstance(data, str):  # double-encoded
            data = json.loads(data)
        representation['data'] = data
        return representation

    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)
