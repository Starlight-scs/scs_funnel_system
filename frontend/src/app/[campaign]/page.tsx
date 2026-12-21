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
import Link from 'next/link';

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
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setIsMuted(v.muted);
    if (!v.muted) v.play().catch(() => {});
  };

  return (
    <main className="relative min-h-screen w-full bg-[#06140f] text-white md:h-screen md:overflow-hidden">
      {/* Video: hero at the top on mobile, full-screen background on desktop */}
      <div className="relative h-[46vh] w-full overflow-hidden md:absolute md:inset-0 md:h-auto">
        {campaign.intro_video_url && (
          <video
            ref={videoRef}
            src={campaign.intro_video_url}
            poster={posterFor(campaign.intro_video_url)}
            autoPlay
            muted
            loop
            playsInline
            className="h-full w-full object-cover"
          />
        )}
        {/* Overlays: light gradient on mobile so the speaker stays visible, darker wash on desktop */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-[#06140f] md:hidden"></div>
        <div className="absolute inset-0 hidden bg-black/50 md:block"></div>

        {/* Sound control (mobile position: inside the hero) */}
        <SoundButton isMuted={isMuted} onToggle={toggleMute} className="absolute bottom-4 left-4 z-20 md:hidden" />
      </div>

      {/* Content Layer */}
      <div className="relative z-10 flex flex-col items-center px-4 pb-10 md:h-full md:flex-row md:items-center md:p-8">
        {/* Title Section - below the hero on mobile, left side on desktop */}
        <div className="flex w-full items-center justify-center px-2 pb-6 pt-2 md:flex-1 md:p-8">
          <div className="text-center">
            <h1 className="mb-3 text-3xl font-bold tracking-tight drop-shadow-lg sm:text-4xl md:mb-6 md:text-5xl lg:text-6xl xl:text-7xl">
              {campaign.name}
            </h1>
            <p className="text-lg text-slate-100 drop-shadow-md sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl">
              {campaign.headline}
            </p>
          </div>
        </div>

        {/* Branch Selection Panel — all paths visible without scrolling on desktop */}
        <div className="fc-panel-dark w-full max-w-md p-5 shadow-2xl backdrop-blur-md md:max-h-[calc(100vh-4rem)] md:overflow-y-auto md:p-6 lg:max-w-2xl lg:p-7 md:mr-2 lg:mr-3">
          <div className="mb-4 text-center md:mb-5">
            <p className="fc-eyebrow-mint mb-2">Starlight Funnels</p>
            <h2 className="mb-1 text-xl font-semibold md:text-2xl">There is a place for you here.</h2>
            <p className="text-xs text-emerald-100/60 md:text-sm">Select what fits your situation.</p>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {campaign.branches.map((branch: any) => (
              <Card
                key={branch.id}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border-white/10 bg-white/[.05] text-center text-white transition-all hover:-translate-y-0.5 hover:border-[#2ee3a7]/60 hover:shadow-2xl"
                onClick={() => handleBranchSelect(branch)}
              >
                <CardHeader className="p-3 md:p-4">
                  <CardTitle className="text-lg transition-colors group-hover:text-[#2ee3a7] md:text-xl">{branch.label}</CardTitle>
                  <CardDescription className="text-sm text-emerald-100/50">{branch.description}</CardDescription>
                </CardHeader>
                <CardContent className="p-3 pt-0 md:p-4 md:pt-0">
                  <Button size="sm" className="h-9 rounded-xl bg-[#0b7f60] px-5 py-2 text-sm font-extrabold text-white shadow-[0_5px_15px_#0b7f6040] transition-all group-hover:bg-[#2ee3a7] group-hover:text-[#092019]">
                    Explore
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-5 text-center md:mt-6">
            <p className="fc-eyebrow-mint opacity-70">Powered by Starlight Creative Studios</p>
            <Link href="/privacy" className="mt-2 inline-block text-xs text-emerald-100/60 underline hover:text-white">Privacy Policy</Link>
          </div>
        </div>
      </div>

      {/* Sound control (desktop position) */}
      <SoundButton isMuted={isMuted} onToggle={toggleMute} className="absolute bottom-8 left-8 z-20 hidden md:flex" />
    </main>
  );
}

function SoundButton({ isMuted, onToggle, className = '' }: { isMuted: boolean; onToggle: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isMuted ? 'Turn sound on' : 'Mute'}
      className={`${className} flex items-center gap-2 rounded-full border border-white/25 bg-black/60 backdrop-blur-sm transition-colors hover:bg-black/80 ${
        isMuted ? 'px-4 py-2.5' : 'p-2.5'
      }`}
    >
      {isMuted ? (
        <>
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2ee3a7] opacity-75"></span>
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#2ee3a7]"></span>
          </span>
          <VolumeX className="h-5 w-5 text-white" />
          <span className="text-sm font-semibold text-white">Tap for sound</span>
        </>
      ) : (
        <Volume2 className="h-5 w-5 text-white" />
      )}
    </button>
  );
}
