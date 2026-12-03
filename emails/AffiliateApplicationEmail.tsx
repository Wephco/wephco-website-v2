import * as React from 'react';
import {
  Body,
  Head,
  Html,
  Link,
  Preview,
  Tailwind,
} from '@react-email/components';

export interface AffiliateApplicationEmailProps {
  /** First name, used in the greeting */
  customerName?: string;
  /** e.g. "Registered Real Estate Agent" */
  categoryLabel?: string;
  referenceId?: string;
  email?: string;
  location?: string;
  position?: string;
  company?: string;
  services?: string[];
  companyName?: string;
  supportEmail?: string;
  companyWebsite?: string;
}

const NEXT_STEPS = [
  {
    title: 'Application review',
    body: 'Our partnerships team reviews every application within 48 business hours.',
  },
  {
    title: 'We contact you',
    body: 'If your profile is a fit, we will reach out by email or WhatsApp to discuss the partnership.',
  },
  {
    title: 'Verification and agreement',
    body: 'Any engagement is subject to verification and a signed partnership agreement.',
  },
];

export const AffiliateApplicationEmail = ({
  customerName = 'there',
  categoryLabel = 'Registered Real Estate Agent',
  referenceId = 'WPH-AFF-00000000',
  email,
  location,
  position,
  company,
  services = [],
  companyName = 'WEPHCO',
  supportEmail = 'contact@wephco.com',
  companyWebsite = 'https://wephco.com',
}: AffiliateApplicationEmailProps) => {
  const currentYear = new Date().getFullYear();

  const details: { label: string; value?: string }[] = [
    { label: 'Partnership category', value: categoryLabel },
    { label: 'Email', value: email },
    { label: 'Location', value: location },
    { label: 'Position', value: position },
    { label: 'Company', value: company },
    { label: 'Services you can introduce', value: services.join(', ') },
  ].filter((detail) => detail.value);

  return (
    <Html lang="en">
      <Preview>
        {`We have received your WEPHCO partner application (${referenceId})`}
      </Preview>
      <Tailwind
        config={{
          theme: {
            extend: {
              fontFamily: {
                serif: ['Georgia', 'serif'],
              },
            },
          },
        }}
      >
        <Head />
        <Body className="bg-[#050b08] font-sans my-0 mx-0 p-0 text-slate-100">
          <div className="w-full bg-[#050b08] py-[40px] px-0">
            <table
              role="presentation"
              className="max-w-[600px] w-[600px] bg-[#0c1813] mx-auto my-0 p-0 border-collapse rounded-[24px] overflow-hidden border border-solid border-[#d4af35]/30"
              align="center"
              cellPadding="0"
              cellSpacing="0"
            >
              <tbody>
                <tr>
                  <td>
                    {/* Header */}
                    <div className="bg-[#011a11] p-[40px_35px_30px_35px] text-center border-b border-solid border-[#d4af35]/20">
                      <div className="text-[#d4af35] text-[11px] font-bold tracking-[3px] uppercase">
                        {companyName} Partner Network
                      </div>
                      <div className="font-serif text-[36px] font-light leading-[1.15] text-white mt-[14px]">
                        Thank you for choosing{' '}
                        <span className="text-[#d4af35] font-bold italic">
                          {companyName}
                        </span>
                      </div>
                      <p className="text-[#94a3b8] text-[14px] leading-[1.6] max-w-[440px] mx-auto mt-[14px] mb-0 font-light">
                        Dear {customerName}, we have received your partner application and our team will review it shortly.
                      </p>
                    </div>

                    <div className="p-[32px]">
                      {/* Reference */}
                      <div className="bg-[#08120e] border border-solid border-[#d4af35]/40 rounded-[16px] p-[22px] text-center">
                        <div className="text-[10px] font-bold tracking-[2px] text-[#64748b] uppercase">
                          Application reference
                        </div>
                        <div className="text-[20px] font-mono font-bold text-[#d4af35] mt-[6px]">
                          {referenceId}
                        </div>
                        <div className="text-[11px] text-[#94a3b8] mt-[6px]">
                          Please quote this reference in any correspondence.
                        </div>
                      </div>

                      {/* Submitted details */}
                      {details.length > 0 && (
                        <div className="mt-[28px]">
                          <div className="text-[12px] font-bold tracking-[2px] text-[#d4af35] uppercase mb-[12px]">
                            Your application summary
                          </div>
                          <table role="presentation" className="w-full border-collapse">
                            <tbody>
                              {details.map((detail) => (
                                <tr key={detail.label}>
                                  <td className="align-top py-[8px] pr-[12px] w-[38%] border-b border-solid border-white/10 text-[11px] font-bold tracking-[1px] text-[#64748b] uppercase">
                                    {detail.label}
                                  </td>
                                  <td className="align-top py-[8px] border-b border-solid border-white/10 text-[13px] text-slate-200">
                                    {detail.value}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {/* What happens next */}
                      <div className="bg-[#061811] border border-solid border-[#d4af35]/30 rounded-[16px] p-[24px] mt-[28px]">
                        <div className="text-[14px] font-bold text-[#d4af35] tracking-[1px] uppercase mb-[14px]">
                          What happens next?
                        </div>
                        {NEXT_STEPS.map((step, index) => (
                          <table
                            key={step.title}
                            role="presentation"
                            className="w-full border-collapse mb-[12px]"
                          >
                            <tbody>
                              <tr>
                                <td className="align-top w-[34px]">
                                  <div className="w-[24px] h-[24px] rounded-full bg-[#d4af35] text-[#011a11] text-[12px] font-extrabold text-center leading-[24px]">
                                    {index + 1}
                                  </div>
                                </td>
                                <td className="align-top">
                                  <div className="text-[13px] font-bold text-white">
                                    {step.title}
                                  </div>
                                  <div className="text-[12px] leading-[1.6] text-[#cbd5e1] font-light">
                                    {step.body}
                                  </div>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        ))}
                      </div>

                      <p className="text-[11px] leading-[1.7] text-[#64748b] mt-[24px] mb-0 text-center">
                        Submitting an application does not guarantee approval, appointment or commission entitlement, and does not authorise you to represent {companyName}.
                      </p>

                      <div className="text-center mt-[28px]">
                        <Link
                          href={companyWebsite}
                          className="bg-[#d4af35] text-[#011a11] text-[13px] font-extrabold tracking-[1.5px] uppercase px-[32px] py-[14px] rounded-[12px] inline-block no-underline"
                        >
                          Visit {companyName}
                        </Link>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="bg-[#030906] p-[28px_32px] text-center border-t border-solid border-[#d4af35]/20">
                      <div className="font-serif tracking-[4px] font-bold text-[#d4af35] text-[18px] uppercase">
                        {companyName} CAPITAL &amp; REAL ESTATE
                      </div>
                      <div className="text-[11px] leading-[1.6] text-[#475569] mt-[16px]">
                        Questions about your application?<br />
                        <Link
                          href={`mailto:${supportEmail}`}
                          className="text-[#d4af35] font-bold no-underline"
                        >
                          {supportEmail}
                        </Link>
                        <br /><br />
                        © {currentYear} {companyName} Group. All rights reserved.
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Body>
      </Tailwind>
    </Html>
  );
};

export default AffiliateApplicationEmail;
