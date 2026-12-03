'use server';

import { ISellEnquiry } from '@/interfaces/propertyInterface';
import { createDocument, db } from '@/firebase/firebaseConfig';
import { serializeDoc } from '@/lib/utils';

// Same collection the dashboard activity feed reads (actions/activities.ts)
const COLLECTION_NAME = 'sell_enquiries';

export const createEnquiry = async (
  enquiryData: Omit<ISellEnquiry, 'id' | 'createdAt'>
): Promise<{ success: boolean; id?: string; error?: string }> => {
  const { name, email, phone, address, timeline } = enquiryData;

  if (!name?.trim() || !email?.trim() || !phone?.trim() || !address?.trim() || !timeline) {
    return { success: false, error: 'Please fill in all the fields before submitting.' };
  }

  try {
    const id = await createDocument(COLLECTION_NAME, {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      timeline,
      status: false,
      createdAt: new Date(),
    });

    return { success: true, id };
  } catch (error) {
    console.error('Error creating sell enquiry:', error);
    return {
      success: false,
      error: 'We couldn’t submit your request right now. Please try again shortly.',
    };
  }
};

export const getAllEnquiries = async (): Promise<ISellEnquiry[]> => {
  const snapshot = await db.collection(COLLECTION_NAME).orderBy('createdAt', 'desc').get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...serializeDoc(doc.data()),
  })) as unknown as ISellEnquiry[];
};
