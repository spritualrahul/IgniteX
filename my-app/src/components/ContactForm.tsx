'use client';

import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import emailjs from '@emailjs/browser';
import { MdEmail, MdCall } from 'react-icons/md';
import { FaWhatsapp } from 'react-icons/fa';
import { MessageSquare, Video, CheckCircle2, ArrowRight, ShieldCheck, Globe2 } from 'lucide-react';
import countries from './countries.json';
import dynamic from 'next/dynamic';
import { useSearchParams, usePathname } from 'next/navigation';
import { SERVICE_OPTIONS } from '@/lib/db/types';

const MeetingBooking = dynamic(() => import('./MeetingBooking'), {
  ssr: false,
  loading: () => <div className="w-full h-96 bg-slate-50 rounded-xl animate-pulse" />,
});

const DotLottieReact = dynamic(
  () => import('@lottiefiles/dotlottie-react').then((mod) => mod.DotLottieReact),
  {
    ssr: false,
    loading: () => <div className="w-full h-52 bg-white/5 rounded-2xl animate-pulse" />,
  }
);

interface Country {
  name: string;
  code: string;
  flag: string;
}

type ContactTab = 'general_contact' | 'meeting';

const ContactForm: React.FC = () => {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [activeTab, setActiveTab] = useState<ContactTab>('general_contact');
  const [selectedCountry, setSelectedCountry] = useState<Country>(countries[0]);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ code: string; message: string } | null>(null);
  const [honeypot, setHoneypot] = useState('');

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    company: '',
    service: 'Web Development',
    budget: '',
    timeline: '',
    preferredContactMethod: 'Email',
    message: '',
  });

  useEffect(() => {
    const tab = searchParams.get('tab');
    const type = searchParams.get('type');
    if (tab === 'meeting') {
      setActiveTab('meeting');
    } else {
      setActiveTab('general_contact');
      if (type === 'seo') setForm((f) => ({ ...f, service: 'SEO Services' }));
      else if (type === 'digital_marketing') setForm((f) => ({ ...f, service: 'Digital Marketing' }));
      else if (type === 'ai_automation') setForm((f) => ({ ...f, service: 'AI & Automation' }));
      else if (type === 'web_dev') setForm((f) => ({ ...f, service: 'Web Development' }));
    }
  }, [searchParams]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const country = countries.find((c) => c.name === e.target.value);
    if (country) setSelectedCountry(country);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (activeTab === 'meeting') return;

    setLoading(true);
    setErrorMsg(null);
    setSuccessInfo(null);

    const fullPhone = form.phone ? `${selectedCountry.code} ${form.phone}` : '';

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enquiryType: 'general_contact',
          name: form.name,
          email: form.email,
          phone: fullPhone,
          company: form.company,
          country: selectedCountry.name,
          preferredContactMethod: form.preferredContactMethod,
          referrer: typeof document !== 'undefined' ? document.referrer : undefined,
          service: form.service,
          budget: form.budget,
          timeline: form.timeline,
          message: form.message,
          sourcePage: pathname || '/',
          utmSource: searchParams.get('utm_source') || undefined,
          utmMedium: searchParams.get('utm_medium') || undefined,
          utmCampaign: searchParams.get('utm_campaign') || undefined,
          utmTerm: searchParams.get('utm_term') || undefined,
          utmContent: searchParams.get('utm_content') || undefined,
          consentAccepted: privacyAccepted,
          honeypot,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to submit your enquiry.');
      }

      if (process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID && process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY) {
        emailjs
          .send(
            process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID,
            process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID || '',
            {
              name: form.name,
              email: form.email,
              phone: fullPhone,
              subject: `${form.service} (${data.enquiryCode})`,
              message: form.message,
            },
            process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY
          )
          .catch(() => {});
      }

      setSuccessInfo({
        code: data.enquiryCode,
        message: 'Thank you. Our team has received your project brief and will respond within one business day.',
      });
      setForm({
        name: '',
        phone: '',
        email: '',
        company: '',
        service: 'Web Development',
        budget: '',
        timeline: '',
        preferredContactMethod: 'Email',
        message: '',
      });
      setPrivacyAccepted(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="w-full py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-slate-50 border-t border-slate-200/70">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Generous, Taller 2-Mode Form / Consultation Card */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 flex flex-col justify-between">
          {/* Header + 2-Tab Segmented Switch */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 mb-6 border-b border-slate-100">
            <div>
              <h2 className="text-2xl font-bold text-slate-950 tracking-tight">
                {activeTab === 'meeting' ? 'Book a Free Google Meet' : 'Start Your Website Project'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">
                {activeTab === 'meeting'
                  ? 'Pick a date and time to discuss scope and architecture.'
                  : 'Share your brief below for a scope and milestone outline.'}
              </p>
            </div>

            <div className="inline-grid grid-cols-2 shrink-0 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('general_contact');
                  setErrorMsg(null);
                  setSuccessInfo(null);
                }}
                className={`flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'general_contact'
                    ? 'bg-white text-slate-950 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <MessageSquare className={`w-3.5 h-3.5 ${activeTab === 'general_contact' ? 'text-red-600' : ''}`} />
                Enquiry Form
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('meeting');
                  setErrorMsg(null);
                  setSuccessInfo(null);
                }}
                className={`flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'meeting'
                    ? 'bg-white text-slate-950 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Video className={`w-3.5 h-3.5 ${activeTab === 'meeting' ? 'text-red-600' : ''}`} />
                Book Google Meet
              </button>
            </div>
          </div>

          {activeTab === 'meeting' ? (
            <div className="flex-1">
              <MeetingBooking />
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between">
              {successInfo && (
                <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Enquiry Received ({successInfo.code})</p>
                    <p className="text-emerald-800 mt-0.5">{successInfo.message}</p>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <input
                  type="text"
                  name="website_hp"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />

                {/* Row 1: Full Name + Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="cf-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Full Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="cf-name"
                      type="text"
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      required
                      placeholder="Rahul Sharma"
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label htmlFor="cf-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Business Email <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="cf-email"
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      required
                      placeholder="you@company.com"
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Row 2: Company + Country */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="cf-company" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Company / Institution <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      id="cf-company"
                      type="text"
                      name="company"
                      value={form.company}
                      onChange={handleChange}
                      placeholder="Organization name"
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label htmlFor="cf-country" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Country
                    </label>
                    <select
                      id="cf-country"
                      value={selectedCountry.name}
                      onChange={handleCountryChange}
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500 transition-colors"
                    >
                      {countries.map((country) => (
                        <option key={`country-${country.name}`} value={country.name}>
                          {country.flag} {country.name} ({country.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Row 3: Service + Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="cf-service" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Service Required
                    </label>
                    <select
                      id="cf-service"
                      name="service"
                      value={form.service}
                      onChange={handleChange}
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500 transition-colors"
                    >
                      {SERVICE_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="cf-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Phone / WhatsApp <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <div className="flex h-11">
                      <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-200 bg-slate-100 text-xs font-medium text-slate-600">
                        {selectedCountry.code}
                      </span>
                      <input
                        id="cf-phone"
                        type="tel"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        placeholder="98765 43210"
                        className="flex-1 min-w-0 rounded-r-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500 transition-colors"
                      />
                    </div>
                  </div>
                </div>

                {/* Row 4: Budget, Timeline & Preferred Contact */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="cf-budget" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Estimated Budget <span className="text-slate-400 font-normal">(Opt.)</span>
                    </label>
                    <input
                      id="cf-budget"
                      type="text"
                      name="budget"
                      value={form.budget}
                      onChange={handleChange}
                      placeholder="e.g. $2,500 / ₹60k"
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label htmlFor="cf-timeline" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Timeline <span className="text-slate-400 font-normal">(Opt.)</span>
                    </label>
                    <input
                      id="cf-timeline"
                      type="text"
                      name="timeline"
                      value={form.timeline}
                      onChange={handleChange}
                      placeholder="e.g. 4–6 weeks"
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label htmlFor="cf-method" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Preferred Contact
                    </label>
                    <select
                      id="cf-method"
                      name="preferredContactMethod"
                      value={form.preferredContactMethod}
                      onChange={handleChange}
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500 transition-colors"
                    >
                      <option value="Email">Email</option>
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Video Call">Video Call</option>
                      <option value="Phone Call">Phone Call</option>
                    </select>
                  </div>
                </div>

                {/* Row 5: Project Description */}
                <div>
                  <label htmlFor="cf-message" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Project Description <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="cf-message"
                    name="message"
                    value={form.message}
                    onChange={handleChange}
                    required
                    rows={4}
                    placeholder="Tell us what kind of website or solution you want to build, key features needed, and your goals..."
                    className="w-full min-h-[112px] rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500 transition-colors"
                  />
                </div>

                {/* Row 6: Consent + Submit */}
                <label className="flex items-start gap-2.5 pt-1 text-xs leading-5 text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacyAccepted}
                    onChange={(e) => setPrivacyAccepted(e.target.checked)}
                    required
                    className="mt-1 h-4 w-4 shrink-0 accent-red-600"
                  />
                  <span>
                    I consent to IgniteX processing my enquiry details to respond with a consultation or proposal, per our{' '}
                    <a href="/privacy" className="font-semibold text-red-600 hover:underline">
                      Privacy Policy
                    </a>
                    .
                  </span>
                </label>

                <Button
                  type="submit"
                  disabled={loading || !privacyAccepted}
                  className="w-full h-12 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
                >
                  {loading ? 'Submitting Enquiry...' : 'Submit Project Enquiry'}
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </Button>
              </form>
            </div>
          )}
        </div>

        {/* Right: Clean Borderless Direct Access & Lottie Sidebar */}
        <div className="lg:col-span-5 flex flex-col justify-between py-2 lg:pl-2 text-slate-900 space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
              Direct Access
            </p>
            <h3 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
              Speak Directly With Our Engineering Team
            </h3>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
              Every project brief is reviewed by our technical lead for realistic timeline and scope advice.
            </p>
          </div>

          {/* Borderless Lottie Animation */}
          <div className="w-full max-w-[300px] h-48 sm:h-52 mx-auto flex items-center justify-center">
            <DotLottieReact
              src="/9ecEztTJS9.lottie"
              loop
              autoplay
              style={{ width: '100%', height: '100%' }}
            />
          </div>

          {/* Simple Flat Contact Links (No Boxes or Curved Borders) */}
          <div className="divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
            <a
              href="mailto:contact@ignitexsolution.com"
              className="group flex items-center gap-3.5 py-3.5 transition-colors hover:text-red-600"
            >
              <MdEmail className="text-xl text-red-600 shrink-0" />
              <div className="min-w-0">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">Email</span>
                <span className="text-sm font-semibold text-slate-950 group-hover:text-red-600 truncate block transition-colors">
                  contact@ignitexsolution.com
                </span>
              </div>
            </a>

            <a
              href="https://wa.me/918935860306?text=Hi%20IgniteX%20Solutions!%20We%20would%20like%20to%20discuss%20a%20website%20project."
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-3.5 py-3.5 transition-colors"
            >
              <FaWhatsapp className="text-xl text-[#25D366] shrink-0" />
              <div className="min-w-0">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">WhatsApp</span>
                <span className="text-sm font-semibold text-slate-950 group-hover:text-emerald-600 block transition-colors">
                  Chat Now on WhatsApp
                </span>
              </div>
            </a>

            <a
              href="tel:+918935860306"
              className="group flex items-center gap-3.5 py-3.5 transition-colors"
            >
              <MdCall className="text-xl text-red-600 shrink-0" />
              <div className="min-w-0">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">Phone</span>
                <span className="text-sm font-semibold text-slate-950 group-hover:text-red-600 block transition-colors">
                  +91 8935860306
                </span>
              </div>
            </a>
          </div>

          {/* Simple Flat Process & Location */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-950">
              <ShieldCheck className="w-4 h-4 text-red-600" /> What Happens Next
            </div>
            <ol className="space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li>1. We review your brief within one business day.</li>
              <li>2. You receive clear architecture &amp; milestone estimates.</li>
              <li>3. Optional 20-minute Google Meet to finalize scope.</li>
            </ol>
            <div className="pt-3 border-t border-slate-200/80 flex items-center gap-2 text-xs text-slate-500">
              <Globe2 className="w-4 h-4 text-red-600 shrink-0" />
              <span>Jamshedpur, Jharkhand · Serving Indian &amp; global time zones</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactForm;
