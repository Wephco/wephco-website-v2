'use server';

import { IContactUs } from "@/interfaces/userInterface";
import { createDocument, getAllDocuments } from "@/firebase/firebaseConfig";
import { serializeDoc } from "@/lib/utils";
import { FIRESTORE_COLLECTIONS } from "@/lib/constants";

const COLLECTION_NAME = FIRESTORE_COLLECTIONS.INQUIRY;

export const createContactRequest = async (contactData: IContactUs): Promise<IContactUs> => {
    if (!contactData.name?.trim() || !contactData.email?.trim() || !contactData.phoneNumber?.trim()) {
        throw new Error('Please fill in your name, email address and phone number.');
    }

    const data = {
        name: contactData.name.trim(),
        email: contactData.email.trim(),
        phoneNumber: contactData.phoneNumber.trim(),
        message: contactData.message?.trim() || '',
        status: false,
        createdAt: new Date(),
    };

    let id: string;
    try {
        id = await createDocument(COLLECTION_NAME, data);
    } catch (error) {
        console.error('Error creating contact request:', error);
        throw new Error('We couldn’t send your inquiry right now. Please try again shortly.');
    }
    
    return {
        id,
        ...data,
        createdAt: data.createdAt,
    } as IContactUs;
}

export const getAllContactRequests = async (): Promise<IContactUs[]> => {
    const docs = await getAllDocuments(COLLECTION_NAME);
    
    return docs.map(doc => ({
        id: doc.id,
        ...serializeDoc(doc)
    })) as unknown as IContactUs[];
}


