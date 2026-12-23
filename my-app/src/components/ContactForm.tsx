'use client';

import React, { useState, useEffect } from 'react';
import emailjs from '@emailjs/browser';
import countries from './countries.json';
import dynamic from 'next/dynamic';
import { useSearchParams, usePathname } from 'next/navigation';

const MeetingBooking = dynamic(() => import('./MeetingBooking'), {
  ssr: false,
  loading: () => <div className="w-full h-96 bg-slate-50 rounded-xl animate-pulse" />,
});

import { plans, ids, groups, price, type Plan } from '@/data/pricing';
import Link from 'next/link';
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
    service: 'General consultation',
    budget: '',
    timeline: '',
    preferredContactMethod: 'Email',
    message: '',
  });

  const [selected, select] = useState<Plan | ''>('');
  useEffect(() => {
    setActiveTab(searchParams.get('tab') === 'meeting' ? 'meeting' : 'general_contact');
    const old: Record<string, Plan> = {
      seo: 'localSeo',
      web_dev: 'starter',
      ai_automation: 'automation',
      digital_marketing: 'google',
    };
    const id = searchParams.get('package') as Plan;
    const legacy = old[searchParams.get('type') || ''];
    const pkg = ids.includes(id) ? id : ids.includes(legacy) ? legacy : '';
    select(pkg);
    if (searchParams.get('type') === 'salesforce') setForm((f) => ({ ...f, service: 'Salesforce' }));
  }, [searchParams]);
  const service = selected ? groups[plans[selected].group] + ' — ' + plans[selected].name : form.service;
  const whatsapp =
    'https://wa.me/918935860306?text=' +
    encodeURIComponent(
      'Hi IgniteX, I’d like to discuss ' +
        service +
        (selected ? ' (from ' + price(selected) + ')' : '') +
        '.',
    );
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const country = countries.find((c) => c.name === e.target.value);
    if (country) setSelectedCountry(country);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (activeTab === 'meeting' || loading) return;
    if (form.message.trim().length < 10) {
      setErrorMsg('Tell us a little more about the project (at least 10 characters).');
      return;
    }
    if (form.phone && form.phone.replace(/\D/g, '').length < 6) {
      setErrorMsg('Enter a valid phone number.');
      return;
    }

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
          referrer: typeof document !== 'undefined' ? document.referrer.slice(0, 400) : undefined,
          service,
          details: { package: selected },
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
              subject: `${service} (${data.enquiryCode})`,
              message: form.message,
            },
            process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY,
          )
          .catch(() => {});
      }

      if (localStorage.getItem('ignitex_cookie_consent') === 'accepted')
        window.dataLayer?.push({ event: 'generate_lead', service });
      setSuccessInfo({
        code: data.enquiryCode,
        message: 'Thank you. Our team has received your project brief and will be in touch.',
      });
      setForm({
        name: '',
        phone: '',
        email: '',
        company: '',
        service: 'General consultation',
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
    <section className="split contact">
      <div>
        <h2>Talk to our team</h2>
        <p>Jamshedpur, Jharkhand, India</p>
        <a href="mailto:contact@ignitexsolution.com">contact@ignitexsolution.com</a>
        <a href="tel:+918935860306">+91 89358 60306</a>
        <a className="line" href={whatsapp}>
          Enquire on WhatsApp ↗
        </a>
        <Link
          className="line"
          href={
            activeTab === 'meeting'
              ? '/contact' + (selected ? '?package=' + selected : '')
              : '/contact?tab=meeting' + (selected ? '&package=' + selected : '')
          }
          scroll={false}
        >
          {activeTab === 'meeting' ? 'Back to enquiry' : 'Book a discovery call ↗'}
        </Link>
      </div>
      {activeTab === 'meeting' ? (
        <div className="booking">
          <MeetingBooking initialService={service} />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="brief">
          <input
            type="text"
            name="website_hp"
            hidden
            aria-hidden="true"
            tabIndex={-1}
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
          <label>
            Full name
            <input
              autoComplete="name"
              name="name"
              value={form.name}
              required
              maxLength={160}
              pattern=".*\S.*"
              onChange={handleChange}
            />
          </label>
          <label>
            Business name (optional)
            <input
              autoComplete="organization"
              name="company"
              value={form.company}
              maxLength={200}
              onChange={handleChange}
            />
          </label>
          <label className="wide">
            Email address
            <input
              type="email"
              autoComplete="email"
              name="email"
              value={form.email}
              maxLength={255}
              required
              onChange={handleChange}
            />
          </label>
          <label>
            Country
            <select aria-label="Country" value={selectedCountry.name} onChange={handleCountryChange}>
              {countries.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </label>
          <label>
            Phone number (optional)
            <input
              type="tel"
              autoComplete="tel-national"
              name="phone"
              pattern="[0-9 ]{6,20}"
              title="6–20 digits or spaces"
              value={form.phone}
              onChange={handleChange}
            />
          </label>
          <label className="wide">
            Service and package
            <select
              value={selected || form.service}
              onChange={(e) => {
                const v = e.target.value as Plan;
                if (ids.includes(v)) select(v);
                else {
                  select('');
                  setForm({ ...form, service: v });
                }
              }}
            >
              <option>General consultation</option>
              <option>Salesforce</option>
              {Object.entries(groups).map(([k, label]) => (
                <optgroup key={k} label={label}>
                  {ids
                    .filter((id) => plans[id].group === k)
                    .map((id) => (
                      <option key={id} value={id}>
                        {plans[id].name} · from {price(id)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label>
            Estimated budget
            <input
              name="budget"
              maxLength={120}
              placeholder="Amount and currency"
              value={form.budget}
              onChange={handleChange}
            />
          </label>
          <label>
            Ideal launch date
            <input
              name="timeline"
              maxLength={120}
              placeholder="Flexible"
              value={form.timeline}
              onChange={handleChange}
            />
          </label>
          <label className="wide">
            Project description
            <textarea
              name="message"
              rows={4}
              minLength={10}
              maxLength={5000}
              required
              value={form.message}
              onChange={handleChange}
            />
          </label>
          <label className="wide check">
            <input
              type="checkbox"
              required
              checked={privacyAccepted}
              onChange={(e) => setPrivacyAccepted(e.target.checked)}
            />{' '}
            <span>
              I agree to be contacted about this project under the{' '}
              <Link className="underline" href="/privacy">
                privacy policy
              </Link>
              .
            </span>
          </label>
          {errorMsg && (
            <p className="wide" role="alert">
              {errorMsg}
            </p>
          )}
          {successInfo && (
            <p className="wide" role="status">
              {successInfo.message} Reference {successInfo.code}
            </p>
          )}
          <button className="action wide" disabled={loading}>
            {loading ? 'Sending…' : 'Send enquiry ↗'}
          </button>
        </form>
      )}
    </section>
  );
};
export default ContactForm;
