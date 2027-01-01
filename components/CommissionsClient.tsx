'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { GalleryImage } from '@/components/GalleryImage';

const PROCESS_STEPS = [
  {
    step: '01.',
    title: 'Dialogue & Brief',
    description:
      'Share the intended setting, preferred scale, medium and any reference works that resonate with the project.',
  },
  {
    step: '02.',
    title: 'Proposal & Material Direction',
    description:
      'The studio considers the brief and discusses approach, materials and schedule before any work begins.',
  },
  {
    step: '03.',
    title: 'Studio Execution',
    description:
      'The work is developed in the studio, with progress discussed directly with the client through to completion.',
  },
];

export function CommissionsClient() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [medium, setMedium] = useState('Oil');
  const [dimensions, setDimensions] = useState('');
  const [setting, setSetting] = useState('Private Residence');
  const [timeline, setTimeline] = useState('To be discussed');
  const [brief, setBrief] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !email.includes('@') || !brief.trim()) {
      setError('Please complete your name, a valid email address, and a brief project description.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'commission',
          fullName: name,
          email,
          phone,
          subject: `Commission enquiry - ${medium}${dimensions.trim() ? ` (${dimensions.trim()})` : ''}`,
          message: brief,
          medium,
          dimensions,
          setting,
          timeline,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { inquiryId?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Unable to submit your commission enquiry right now.');
      setSubmittedRef(data.inquiryId || 'Received');
      setBrief('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit your commission enquiry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-14 md:py-20 space-y-16">
      {/* Header */}
      <div className="border-b border-[#2A2A28] pb-8 space-y-4">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">
          Bespoke Art Commissions
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <h1 className="text-4xl md:text-6xl font-light uppercase tracking-[-0.02em] text-[#F5F5F3]">
            Commissions
          </h1>
          <p className="text-xs uppercase tracking-[0.06em] text-[#B8B8B3] max-w-xl leading-relaxed">
            Enquire about a bespoke painting, sculpture or commissioned work developed in dialogue with the studio.
          </p>
        </div>
      </div>

      {/* Visual & Process Overview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 aspect-[16/10] border border-[#2A2A28]">
          <GalleryImage
            protectedArtwork={false}
            src="/images/hero_studio_painting_1796458023993.jpg"
            alt="Large-scale canvas in natural studio light"
            title="Large-Scale Commission Study"
            priority
            className="w-full h-full"
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
        </div>
        <div className="lg:col-span-6 space-y-6">
          <h2 className="text-2xl md:text-3xl font-light uppercase tracking-wide text-[#F5F5F3]">
            A considered process from brief to completion.
          </h2>
          <div className="space-y-5">
            {PROCESS_STEPS.map((item) => (
              <div key={item.step} className="border-t border-[#2A2A28] pt-4 space-y-1">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#F5F5F3] font-medium tabular-nums">
                  {item.step} {item.title}
                </p>
                <p className="text-sm text-[#9A9A95] leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Structured Commission Enquiry Form */}
      <section className="border-t border-[#2A2A28] pt-14 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-5">
          <h2 className="text-2xl md:text-3xl font-light uppercase tracking-wide text-[#F5F5F3]">
            Submit a Commission Brief
          </h2>
          <p className="text-sm text-[#9A9A95] leading-relaxed">
            Share approximate dimensions, preferred medium, and installation setting. The studio welcomes inquiries from private collectors, interior architects, and curators.
          </p>
          <div className="border border-[#2A2A28] bg-[#161614] p-5 flex items-start gap-3 text-xs text-[#B8B8B3]">
            <p className="leading-relaxed">
              Share as much detail as you can about the intended work. Your commission enquiry is saved securely for studio review.
            </p>
          </div>
          <p className="text-xs uppercase tracking-wider text-[#8E8E8A]">
            Prefer a general question?{' '}
            <Link href="/contact" className="text-[#F5F5F3] underline underline-offset-4">
              Visit Contact
            </Link>
            .
          </p>
        </div>

        <div className="lg:col-span-7 bg-[#141413] border border-[#2A2A28] p-6 md:p-10">
          {submittedRef ? (
            <div className="space-y-5 py-6">
              <div className="flex items-center gap-2 text-[#F5F5F3]">
                <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
                <span className="text-[11px] font-medium uppercase tracking-[0.16em]">
                  Commission Enquiry Recorded
                </span>
              </div>
              <h3 className="text-3xl font-light uppercase tracking-wide text-[#F5F5F3]">
                Reference {submittedRef}
              </h3>
              <p className="text-sm text-[#B8B8B3] leading-relaxed">
                Thank you, {name}. Your commission enquiry ({medium}, {dimensions || 'dimensions to be discussed'}) has been received and saved for studio review.
              </p>
              <p className="text-xs text-[#8E8E8A] leading-relaxed">
                The studio will review your brief and respond using the contact details you provided.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedRef(null);
                  setBrief('');
                }}
                className="px-5 py-2.5 text-[11px] uppercase tracking-[0.14em] font-medium bg-[#F5F5F3] text-[#0F0F0E] hover:bg-white transition-colors"
              >
                Draft Another Brief
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <p className="text-xs text-[#FCA5A5] bg-[#450A0A] border border-[#7F1D1D] px-4 py-3">
                  {error}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label htmlFor="com-name" className="block text-[11px] uppercase tracking-[0.12em] text-[#9A9A95]">
                    Your Name
                  </label>
                  <input
                    id="com-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="com-email" className="block text-[11px] uppercase tracking-[0.12em] text-[#9A9A95]">
                    Email Address
                  </label>
                  <input
                    id="com-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="com-phone" className="block text-[11px] uppercase tracking-[0.12em] text-[#9A9A95]">
                  Phone (optional)
                </label>
                <input
                  id="com-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 ..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label htmlFor="com-medium" className="block text-[11px] uppercase tracking-[0.12em] text-[#9A9A95]">
                    Preferred Medium
                  </label>
                  <select
                    id="com-medium"
                    value={medium}
                    onChange={(e) => setMedium(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] focus:outline-none focus:border-[#F5F5F3]"
                  >
                    <option>Oil</option>
                    <option>Acrylic</option>
                    <option>Watercolour</option>
                    <option>Sculpture</option>
                    <option>Open to Studio Recommendation</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="com-dimensions" className="block text-[11px] uppercase tracking-[0.12em] text-[#9A9A95]">
                    Approximate Dimensions
                  </label>
                  <input
                    id="com-dimensions"
                    type="text"
                    value={dimensions}
                    onChange={(e) => setDimensions(e.target.value)}
                    placeholder="e.g. 120 × 160 cm"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label htmlFor="com-setting" className="block text-[11px] uppercase tracking-[0.12em] text-[#9A9A95]">
                    Intended Placement
                  </label>
                  <select
                    id="com-setting"
                    value={setting}
                    onChange={(e) => setSetting(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] focus:outline-none focus:border-[#F5F5F3]"
                  >
                    <option>Private Residence</option>
                    <option>Hospitality / Architectural Project</option>
                    <option>Corporate or Institutional Collection</option>
                    <option>Gift / Milestone Commission</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="com-timeline" className="block text-[11px] uppercase tracking-[0.12em] text-[#9A9A95]">
                    Desired Timeline
                  </label>
                  <select
                    id="com-timeline"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] focus:outline-none focus:border-[#F5F5F3]"
                  >
                    <option>To be discussed</option>
                    <option>Specific date in mind</option>
                    <option>Flexible</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="com-brief" className="block text-[11px] uppercase tracking-[0.12em] text-[#9A9A95]">
                  Vision, Palette &amp; Reference Works
                </label>
                <textarea
                  id="com-brief"
                  rows={4}
                  required
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  placeholder="Describe the atmosphere of the space, preferred scale, or works that drew your interest..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto min-h-[44px] px-7 py-3 bg-[#F5F5F3] text-[#0F0F0E] text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-white transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {submitting ? 'Sending...' : 'Send Commission Enquiry'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
