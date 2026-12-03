'use server';

import { IAffiliate } from '@/interfaces/userInterface';
import { createDocument, db } from '@/firebase/firebaseConfig';
import { serializeDoc } from '@/lib/utils';
import { FIRESTORE_COLLECTIONS } from '@/lib/constants';

const COLLECTION_NAME = FIRESTORE_COLLECTIONS.AFFILIATES;

export interface IAffiliateApplication {
  name: string;
  experience: number | string;
  currentBrokerage: string;
  email?: string;
  phone?: string;
  message?: string;
}

/** Saves an application from the public /affiliates page. */
export const submitAffiliateApplication = async (
  application: IAffiliateApplication
): Promise<{ success: boolean; id?: string; error?: string }> => {
  const name = application.name?.trim();
  const currentBrokerage = application.currentBrokerage?.trim();
  const experience = Number(application.experience);

  if (!name || !currentBrokerage || application.experience === '' || Number.isNaN(experience)) {
    return {
      success: false,
      error: 'Please fill in your name, years of experience and current brokerage.',
    };
  }

  try {
    const id = await createDocument(COLLECTION_NAME, {
      name,
      experience,
      currentBrokerage,
      phone: application.phone?.trim() || '',
      email: application.email?.trim() || '',
      message: application.message?.trim() || 'I am interested in joining the network.',
      verified: false,
      createdAt: new Date(),
    });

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
