from rest_framework import serializers
from .models import Campaign, Branch, CTA, Assessment, AssessmentQuestion, LeadSubmission, AssessmentResponse

class AssessmentQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssessmentQuestion
        fields = ['id', 'text', 'type', 'options', 'order']

class AssessmentSerializer(serializers.ModelSerializer):
    questions = AssessmentQuestionSerializer(many=True, read_only=True)
    class Meta:
        model = Assessment
        fields = ['id', 'title', 'questions']

class CTASerializer(serializers.ModelSerializer):
    class Meta:
        model = CTA
        fields = ['id', 'type', 'config']

class BranchSerializer(serializers.ModelSerializer):
    cta = serializers.SerializerMethodField()
    assessment = serializers.SerializerMethodField()

    def get_cta(self, obj):
        try:
            cta = obj.cta
        except CTA.DoesNotExist:
            return None
        return CTASerializer(cta).data

    def get_assessment(self, obj):
        try:
            assessment = obj.assessment
        except Assessment.DoesNotExist:
            return None
        return AssessmentSerializer(assessment).data

    class Meta:
        model = Branch
        fields = ['id', 'campaign', 'name', 'slug', 'video_url', 'audience_type', 'description', 'label', 'cta', 'assessment']

class CampaignSerializer(serializers.ModelSerializer):
    branches = BranchSerializer(many=True, read_only=True)
    class Meta:
        model = Campaign
        fields = ['id', 'name', 'slug', 'status', 'is_active', 'intro_video_url', 'headline', 'branches']

class AssessmentResponseSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssessmentResponse
        fields = ['question', 'answer']

class LeadSubmissionSerializer(serializers.ModelSerializer):
    responses = AssessmentResponseSerializer(many=True, required=False)
    
    class Meta:
        model = LeadSubmission
        fields = ['campaign', 'branch', 'cta_type', 'first_name', 'last_name', 'email', 'phone', 'attribution', 'contact_consent', 'consent_text', 'consent_version', 'responses']

    ATTRIBUTION_KEYS = {
        'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
        'gclid', 'fbclid', 'msclkid', 'li_fat_id', 'ttclid',
        'landing_url', 'referrer', 'first_seen_at',
    }

    def validate_attribution(self, value):
        if not isinstance(value, dict):
            return {}
        return {
            k: str(v)[:500]
            for k, v in value.items()
            if k in self.ATTRIBUTION_KEYS and isinstance(v, (str, int, float)) and str(v)
        }

    def create(self, validated_data):
        responses_data = validated_data.pop('responses', [])
        submission = LeadSubmission.objects.create(**validated_data)
        for response_data in responses_data:
            AssessmentResponse.objects.create(submission=submission, **response_data)
        return submission
