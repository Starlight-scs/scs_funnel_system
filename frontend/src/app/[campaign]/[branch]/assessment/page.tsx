'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFunnelStore } from '@/store/useFunnelStore';
import { fetchBranch, submitLead } from '@/lib/api';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import { CONSENT_TEXT } from '@/lib/consent';

const leadSchema = z.object({
  first_name: z.string().trim().min(1, 'First name is required').max(100),
  last_name: z.string().trim().min(1, 'Last name is required').max(100),
  email: z.string().trim().email('Please enter a valid email address'),
  phone: z
    .string()
    .trim()
    .max(20, 'Please use a shorter phone number (digits only is fine)')
    .optional(),
  contact_consent: z.boolean().refine((v) => v === true, {
    message: 'Please check the box so we can follow up with you.',
  }),
  // Honeypot: hidden from people, filled in by bots.
  company_website: z.string().optional(),
});

export default function AssessmentPage() {
  const { campaign: campaignSlug, branch: branchSlug } = useParams();
  const router = useRouter();
  const { branch: storedBranch, setBranch } = useFunnelStore();
  // The store only has the branch when the visitor clicked through from the branch page.
  // Direct links / refreshes must load it themselves.
  const storeMatches = Boolean(storedBranch && storedBranch.slug === branchSlug);
  const branch = storeMatches ? storedBranch : null;
  const [loadError, setLoadError] = useState<string | null>(null);
  // Steps 0..questions.length-1 are questions; the LAST step is contact capture.
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [stepError, setStepError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const form = useForm<z.infer<typeof leadSchema>>({
    resolver: zodResolver(leadSchema),
    defaultValues: { contact_consent: false },
  });

  useEffect(() => {
    if (storeMatches) return;
    let cancelled = false;
    fetchBranch(String(campaignSlug), String(branchSlug))
      .then((data) => {
        if (!cancelled) setBranch(data);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setLoadError('We couldn’t load this assessment.');
      });
    return () => {
      cancelled = true;
    };
  }, [storeMatches, campaignSlug, branchSlug, setBranch]);

  useEffect(() => () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
  }, []);

  if (loadError) {
    return (
      <main className="min-h-screen bg-[#f3f5f4] flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <p className="text-lg text-[#0c2b22]">{loadError}</p>
          <Button className="rounded-xl bg-[#0b7f60] text-white" onClick={() => router.push(`/${campaignSlug}`)}>
            Back to choices
          </Button>
        </div>
      </main>
    );
  }

  if (!branch) {
    return (
      <main className="min-h-screen bg-[#f3f5f4] flex items-center justify-center">
        <p className="text-[#5b6b66]">Loading your assessment…</p>
      </main>
    );
  }

  const questions = branch.assessment?.questions || [];
  const campaignId =
    typeof branch.campaign === 'number' ? branch.campaign : branch.campaign?.id;
  const totalSteps = questions.length + 1;
  const isContactStep = step === questions.length;
  const progress = ((step + 1) / totalSteps) * 100;
  const current = questions[step];

  const goNext = () => {
    if (isContactStep) {
      form.handleSubmit(handleSubmitAll)();
      return;
    }
    if (!(answers[current.id] || '').trim()) {
      setStepError(current.type === 'multiple_choice' ? 'Please choose an option to continue.' : 'Please add a short answer to continue.');
      return;
    }
    setStepError(null);
    setStep(step + 1);
  };

  const onFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    goNext();
  };

  const chooseOption = (val: string) => {
    setAnswers((prev) => ({ ...prev, [current.id]: val }));
    setStepError(null);
    // Auto-advance after a beat so the selection is visible.
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    const at = step;
    advanceTimer.current = setTimeout(() => {
      setStep((s) => (s === at ? s + 1 : s));
    }, 350);
  };

  const handleSubmitAll = async (values: z.infer<typeof leadSchema>) => {
    if (!campaignId) {
      setSubmitError('Campaign data is missing. Please go back and try again.');
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const { company_website, contact_consent, ...contact } = values;
      const payload = {
        campaign: campaignId,
        branch: branch.id,
        cta_type: 'assessment',
        ...contact,
        phone: contact.phone || '',
        contact_consent,
        _hp: company_website || '',
        responses: Object.entries(answers).map(([qId, answer]) => ({
          question: parseInt(qId),
          answer,
        })),
      };
      await submitLead(payload, { campaignSlug: String(campaignSlug), branchSlug: String(branchSlug) });
      router.push(`/${campaignSlug}/${branchSlug}/success`);
    } catch (err) {
      console.error(err);
      setSubmitError('Something went wrong sending your answers. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const errors = form.formState.errors;

  return (
    <main className="min-h-screen bg-[#f3f5f4] py-12">
      <div className="container mx-auto px-4 max-w-2xl">
        <div className="text-center mb-6">
          <p className="fc-eyebrow">Starlight Assessment</p>
        </div>
        <Progress value={progress} className="mb-8" />

        <Card className="fc-panel border-0 shadow-[0_10px_35px_#12251f14]">
          <CardHeader>
            <CardTitle className="text-center">
              {isContactStep
                ? 'Almost done!'
                : `Question ${step + 1} of ${questions.length}`}
            </CardTitle>
            {isContactStep && (
              <CardDescription className="text-center">
                Tell us where to send your results and we&apos;ll be in touch.
              </CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <form onSubmit={onFormSubmit} noValidate>
              {isContactStep ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="first_name">First Name</Label>
                      <Input id="first_name" autoComplete="given-name" {...form.register('first_name')} placeholder="Jane" />
                      {errors.first_name && <p className="text-red-600 text-sm">{errors.first_name.message}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="last_name">Last Name</Label>
                      <Input id="last_name" autoComplete="family-name" {...form.register('last_name')} placeholder="Doe" />
                      {errors.last_name && <p className="text-red-600 text-sm">{errors.last_name.message}</p>}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" inputMode="email" autoComplete="email" {...form.register('email')} placeholder="jane@example.com" />
                    {errors.email && <p className="text-red-600 text-sm">{errors.email.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone (Optional)</Label>
                    <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" {...form.register('phone')} placeholder="217-555-0123" />
                    {errors.phone && <p className="text-red-600 text-sm">{errors.phone.message}</p>}
                  </div>
                  <div className="space-y-1.5 pt-1">
                    <label htmlFor="contact_consent" className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#5b6b66]">
                      <input
                        id="contact_consent"
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#0b7f60]"
                        {...form.register('contact_consent')}
                      />
                      <span>
                        {CONSENT_TEXT} See our{' '}
                        <Link href="/privacy" target="_blank" className="font-medium text-[#0b7f60] underline">
                          Privacy Policy
                        </Link>
                        .
                      </span>
                    </label>
                    {errors.contact_consent && <p className="text-red-600 text-sm">{errors.contact_consent.message}</p>}
                  </div>
                  {/* Honeypot — visually hidden, skipped by keyboard and screen readers */}
                  <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
                    <label htmlFor="company_website">Company website</label>
                    <input id="company_website" tabIndex={-1} autoComplete="off" {...form.register('company_website')} />
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <h3 className="text-xl font-medium">{current.text}</h3>
                  {current.type === 'multiple_choice' ? (
                    <RadioGroup onValueChange={chooseOption} value={answers[current.id] ?? ''}>
                      {current.options.map((opt: string, idx: number) => (
                        <div key={idx} className="flex items-center space-x-2 border border-[#dbe2df] p-3 rounded-xl hover:bg-[#f0faf6] hover:border-[#15a77b] transition-all">
                          <RadioGroupItem value={opt} id={`q${current.id}-opt-${idx}`} />
                          <Label htmlFor={`q${current.id}-opt-${idx}`} className="w-full cursor-pointer">{opt}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  ) : (
                    <Textarea
                      rows={3}
                      onChange={(e) => {
                        setAnswers((prev) => ({ ...prev, [current.id]: e.target.value }));
                        if (stepError) setStepError(null);
                      }}
                      value={answers[current.id] || ''}
                      placeholder="Type your answer here..."
                      className="bg-white text-base"
                    />
                  )}
                  {stepError && <p className="text-red-600 text-sm">{stepError}</p>}
                </div>
              )}

              {submitError && <p className="text-red-600 text-sm mt-4">{submitError}</p>}

              <div className="flex justify-between mt-8">
                {step > 0 && (
                  <Button type="button" variant="ghost" onClick={() => { setStepError(null); setStep(step - 1); }}>
                    Back
                  </Button>
                )}
                <Button
                  type="submit"
                  className="ml-auto rounded-xl bg-[#0b7f60] text-white font-bold px-6 shadow-[0_5px_15px_#0b7f6025] hover:bg-[#08694f] hover:-translate-y-px transition-all"
                  disabled={isSubmitting}
                >
                  {isContactStep ? (isSubmitting ? 'Submitting...' : 'See My Results') : 'Continue'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
