'use server';

import { IAffiliate } from '@/interfaces/userInterface';
import { createDocument, db } from '@/firebase/firebaseConfig';
import { serializeDoc } from '@/lib/utils';
import { FIRESTORE_COLLECTIONS } from '@/lib/constants';
import { sendAffiliateApplicationEmail } from '@/actions/email';
import {
  AFFILIATE_CATEGORIES,
  AFFILIATE_EXPERIENCE_OPTIONS,
  AFFILIATE_HEARD_ABOUT_OPTIONS,
  AFFILIATE_NETWORK_SIZE_OPTIONS,
  AFFILIATE_SERVICES,
  type IAffiliateApplication,
} from '@/lib/affiliateForm';

const COLLECTION_NAME = FIRESTORE_COLLECTIONS.AFFILIATES;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const text = (value: unknown, max = 2000) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

/** Returns the value only when it is one of the allowed options. */
const oneOf = <T extends string>(value: unknown, options: readonly T[]): T | '' =>
  typeof value === 'string' && (options as readonly string[]).includes(value)
    ? (value as T)
    : '';

/** Saves an application from the public /affiliates page. */
export const submitAffiliateApplication = async (
  application: IAffiliateApplication
): Promise<{ success: boolean; id?: string; error?: string }> => {
  const category = AFFILIATE_CATEGORIES.find((c) => c.value === application.category);
  const firstName = text(application.firstName, 100);
  const lastName = text(application.lastName, 100);
  const email = text(application.email, 200).toLowerCase();
  const phone = text(application.phone, 30);
  const country = text(application.country, 100);
  const city = text(application.city, 100);
  const position = text(application.position, 150);
  const experience = oneOf(application.experience, AFFILIATE_EXPERIENCE_OPTIONS);
  const motivation = text(application.motivation, 3000);

  if (!category) {
    return { success: false, error: 'Please select a partnership category.' };
  }
  if (!firstName || !lastName || !phone || !country || !city) {
    return { success: false, error: 'Please complete your personal information.' };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { success: false, error: 'Please enter a valid email address.' };
  }
  if (!position) {
    return { success: false, error: 'Please tell us your professional position or occupation.' };
  }
  if (!motivation) {
    return { success: false, error: 'Please tell us how you intend to contribute to WEPHCO’s growth.' };
  }
  if (!application.consentProcessing || !application.consentAccuracy) {
    return { success: false, error: 'Please accept both declarations to submit your application.' };
  }

  const profileUrl = text(application.profileUrl, 300);
  if (profileUrl) {
    try {
      new URL(profileUrl);
    } catch {
      return { success: false, error: 'Please enter a valid website or profile link, starting with https://' };
    }
  }

  const isAgent = category.value === 'agent';
  const services = Array.isArray(application.services)
    ? application.services.filter((s) => (AFFILIATE_SERVICES as readonly string[]).includes(s))
    : [];

  try {
    const id = await createDocument(COLLECTION_NAME, {
      category: category.value,
      categoryLabel: category.label,
      firstName,
      lastName,
      name: `${firstName} ${lastName}`,
      email,
      phone,
      country,
      city,
      location: `${city}, ${country}`,
      company: text(application.company, 150),
      position,
      experience,
      ...(isAgent && {
        licenseDetails: text(application.licenseDetails, 300),
        operatingAreas: text(application.operatingAreas, 500),
        propertyCategories: text(application.propertyCategories, 500),
        clientNetworkSize: oneOf(application.clientNetworkSize, AFFILIATE_NETWORK_SIZE_OPTIONS),
      }),
      primaryMarket: text(application.primaryMarket, 100),
      services,
      motivation,
      message: motivation,
      profileUrl,
      heardAbout: oneOf(application.heardAbout, AFFILIATE_HEARD_ABOUT_OPTIONS),
      consentProcessing: true,
      consentAccuracy: true,
      verified: false,
      createdAt: new Date(),
    });

    // Acknowledge the application. The application is already saved, so an email
    // problem is logged and never reported to the applicant as a failure.
    try {
      const result = await sendAffiliateApplicationEmail({
        toEmail: email,
        props: {
          customerName: firstName,
          categoryLabel: category.label,
          referenceId: `WPH-AFF-${id.slice(0, 8).toUpperCase()}`,
          email,
          location: `${city}, ${country}`,
          position,
          company: text(application.company, 150),
          services,
        },
      });
      if (!result.success) {
        console.error('Affiliate confirmation email not sent:', result.error);
      }
    } catch (emailError) {
      console.error('Affiliate confirmation email failed:', emailError);
    }

    return { success: true, id };
  } catch (error) {
    console.error('Error submitting affiliate application:', error);
    return {
      success: false,
      error: 'We couldn’t submit your application right now. Please try again shortly.',
    };
  }
};

export const getAffiliates = async (): Promise<IAffiliate[]> => {
  const snapshot = await db.collection(COLLECTION_NAME).orderBy('createdAt', 'desc').get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...serializeDoc(doc.data()),
  })) as unknown as IAffiliate[];
};

export const registerAffiliate = async (
  affiliateData: Omit<IAffiliate, 'id' | 'createdAt'>
): Promise<IAffiliate> => {
  const id = await createDocument(COLLECTION_NAME, {
    ...affiliateData,
    createdAt: new Date(),
  });

  return { id, ...affiliateData };
};
