from django.core.exceptions import ObjectDoesNotExist
from django.http import Http404
import hmac
import os

from rest_framework import generics
from rest_framework.exceptions import PermissionDenied
from rest_framework.throttling import AnonRateThrottle
from .models import Campaign, Branch, CampaignStatus, LeadSubmission
from .serializers import CampaignSerializer, BranchSerializer, LeadSubmissionSerializer

class ActiveCampaignView(generics.RetrieveAPIView):
    serializer_class = CampaignSerializer

    def get_object(self):
        campaign = Campaign.objects.filter(
            status=CampaignStatus.PUBLISHED,
            is_active=True,
        ).first()
        if campaign:
            return campaign
        fallback_campaign = Campaign.objects.filter(
            status=CampaignStatus.PUBLISHED
        ).order_by("id").first()
        if fallback_campaign:
            return fallback_campaign
        raise Http404("No campaigns found.")

class CampaignDetailView(generics.RetrieveAPIView):
    # Read-only: campaigns are edited in Django admin, never via the public API.
    serializer_class = CampaignSerializer
    lookup_field = 'slug'

    def get_queryset(self):
        return Campaign.objects.filter(status=CampaignStatus.PUBLISHED)

class BranchDetailView(generics.RetrieveAPIView):
    serializer_class = BranchSerializer
    
    def get_object(self):
        campaign_slug = self.kwargs.get('campaign_slug')
        branch_slug = self.kwargs.get('branch_slug')
        try:
            return Branch.objects.get(
                campaign__slug=campaign_slug,
                campaign__status=CampaignStatus.PUBLISHED,
                slug=branch_slug,
            )
        except ObjectDoesNotExist as exc:
            raise Http404("Branch not found.") from exc

class LeadSubmissionThrottle(AnonRateThrottle):
    # Backstop against scripted floods hitting the API directly. Legit traffic arrives
    # via the Vercel /api/leads route, which rate-limits per visitor IP itself.
    rate = os.getenv('LEAD_THROTTLE_RATE', '30/min')


class LeadSubmissionCreateView(generics.CreateAPIView):
    queryset = LeadSubmission.objects.all()
    serializer_class = LeadSubmissionSerializer
    throttle_classes = [LeadSubmissionThrottle]

    def create(self, request, *args, **kwargs):
        # Opt-in shared secret: once LEAD_INGEST_SECRET is set here AND on Vercel,
        # only the site's own /api/leads route can write leads.
        secret = os.getenv('LEAD_INGEST_SECRET', '')
        if secret and not hmac.compare_digest(request.headers.get('X-Lead-Ingest-Key', ''), secret):
            raise PermissionDenied('Not allowed.')
        return super().create(request, *args, **kwargs)
