'use client';

import React, { useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { BiCheckCircle } from 'react-icons/bi';
import { submitAffiliateApplication } from '@/actions/affiliates';
import { getFriendlyErrorMessage } from '@/lib/errorMessages';
import { toPhoneNumber } from '@/lib/numericInput';
import {
  AFFILIATE_CATEGORIES,
  AFFILIATE_EXPERIENCE_OPTIONS,
  AFFILIATE_HEARD_ABOUT_OPTIONS,
  AFFILIATE_NETWORK_SIZE_OPTIONS,
  AFFILIATE_SERVICES,
  AFFILIATE_STEPS,
  type AffiliateCategory,
} from '@/lib/affiliateForm';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INPUT_CLASS =
  'w-full bg-background-dark border border-white/10 rounded-lg px-4 py-3 text-slate-100 focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-600 text-sm';
const LABEL_CLASS =
  'text-xs font-bold uppercase tracking-widest text-primary/80';

interface FormState {
  category: AffiliateCategory;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  company: string;
  position: string;
  experience: string;
  licenseDetails: string;
  operatingAreas: string;
  propertyCategories: string;
  clientNetworkSize: string;
  primaryMarket: string;
  services: string[];
  motivation: string;
  profileUrl: string;
  heardAbout: string;
  consentProcessing: boolean;
  consentAccuracy: boolean;
}

const INITIAL_STATE: FormState = {
  category: 'agent',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  country: 'Nigeria',
  city: '',
  company: '',
  position: '',
  experience: AFFILIATE_EXPERIENCE_OPTIONS[1],
  licenseDetails: '',
  operatingAreas: '',
  propertyCategories: '',
  clientNetworkSize: AFFILIATE_NETWORK_SIZE_OPTIONS[4],
  primaryMarket: 'Nigeria',
  services: [],
  motivation: '',
  profileUrl: '',
  heardAbout: AFFILIATE_HEARD_ABOUT_OPTIONS[0],
  consentProcessing: false,
  consentAccuracy: false,
};

type Errors = Partial<Record<keyof FormState, string>>;

const LAST_STEP = AFFILIATE_STEPS.length;

/** Checks the fields on one step and returns an error message for each problem. */
const validateStep = (step: number, form: FormState): Errors => {
  const errors: Errors = {};

  if (step === 2) {
    if (!form.firstName.trim()) errors.firstName = 'Enter your first name.';
    if (!form.lastName.trim()) errors.lastName = 'Enter your last name.';
    if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = 'Enter a valid email address.';
    if (form.phone.replace(/\D/g, '').length < 7) errors.phone = 'Enter your WhatsApp or phone number.';
    if (!form.country.trim()) errors.country = 'Enter your country of residence.';
    if (!form.city.trim()) errors.city = 'Enter your city.';
  }

  if (step === 3 && !form.position.trim()) {
    errors.position = 'Enter your professional position or occupation.';
  }

  if (step === 5) {
    if (!form.motivation.trim()) {
      errors.motivation = 'Tell us how you intend to contribute to WEPHCO’s growth.';
    }
    if (form.profileUrl.trim()) {
      try {
        new URL(form.profileUrl.trim());
      } catch {
        errors.profileUrl = 'Enter a full link, starting with https://';
      }
    }
  }

  if (step === 6) {
    if (!form.consentProcessing || !form.consentAccuracy) {
      errors.consentProcessing = 'Please accept both declarations to submit your application.';
    }
  }

  return errors;
};

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="text-xs text-red-400 mt-1" role="alert">{message}</p> : null;

const StepHeading = ({ step, title }: { step: number; title: string }) => (
  <h4 className="text-sm font-extrabold uppercase tracking-widest text-slate-100">
    Step {step} — {title}
  </h4>
);

const OptionList = ({
  type,
  name,
  options,
  selected,
  onToggle,
}: {
  type: 'radio' | 'checkbox';
  name: string;
  options: readonly string[];
  selected: string | string[];
  onToggle: (option: string) => void;
}) => (
  <div className="space-y-2">
    {options.map((option) => {
      const checked = Array.isArray(selected) ? selected.includes(option) : selected === option;
      return (
        <label
          key={option}
          className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm cursor-pointer transition-all ${
            checked
              ? 'border-primary bg-primary/10 text-slate-100'
              : 'border-white/10 bg-background-dark text-slate-300 hover:border-primary/40'
          }`}>
          <input
            type={type}
            name={name}
            checked={checked}
            onChange={() => onToggle(option)}
            className="h-4 w-4 accent-primary cursor-pointer"
          />
          {option}
        </label>
      );
    })}
  </div>
);

export default function PartnerApplicationForm() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const isAgent = form.category === 'agent';
  const selectedCategory = AFFILIATE_CATEGORIES.find((c) => c.value === form.category);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const toggleService = (service: string) => {
    update(
      'services',
      form.services.includes(service)
        ? form.services.filter((s) => s !== service)
        : [...form.services, service]
    );
  };

  const goToStep = (next: number) => {
    setStep(next);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNext = () => {
    const stepErrors = validateStep(step, form);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    goToStep(Math.min(step + 1, LAST_STEP));
  };

  const handleBack = () => {
    setErrors({});
    goToStep(Math.max(step - 1, 1));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Pressing Enter before the last step moves forward instead of submitting
    if (step < LAST_STEP) {
      handleNext();
      return;
    }

    // Re-check every step, so nothing is skipped
    for (let s = 2; s <= LAST_STEP; s++) {
      const stepErrors = validateStep(s, form);
      if (Object.keys(stepErrors).length > 0) {
        setErrors(stepErrors);
        toast.warning('Please complete the highlighted fields.');
        goToStep(s);
        return;
      }
    }

    try {
      setSubmitting(true);

      const res = await submitAffiliateApplication({
        ...form,
        services: form.services,
      });

      if (!res.success) {
        toast.error(res.error || 'We couldn’t submit your application. Please try again.');
        return;
      }

      toast.success('Your application has been submitted successfully!');
      setSubmitted(true);
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      console.error('Error submitting application: ', error);
      toast.error(
        getFriendlyErrorMessage(
          error,
          'We couldn’t submit your application. Please check your connection and try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const startAnother = () => {
    setForm(INITIAL_STATE);
    setErrors({});
    setSubmitted(false);
    setStep(1);
  };

  if (submitted) {
    return (
      <div
        ref={formRef as unknown as React.RefObject<HTMLDivElement>}
        className="bg-neutral-dark/30 border border-primary/15 p-8 md:p-10 rounded-2xl shadow-2xl backdrop-blur-md text-center space-y-4">
        <BiCheckCircle className="text-primary text-5xl mx-auto" />
        <h4 className="text-xl font-bold text-slate-100">Thank you for choosing WEPHCO.</h4>
        <p className="text-sm text-slate-400 leading-relaxed font-light">
          We have received your application and will review it within 48 business hours. Submitting
          an application does not guarantee approval, appointment or commission entitlement.
        </p>
        <button
          type="button"
          onClick={startAnother}
          className="text-xs font-bold uppercase tracking-widest text-primary hover:underline cursor-pointer">
          Submit another application
        </button>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="bg-neutral-dark/30 border border-primary/15 p-8 md:p-10 rounded-2xl shadow-2xl backdrop-blur-md scroll-mt-28">
      {/* Progress */}
      <div className="mb-8 space-y-3">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest">
          <span className="text-primary">Become a WEPHCO Partner</span>
          <span className="text-slate-400">
            Step {step} of {LAST_STEP}
          </span>
        </div>
        <div className="flex gap-1.5" aria-hidden="true">
          {AFFILIATE_STEPS.map((label, idx) => (
            <div
              key={label}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                idx + 1 <= step ? 'bg-primary' : 'bg-white/10'
              }`}
            />
          ))}
        </div>
        <p className="text-[11px] text-slate-500">
          Application does not automatically constitute appointment or authorisation to represent
          WEPHCO.
        </p>
      </div>

      <div className="space-y-6">
        {/* Step 1 — Category */}
        {step === 1 && (
          <div className="space-y-4">
            <StepHeading step={1} title="Select your partnership category" />
            <div className="space-y-2">
              {AFFILIATE_CATEGORIES.map((category) => {
                const checked = form.category === category.value;
                return (
                  <label
                    key={category.value}
                    className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm cursor-pointer transition-all ${
                      checked
                        ? 'border-primary bg-primary/10 text-slate-100'
                        : 'border-white/10 bg-background-dark text-slate-300 hover:border-primary/40'
                    }`}>
                    <input
                      type="radio"
                      name="category"
                      checked={checked}
                      onChange={() => update('category', category.value)}
                      className="h-4 w-4 accent-primary cursor-pointer"
                    />
                    {category.label}
                  </label>
                );
              })}
            </div>

            {selectedCategory && (
              <div
                key={selectedCategory.value}
                role="status"
                className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3">
                <p className="text-xs font-bold uppercase tracking-widest text-primary">
                  {selectedCategory.label}
                </p>
                <p className="text-sm text-slate-300 mt-1 leading-relaxed">
                  {selectedCategory.description}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Step 2 — Personal information */}
        {step === 2 && (
          <div className="space-y-5">
            <StepHeading step={2} title="Personal information" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className={LABEL_CLASS}>First name *</label>
                <input
                  type="text"
                  autoComplete="given-name"
                  placeholder="First name"
                  value={form.firstName}
                  onChange={(e) => update('firstName', e.target.value)}
                  className={INPUT_CLASS}
                />
                <FieldError message={errors.firstName} />
              </div>
              <div className="space-y-2">
                <label className={LABEL_CLASS}>Last name *</label>
                <input
                  type="text"
                  autoComplete="family-name"
                  placeholder="Last name"
                  value={form.lastName}
                  onChange={(e) => update('lastName', e.target.value)}
                  className={INPUT_CLASS}
                />
                <FieldError message={errors.lastName} />
              </div>
            </div>

            <div className="space-y-2">
              <label className={LABEL_CLASS}>Email address *</label>
              <input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                className={INPUT_CLASS}
              />
              <FieldError message={errors.email} />
            </div>

            <div className="space-y-2">
              <label className={LABEL_CLASS}>WhatsApp / phone number *</label>
              <input
                type="tel"
                autoComplete="tel"
                placeholder="+234..."
                value={form.phone}
                onChange={(e) => update('phone', toPhoneNumber(e.target.value))}
                className={INPUT_CLASS}
              />
              <FieldError message={errors.phone} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className={LABEL_CLASS}>Country of residence *</label>
                <input
                  type="text"
                  autoComplete="country-name"
                  placeholder="Country"
                  value={form.country}
                  onChange={(e) => update('country', e.target.value)}
                  className={INPUT_CLASS}
                />
                <FieldError message={errors.country} />
              </div>
              <div className="space-y-2">
                <label className={LABEL_CLASS}>City *</label>
                <input
                  type="text"
                  autoComplete="address-level2"
                  placeholder="City"
                  value={form.city}
                  onChange={(e) => update('city', e.target.value)}
                  className={INPUT_CLASS}
                />
                <FieldError message={errors.city} />
              </div>
            </div>
          </div>
        )}

        {/* Step 3 — Professional profile */}
        {step === 3 && (
          <div className="space-y-5">
            <StepHeading step={3} title="Professional profile" />
            <div className="space-y-2">
              <label className={LABEL_CLASS}>Company / business name</label>
              <input
                type="text"
                autoComplete="organization"
                placeholder="Company name (if applicable)"
                value={form.company}
                onChange={(e) => update('company', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="space-y-2">
              <label className={LABEL_CLASS}>Your professional position / occupation *</label>
              <input
                type="text"
                placeholder="e.g. Realtor, Consultant, Entrepreneur"
                value={form.position}
                onChange={(e) => update('position', e.target.value)}
                className={INPUT_CLASS}
              />
              <FieldError message={errors.position} />
            </div>

            <div className="space-y-2">
              <label className={LABEL_CLASS}>Years of relevant experience</label>
              <OptionList
                type="radio"
                name="experience"
                options={AFFILIATE_EXPERIENCE_OPTIONS}
                selected={form.experience}
                onToggle={(option) => update('experience', option)}
              />
            </div>

            {isAgent && (
              <div className="space-y-5 rounded-xl border border-primary/20 bg-primary/5 p-5">
                <div>
                  <h5 className="text-xs font-extrabold uppercase tracking-widest text-slate-100">
                    Agent profile
                  </h5>
                  <p className="text-xs text-slate-400 mt-1">
                    Additional information for professional property agents.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className={LABEL_CLASS}>
                    Real estate licence / registration details, where applicable
                  </label>
                  <input
                    type="text"
                    placeholder="Registration body and number, if applicable"
                    value={form.licenseDetails}
                    onChange={(e) => update('licenseDetails', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-2">
                  <label className={LABEL_CLASS}>Areas or markets where you actively operate</label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Lagos, Abuja, Kano, Dubai, London..."
                    value={form.operatingAreas}
                    onChange={(e) => update('operatingAreas', e.target.value)}
                    className={`${INPUT_CLASS} resize-none`}
                  />
                </div>

                <div className="space-y-2">
                  <label className={LABEL_CLASS}>What property categories do you specialise in?</label>
                  <textarea
                    rows={2}
                    placeholder="Residential, luxury villas, commercial, land, off-plan..."
                    value={form.propertyCategories}
                    onChange={(e) => update('propertyCategories', e.target.value)}
                    className={`${INPUT_CLASS} resize-none`}
                  />
                </div>

                <div className="space-y-2">
                  <label className={LABEL_CLASS}>Current active client or buyer network</label>
                  <OptionList
                    type="radio"
                    name="clientNetworkSize"
                    options={AFFILIATE_NETWORK_SIZE_OPTIONS}
                    selected={form.clientNetworkSize}
                    onToggle={(option) => update('clientNetworkSize', option)}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 4 — Markets and services */}
        {step === 4 && (
          <div className="space-y-5">
            <StepHeading step={4} title="Markets and services" />
            <div className="space-y-2">
              <label className={LABEL_CLASS}>Primary market of operation</label>
              <input
                type="text"
                placeholder="e.g. Nigeria"
                value={form.primaryMarket}
                onChange={(e) => update('primaryMarket', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="space-y-2">
              <label className={LABEL_CLASS}>Which WEPHCO services can you introduce clients to?</label>
              <OptionList
                type="checkbox"
                name="services"
                options={AFFILIATE_SERVICES}
                selected={form.services}
                onToggle={toggleService}
              />
            </div>
          </div>
        )}

        {/* Step 5 — Motivation */}
        {step === 5 && (
          <div className="space-y-5">
            <StepHeading step={5} title="Your partnership motivation" />
            <div className="space-y-2">
              <label className={LABEL_CLASS}>How do you intend to contribute to WEPHCO’s growth? *</label>
              <textarea
                rows={5}
                placeholder="Tell us about your network, market access, business opportunities and how you intend to work with WEPHCO."
                value={form.motivation}
                onChange={(e) => update('motivation', e.target.value)}
                className={`${INPUT_CLASS} resize-none`}
              />
              <FieldError message={errors.motivation} />
            </div>

            <div className="space-y-2">
              <label className={LABEL_CLASS}>Website, LinkedIn or professional profile</label>
              <input
                type="url"
                placeholder="https://..."
                value={form.profileUrl}
                onChange={(e) => update('profileUrl', e.target.value)}
                className={INPUT_CLASS}
              />
              <FieldError message={errors.profileUrl} />
            </div>

            <div className="space-y-2">
              <label className={LABEL_CLASS}>How did you hear about WEPHCO?</label>
              <select
                value={form.heardAbout}
                onChange={(e) => update('heardAbout', e.target.value)}
                className={`${INPUT_CLASS} cursor-pointer`}>
                {AFFILIATE_HEARD_ABOUT_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Step 6 — Declaration and consent */}
        {step === 6 && (
          <div className="space-y-5">
            <StepHeading step={6} title="Declaration and consent" />
            <div className="space-y-3">
              <label className="flex items-start gap-3 rounded-lg border border-white/10 bg-background-dark px-4 py-3 text-sm text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consentProcessing}
                  onChange={(e) => update('consentProcessing', e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-primary cursor-pointer"
                />
                <span>
                  I consent to WEPHCO processing my application information for partnership
                  assessment, onboarding and related communications in accordance with its{' '}
                  <a
                    href="/privacy-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline">
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>
              <label className="flex items-start gap-3 rounded-lg border border-white/10 bg-background-dark px-4 py-3 text-sm text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consentAccuracy}
                  onChange={(e) => update('consentAccuracy', e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-primary cursor-pointer"
                />
                <span>
                  I confirm that the information supplied is accurate and understand that
                  registration does not guarantee approval, appointment or commission entitlement.
                  Any engagement will be subject to verification and a signed partnership agreement.
                </span>
              </label>
              <FieldError message={errors.consentProcessing} />
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center gap-3 pt-2">
          {step > 1 && (
            <button
              type="button"
              onClick={handleBack}
              disabled={submitting}
              className="px-6 py-4 rounded-lg border border-white/15 text-slate-300 hover:border-primary/50 hover:text-slate-100 transition-all uppercase tracking-widest text-xs font-bold cursor-pointer disabled:opacity-50">
              Back
            </button>
          )}

          {step < LAST_STEP ? (
            <button
              type="button"
              onClick={handleNext}
              className="flex-1 bg-primary hover:bg-primary/95 text-background-dark font-black py-4 rounded-lg transition-all shadow-lg hover:shadow-primary/30 uppercase tracking-widest text-xs cursor-pointer">
              Continue
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-primary hover:bg-primary/95 text-background-dark font-black py-4 rounded-lg transition-all shadow-lg hover:shadow-primary/30 uppercase tracking-widest text-xs cursor-pointer disabled:opacity-50">
              {submitting ? 'Submitting...' : 'Submit application'}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
