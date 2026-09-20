'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { CheckCircle2 } from 'lucide-react';

export default function SuccessPage() {
  const { campaign: campaignSlug } = useParams();
  const router = useRouter();

  return (
    <main className="fc-hero min-h-screen flex items-center justify-center p-4">
      <div className="fc-panel text-center space-y-6 max-w-md p-10">
        <div className="flex justify-center">
          <span className="grid place-content-center w-20 h-20 rounded-3xl bg-[#dff8ee] shadow-[0_0_40px_#2ee3a733]">
            <CheckCircle2 className="h-12 w-12 text-[#0d8f6a]" />
          </span>
        </div>
        <p className="fc-eyebrow">Submission received</p>
        <h1 className="text-4xl font-bold text-slate-900">You&apos;re all set!</h1>
        <p className="text-lg text-slate-500">
          Thank you for your submission. We&apos;ve received your information and will be in touch shortly.
        </p>
        <div className="pt-4">
          <Button size="lg" onClick={() => router.push(`/${campaignSlug}`)} className="w-full rounded-xl bg-[#0b7f60] text-white font-bold shadow-[0_5px_15px_#0b7f6025] hover:bg-[#08694f]">
            Return to Home
          </Button>
        </div>
      </div>
    </main>
  );
}
