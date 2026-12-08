'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchCampaign } from '@/lib/api';
import { useFunnelStore } from '@/store/useFunnelStore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Volume2, VolumeX } from 'lucide-react';
import { posterFor } from '@/lib/utils';

export default function CampaignPage() {
  const { campaign: campaignSlug } = useParams();
  const router = useRouter();
  const { campaign, setCampaign, setBranch } = useFunnelStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const getCampaign = async () => {
      try {
        const data = await fetchCampaign(campaignSlug as string);
        console.log('Campaign data:', data);
        console.log('Intro video URL:', data.intro_video_url);
        setCampaign(data);
      } catch (err) {
        setError('Campaign not found');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    getCampaign();
  }, [campaignSlug, setCampaign]);

  if (loading) return <div className="container mx-auto p-8"><Skeleton className="h-[400px] w-full" /></div>;
  if (error || !campaign) return <div className="text-center p-8">{error || 'Campaign not found'}</div>;

  const handleBranchSelect = (branch: any) => {
    setBranch(branch);
    router.push(`/${campaignSlug}/${branch.slug}`);
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
      setIsMuted(!isMuted);
    }
  };

  return (
    <main className="min-h-screen w-full bg-slate-950 text-white overflow-hidden relative md:h-screen">
      {/* Full Screen Video Background */}
      <div className="absolute inset-0">
        {campaign.intro_video_url && (
          <video
            ref={videoRef}
            src={campaign.intro_video_url}
            poster={posterFor(campaign.intro_video_url)}
            autoPlay
            muted
            loop
            playsInline
            className="w-full h-full object-cover"
          />
        )}
        {/* Dark Overlay */}
        <div className="absolute inset-0 bg-black/50"></div>
      </div>

      {/* Content Layer */}
      <div className="relative z-10 flex min-h-screen flex-col items-center justify-start p-4 pb-20 pt-8 md:h-full md:min-h-0 md:flex-row md:items-center md:p-8">
        {/* Title Section - Left Side */}
        <div className="flex w-full flex-1 items-center justify-center p-4 md:p-8">
          <div className="text-center">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-bold tracking-tight drop-shadow-lg mb-4 md:mb-6">
              {campaign.name}
            </h1>
            <p className="text-lg sm:text-xl md:text-2xl lg:text-4xl text-slate-100 drop-shadow-md">
              {campaign.headline}
            </p>
          </div>
        </div>

        {/* Floating Branch Selection Card - Right Side */}
        <div className="fc-panel-dark w-full max-w-md overflow-y-auto p-5 shadow-2xl backdrop-blur-md md:max-h-[calc(100vh-4rem)] md:p-8 md:mr-2 lg:mr-3">
          <div className="mb-5 md:mb-6 text-center">
            <p className="fc-eyebrow-mint mb-2">Starlight Funnels</p>
            <h2 className="text-xl md:text-2xl font-semibold mb-2">There is a place for you here.</h2>
            <p className="text-emerald-100/60 text-xs md:text-sm">Select what fits your situation.</p>
          </div>

          <div className="space-y-3 md:space-y-4">
            {campaign.branches.map((branch: any) => (
              <Card
                key={branch.id}
                className="bg-white/[.05] border-white/10 hover:border-[#2ee3a7]/60 rounded-2xl transition-all cursor-pointer hover:shadow-2xl hover:-translate-y-0.5 group text-white text-center"
                onClick={() => handleBranchSelect(branch)}
              >
                <CardHeader className="p-3 md:p-4">
                  <CardTitle className="text-xl md:text-2xl group-hover:text-[#2ee3a7] transition-colors">{branch.label}</CardTitle>
                  <CardDescription className="text-emerald-100/50 text-sm md:text-base">{branch.description}</CardDescription>
                </CardHeader>
                <CardContent className="p-3 md:p-4 pt-0">
                  <Button size="sm" className="px-5 py-2 h-9 text-sm font-extrabold rounded-xl bg-[#0b7f60] text-white shadow-[0_5px_15px_#0b7f6040] group-hover:bg-[#2ee3a7] group-hover:text-[#092019] transition-all">
                    Explore
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-6 md:mt-8 text-center">
            <p className="fc-eyebrow-mint opacity-70">Powered by Starlight Creative Studios</p>
          </div>
        </div>
      </div>

      {/* Audio Toggle Button */}
      <button
        onClick={toggleMute}
        className="absolute bottom-4 left-4 z-20 rounded-full border border-white/20 bg-black/50 p-2 transition-colors backdrop-blur-sm hover:bg-black/70 md:bottom-8 md:left-8 md:p-3"
        aria-label={isMuted ? 'Unmute' : 'Mute'}
      >
        {isMuted ? (
          <VolumeX className="w-5 h-5 md:w-6 md:h-6 text-white" />
        ) : (
          <Volume2 className="w-5 h-5 md:w-6 md:h-6 text-white" />
        )}
      </button>
    </main>
  );
}
