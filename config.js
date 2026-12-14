// ─────────────────────────────────────────────────────────────
// The only file you need to edit after setup (see SETUP.md).
// ─────────────────────────────────────────────────────────────
window.LEADS_CONFIG = {
  // Paste the Web app URL from Apps Script (Deploy ▸ Manage deployments). Leave empty to try the demo.
  API_URL: 'https://script.google.com/macros/s/AKfycbzhIxn2UVdeuNnMuV66iD0oID_KU8N0eZxBcoAFvNP9ip9aeKdUf1BBgnxJwbyu2YYC9g/exec',

  // App name, shown on the sign-in screen, in the sidebar and in notifications.
  APP_NAME: 'Lead Studio',
  SUBTITLE: 'DXBAI · Landing pages & leads',

  // OneSignal App ID for push notifications (optional; it can also go in Apps Script's Script properties).
  ONESIGNAL_APP_ID: '',

  // Working hours – outside these (and on weekends) the "take a breath" message appears.
  WORK_START_HOUR: 8,   // 8:00 AM
  WORK_END_HOUR: 19,    // 7:00 PM
  WEEKEND_DAYS: [6, 0]  // Saturday, Sunday
};
