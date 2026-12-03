'use server';

import { IConsultation } from "@/interfaces/userInterface";
import { createDocument, getAllDocuments, updateDocument } from "@/firebase/firebaseConfig";
import { serializeDoc } from "@/lib/utils";
import { FIRESTORE_COLLECTIONS, CONSULTATION_TIME_SLOTS } from "@/lib/constants";
import { createConsultationEvent } from "@/lib/googleCalendar";

const COLLECTION_NAME = FIRESTORE_COLLECTIONS.CONSULTATIONS;

export const updateConsultation = async (id: string, data: Partial<IConsultation>): Promise<void> => {
    try {
        const payload = { ...data };
        delete payload.id;
        await updateDocument(COLLECTION_NAME, id, payload);
    } catch (error) {
        console.error(`Error updating consultation ${id}:`, error);
        throw new Error("Failed to update consultation");
    }
};

export const getConsultations = async (): Promise<IConsultation[]> => {
    try {
        const docs = await getAllDocuments(COLLECTION_NAME);
        const consultations = docs.map(doc => ({
            id: doc.id,
            ...serializeDoc(doc)
        })) as unknown as IConsultation[];

        return consultations.sort((a, b) => {
            const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return dateB - dateA;
        });
    } catch (error) {
        console.error("Error fetching consultations:", error);
        throw new Error("Failed to fetch consultations");
    }
};

export const createConsultation = async (data: IConsultation): Promise<IConsultation> => {
    // Only the slots offered on the page can be booked
    const meetingTime = CONSULTATION_TIME_SLOTS.includes(data.meetingTime || "")
        ? data.meetingTime!
        : "";
    if (data.meetingTime && !meetingTime) {
        throw new Error("Please choose one of the available time slots.");
    }

    let id: string;
    let payload;
    try {
        payload = {
            service: data.service,
            meetingDate: data.meetingDate instanceof Date ? data.meetingDate : new Date(data.meetingDate),
            meetingTime,
            meetingLocation: data.meetingLocation || "",
            phoneNumber: data.phoneNumber,
            email: data.email,
            organizationName: data.organizationName || "",
            name: data.name,
            details: data.details || "",
            preferredModeOfContact: data.preferredModeOfContact || "",
            status: data.status || false,
            createdAt: new Date(),
        };

        id = await createDocument(COLLECTION_NAME, payload);
    } catch (error) {
        console.error("Error creating consultation:", error);
        throw new Error("Failed to create consultation");
    }

    // Add the booking to the office Google Calendar. The booking is already
    // saved, so a calendar problem is recorded but never fails the request.
    let calendarFields: Partial<IConsultation> = {};
    if (meetingTime && !Number.isNaN(payload.meetingDate.getTime())) {
        const event = await createConsultationEvent({
            consultationId: id,
            service: payload.service,
            // The page sends a date-only value, which is stored as midnight UTC
            date: payload.meetingDate.toISOString().slice(0, 10),
            time: meetingTime,
            meetingLocation: payload.meetingLocation,
            name: payload.name,
            email: payload.email,
            phoneNumber: payload.phoneNumber,
            organizationName: payload.organizationName,
            preferredModeOfContact: payload.preferredModeOfContact,
            details: payload.details,
        });

        calendarFields = event.created
            ? {
                calendarStatus: "created",
                calendarEventId: event.eventId,
                calendarEventLink: event.eventLink || "",
                meetLink: event.meetLink || "",
            }
            : { calendarStatus: event.reason === "not_configured" ? "not_configured" : "failed" };

        try {
            await updateDocument(COLLECTION_NAME, id, calendarFields);
        } catch (error) {
            console.error(`Could not save calendar details for consultation ${id}:`, error);
        }
    }

    return {
        id,
        ...payload,
        ...calendarFields,
    } as unknown as IConsultation;
};
