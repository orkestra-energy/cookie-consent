/**
 * Orkestra — cookie consent configuration
 * CookieConsent v3.1.0 (https://cookieconsent.orestbida.com)
 *
 * Host this file and load it from the Webflow head as:
 *   <script type="module" src="https://cdn.jsdelivr.net/gh/ORG/REPO@1.0.0/cookieconsent-config.js"></script>
 *
 * Consent Mode defaults are set inline in the Webflow head, BEFORE the GTM
 * container. This file only pushes updates.
 *
 * A page that sets window.orkConsentRegion = 'anz' before loading this file
 * gets analytics accepted automatically, with no banner, for visitors who
 * haven't chosen yet. Australia and New Zealand don't require consent for it.
 */

import * as CookieConsent from 'https://cdn.jsdelivr.net/gh/orestbida/cookieconsent@3.1.0/dist/cookieconsent.esm.js';

/* ------------------------------------------------------------------------ */
/* Consent propagation                                                       */
/* ------------------------------------------------------------------------ */

function gtag() {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(arguments);
}

function syncConsent() {
  const analytics     = CookieConsent.acceptedCategory('analytics');
  const advertisement = CookieConsent.acceptedCategory('advertisement');
  const functionality = CookieConsent.acceptedCategory('functionality');

  // 1. Google Consent Mode v2 — gates every consent-checked tag in GTM
  gtag('consent', 'update', {
    analytics_storage:       analytics     ? 'granted' : 'denied',
    ad_storage:              advertisement ? 'granted' : 'denied',
    ad_user_data:            advertisement ? 'granted' : 'denied',
    ad_personalization:      advertisement ? 'granted' : 'denied',
    functionality_storage:   functionality ? 'granted' : 'denied',
    personalization_storage: functionality ? 'granted' : 'denied',
  });

  // 2. HubSpot's own consent record. _hsp is a queue, so this is safe to call
  //    whether or not the HubSpot loader has fired yet.
  window._hsp = window._hsp || [];
  window._hsp.push(['setHubSpotConsent', { analytics, advertisement, functionality }]);

  // 3. dataLayer event, for any tag you'd rather trigger explicitly
  window.dataLayer.push({ event: 'cookie_consent_update' });
}

/**
 * Segment and Amplitude mirror their identifiers into localStorage, so cookie
 * deletion alone does not revoke them — the ID rehydrates on the next load.
 * Confirmed against the site audit: ajs_anonymous_id survived a full cookie
 * clear with the same value.
 */
function clearAnalyticsStorage() {
  const pattern = /^(ajs_|analytics_session_id|AMP_|amplitude|_hj)/;

  ['localStorage', 'sessionStorage'].forEach((store) => {
    try {
      Object.keys(window[store])
        .filter((key) => pattern.test(key))
        .forEach((key) => window[store].removeItem(key));
    } catch (e) {
      /* storage blocked by browser settings — nothing to clear */
    }
  });
}

/* ------------------------------------------------------------------------ */
/* Automatic analytics consent                                               */
/* ------------------------------------------------------------------------ */

const ANALYTICS_COOKIES = [
  { name: /^_ga/ },                         // GA4
  { name: /^ajs_/ },                        // Segment
  { name: /^analytics_session_id/ },        // Segment
  { name: /^AMP_/ },                        // Amplitude
  { name: /^__hs/ },                        // HubSpot
  { name: 'hubspotutk' },                   // HubSpot
];

const autoAcceptsAnalytics = window.orkConsentRegion === 'anz';

// Outside Australia and New Zealand, an automatic choice is no consent: drop it,
// and what it allowed, before `run()` reads it and grants analytics again.
if (!autoAcceptsAnalytics && CookieConsent.getCookie('data')?.auto === true) {
  const names = ['cc_cookie', ...ANALYTICS_COOKIES.map((cookie) => cookie.name)];
  // The library writes its cookie with Domain set to the host, so a host-only delete misses it.
  CookieConsent.eraseCookies(names, '/', location.hostname);
  clearAnalyticsStorage();
}

/* ------------------------------------------------------------------------ */
/* Configuration                                                             */
/* ------------------------------------------------------------------------ */

await CookieConsent.run({
  // Bump this when categories or vendors change — it re-prompts everyone.
  revision: 1,

  autoShow: !autoAcceptsAnalytics,

  guiOptions: {
    consentModal: {
      layout: 'box wide',
      position: 'bottom left',
      equalWeightButtons: true,   // GDPR: reject must be as prominent as accept
      flipButtons: false,
    },
    preferencesModal: {
      layout: 'box',
      equalWeightButtons: true,
    },
  },

  onFirstConsent: syncConsent,
  onConsent: syncConsent,

  onChange: ({ changedCategories }) => {
    syncConsent();
    // A choice the visitor makes replaces the automatic one.
    CookieConsent.setCookieData({ value: null, mode: 'overwrite' });

    const withdrewAnalytics =
      changedCategories.includes('analytics') &&
      !CookieConsent.acceptedCategory('analytics');

    if (withdrewAnalytics) {
      clearAnalyticsStorage();
    }
  },

  categories: {
    necessary: {
      enabled: true,
      readOnly: true,
    },

    functionality: {},

    analytics: {
      autoClear: { cookies: ANALYTICS_COOKIES },
    },

    advertisement: {
      // LinkedIn's cookies are set on .linkedin.com and cannot be removed
      // from this domain. They are prevented by not firing the Insight Tag,
      // not cleaned up afterwards.
      autoClear: { cookies: [] },
    },
  },

  language: {
    default: 'en',
    autoDetect: 'document',   // reads <html lang>, so /de serves German

    translations: {
      /* -------------------------------------------------------------- */
      en: {
        consentModal: {
          title: 'Cookies on orkestra.energy',
          description:
            'We use cookies to run this site and to understand how it is used. Analytics and advertising cookies are only set if you accept them. You can change your choice at any time.',
          acceptAllBtn: 'Accept all',
          acceptNecessaryBtn: 'Reject all',
          showPreferencesBtn: 'Manage preferences',
        },
        preferencesModal: {
          title: 'Cookie preferences',
          acceptAllBtn: 'Accept all',
          acceptNecessaryBtn: 'Reject all',
          savePreferencesBtn: 'Save preferences',
          closeIconLabel: 'Close',
          sections: [
            {
              title: 'How we use cookies',
              description:
                'Some cookies keep the site working and cannot be switched off. The rest are optional. Turning a category off removes the cookies it covers and stops them being set again.',
            },
            {
              title: 'Strictly necessary',
              description:
                'Required for the site to load and to remember your cookie choice. These are always on.',
              linkedCategory: 'necessary',
              cookieTable: {
                headers: {
                  name: 'Name',
                  domain: 'Set by',
                  description: 'Purpose',
                  expiration: 'Expires',
                },
                body: [
                  {
                    name: 'cc_cookie',
                    domain: 'Orkestra',
                    description: 'Stores your cookie preferences.',
                    expiration: '6 months',
                  },
                  {
                    name: '_cfuvid',
                    domain: 'Cloudflare',
                    description: 'Distinguishes traffic to apply rate limits.',
                    expiration: 'Session',
                  },
                  {
                    name: '__cf_bm',
                    domain: 'Cloudflare',
                    description: 'Bot detection. Set by services the page loads.',
                    expiration: '30 minutes',
                  },
                ],
              },
            },
            {
              title: 'Analytics',
              description:
                'Tells us which pages are read, how people move through the site, and what to improve. Also links a form submission to the pages that person viewed beforehand.',
              linkedCategory: 'analytics',
              cookieTable: {
                headers: {
                  name: 'Name',
                  domain: 'Set by',
                  description: 'Purpose',
                  expiration: 'Expires',
                },
                body: [
                  {
                    name: '_ga, _ga_*',
                    domain: 'Google Analytics',
                    description: 'Distinguishes visitors and holds session state.',
                    expiration: '13 months',
                  },
                  {
                    name: 'ajs_anonymous_id',
                    domain: 'Segment',
                    description: 'Anonymous ID used to group events from one browser.',
                    expiration: '12 months',
                  },
                  {
                    name: 'analytics_session_id',
                    domain: 'Segment',
                    description: 'Marks the current session.',
                    expiration: '12 months',
                  },
                  {
                    name: 'AMP_*',
                    domain: 'Amplitude',
                    description: 'Device and session ID for product analytics.',
                    expiration: '12 months',
                  },
                  {
                    name: '__hstc, __hssc, __hssrc',
                    domain: 'HubSpot',
                    description: 'Tracks visits and sessions.',
                    expiration: '6 months / session',
                  },
                  {
                    name: 'hubspotutk',
                    domain: 'HubSpot',
                    description: 'Links a form submission to a visitor record.',
                    expiration: '6 months',
                  },
                ],
              },
            },
            {
              title: 'Advertising',
              description:
                'Measures which ads bring people here and limits how often you see the same one. These cookies are set by LinkedIn on its own domain, which means we can stop them being set but cannot delete existing ones from here — use LinkedIn\u2019s own settings for that.',
              linkedCategory: 'advertisement',
              cookieTable: {
                headers: {
                  name: 'Name',
                  domain: 'Set by',
                  description: 'Purpose',
                  expiration: 'Expires',
                },
                body: [
                  {
                    name: 'bcookie',
                    domain: 'LinkedIn',
                    description: 'Browser ID used for ad measurement.',
                    expiration: '12 months',
                  },
                  {
                    name: 'li_sugr',
                    domain: 'LinkedIn',
                    description: 'Probabilistic browser match.',
                    expiration: '90 days',
                  },
                  {
                    name: 'lidc',
                    domain: 'LinkedIn',
                    description: 'Routes requests to a data centre.',
                    expiration: '24 hours',
                  },
                ],
              },
            },
            {
              title: 'Functionality',
              description:
                'Remembers preferences such as your language so you do not set them again.',
              linkedCategory: 'functionality',
            },
            {
              title: 'More information',
              description:
                'Read our <a href="https://app.orkestra.energy/privacypolicy/">Privacy Policy</a>, or email <a href="mailto:hello@orkestra.energy">hello@orkestra.energy</a> with any questions.',
            },
          ],
        },
      },

      /* -------------------------------------------------------------- */
      /* NEEDS NATIVE REVIEW BEFORE PUBLISHING — see notes               */
      de: {
        consentModal: {
          title: 'Cookies auf orkestra.energy',
          description:
            'Wir verwenden Cookies, um diese Website zu betreiben und zu verstehen, wie sie genutzt wird. Cookies für Analyse und Werbung werden nur gesetzt, wenn Sie zustimmen. Sie können Ihre Auswahl jederzeit ändern.',
          acceptAllBtn: 'Alle akzeptieren',
          acceptNecessaryBtn: 'Alle ablehnen',
          showPreferencesBtn: 'Einstellungen verwalten',
        },
        preferencesModal: {
          title: 'Cookie-Einstellungen',
          acceptAllBtn: 'Alle akzeptieren',
          acceptNecessaryBtn: 'Alle ablehnen',
          savePreferencesBtn: 'Einstellungen speichern',
          closeIconLabel: 'Schließen',
          sections: [
            {
              title: 'Wie wir Cookies verwenden',
              description:
                'Einige Cookies sind für den Betrieb der Website erforderlich und lassen sich nicht abschalten. Alle anderen sind optional. Wenn Sie eine Kategorie deaktivieren, werden die zugehörigen Cookies gelöscht und nicht erneut gesetzt.',
            },
            {
              title: 'Unbedingt erforderlich',
              description:
                'Notwendig, damit die Website geladen wird und Ihre Cookie-Auswahl gespeichert bleibt. Diese sind immer aktiv.',
              linkedCategory: 'necessary',
            },
            {
              title: 'Analyse',
              description:
                'Zeigt uns, welche Seiten gelesen werden, wie Besucher sich durch die Website bewegen und was wir verbessern sollten. Verknüpft außerdem eine Formularübermittlung mit den zuvor aufgerufenen Seiten.',
              linkedCategory: 'analytics',
            },
            {
              title: 'Werbung',
              description:
                'Misst, über welche Anzeigen Besucher hierher gelangen, und begrenzt, wie oft dieselbe Anzeige erscheint. Diese Cookies werden von LinkedIn auf der eigenen Domain gesetzt. Wir können verhindern, dass sie gesetzt werden, sie aber von hier aus nicht löschen — nutzen Sie dafür die Einstellungen von LinkedIn.',
              linkedCategory: 'advertisement',
            },
            {
              title: 'Funktionalität',
              description:
                'Speichert Einstellungen wie Ihre Sprache, damit Sie diese nicht erneut auswählen müssen.',
              linkedCategory: 'functionality',
            },
            {
              title: 'Weitere Informationen',
              description:
                'Lesen Sie unsere <a href="https://app.orkestra.energy/privacypolicy/">Datenschutzerklärung</a> oder schreiben Sie an <a href="mailto:hello@orkestra.energy">hello@orkestra.energy</a>.',
            },
          ],
        },
      },
    },
  },
});

if (autoAcceptsAnalytics && !CookieConsent.validConsent()) {
  CookieConsent.acceptCategory(['analytics']);
  CookieConsent.setCookieData({ value: { auto: true } });
}

// Footer link: <a data-cc="show-preferences">Cookie preferences</a>
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-cc="show-preferences"]')) {
    e.preventDefault();
    CookieConsent.showPreferences();
  }
});
