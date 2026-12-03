'use server';

import { IPropertyEnquiry } from '@/interfaces/propertyInterface';
import { createDocument, db } from '@/firebase/firebaseConfig';
import { serializeDoc } from '@/lib/utils';

const ENQUIRY_COLLECTION = 'property_enquiries';
const VIEW_REQUEST_COLLECTION = 'propertyViewRequests';

export interface IPropertyViewRequest {
  name: string;
  email: string;
  phone: string;
  propertyId: string;
  propertyName?: string;
  preferredDate?: string;
  message?: string;
}

/** Saves a tour / viewing request from a property details page. */
export const createPropertyViewRequest = async (
  request: IPropertyViewRequest
): Promise<{ success: boolean; id?: string; error?: string }> => {
  const name = request.name?.trim();
  const email = request.email?.trim();
  const phone = request.phone?.trim();

  if (!name || !email || !phone) {
    return { success: false, error: 'Please fill in your name, email address and phone number.' };
  }
  if (!request.propertyId) {
    return {
      success: false,
      error: 'We couldn’t tell which property this request is for. Please refresh the page and try again.',
    };
  }

  const propertyName = request.propertyName?.trim() || 'Unknown Property';

  try {
    const id = await createDocument(VIEW_REQUEST_COLLECTION, {
      name,
      email,
      phone,
      propertyId: request.propertyId,
      propertyName,
      preferredDate: request.preferredDate || '',
      message: request.message?.trim() || `I am interested in scheduling a tour for ${propertyName}`,
      createdAt: new Date(),
    });

    return { success: true, id };
  } catch (error) {
    console.error('Error creating property view request:', error);
    return {
      success: false,
      error: 'We couldn’t submit your tour request right now. Please try again shortly.',
    };
  }
};

export const createPropertyEnquiryRequest = async (
  data: IPropertyEnquiry
): Promise<IPropertyEnquiry> => {
  const payload = {
    name: data.name,
    email: data.email,
    phone: data.phone,
    propertyId: data.propertyId,
    createdAt: new Date(),
  };

  try {
    const id = await createDocument(ENQUIRY_COLLECTION, payload);
    return { id, ...payload };
  } catch (error) {
    console.error('Error creating property enquiry:', error);
    throw new Error('We couldn’t submit your enquiry right now. Please try again shortly.');
  }
};

export const getAllPropertyEnquiryRequests = async (): Promise<IPropertyEnquiry[]> => {
  const snapshot = await db.collection(ENQUIRY_COLLECTION).orderBy('createdAt', 'desc').get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...serializeDoc(doc.data()),
  })) as unknown as IPropertyEnquiry[];
};
