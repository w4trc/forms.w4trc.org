// Membership Survey question definitions.
// Shared by the survey form, the admin view, and the server-side validator
// (functions/api/survey/responses.js). Answers are stored as JSON, so adding,
// removing, or rewording questions here needs no database migration.
// Avoid renaming an existing `id` once responses are coming in — old answers
// are keyed by it.
//
// Question types:
//   radio    – pick one. `other: true` adds a free-text "Other" box.
//   checkbox – pick any. `other: true` adds a free-text "Other" box.
//   scale    – a grid of `items`, each rated on `scale` (stored as the index).
//   text     – free-form textarea.
//
// `retired: true` takes a question off the form and the printed copy. Officers
// still see the answers it already has.
//
// Browsers can keep this file for 4 hours. When you change it, raise the ?v= number
// in survey.html, survey/print.html and survey/admin.html so the pages match it.

export const INTEREST_SCALE = ['Not interested', 'Somewhat interested', 'Very interested'];

const DAY_TIMES = [
  'Weekday mornings',
  'Weekday afternoons',
  'Weekday evenings',
  'Saturday mornings',
  'Saturday afternoons',
  'Saturday evenings',
  'Sunday afternoons',
  'Sunday evenings',
];

export const SECTIONS = [
  {
    id: 'about',
    title: 'About You',
    questions: [
      {
        id: 'age_range',
        type: 'radio',
        label: 'Age range',
        options: ['Under 18', '18–29', '30–44', '45–59', '60–74', '75+', 'Prefer not to say'],
      },
      {
        id: 'license_class',
        type: 'radio',
        label: 'License class',
        options: ['None', 'Technician', 'General', 'Extra', 'Other'],
        other: true,
      },
      {
        id: 'years_licensed',
        type: 'radio',
        label: 'How long have you been licensed?',
        options: ['Not licensed yet', 'Less than 1 year', '1–5 years', '6–15 years', '16–30 years', 'More than 30 years'],
      },
      {
        id: 'license_goal',
        type: 'radio',
        label: 'Are you working toward a new license or an upgrade?',
        options: ['Yes – Technician', 'Yes – General', 'Yes – Extra', 'Maybe someday', 'No'],
      },
      {
        id: 'membership_status',
        type: 'radio',
        label: 'Your connection to KARC',
        options: ['Current member', 'Former member', 'Not a member yet, but interested', 'Just curious'],
      },
      {
        id: 'area',
        type: 'radio',
        label: 'What general area are you in?',
        options: ['Kingsport', 'Bristol', 'Johnson City', 'Southwest Virginia', 'Other'],
        other: true,
      },
      {
        id: 'how_heard',
        type: 'radio',
        label: 'How did you first hear about the club?',
        options: ['Friend or family', 'On the air', 'Club website', 'Social media', 'Hamfest or public event', 'License exam session', 'Other'],
        other: true,
      },
      {
        id: 'household_license',
        type: 'radio',
        label: 'Is anyone else in your household interested in getting licensed?',
        options: ['Yes', 'Maybe', 'No'],
      },
    ],
  },
  {
    id: 'station',
    title: 'Your Station',
    questions: [
      {
        id: 'equipment',
        type: 'checkbox',
        label: 'What radio equipment do you have?',
        options: [
          'No radio yet',
          'Handheld (HT)',
          'Mobile or base VHF/UHF',
          'HF station',
          'Digital mode setup (computer interface)',
          'SDR receiver',
        ],
        other: true,
      },
      {
        id: 'repeater_reach',
        type: 'radio',
        label: 'Can you reach the club repeater from home or mobile?',
        options: ['Yes, reliably', 'Sometimes', 'No', 'Don’t know'],
      },
      {
        id: 'mesh_device',
        type: 'radio',
        label: 'Do you already own a Meshtastic or MeshCore device?',
        options: ['Yes', 'No, but I’m planning to get one', 'No'],
      },
      {
        id: 'mesh_host',
        type: 'radio',
        label: 'Would you be willing to host a mesh node at your home or business?',
        options: ['Yes', 'Maybe – tell me more', 'No'],
      },
    ],
  },
  {
    id: 'interests',
    title: 'Interests',
    intro: 'How interested are you in each of these? This helps us plan meetings, presentations, and activities.',
    questions: [
      {
        id: 'interests',
        type: 'scale',
        label: 'Interest level',
        scale: INTEREST_SCALE,
        items: [
          { id: 'mesh', label: 'Meshtastic / MeshCore (off-grid mesh networks)' },
          { id: 'digital', label: 'Digital modes (FT8, JS8Call, Winlink, etc.)' },
          { id: 'dmr_dstar', label: 'Digital voice (DMR, D-STAR, System Fusion)' },
          { id: 'contesting', label: 'Contesting' },
          { id: 'fox_hunting', label: 'Fox hunting / direction finding' },
          { id: 'pota_sota', label: 'Parks / Summits on the Air (POTA / SOTA)' },
          { id: 'hf_dx', label: 'HF operating / DXing' },
          { id: 'cw', label: 'CW / Morse code' },
          { id: 'emcomm', label: 'Emergency communications (ARES / RACES / SKYWARN)' },
          { id: 'public_service', label: 'Public service events (races, parades, etc.)' },
          { id: 'satellites', label: 'Satellites / ISS contacts' },
          { id: 'antennas', label: 'Antenna building' },
          { id: 'homebrew', label: 'Kit building / homebrew / electronics' },
          { id: 'sdr', label: 'Software-defined radio (SDR)' },
          { id: 'computers', label: 'Raspberry Pi / Arduino / computers in radio' },
          { id: 'aprs', label: 'APRS' },
          { id: 'field_day', label: 'Field Day / portable operating' },
          { id: 'special_events', label: 'Special event stations' },
          { id: 'license_classes', label: 'License classes / upgrade study' },
          { id: 'youth_stem', label: 'Youth / STEM outreach' },
          { id: 'social', label: 'Social events (picnics, dinners, coffee meetups)' },
        ],
      },
      {
        id: 'interests_other',
        type: 'text',
        label: 'Anything else you’re into that we didn’t list?',
        rows: 2,
      },
    ],
  },
  {
    id: 'presentations',
    title: 'Meeting Presentations',
    intro: 'Which topics would you like to see presented at a club meeting? This helps us line up speakers and programs.',
    questions: [
      {
        id: 'presentation_topics',
        type: 'checkbox',
        label: 'Presentations you’d like to see',
        options: [
          'Getting started: your first radio and antenna',
          'Programming radios (CHIRP, codeplugs)',
          'Antenna theory and building',
          'Feed lines, SWR, and antenna analyzers',
          'HF propagation and solar conditions',
          'Digital modes (FT8, JS8Call, Winlink)',
          'Meshtastic / MeshCore mesh networks',
          'Digital voice (DMR, D-STAR, System Fusion)',
          'Satellites and ISS contacts',
          'POTA / SOTA and portable operating',
          'Contesting tips',
          'CW / Morse code',
          'Emergency communications (ARES / RACES)',
          'SKYWARN weather spotting',
          'Batteries, solar, and backup power',
          'Grounding, bonding, and lightning protection',
          'Software-defined radio (SDR)',
          'Raspberry Pi / Arduino projects',
          'Station setup and logging software',
          'QSL cards, LoTW, and awards',
          'Kit building / soldering demo',
          'FCC rules and RF safety',
          'Member station tours / show-and-tell',
        ],
        other: true,
      },
      {
        id: 'presentation_suggestions',
        type: 'text',
        label: 'Any other presentation ideas?',
        rows: 3,
        placeholder: 'A topic we didn’t list, a speaker you’d like to hear, or a presentation you could give…',
      },
    ],
  },
  {
    id: 'nets',
    title: 'Nets & Getting Involved',
    questions: [
      {
        id: 'net_participation',
        type: 'radio',
        label: 'How often do you check in to club nets?',
        options: ['Regularly', 'Occasionally', 'Rarely', 'Never', 'I didn’t know about them'],
      },
      {
        id: 'net_barriers',
        type: 'checkbox',
        label: 'What would help you check in more?',
        options: [
          'A different day or time',
          'Better signal / coverage where I am',
          'More interesting topics or a theme',
          'A reminder before the net',
          'Help setting up my radio',
          'More confidence on the air',
        ],
        other: true,
      },
      {
        id: 'net_times',
        type: 'checkbox',
        label: 'What days and times work best for club nets?',
        options: DAY_TIMES,
      },
      {
        id: 'volunteer',
        type: 'checkbox',
        label: 'Would you be interested in helping with any of these?',
        options: [
          'Serving as net control',
          'Starting or running a new net',
          'Giving a presentation at a meeting',
          'Field Day setup / operating',
          'Special event stations',
          'Public service events',
          'License classes / mentoring (Elmering)',
          'Repeater or technical projects',
          'Website / social media',
        ],
        other: true,
      },
      {
        id: 'mentoring_wanted',
        type: 'checkbox',
        label: 'Would you like help from a more experienced ham with any of these?',
        options: [
          'Getting on the air for the first time',
          'Programming a radio',
          'Antennas',
          'Getting started on HF',
          'Digital modes',
          'Studying for a license or upgrade',
        ],
        other: true,
      },
    ],
  },
  {
    id: 'meetings',
    title: 'Meetings & Communication',
    questions: [
      {
        id: 'meeting_attendance',
        type: 'radio',
        label: 'How often do you attend club meetings?',
        options: ['Every meeting', 'Most meetings', 'Sometimes', 'Rarely', 'Never'],
      },
      {
        id: 'meeting_barriers',
        type: 'checkbox',
        label: 'What would help you attend more often?',
        options: [
          'A different day or time',
          'A virtual / hybrid option',
          'More interesting programs',
          'More hands-on activities',
          'More social time',
          'A different location',
        ],
        other: true,
      },
      {
        id: 'meeting_times',
        type: 'checkbox',
        label: 'What days and times work best for club meetings?',
        options: DAY_TIMES,
      },
      {
        id: 'event_times',
        type: 'checkbox',
        label: 'What days and times work best for club events and activities?',
        options: DAY_TIMES,
      },
      {
        id: 'best_times',
        type: 'checkbox',
        label: 'What days and times work best for meetings, nets, or activities? (older surveys)',
        options: DAY_TIMES,
        retired: true,
      },
      {
        id: 'communication',
        type: 'checkbox',
        label: 'How do you prefer to hear about club news and events?',
        options: ['Email', 'Club website', 'Facebook', 'Discord', 'Text message', 'On-air announcements', 'At meetings'],
        other: true,
      },
    ],
  },
  {
    id: 'website',
    title: 'Club Website',
    intro: 'Tell us how you use w4trc.org and what would make it more useful to you.',
    questions: [
      {
        id: 'website_visits',
        type: 'radio',
        label: 'How often do you visit the club website?',
        options: ['Weekly or more', 'A few times a month', 'A few times a year', 'Rarely', 'Never', 'I didn’t know the club had one'],
      },
      {
        id: 'website_uses',
        type: 'checkbox',
        label: 'What do you usually go there for?',
        options: [
          'Meeting dates and times',
          'Event info (Field Day, picnic, etc.)',
          'Net schedule',
          'Repeater info',
          'Paying dues or joining',
          'License exam / class info',
          'News and announcements',
          'Photos',
          'Officer or contact info',
        ],
        other: true,
      },
      {
        id: 'website_ease',
        type: 'radio',
        label: 'How easy is it to find what you’re looking for?',
        options: ['Very easy', 'Mostly easy', 'Sometimes hard', 'Usually hard', 'Haven’t used it enough to say'],
      },
      {
        id: 'website_features',
        type: 'scale',
        label: 'Website features',
        intro: 'How interested would you be in using each of these on the website?',
        scale: INTEREST_SCALE,
        items: [
          { id: 'calendar', label: 'Event calendar you can add to your phone or computer' },
          { id: 'online_dues', label: 'Pay dues or donate online' },
          { id: 'rsvp', label: 'Online sign-ups / RSVPs for events' },
          { id: 'newsletter', label: 'Email newsletter or event reminders' },
          { id: 'recordings', label: 'Meeting presentation recordings and slides' },
          { id: 'net_info', label: 'Net schedule, scripts, and check-in logs' },
          { id: 'repeater_status', label: 'Live repeater status / coverage maps' },
          { id: 'member_directory', label: 'Members-only directory' },
          { id: 'member_login', label: 'Member login (dues status, renewals, profile)' },
          { id: 'swap', label: 'Swap / for-sale listings' },
          { id: 'elmer', label: 'Find-a-mentor (Elmer) requests' },
          { id: 'new_ham', label: 'New ham guide / getting started resources' },
          { id: 'photos', label: 'Photo gallery of club events' },
          { id: 'mesh_map', label: 'Mesh network (Meshtastic / MeshCore) node map' },
        ],
      },
      {
        id: 'website_improve',
        type: 'text',
        label: 'What could the website do better?',
        rows: 3,
        placeholder: 'Anything confusing, missing, out of date, or hard to use on your phone…',
      },
      {
        id: 'website_feature_ideas',
        type: 'text',
        label: 'Any other features you’d like to see?',
        rows: 3,
        placeholder: 'Tools, pages, or information you’d actually use…',
      },
    ],
  },
  {
    id: 'overall',
    title: 'Overall',
    questions: [
      {
        id: 'satisfaction',
        type: 'radio',
        label: 'Overall, how satisfied are you with the club?',
        options: ['1 – Not satisfied', '2', '3 – Neutral', '4', '5 – Very satisfied'],
      },
      {
        id: 'value_most',
        type: 'checkbox',
        label: 'What do you value most about the club?',
        options: [
          'Meetings and presentations',
          'Nets',
          'Friendships and social time',
          'Learning and mentoring',
          'Events (Field Day, special events, etc.)',
          'Emergency / public service',
          'Repeaters and club infrastructure',
        ],
        other: true,
      },
    ],
  },
  {
    id: 'ideas',
    title: 'Your Ideas',
    questions: [
      {
        id: 'activity_suggestions',
        type: 'text',
        label: 'Activity suggestions',
        placeholder: 'Outings, build nights, operating events, contests, social events…',
      },
      {
        id: 'questions_comments',
        type: 'text',
        label: 'Questions / comments',
        placeholder: 'Anything you’d like the club officers to know or answer…',
      },
      {
        id: 'other_comments',
        type: 'text',
        label: 'Anything else?',
        placeholder: 'Any other thoughts about the club — what we’re doing well, or what we could do better.',
      },
    ],
  },
];

export const CONTACT_FIELDS = [
  { id: 'name', label: 'Name', placeholder: 'Jane Smith', max: 100 },
  { id: 'callsign', label: 'Call Sign', placeholder: 'W4XYZ', max: 20 },
  { id: 'email', label: 'Email', placeholder: 'you@example.com', max: 200, type: 'email' },
  { id: 'phone', label: 'Phone', placeholder: '(423) 555-0123', max: 30, type: 'tel' },
];

export const MAX_TEXT = 4000;
export const MAX_OTHER = 300;

// The sections as asked now, without retired questions.
export const FORM_SECTIONS = SECTIONS.map(s => ({ ...s, questions: s.questions.filter(q => !q.retired) }));

// Every question, retired ones included, so older answers stay readable.
export function allQuestions() {
  return SECTIONS.flatMap(s => s.questions);
}

// Validates and cleans a submitted answers object. Unknown keys and values that
// aren't valid options are dropped. Returns the cleaned object.
export function sanitizeAnswers(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

  for (const q of allQuestions()) {
    const v = raw[q.id];
    if (q.type === 'radio') {
      if (q.options.includes(v)) out[q.id] = v;
    } else if (q.type === 'checkbox') {
      if (Array.isArray(v)) {
        const picked = q.options.filter(o => v.includes(o));
        if (picked.length) out[q.id] = picked;
      }
    } else if (q.type === 'scale') {
      if (v && typeof v === 'object') {
        const grid = {};
        for (const item of q.items) {
          const n = v[item.id];
          if (Number.isInteger(n) && n >= 0 && n < q.scale.length) grid[item.id] = n;
        }
        if (Object.keys(grid).length) out[q.id] = grid;
      }
    } else if (q.type === 'text') {
      const t = str(v, MAX_TEXT);
      if (t) out[q.id] = t;
    }

    if (q.other) {
      const t = str(raw[q.id + '_other'], MAX_OTHER);
      if (t) out[q.id + '_other'] = t;
    }
  }
  return out;
}
