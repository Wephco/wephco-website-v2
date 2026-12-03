// Server-only: creates Google Calendar events for booked consultations.
//
// Events are created on the office.wephco@gmail.com calendar, signed in with
// that account's OAuth refresh token (see scripts/google-calendar-auth.mjs for
// the one-time setup). A service account is not used because it cannot add
// Google Meet links to a personal Gmail calendar.
//
// Required environment variables:
//   GOOGLE_CALENDAR_CLIENT_ID
//   GOOGLE_CALENDAR_CLIENT_SECRET
//   GOOGLE_CALENDAR_REFRESH_TOKEN   (for office.wephco@gmail.com)
// Optional:
//   GOOGLE_CALENDAR_ID              (defaults to office.wephco@gmail.com)

import { randomUUID } from 'crypto';
import { google } from 'googleapis';

export const CONSULTATION_CALENDAR_ID =
  process.env.GOOGLE_CALENDAR_ID || 'office.wephco@gmail.com';

/** Consultations are booked in Abuja time (GMT+1, no daylight saving). */
export const CONSULTATION_TIME_ZONE = 'Africa/Lagos';
const UTC_OFFSET = '+01:00';

export const CONSULTATION_DURATION_MINUTES = 60;


const PHYSICAL_MEETING_ADDRESS = 'Suite 1030, Los Angeles Mall, Ahmadu Bello Way, Kado, Abuja';

export interface ConsultationEventInput {
  consultationId: string;
  service: string;
  /** Calendar date, YYYY-MM-DD */
  date: string;
  /** One of CONSULTATION_TIME_SLOTS, e.g. "02:00 PM" */
  time: string;
  meetingLocation: 'virtual' | 'physical' | string;
  name: string;
  email: string;
  phoneNumber: string;
  organizationName?: string;
  preferredModeOfContact?: string;
  details?: string;
}

export type ConsultationEventResult =
  | { created: true; eventId: string; eventLink?: string; meetLink?: string }
  | { created: false; reason: 'not_configured' | 'invalid_time' | 'failed'; detail?: string };

/** "02:00 PM" → "14:00". Returns null for anything that isn't a valid 12-hour time. */
export const to24Hour = (time: string): string | null => {
  const match = time.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 1 || hours > 12 || minutes > 59) return null;
  const isPm = match[3].toUpperCase() === 'PM';
  if (hours === 12) hours = isPm ? 12 : 0;
  else if (isPm) hours += 12;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

/** Start and end as RFC 3339 timestamps in Abuja time. */
export const getConsultationTimes = (
  date: string,
  time: string
): { start: string; end: string } | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const hhmm = to24Hour(time);
  if (!hhmm) return null;

  const start = new Date(`${date}T${hhmm}:00${UTC_OFFSET}`);
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(start.getTime() + CONSULTATION_DURATION_MINUTES * 60 * 1000);

  // Express both in Abuja local time so the event reads correctly in the calendar
  const toLocal = (d: Date) =>
    new Date(d.getTime() + 60 * 60 * 1000).toISOString().slice(0, 19) + UTC_OFFSET;

  return { start: toLocal(start), end: toLocal(end) };
};

const getCalendarClient = () => {
  const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_CALENDAR_REFRESH_TOKEN;
  if (!clientId || !clientSecret || !refreshToken) return null;

  const auth = new google.auth.OAuth2(clientId, clientSecret);
  auth.setCredentials({ refresh_token: refreshToken });
  return google.calendar({ version: 'v3', auth });
};

/**
 * Creates the calendar event for a booked consultation. Never throws: a
 * calendar problem must not undo a booking the client has already made.
 */
export const createConsultationEvent = async (
  input: ConsultationEventInput
): Promise<ConsultationEventResult> => {
  const calendar = getCalendarClient();
  if (!calendar) {
    console.warn('Google Calendar is not configured; skipping consultation event.');
    return { created: false, reason: 'not_configured' };
  }

  const times = getConsultationTimes(input.date, input.time);
  if (!times) {
    return { created: false, reason: 'invalid_time', detail: `${input.date} ${input.time}` };
  }

  const isVirtual = input.meetingLocation === 'virtual';

  const description = [
    `Consultation booked through wephco.com`,
    ``,
    `Service: ${input.service}`,
    `Client: ${input.name}`,
    `Email: ${input.email}`,
    `Phone: ${input.phoneNumber}`,
    input.organizationName ? `Organisation: ${input.organizationName}` : '',
    input.preferredModeOfContact ? `Preferred contact: ${input.preferredModeOfContact}` : '',
    `Format: ${isVirtual ? 'Virtual (Google Meet)' : 'Physical meeting'}`,
    `Booking ID: ${input.consultationId}`,
    input.details ? `\n${input.details}` : '',
  ]
    .filter((line) => line !== '')
    .join('\n');

  try {
    const { data } = await calendar.events.insert({
      calendarId: CONSULTATION_CALENDAR_ID,
      conferenceDataVersion: isVirtual ? 1 : 0,
      // The client is not invited, so Google sends no emails; the site sends its own confirmation
      sendUpdates: 'none',
      requestBody: {
        summary: `${input.service}: ${input.name}`,
        description,
        location: isVirtual ? undefined : PHYSICAL_MEETING_ADDRESS,
        start: { dateTime: times.start, timeZone: CONSULTATION_TIME_ZONE },
        end: { dateTime: times.end, timeZone: CONSULTATION_TIME_ZONE },
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 60 },
            { method: 'email', minutes: 24 * 60 },
          ],
        },
        extendedProperties: { private: { consultationId: input.consultationId } },
        ...(isVirtual && {
          conferenceData: {
            createRequest: {
              requestId: randomUUID(),
              conferenceSolutionKey: { type: 'hangoutsMeet' },
            },
          },
        }),
      },
    });

    const meetLink =
      data.hangoutLink ||
      data.conferenceData?.entryPoints?.find((entry) => entry.entryPointType === 'video')?.uri ||
      undefined;

    return {
      created: true,
      eventId: data.id || '',
      eventLink: data.htmlLink || undefined,
      meetLink: meetLink || undefined,
    };
  } catch (error: any) {
    // Typical causes: revoked/expired refresh token ("invalid_grant") or the Calendar API not enabled
    const detail = error?.response?.data?.error_description || error?.response?.data?.error?.message || error?.message;
    console.error(`Could not create calendar event for consultation ${input.consultationId}:`, detail);
    return { created: false, reason: 'failed', detail };
  }
};
