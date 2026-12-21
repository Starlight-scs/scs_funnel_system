'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchBranch, submitLead } from '@/lib/api';
import { useFunnelStore } from '@/store/useFunnelStore';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Volume2, VolumeX, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import { CONSENT_TEXT } from '@/lib/consent';
import { posterFor } from '@/lib/utils';

declare global {
  interface Window {
    Calendly?: {
      initInlineWidget: (options: {
        url: string;
        parentElement: HTMLElement;
        resize?: boolean;
        prefill?: {
          name?: string;
          firstName?: string;
          lastName?: string;
          email?: string;
        };
      }) => void;
    };
  }
}

export default function BranchPage() {
  const { campaign: campaignSlug, branch: branchSlug } = useParams();
  const router = useRouter();
  const { branch, setBranch } = useFunnelStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCalendlyOpen, setIsCalendlyOpen] = useState(false);
  const [isCalendlyReady, setIsCalendlyReady] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleLead, setScheduleLead] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
  });
  const [scheduleConsent, setScheduleConsent] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const calendlyContainerRef = useRef<HTMLDivElement>(null);
  const hasSubmittedScheduledLeadRef = useRef(false);

  useEffect(() => {
    const getBranch = async () => {
      try {
        const data = await fetchBranch(campaignSlug as string, branchSlug as string);
        setBranch(data);
      } catch (err) {
        setError('Branch not found');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    getBranch();
  }, [campaignSlug, branchSlug, setBranch]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !branch?.video_url) {
      return;
    }

    let cancelled = false;

    const startPlayback = async () => {
      try {
        video.currentTime = 0;
        video.muted = false;
        setIsMuted(false);
        await video.play();
      } catch {
        if (cancelled) {
          return;
        }
        video.muted = true;
        setIsMuted(true);
        try {
          await video.play();
        } catch (playError) {
          console.error(playError);
        }
      }
    };

    startPlayback();

    return () => {
      cancelled = true;
    };
  }, [branch?.video_url]);

  useEffect(() => {
    if (!isCalendlyOpen || !isCalendlyReady || branch?.cta.type !== 'schedule' || !branch?.cta.config.url) {
      return;
    }

    const initCalendlyWidget = () => {
      if (!window.Calendly || !calendlyContainerRef.current) {
        return;
      }

      calendlyContainerRef.current.innerHTML = '';
      window.Calendly.initInlineWidget({
        url: branch.cta.config.url,
        parentElement: calendlyContainerRef.current,
        resize: true,
        prefill: {
          firstName: scheduleLead.first_name,
          lastName: scheduleLead.last_name,
          email: scheduleLead.email,
          name: `${scheduleLead.first_name} ${scheduleLead.last_name}`.trim(),
        },
      });
    };

    const existingScript = document.querySelector<HTMLScriptElement>('script[data-calendly-widget="true"]');
    if (existingScript) {
      initCalendlyWidget();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.async = true;
    script.dataset.calendlyWidget = 'true';
    script.onload = initCalendlyWidget;
    document.body.appendChild(script);
  }, [branch?.cta.config.url, branch?.cta.type, isCalendlyOpen, isCalendlyReady, scheduleLead.email, scheduleLead.first_name, scheduleLead.last_name]);

  useEffect(() => {
    if (!isCalendlyOpen || branch?.cta.type !== 'schedule') {
      return;
    }

    const handleCalendlyMessage = async (event: MessageEvent) => {
      if (event.origin !== 'https://calendly.com' && !event.origin.endsWith('.calendly.com')) {
        return;
      }

      if (event.data?.event !== 'calendly.event_scheduled' || hasSubmittedScheduledLeadRef.current) {
        return;
      }

      hasSubmittedScheduledLeadRef.current = true;

      try {
        await submitLead({
          campaign: branch.campaign?.id ?? branch.campaign ?? undefined,
          branch: branch.id,
          cta_type: 'schedule',
          first_name: scheduleLead.first_name,
          last_name: scheduleLead.last_name,
          email: scheduleLead.email,
          phone: scheduleLead.phone,
          contact_consent: scheduleConsent,
          responses: [],
        }, { campaignSlug: String(campaignSlug), branchSlug: String(branchSlug) });
        router.push(`/${campaignSlug}/${branchSlug}/success`);
      } catch (submissionError) {
        console.error(submissionError);
        setScheduleError('The meeting was booked, but saving the lead failed. Please contact support.');
        hasSubmittedScheduledLeadRef.current = false;
      }
    };

    window.addEventListener('message', handleCalendlyMessage);
    return () => window.removeEventListener('message', handleCalendlyMessage);
  }, [branch, branchSlug, campaignSlug, isCalendlyOpen, router, scheduleLead]);

  if (loading) return <div className="container mx-auto p-8"><Skeleton className="h-[400px] w-full" /></div>;
  if (error || !branch) return <div className="text-center p-8">{error || 'Branch not found'}</div>;

  const branchCta = branch.cta;
  const hasCta = Boolean(branchCta?.type);
  const branchDescription = branch.description || 'More information for this branch is coming soon.';

  const handleCTA = () => {
    if (!branchCta?.type) {
      return;
    }

    if (branchCta.type === 'assessment') {
      router.push(`/${campaignSlug}/${branchSlug}/assessment`);
    } else if (branchCta.type === 'schedule') {
      setScheduleError(null);
      setIsCalendlyReady(false);
      hasSubmittedScheduledLeadRef.current = false;
      setIsCalendlyOpen(true);
    } else {
      // Redirect to external URL for schedule/download
      if (branchCta.config?.url) {
        window.open(branchCta.config.url, '_blank');
      }
      router.push(`/${campaignSlug}/${branchSlug}/success`);
    }
  };

  const calendlyUrl = branchCta?.type === 'schedule' ? branchCta.config?.url : '';

  const openCalendlyScheduler = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!scheduleLead.first_name || !scheduleLead.last_name || !scheduleLead.email) {
      setScheduleError('First name, last name, and email are required.');
      return;
    }

    if (!scheduleConsent) {
      setScheduleError('Please check the box so we can follow up with you.');
      return;
    }

    setScheduleError(null);
    setIsCalendlyReady(true);
    hasSubmittedScheduledLeadRef.current = false;
  };

  const toggleMute = () => {
    if (!videoRef.current) {
      return;
    }

    const nextMuted = !videoRef.current.muted;
    videoRef.current.muted = nextMuted;
    setIsMuted(nextMuted);

    if (!nextMuted) {
      videoRef.current.play().catch((playError) => {
        console.error(playError);
      });
    }
  };

  return (
    <main className="min-h-screen w-full bg-slate-950 text-white overflow-hidden flex flex-col md:h-screen md:flex-row">
      {/* Video Section - Main Content */}
      <div className="relative flex min-h-[48vh] w-full flex-1 items-center justify-center bg-black md:min-h-0">
        <div className="relative h-full min-h-[48vh] w-full md:min-h-0">
          {branch.video_url && (
            <video
              ref={videoRef}
              key={branch.video_url}
              src={branch.video_url}
              poster={posterFor(branch.video_url)}
              autoPlay
              muted={isMuted}
              loop
              playsInline
              preload="auto"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          {!branch.video_url && <div className="absolute inset-0 bg-slate-900" />}
        </div>
        
        {/* Back Button Overlay */}
        <div className="absolute left-4 top-4 z-10 md:left-8 md:top-8">
          <Button 
            variant="ghost" 
            onClick={() => router.push(`/${campaignSlug}`)}
            className="border border-white/10 bg-black/20 text-white backdrop-blur-sm hover:bg-black/40"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to choices
          </Button>
        </div>

        <button
          type="button"
          onClick={toggleMute}
          className={`absolute bottom-4 left-4 z-20 flex items-center gap-2 rounded-full border border-white/25 bg-black/60 backdrop-blur-sm transition-colors hover:bg-black/80 md:bottom-8 md:left-8 ${
            isMuted ? 'px-4 py-2.5' : 'p-2.5 md:p-3'
          }`}
          aria-label={isMuted ? 'Turn sound on' : 'Mute'}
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
            <Volume2 className="w-5 h-5 md:w-6 md:h-6 text-white" />
          )}
        </button>
      </div>

      {isCalendlyOpen && calendlyUrl && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="relative h-[90vh] w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => {
                setIsCalendlyOpen(false);
                setIsCalendlyReady(false);
                setScheduleError(null);
              }}
              className="absolute top-4 right-4 z-10 rounded-full bg-slate-900/80 p-2 text-white transition-colors hover:bg-slate-900"
              aria-label="Close scheduler"
            >
              <X className="h-5 w-5" />
            </button>
            {!isCalendlyReady ? (
              <div className="flex h-full flex-col justify-center gap-6 bg-slate-50 p-6 md:p-10">
                <div>
                  <h2 className="text-2xl font-semibold text-slate-900">Schedule a conversation</h2>
                  <p className="mt-2 text-sm text-slate-600">
                    Add your contact details first. Once the meeting is booked, this branch will register it as a lead submission automatically.
                  </p>
                </div>

                <form className="grid gap-4 md:grid-cols-2" onSubmit={openCalendlyScheduler}>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-800">First name</label>
                    <Input
                      value={scheduleLead.first_name}
                      onChange={(event) =>
                        setScheduleLead((current) => ({ ...current, first_name: event.target.value }))
                      }
                      placeholder="Jane"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-800">Last name</label>
                    <Input
                      value={scheduleLead.last_name}
                      onChange={(event) =>
                        setScheduleLead((current) => ({ ...current, last_name: event.target.value }))
                      }
                      placeholder="Doe"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium text-slate-800">Email</label>
                    <Input
                      type="email"
                      value={scheduleLead.email}
                      onChange={(event) =>
                        setScheduleLead((current) => ({ ...current, email: event.target.value }))
                      }
                      placeholder="jane@example.com"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium text-slate-800">Phone</label>
                    <Input
                      value={scheduleLead.phone}
                      onChange={(event) =>
                        setScheduleLead((current) => ({ ...current, phone: event.target.value }))
                      }
                      placeholder="555-0123"
                    />
                  </div>
                  <label className="md:col-span-2 flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-slate-600">
                    <input
                      type="checkbox"
                      checked={scheduleConsent}
                      onChange={(event) => setScheduleConsent(event.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#0b7f60]"
                    />
                    <span>
                      {CONSENT_TEXT} See our{' '}
                      <Link href="/privacy" target="_blank" className="font-medium text-[#0b7f60] underline">Privacy Policy</Link>.
                    </span>
                  </label>
                  {scheduleError && (
                    <p className="md:col-span-2 text-sm font-medium text-red-600">{scheduleError}</p>
                  )}
                  <div className="md:col-span-2 flex justify-end">
                    <Button type="submit">Continue to scheduler</Button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="h-full w-full bg-white">
                {scheduleError && (
                  <div className="border-b border-red-200 bg-red-50 px-6 py-3 text-sm font-medium text-red-700">
                    {scheduleError}
                  </div>
                )}
                <div ref={calendlyContainerRef} className="h-full w-full" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Info & CTA Sidebar */}
      <div className="fc-hero w-full border-t border-white/10 p-6 md:h-full md:w-[400px] md:border-l md:border-t-0 md:p-8 md:overflow-y-auto">
        <div className="mb-8 md:mt-12">
          <p className="fc-eyebrow-mint mb-3">Your Path</p>
          <h1 className="text-3xl font-bold tracking-tight mb-4">{branch.name}</h1>
          <p className="text-emerald-100/70 text-lg leading-relaxed">{branchDescription}</p>
        </div>

        <div className="space-y-6 pb-2 md:mt-auto md:pb-8">
          <div className="p-6 bg-white/[.06] rounded-2xl border border-white/10">
            <h2 className="text-xl font-semibold mb-4 text-center">Ready to take the next step?</h2>
            {hasCta ? (
              <Button size="lg" className="w-full py-6 text-lg rounded-xl bg-[#0b7f60] text-white shadow-[0_5px_15px_#0b7f6040] hover:bg-[#08694f] hover:scale-[1.02] transition-transform" onClick={handleCTA}>
                {branchCta.type === 'assessment' ? 'Start Assessment' : branchCta.config?.button_text || 'Continue'}
              </Button>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-600 px-4 py-6 text-center text-sm text-slate-400">
                This branch is live, but its next-step CTA has not been configured yet.
              </div>
            )}
          </div>
          
          <div className="text-center">
            <p className="fc-eyebrow-mint opacity-70">Powered by Starlight Creative Studios</p>
            <Link href="/privacy" className="mt-2 inline-block text-xs text-emerald-100/60 underline hover:text-white">Privacy Policy</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
