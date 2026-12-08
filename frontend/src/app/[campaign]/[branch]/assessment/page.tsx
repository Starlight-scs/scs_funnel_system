'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFunnelStore } from '@/store/useFunnelStore';
import { submitLead } from '@/lib/api';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

const leadSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
});

export default function AssessmentPage() {
  const { campaign: campaignSlug, branch: branchSlug } = useParams();
  const router = useRouter();
  const { branch } = useFunnelStore();
  // Steps 0..questions.length-1 are questions; the LAST step is contact capture.
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<z.infer<typeof leadSchema>>({
    resolver: zodResolver(leadSchema),
  });

  if (!branch) return <div className="text-center p-8">Loading...</div>;

  const questions = branch.assessment?.questions || [];
  const campaignId =
    typeof branch.campaign === 'number' ? branch.campaign : branch.campaign?.id;
  const totalSteps = questions.length + 1;
  const isContactStep = step === questions.length;
  const progress = (step / totalSteps) * 100;

  const nextStep = () => {
    if (isContactStep) {
      form.handleSubmit(handleSubmitAll)();
    } else {
      setStep(step + 1);
    }
  };

  const handleSubmitAll = async () => {
    if (!campaignId) {
      alert('Campaign data is missing. Please go back and try again.');
      return;
    }

    setIsSubmitting(true);
    try {
      const leadData = form.getValues();
      const payload = {
        campaign: campaignId,
        branch: branch.id,
        cta_type: 'assessment',
        ...leadData,
        responses: Object.entries(answers).map(([qId, answer]) => ({
          question: parseInt(qId),
          answer,
        })),
      };
      await submitLead(payload, { campaignSlug: String(campaignSlug), branchSlug: String(branchSlug) });
      router.push(`/${campaignSlug}/${branchSlug}/success`);
    } catch (err) {
      console.error(err);
      alert('Error submitting. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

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
            {isContactStep ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>First Name</Label>
                    <Input {...form.register('first_name')} placeholder="Jane" />
                    {form.formState.errors.first_name && <p className="text-red-500 text-sm">{form.formState.errors.first_name.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Last Name</Label>
                    <Input {...form.register('last_name')} placeholder="Doe" />
                    {form.formState.errors.last_name && <p className="text-red-500 text-sm">{form.formState.errors.last_name.message}</p>}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input {...form.register('email')} placeholder="jane@example.com" />
                  {form.formState.errors.email && <p className="text-red-500 text-sm">{form.formState.errors.email.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Phone (Optional)</Label>
                  <Input {...form.register('phone')} placeholder="555-0123" />
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <h3 className="text-xl font-medium">{questions[step].text}</h3>
                {questions[step].type === 'multiple_choice' ? (
                  <RadioGroup
                    onValueChange={(val) =>
                      setAnswers((current) => ({
                        ...current,
                        [questions[step].id]: val,
                      }))
                    }
                    value={answers[questions[step].id] ?? ''}
                  >
                    {questions[step].options.map((opt: string, idx: number) => (
                      <div key={idx} className="flex items-center space-x-2 border border-[#dbe2df] p-3 rounded-xl hover:bg-[#f0faf6] hover:border-[#15a77b] transition-all">
                        <RadioGroupItem value={opt} id={`opt-${idx}`} />
                        <Label htmlFor={`opt-${idx}`} className="w-full cursor-pointer">{opt}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                ) : (
                  <Input
                    onChange={(e) =>
                      setAnswers((current) => ({
                        ...current,
                        [questions[step].id]: e.target.value,
                      }))
                    }
                    value={answers[questions[step].id] || ''}
                    placeholder="Type your answer here..."
                  />
                )}
              </div>
            )}

            <div className="flex justify-between mt-8">
              {step > 0 && <Button variant="ghost" onClick={() => setStep(step - 1)}>Back</Button>}
              <Button
                className="ml-auto rounded-xl bg-[#0b7f60] text-white font-bold px-6 shadow-[0_5px_15px_#0b7f6025] hover:bg-[#08694f] hover:-translate-y-px transition-all"
                onClick={nextStep}
                disabled={isSubmitting}
              >
                {isContactStep ? (isSubmitting ? 'Submitting...' : 'See My Results') : 'Continue'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
