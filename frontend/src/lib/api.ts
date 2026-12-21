import axios from 'axios';
import { readAttribution } from '@/lib/attribution';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'https://scsfunnelsystem-production.up.railway.app/api/',
});

export default api;

export const fetchCampaign = async (slug: string) => {
  const response = await api.get(`campaigns/${slug}/`);
  return response.data;
};

export const fetchActiveCampaign = async () => {
  const response = await api.get('campaigns/active/');
  return response.data;
};

export const fetchBranch = async (campaignSlug: string, branchSlug: string) => {
  const response = await api.get(`campaigns/${campaignSlug}/branches/${branchSlug}/`);
  return response.data;
};

// Leads go through our own Next.js route (/api/leads), which saves them to the
// backend and then emails a new-lead alert. Slugs are used only for the alert.
export const submitLead = async (
  data: Record<string, unknown>,
  slugs: { campaignSlug: string; branchSlug: string },
) => {
  const response = await axios.post('/api/leads', {
    ...data,
    attribution: readAttribution() || {},
    _campaign_slug: slugs.campaignSlug,
    _branch_slug: slugs.branchSlug,
  });
  return response.data;
};
