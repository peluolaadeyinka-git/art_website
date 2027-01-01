'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, ExternalLink, Loader2 } from 'lucide-react';
import { ARTIST_PROFILE } from '@/data/artist';
import { getWhatsAppUrl, toTelHref } from '@/lib/contact';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';

export function ContactClient({ initialSubject = '' }: { initialSubject?: string }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState(initialSubject || 'General Studio Enquiry');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const whatsappUrl = getWhatsAppUrl();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !email.includes('@') || !subject.trim() || !message.trim()) {
      setError('Please enter your name, a valid email address, subject, and your message.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'general',
          fullName: name,
          email,
          phone,
          subject,
          message,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { inquiryId?: string; message?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Unable to submit your enquiry right now.');
      setSubmittedRef(data.inquiryId || 'Received');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit your enquiry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-14 md:py-20 space-y-16">
      {/* Header */}
      <div className="border-b border-[#2A2A28] pb-8 space-y-4">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">
          Studio &amp; Representation
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <h1 className="text-4xl md:text-6xl font-light uppercase tracking-[-0.02em] text-[#F5F5F3]">
            Contact
          </h1>
          <p className="text-xs uppercase tracking-[0.06em] text-[#B8B8B3] max-w-xl leading-relaxed">
            For artwork acquisitions, exhibition loans, press interviews, commissions and studio visits.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: Studio Details, Socials & Representation */}
        <div className="lg:col-span-5 space-y-10">
          <div className="space-y-6">
            <h2 className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#8E8E8A]">
              Direct Studio Information
            </h2>
            <dl className="divide-y divide-[#2A2A28] border-t border-b border-[#2A2A28]">
              <div className="py-4 space-y-1">
                <dt className="text-[10px] uppercase tracking-[0.14em] text-[#7A7A76]">
                  Email
                </dt>
                <dd className="text-sm text-[#F5F5F3] break-all">
                  <a
                    href={`mailto:${ARTIST_PROFILE.contact.email}`}
                    className="underline underline-offset-4 decoration-[#3A3A37] hover:decoration-[#F5F5F3] transition-colors"
                  >
                    {ARTIST_PROFILE.contact.email}
                  </a>
                </dd>
              </div>

              <div className="py-4 space-y-1">
                <dt className="text-[10px] uppercase tracking-[0.14em] text-[#7A7A76]">
                  Telephone
                </dt>
                <dd className="text-sm text-[#B8B8B3] space-y-1">
                  {ARTIST_PROFILE.contact.phones.length > 0 ? (
                    ARTIST_PROFILE.contact.phones.map((phone) => (
                      <a
                        key={phone}
                        href={toTelHref(phone)}
                        className="block hover:text-[#F5F5F3] transition-colors"
                      >
                        {phone}
                      </a>
                    ))
                  ) : (
                    <span>Not supplied</span>
                  )}
                </dd>
              </div>

              <div className="py-4 space-y-1">
                <dt className="text-[10px] uppercase tracking-[0.14em] text-[#7A7A76]">
                  WhatsApp
                </dt>
                <dd className="text-sm">
                  {whatsappUrl ? (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-[#F5F5F3] hover:underline underline-offset-4"
                    >
                      <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                      <span>Chat with the studio</span>
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </a>
                  ) : (
                    <span className="text-[#7A7A76]">Not listed</span>
                  )}
                </dd>
              </div>

              <div className="py-4 space-y-1">
                <dt className="text-[10px] uppercase tracking-[0.14em] text-[#7A7A76]">
                  Studio Location
                </dt>
                <dd className="text-sm text-[#F5F5F3]">
                  {ARTIST_PROFILE.contact.studioAddress}
                </dd>
                <dd className="text-xs text-[#8E8E8A] pt-1">
                  {ARTIST_PROFILE.contact.visitingHoursNote}
                </dd>
              </div>
            </dl>
          </div>

          {/* Commission Enquiry Link */}
          <div className="border border-[#2A2A28] bg-[#141413] p-6 space-y-3">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#8E8E8A]">
              Personalised Artwork
            </p>
            <h3 className="text-2xl font-light uppercase tracking-wide text-[#F5F5F3]">
              Commission Enquiries
            </h3>
            <p className="text-sm text-[#9A9A95] leading-relaxed">
              Looking for bespoke dimensions or a site-specific work? Use the dedicated commission brief form.
            </p>
            <div className="pt-1">
              <Link
                href="/commissions"
                className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] font-medium text-[#F5F5F3] hover:text-white underline underline-offset-4"
              >
                <span>Open Commission Request Form</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </Link>
            </div>
          </div>

          {/* Gallery / Representation Information */}
          <div className="space-y-3 border-t border-[#2A2A28] pt-6">
            <h2 className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#8E8E8A]">
              Representation
            </h2>
            <p className="text-xl font-light uppercase tracking-wide text-[#F5F5F3]">
              {ARTIST_PROFILE.contact.representation.galleryName}
            </p>
            <p className="text-xs text-[#8E8E8A]">
              {ARTIST_PROFILE.contact.representation.galleryLocation}
            </p>
            <p className="text-sm text-[#9A9A95] leading-relaxed">
              {ARTIST_PROFILE.contact.representation.galleryNote}
            </p>
            <p className="text-sm text-[#9A9A95] leading-relaxed">
              You can also visit the{' '}
              <Link
                href="/shop"
                className="text-[#F5F5F3] underline underline-offset-4 decoration-[#3A3A37] hover:decoration-[#F5F5F3] transition-colors"
              >
                Shop
              </Link>{' '}
              page to discover other platforms where artworks are available.
            </p>
          </div>

          {/* Social Media Channels */}
          <div id="social-channels" className="space-y-4 border-t border-[#2A2A28] pt-6">
            <h2 className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#8E8E8A]">
              Social Channels
            </h2>
            <p className="text-xs text-[#8E8E8A] leading-relaxed">
              Studio social channels are listed below.
            </p>
            <ul className="divide-y divide-[#2A2A28] border-t border-b border-[#2A2A28]">
              {ARTIST_PROFILE.socialLinks.map((social) => (
                <li
                  key={social.platform}
                  className="py-3 flex items-center justify-between gap-4 text-sm"
                >
                  <span className="text-xs uppercase tracking-[0.12em] font-medium text-[#F5F5F3]">
                    {social.platform}
                  </span>
                  {social.isConfigured && social.url ? (
                    <a
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[#F5F5F3] hover:underline"
                    >
                      <span>{social.handle}</span>
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </a>
                  ) : (
                    <span className="text-xs text-[#7A7A76]">
                      {social.handle || 'Not listed'}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: General Enquiry Form */}
        <div className="lg:col-span-7 bg-[#141413] border border-[#2A2A28] p-6 md:p-10 space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl md:text-3xl font-light uppercase tracking-wide text-[#F5F5F3]">
              General Studio Enquiry
            </h2>
            <p className="text-sm text-[#9A9A95] leading-relaxed">
              Send a message regarding available works, viewing appointments, press, or exhibition enquiries.
            </p>
          </div>

          <div className="border border-[#2A2A28] bg-[#181816] p-4 flex items-start gap-3 text-xs text-[#B8B8B3]">
            <p className="leading-relaxed">
              Please include details of the work or enquiry so the studio can respond accurately. Your message is saved securely for studio review. For a direct reply, you may also use email or WhatsApp.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={`mailto:${ARTIST_PROFILE.contact.email}?subject=${encodeURIComponent('Studio Enquiry')}`}
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-3 bg-[#F5F5F3] text-[#0F0F0E] text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-white transition-colors"
            >
              Email the Studio
            </a>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-3 border border-[#2E2E2B] text-[#F5F5F3] text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-[#1E1E1C] hover:border-[#3A3A37] transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                Chat on WhatsApp
              </a>
            )}
          </div>

          {submittedRef ? (
            <div className="border border-[#2A2A28] bg-[#0F0F0E] p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#F5F5F3]">
                <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
                <span className="text-[11px] font-medium uppercase tracking-[0.14em]">
                  Enquiry Recorded
                </span>
              </div>
              <h3 className="text-2xl font-light uppercase tracking-wide text-[#F5F5F3]">
                Reference {submittedRef}
              </h3>
              <p className="text-sm text-[#B8B8B3] leading-relaxed">
                Thank you, {name}. Your enquiry regarding “{subject}” has been received and saved for studio review. For a direct reply, you may also email {ARTIST_PROFILE.contact.email} or message the studio on WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedRef(null);
                  setMessage('');
                }}
                className="px-5 py-2.5 text-[11px] uppercase tracking-[0.14em] font-medium bg-[#F5F5F3] text-[#0F0F0E] hover:bg-white transition-colors"
              >
                Write Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <p className="text-xs text-[#FCA5A5] bg-[#450A0A] border border-[#7F1D1D] px-4 py-3">
                  {error}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label htmlFor="contact-name" className="block text-[11px] uppercase tracking-[0.12em] text-[#9A9A95]">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="contact-email" className="block text-[11px] uppercase tracking-[0.12em] text-[#9A9A95]">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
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
                <label htmlFor="contact-phone" className="block text-[11px] uppercase tracking-[0.12em] text-[#9A9A95]">
                  Phone (optional)
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 ..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-subject" className="block text-[11px] uppercase tracking-[0.12em] text-[#9A9A95]">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] focus:outline-none focus:border-[#F5F5F3]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-message" className="block text-[11px] uppercase tracking-[0.12em] text-[#9A9A95]">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your enquiry regarding works, studio visits, or press..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto min-h-[44px] px-7 py-3 bg-[#F5F5F3] text-[#0F0F0E] text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-white transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {submitting ? 'Sending...' : 'Send Enquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
