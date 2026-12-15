'use client';

import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import emailjs from '@emailjs/browser';
import { MdEmail, MdCall, MdLocationOn } from 'react-icons/md';
import { FaWhatsapp } from 'react-icons/fa';
import { MessageSquare, Video, CheckCircle2, Globe, Search, TrendingUp, Cpu } from 'lucide-react';
import countries from './countries.json';
import dynamic from 'next/dynamic';
import { useSearchParams, usePathname } from 'next/navigation';
import { WEBSITE_TYPES, SERVICE_OPTIONS } from '@/lib/db/types';

const LottieAnimation = dynamic(
  () => import('@lottiefiles/dotlottie-react').then((mod) => mod.DotLottieReact),
  {
    ssr: false,
    loading: () => <div className="w-full h-40 sm:h-64 bg-gray-100 rounded-lg" />,
  }
);

const MeetingBooking = dynamic(() => import('./MeetingBooking'), {
  ssr: false,
  loading: () => <div className="w-full h-96 bg-gray-50 rounded-lg animate-pulse" />,
});

interface Country {
  name: string;
  code: string;
  flag: string;
}

type EnquiryMode =
  | 'general_contact'
  | 'web_dev'
  | 'seo'
  | 'digital_marketing'
  | 'ai_automation'
  | 'meeting';

const MODE_TABS: Array<{ id: EnquiryMode; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'general_contact', label: 'General Enquiry', shortLabel: 'General', icon: MessageSquare },
  { id: 'web_dev', label: 'Web Dev', shortLabel: 'Web', icon: Globe },
  { id: 'seo', label: 'SEO', shortLabel: 'SEO', icon: Search },
  { id: 'digital_marketing', label: 'Marketing', shortLabel: 'Ads', icon: TrendingUp },
  { id: 'ai_automation', label: 'AI & Automation', shortLabel: 'AI', icon: Cpu },
  { id: 'meeting', label: 'Consultation', shortLabel: 'Meet', icon: Video },
];

const ContactForm: React.FC = () => {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [activeTab, setActiveTab] = useState<EnquiryMode>('general_contact');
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
    websiteUrl: '',
    industry: '',
    location: '',
    budget: '',
    timeline: '',
    message: '',
    // specialized fields
    websiteType: WEBSITE_TYPES[0] as string,
    requiredFunctionality: '',
    seoChallenges: '',
    socialLinks: '',
    marketingRequirements: '',
    businessProblem: '',
    requiredAutomation: '',
    currentTools: '',
    expectedOutcome: '',
  });

  useEffect(() => {
    const tab = searchParams.get('tab');
    const type = searchParams.get('type');
    if (tab === 'meeting') setActiveTab('meeting');
    else if (type === 'web_dev' || type === 'seo' || type === 'digital_marketing' || type === 'ai_automation') {
      setActiveTab(type);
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

    const details: Record<string, string> = {};
    if (activeTab === 'web_dev') {
      details.websiteType = form.websiteType;
      details.requiredFunctionality = form.requiredFunctionality;
    } else if (activeTab === 'seo') {
      details.seoChallenges = form.seoChallenges;
    } else if (activeTab === 'digital_marketing') {
      details.socialLinks = form.socialLinks;
      details.marketingRequirements = form.marketingRequirements;
    } else if (activeTab === 'ai_automation') {
      details.businessProblem = form.businessProblem;
      details.requiredAutomation = form.requiredAutomation;
      details.currentTools = form.currentTools;
      details.expectedOutcome = form.expectedOutcome;
    }

    const serviceLabel =
      activeTab === 'web_dev'
        ? 'Web Development'
        : activeTab === 'seo'
        ? 'SEO Services'
        : activeTab === 'digital_marketing'
        ? 'Digital Marketing'
        : activeTab === 'ai_automation'
        ? 'AI & Automation'
        : form.service;

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enquiryType: activeTab,
          name: form.name,
          email: form.email,
          phone: fullPhone,
          company: form.company,
          websiteUrl: form.websiteUrl,
          industry: form.industry,
          location: form.location,
          service: serviceLabel,
          budget: form.budget,
          timeline: form.timeline,
          message:
            form.message ||
            form.requiredFunctionality ||
            form.seoChallenges ||
            form.marketingRequirements ||
            form.businessProblem,
          details,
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

      // Optional EmailJS notification if configured
      if (process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID && process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY) {
        emailjs
          .send(
            process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID,
            process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID || '',
            {
              name: form.name,
              email: form.email,
              phone: fullPhone,
              subject: `${serviceLabel} (${data.enquiryCode})`,
              message: form.message || JSON.stringify(details),
            },
            process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY
          )
          .catch(() => {});
      }

      setSuccessInfo({
        code: data.enquiryCode,
        message: 'Your enquiry has been received. Our team will reach out shortly.',
      });
      setForm({
        name: '',
        phone: '',
        email: '',
        company: '',
        service: 'Web Development',
        websiteUrl: '',
        industry: '',
        location: '',
        budget: '',
        timeline: '',
        message: '',
        websiteType: WEBSITE_TYPES[0],
        requiredFunctionality: '',
        seoChallenges: '',
        socialLinks: '',
        marketingRequirements: '',
        businessProblem: '',
        requiredAutomation: '',
        currentTools: '',
        expectedOutcome: '',
      });
      setPrivacyAccepted(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-7xl flex flex-col md:flex-row gap-8">
        {/* Left: Form / Booking */}
        <div className="w-full md:w-1/2 p-6 sm:p-8 bg-white rounded-2xl border border-gray-100 shadow-sm">
          {/* Tab Toggle */}
          <div className="grid grid-cols-3 sm:grid-cols-6 rounded-xl bg-gray-100 p-1 mb-6 gap-1">
            {MODE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setErrorMsg(null);
                    setSuccessInfo(null);
                  }}
                  className={`flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-lg text-[11px] font-semibold transition-all duration-200 ${
                    active ? 'bg-white text-red-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="truncate max-w-full">{tab.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {activeTab === 'meeting' ? (
            <>
              <div className="mb-6">
                <h2 className="text-2xl sm:text-4xl font-bold text-red-600 mb-2 text-center md:text-left">
                  Book a Free Consultation
                </h2>
                <p className="text-sm text-gray-500 text-center md:text-left">
                  Schedule a Google Meet call with our team — no obligation, no pressure.
                </p>
              </div>
              <MeetingBooking />
            </>
          ) : (
            <>
              <div className="mb-5">
                <h2 className="text-2xl sm:text-3xl font-bold text-red-600 mb-1.5">
                  {activeTab === 'general_contact' && 'Reach Out to Us'}
                  {activeTab === 'web_dev' && 'Website Development Enquiry'}
                  {activeTab === 'seo' && 'SEO Growth Enquiry'}
                  {activeTab === 'digital_marketing' && 'Digital Marketing Enquiry'}
                  {activeTab === 'ai_automation' && 'AI & Automation Enquiry'}
                </h2>
                <p className="text-xs text-gray-500">
                  Share your goals below and get a tailored plan from our Jamshedpur & Noida specialists.
                </p>
              </div>

              {successInfo && (
                <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Enquiry Submitted ({successInfo.code})</p>
                    <p className="text-xs text-emerald-700 mt-0.5">{successInfo.message}</p>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {/* Honeypot anti-spam field */}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    placeholder="Full Name *"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-400"
                  />
                  <input
                    type="text"
                    name="company"
                    value={form.company}
                    onChange={handleChange}
                    placeholder="Company / Business Name"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                    placeholder="Email Address *"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-400"
                  />
                  <div className="flex gap-1.5">
                    <select
                      value={selectedCountry.name}
                      onChange={handleCountryChange}
                      aria-label="Country code"
                      className="w-24 rounded-lg px-2 py-2.5 bg-gray-50 text-xs text-gray-800 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-400"
                    >
                      {countries.map((country) => (
                        <option key={country.name} value={country.name}>
                          {country.flag} {country.code}
                        </option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      required
                      className="flex-1 min-w-0 rounded-lg px-3 py-2.5 bg-gray-50 text-sm text-gray-800 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-400"
                      placeholder="Phone *"
                    />
                  </div>
                </div>

                {activeTab === 'general_contact' && (
                  <select
                    name="service"
                    value={form.service}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-400"
                  >
                    {SERVICE_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        Service Required: {s}
                      </option>
                    ))}
                  </select>
                )}

                {activeTab === 'web_dev' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select
                        name="websiteType"
                        value={form.websiteType}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      >
                        {WEBSITE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        name="industry"
                        value={form.industry}
                        onChange={handleChange}
                        placeholder="Business Industry"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        name="budget"
                        value={form.budget}
                        onChange={handleChange}
                        placeholder="Estimated Budget (e.g. ₹50,000)"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                      <input
                        type="text"
                        name="timeline"
                        value={form.timeline}
                        onChange={handleChange}
                        placeholder="Expected Completion (e.g. 6 weeks)"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                    </div>
                    <input
                      type="text"
                      name="requiredFunctionality"
                      value={form.requiredFunctionality}
                      onChange={handleChange}
                      placeholder="Required Functionality (e.g. Auth, Payments, Booking, CMS)"
                      className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                    />
                  </>
                )}

                {activeTab === 'seo' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="url"
                        name="websiteUrl"
                        value={form.websiteUrl}
                        onChange={handleChange}
                        placeholder="Website URL (https://...)"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                      <input
                        type="text"
                        name="location"
                        value={form.location}
                        onChange={handleChange}
                        placeholder="Target Location (e.g. Jamshedpur / India)"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        name="industry"
                        value={form.industry}
                        onChange={handleChange}
                        placeholder="Industry"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                      <input
                        type="text"
                        name="budget"
                        value={form.budget}
                        onChange={handleChange}
                        placeholder="Monthly SEO Budget"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                    </div>
                    <input
                      type="text"
                      name="seoChallenges"
                      value={form.seoChallenges}
                      onChange={handleChange}
                      placeholder="Current SEO Challenges (e.g. low local map ranking, slow site)"
                      className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                    />
                  </>
                )}

                {activeTab === 'digital_marketing' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        name="industry"
                        value={form.industry}
                        onChange={handleChange}
                        placeholder="Industry"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                      <input
                        type="url"
                        name="websiteUrl"
                        value={form.websiteUrl}
                        onChange={handleChange}
                        placeholder="Website URL"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        name="socialLinks"
                        value={form.socialLinks}
                        onChange={handleChange}
                        placeholder="Instagram / LinkedIn / Facebook links"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                      <input
                        type="text"
                        name="budget"
                        value={form.budget}
                        onChange={handleChange}
                        placeholder="Monthly Marketing Budget"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                    </div>
                    <input
                      type="text"
                      name="marketingRequirements"
                      value={form.marketingRequirements}
                      onChange={handleChange}
                      placeholder="Marketing Requirements (Google Ads, Meta Ads, Social Media, Lead Gen)"
                      className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                    />
                  </>
                )}

                {activeTab === 'ai_automation' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        name="industry"
                        value={form.industry}
                        onChange={handleChange}
                        placeholder="Industry"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                      <input
                        type="text"
                        name="budget"
                        value={form.budget}
                        onChange={handleChange}
                        placeholder="Estimated Budget"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                    </div>
                    <input
                      type="text"
                      name="businessProblem"
                      value={form.businessProblem}
                      onChange={handleChange}
                      placeholder="Business Problem to Solve"
                      className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        name="requiredAutomation"
                        value={form.requiredAutomation}
                        onChange={handleChange}
                        placeholder="Required Automation / AI Agent"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                      <input
                        type="text"
                        name="currentTools"
                        value={form.currentTools}
                        onChange={handleChange}
                        placeholder="Current Tools (CRM, Sheets, WhatsApp)"
                        className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                      />
                    </div>
                    <input
                      type="text"
                      name="expectedOutcome"
                      value={form.expectedOutcome}
                      onChange={handleChange}
                      placeholder="Expected Outcome / ROI"
                      className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900"
                    />
                  </>
                )}

                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  required={activeTab === 'general_contact'}
                  rows={4}
                  className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 bg-gray-50 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-400"
                  placeholder="Describe your project goals or message..."
                />

                <label className="flex items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs leading-5 text-gray-700">
                  <input
                    type="checkbox"
                    checked={privacyAccepted}
                    onChange={(e) => setPrivacyAccepted(e.target.checked)}
                    required
                    className="mt-1 h-4 w-4 shrink-0 accent-red-600"
                  />
                  <span>
                    I consent to IgniteX processing my contact details and enquiry to respond and provide a proposal, and I understand I can withdraw consent or request access, correction, or erasure under the{' '}
                    <a href="/privacy" className="font-semibold text-red-600 hover:text-red-700">
                      Privacy Policy
                    </a>
                    .
                  </span>
                </label>

                <Button
                  type="submit"
                  disabled={loading || !privacyAccepted}
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg transition-colors duration-200"
                >
                  {loading ? 'Submitting...' : 'Submit Enquiry'}
                </Button>
              </form>
            </>
          )}
        </div>

        {/* Right: Contact Info */}
        <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col">
          <div className="flex-1 flex flex-col justify-center">
            <div className="mb-6 sm:mb-8">
              <h3 className="text-lg sm:text-xl font-bold text-red-700 mb-3">Reach Out</h3>
              <div className="flex items-center gap-3 text-base sm:text-lg font-semibold text-gray-950">
                <MdCall className="text-blue-600 text-xl sm:text-2xl shrink-0" />
                <a href="tel:+918935860306" className="break-words hover:underline">
                  +91 8935860306
                </a>
              </div>
              <div className="flex items-center gap-3 text-base sm:text-lg font-semibold text-gray-950 mt-3">
                <FaWhatsapp className="text-[#25D366] text-xl sm:text-2xl shrink-0" />
                <a
                  href="https://wa.me/918935860306?text=Hi%20IgniteX%20Solutions!%20I'd%20love%20to%20connect%20and%20know%20more%20about%20your%20services."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-words hover:underline hover:text-[#25D366] transition-colors"
                >
                  Chat on WhatsApp
                </a>
              </div>
              <div className="flex items-center gap-3 text-sm sm:text-base text-gray-900 mt-3">
                <MdEmail className="text-red-600 text-xl sm:text-2xl shrink-0" />
                <a href="mailto:contact@ignitexsolution.com" className="break-words hover:underline">
                  contact@ignitexsolution.com
                </a>
              </div>
            </div>
            <div>
              <h4 className="text-lg font-bold text-red-600 mb-3">Office Locations - India</h4>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-3 text-sm sm:text-base font-semibold text-gray-950">
                    <MdLocationOn className="text-blue-600 text-xl sm:text-2xl shrink-0" />
                    <span>Jamshedpur, Jharkhand</span>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-800 ml-8">Bistupur, Jamshedpur - 831005</p>
                </div>

                <div>
                  <div className="flex items-center gap-3 text-sm sm:text-base font-semibold text-gray-950">
                    <MdLocationOn className="text-blue-600 text-xl sm:text-2xl shrink-0" />
                    <span>Noida, Uttar Pradesh</span>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-800 ml-8">Aims green avenue, C-1705 - 201318</p>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-6 sm:mt-8 h-40 sm:h-64 md:h-80 lg:h-full">
            <LottieAnimation src="9ecEztTJS9.lottie" loop autoplay className="w-full h-full" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactForm;
