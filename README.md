# forms.w4trc.org

Cloudflare Pages project for W4TRC form submissions. Static HTML in `public/`, server-side logic in `functions/`.

---

## Deployment

### Prerequisites
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/) installed and authenticated
- Account ID: `4b724b576c4285b15dfd8aa32fc83af7`

### First-time D1 Setup
Only needs to be done once. The database already exists; if starting fresh:

```bash
# Create the D1 database
wrangler d1 create w4trc-forms

# Apply the schema
wrangler d1 execute w4trc-forms --file=schema.sql --remote
```

Put the new database id in `wrangler.toml`. The D1 and R2 bindings both come from that file.

### Deploy
Push to `main` — Cloudflare Pages deploys automatically via Git integration.

### Local Development
```bash
npm install
npm run build               # makes public/sentry.min.js, which is not committed
wrangler d1 execute w4trc-forms --local --file=schema.sql
wrangler pages dev public
```

To test from a phone on the same WiFi:
```bash
wrangler pages dev public --ip 0.0.0.0
```
Then open `http://<your-local-ip>:8788` on the phone. Find your IP with `ipconfig`.

---

## Admin pages

`/survey/admin` and `/christmas-party/admin` use Cloudflare Access with the club's Google logins. The Access application must cover the paths `survey/admin` and `christmas-party/admin` on `forms.w4trc.org`; its policy decides who gets in. Their data lives under the same paths (`functions/survey/admin/`, `functions/christmas-party/admin/`), where `_middleware.js` also checks the signed Access token against `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` in `wrangler.toml`.

For local development, put `DEV_ADMIN_EMAIL=you@example.com` in `.dev.vars` (gitignored). It only works on localhost.

Run the tests with `npm test`.

---

## Past events

W1AW, Field Day, the picnic and the Christmas party close by themselves. When the last day in `functions/_events.js` ends, the page says the event is over, sign-ups are refused and the public list comes down. The sign-ups stay in the database. To reuse a form next year, change its date there and the details on its page, and clear last year's rows from its table.

---

## Forms

### Silent Key Submission — `/silent-key`
**File:** `public/silent-key.html`
**Handler:** `functions/api/submit.js`

A standard HTML form for submitting a silent key (deceased amateur radio operator) to be listed on the W4TRC website. On submission, the handler emails it to n4jhc@w4trc.org, then redirects to `/thank-you.html`. Submissions are not stored, so if the email fails the sender sees an error.

**Fields:**
- Submitter name + email
- Silent key name, callsign, year born, year passed
- Optional: short description, obituary link

**Secret required:** `RESEND_API_KEY` — set in Cloudflare Pages dashboard under Settings → Environment Variables.

---

### W1AW Operator Signup — `/w1aw`
**File:** `public/w1aw.html`
**Handler:** `functions/api/w1aw/signups.js`
**Database:** D1 — `w1aw_signups` table

An interactive signup sheet for W4TRC's W1AW/4 portable operation at Warriors Path State Park on June 13, 2026, as part of the ARRL America250 Worked All States event.

The page fetches and renders signups live via JavaScript (no page reloads). Clicking a time slot expands an inline form.

**Time slots:** 12:00 PM – 6:00 PM in 1-hour increments (6 slots)
**Limit:** 3 operators per slot, enforced both client- and server-side

**API endpoints:**
- `GET /api/w1aw/signups` — returns all signups as JSON
- `POST /api/w1aw/signups` — creates a signup; returns 409 if slot is full

**D1 schema (`schema.sql`):**
```sql
CREATE TABLE IF NOT EXISTS w1aw_signups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  time_slot TEXT NOT NULL,
  name TEXT NOT NULL,
  callsign TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

**`time_slot` values:** `12pm`, `1pm`, `2pm`, `3pm`, `4pm`, `5pm`

---

### Field Day Signup — `/field-day`
**File:** `public/field-day.html`
**Handler:** `functions/api/field-day/signups.js`
**Database:** D1 — `field_day_signups` table

Who's coming to Field Day and what they're bringing. The list is public. No email is sent. Name, callsign and number of people (1 to 20) are required; the potluck item is optional.

**API endpoints:**
- `GET /api/field-day/signups` — returns all signups as JSON
- `POST /api/field-day/signups` — creates a signup

---

### Christmas Party RSVP — `/christmas-party` (admin: `/christmas-party/admin`)
**Files:** `public/christmas-party.html`, `public/christmas-party/admin.html`
**Handlers:** `functions/api/christmas-party/signups.js`, `functions/christmas-party/admin/signups.js`
**Database:** D1 — `christmas_party_signups` table

Who's coming and what they're bringing. The list is public. No email is sent. Name or callsign and number of people (1 to 20) are required. Officers can remove an RSVP on the admin page (see [Admin pages](#admin-pages)).

**API endpoints:**
- `GET /api/christmas-party/signups` — returns the public list
- `POST /api/christmas-party/signups` — adds an RSVP
- `GET /christmas-party/admin/signups` — admin; list RSVPs with id and time
- `DELETE /christmas-party/admin/signups?id=N` — admin; remove an RSVP

---

### 2m Net Suggestions — `/2m-net-suggestions` (admin: `/survey/admin/net-suggestions`)
**Files:** `public/2m-net-suggestions.html`, `public/survey/admin/net-suggestions.html`
**Handlers:** `functions/api/2m-net/suggestions.js`, `functions/survey/admin/net-suggestions/list.js`
**Database:** D1 — `net_suggestions` table

Suggested days and times for a 2m net, and whether the sender would be net control. A name or callsign and the suggested time are required. Each one is saved, then emailed to contact@w4trc.org. Only officers can read the list (see [Admin pages](#admin-pages)). It sits under `/survey/admin` because the Access application already covers that path. The old address, `/2m-net-suggestions-view`, redirects there.

---

### Comments & Suggestions — `/comments`
**File:** `public/comments.html`
**Handler:** `functions/api/comments.js`

Emails a message to contact@w4trc.org. Name and email are optional. Messages are not stored, so if the email fails the sender sees an error.

---

### Annual Picnic Signup — `/picnic`
**File:** `public/picnic.html`
**Handler:** `functions/api/picnic/signups.js`
**Database:** D1 — `picnic_signups` table

An interactive potluck signup sheet for W4TRC's Annual Picnic.

The page fetches and renders signups live via JavaScript (no page reloads). No email or notification is sent — it's just a public view of who's coming and what they're bringing.

**Fields:**
- Name (required)
- Callsign (optional)
- Number of people attending (required)
- What they're bringing (optional)

**API endpoints:**
- `GET /api/picnic/signups` — returns all signups as JSON
- `POST /api/picnic/signups` — creates a signup

**D1 schema (`schema.sql`):**
```sql
CREATE TABLE IF NOT EXISTS picnic_signups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  callsign TEXT NOT NULL DEFAULT '',
  num_people INTEGER NOT NULL DEFAULT 1,
  bringing_item TEXT NOT NULL DEFAULT '',
  created_at TEXT
);
```

---

### Membership Survey — `/survey` (admin: `/survey/admin`)
**Files:** `public/survey.html`, `public/survey/admin.html`, `public/survey-questions.js`
**Handler:** `functions/api/survey/responses.js`
**Database:** D1 — `survey_responses` table

An optional-anonymous membership survey: age range, license class, interest levels (Meshtastic/MeshCore, digital modes, contesting, fox hunting, POTA, etc.), net participation, volunteering, meetings, and free-form suggestions. Contact info is optional.

**Questions live in `public/survey-questions.js`** — shared by the form, the admin view, and server-side validation. Answers are stored as JSON, so adding or rewording questions needs no migration. Don't rename an existing question `id` once responses are coming in. To stop asking a question, mark it `retired: true` instead of deleting it, so officers can still read its answers.

**Admin view** (`/survey/admin`) shows summary charts, an interest ranking, a contacts/volunteers list, all free-text suggestions, individual responses (with delete for spam), and CSV export. Officers sign in with their club Google login (see [Admin pages](#admin-pages)).

**API endpoints:**
- `POST /api/survey/responses` — public; submit a response
- `GET /survey/admin/responses` — admin; list responses
- `DELETE /survey/admin/responses?id=N` — admin; delete a response

---

### Post Fox Hunt Form — `/fox-hunt`
**File:** `public/fox-hunt.html`
**Handler:** `functions/api/fox-hunt/reports.js`
**Database:** D1 — `fox_hunt_reports` table

Filled out by whoever ran the fox hunt, after it is over. Replaces the old Google Form. Each report is saved to D1, then emailed to n4jhc@w4trc.org. If the email fails, the report is still saved.

**Fields:**
- Name, callsign, number of teams, first place winner, participating callsigns (required)
- Date of the hunt, where it was hidden, comments (optional)

**API endpoint:**
- `POST /api/fox-hunt/reports` — public; submit a report

There is no public list of reports. To read them:
```bash
npx wrangler d1 execute w4trc-forms --remote --command "SELECT * FROM fox_hunt_reports ORDER BY id DESC"
```

**Existing databases:** run `migrations/2026-12-fox-hunt-reports.sql` once.

---

### Member Spotlight — `/member-spotlight`
**File:** `public/member-spotlight.html`
**Handler:** `functions/api/member-spotlight.js`
**Database:** D1 — `member_spotlights` table
**Photos:** R2 — `w4trc-forms-uploads` bucket (binding `uploads`), private

The questionnaire for the member featured each issue/meeting. Each submission is saved, then emailed to n4jhc@w4trc.org with the photo attached. If the email fails, the submission is still saved. Large photos are shrunk in the browser; the server accepts up to 10 MB.

To read submissions:
```bash
npx wrangler d1 execute w4trc-forms --remote --command "SELECT * FROM member_spotlights ORDER BY id DESC"
```

**Existing databases:** run `migrations/2026-12-member-spotlights.sql` once.

---

## Email

The Silent Key, Fox Hunt, Member Spotlight and Membership Survey forms email n4jhc@w4trc.org, and comments and 2m net suggestions go to contact@w4trc.org. They all send through `functions/_email.js`, which sets the default recipient. It uses Resend and needs the `RESEND_API_KEY` secret. 

---

## Spam protection

- Every form has a hidden "website" box. People never see it, so anything that fills it in is ignored.
- Every answer has a length limit, checked on the server.
- One internet connection can send 20 forms an hour, or 60 surveys an hour. The numbers are in `functions/_limit.js`. Only a keyed hash that changes every hour is stored, and it is deleted afterwards. If the counter fails, forms still go through.

**Existing databases:** run `migrations/2026-12-submission-limits.sql` once.

---

## Project Structure

```
public/
  silent-key.html     # Silent Key form
  w1aw.html           # W1AW operator signup
  field-day.html      # Field Day potluck signup
  picnic.html         # Annual Picnic potluck signup
  fox-hunt.html       # Post Fox Hunt form
  christmas-party.html  # Christmas party RSVP (admin page in christmas-party/)
  2m-net-suggestions.html       # 2m net suggestions form
  comments.html       # Comments & Suggestions
  survey.html         # Membership survey (admin, print and 2m net list pages in survey/)
  survey-questions.js # Survey questions, shared with the server
  member-spotlight.html # Member Spotlight questionnaire
  thank-you.html      # Redirect target after Silent Key submission
  styles.css          # Shared dark theme styles
  images/
    mountaintexture.png
    250am.png         # ARRL America250 WAS logo

functions/
  _access.js, _admin.js # Officer sign-in checks
  _email.js           # Sends form emails through Resend
  _input.js           # Reads and checks what a form sent, and the spam trap
  _limit.js           # Limits how many forms one connection can send
  _privacy.js         # Keeps sign-in tokens and internet addresses out of Sentry
  _middleware.js      # Sentry error tracking
  survey/admin/, christmas-party/admin/ # Officer-only data
  api/
    health.js         # GET /api/health, for uptime checks
    comments.js       # POST handler for comments
    member-spotlight.js # POST handler for Member Spotlight
    2m-net/, christmas-party/, survey/ # One handler file in each
    submit.js         # POST handler for Silent Key
    w1aw/
      signups.js      # GET + POST handler for W1AW signups
    field-day/
      signups.js      # GET + POST handler for Field Day signups
    picnic/
      signups.js      # GET + POST handler for Picnic signups
    fox-hunt/
      reports.js      # POST handler for fox hunt reports

migrations/           # Changes for databases made before schema.sql had them; run by hand
schema.sql            # Full D1 schema for a new database
wrangler.toml         # Cloudflare config (D1, R2, Access settings)
```
