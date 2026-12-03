// One-time setup: gets a Google Calendar refresh token for office.wephco@gmail.com,
// which the site uses to add booked consultations to that calendar.
//
// Usage (from the project root):
//   GOOGLE_CALENDAR_CLIENT_ID=... GOOGLE_CALENDAR_CLIENT_SECRET=... node scripts/google-calendar-auth.mjs
//
// It prints a link. Open it, sign in as office.wephco@gmail.com and allow access.
// The refresh token is then printed here; put it in GOOGLE_CALENDAR_REFRESH_TOKEN.
// The OAuth client must be of type "Desktop app" in Google Cloud Console.

import http from 'node:http';
import { google } from 'googleapis';

const CLIENT_ID = process.env.GOOGLE_CALENDAR_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CALENDAR_CLIENT_SECRET;
const ACCOUNT = 'office.wephco@gmail.com';
const PORT = 53682;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/oauth2callback`;

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('Set GOOGLE_CALENDAR_CLIENT_ID and GOOGLE_CALENDAR_CLIENT_SECRET first.');
  process.exit(1);
}

const oauth2 = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);

const authUrl = oauth2.generateAuthUrl({
  access_type: 'offline', // needed to receive a refresh token
  prompt: 'consent', // always return a refresh token, even if access was granted before
  login_hint: ACCOUNT,
  scope: ['https://www.googleapis.com/auth/calendar.events'],
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', REDIRECT_URI);
  if (url.pathname !== '/oauth2callback') {
    res.writeHead(404).end();
    return;
  }

  const error = url.searchParams.get('error');
  const code = url.searchParams.get('code');

  try {
    if (error || !code) throw new Error(error || 'No authorisation code returned.');

    const { tokens } = await oauth2.getToken(code);
    if (!tokens.refresh_token) {
      throw new Error('Google did not return a refresh token. Remove the app at https://myaccount.google.com/permissions and run this again.');
    }

    res.writeHead(200, { 'Content-Type': 'text/plain' }).end('Done. You can close this tab and return to the terminal.');
    console.log(`\nSigned in. Add this to your environment variables (keep it secret):\n`);
    console.log(`GOOGLE_CALENDAR_REFRESH_TOKEN=${tokens.refresh_token}\n`);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' }).end(`Failed: ${err.message}`);
    console.error(`\nFailed: ${err.message}`);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Open this link and sign in as ${ACCOUNT}:\n\n${authUrl}\n`);
});
