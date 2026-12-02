# TU/e Postdoc Association — website

Website of the TU/e Postdoc Association (PDA). Hand-written static HTML (no
framework). Events come from `events/events.json`: a small Python script turns
them into the event lists, event pages and calendar files, and the generated
files are committed, so the hosts serve the repository as-is.

## What is in it

- **Hero** with the PDA mission and a "next event" card
- **About**: the three pillars (Connect / Grow / Be heard) and the mission quote from tue.nl
- **Next event** spotlight (navy, `#next-event`) and **Events**: upcoming / past tabs,
  with a link to the all-events page `events/`
- **Best Paper Award** feature band (facts from the 2026 edition on tue.nl)
- **Board**: the eight current board members, with photos
- **Join**: perks, and a button to the membership form on tue.nl
- **Resources**: onboarding, career & funding, wellbeing
- **Footer / contact**: email, LinkedIn group, Instagram, PostdocNL

- **Event pages** `events/<id>/`: one per event, with details, flyer, Register,
  add-to-calendar and Share buttons, and their own link-preview tags

The logo (`img/logo*.png`, plus `favicon.png` and the link-preview image `og-card.png`) is the PDA logo from tue.nl. Calendar files for events live in `cal/`.

Palette and type follow the TU/e house style (red `#C72125`, navy `#0E2470`,
Lato body). Urbanist stands in for Gilroy (TU/e's heading font, which is not
freely licensed). Dark mode follows the visitor's system setting.

## Board photos

Photos live in `img/board/` as 480×480 JPEGs, named after the person
(`firstname-lastname.jpg`). Most come from the TU/e research portal; Femke
Verheggen's is from her LinkedIn profile.

## Events

All events live in **`events/events.json`**; never edit the event rows, the hero
"Next up" card, the `#next-event` spotlight, `events/**/index.html` or `cal/*.ics`
by hand. To add or change an event, either:

1. **Edit `events/events.json`** and push to `main`. The *Events* GitHub Action
   (`.github/workflows/events.yml`) runs the build and commits the generated
   files. You can also build locally first:

   ```sh
   python3 tools/site/build.py          # rebuild (safe to run any time)
   python3 tools/site/build.py --check  # only validate events.json
   python3 -m http.server               # preview at http://localhost:8000/
   ```

2. **Use the board forms** (see *Automation for the board*): the flows email a command to the
   `[event-inbox]` issue and the `inbox` job applies it with `tools/site/ingest_issue.py`.
   To try a command locally: `python3 tools/site/ingest_issue.py --events /tmp/events.json body.txt`
   (body = the `PDA-EVENT-BEGIN … PDA-EVENT-END` block, or a fenced json block).
   A new event never overwrites an existing one with the same page address; changes go through
   the change form (only location, registration link, price, summary, details, date and times).

The Action also runs daily, so events move from Upcoming to Past on their own.

### Event fields

| field | |
|---|---|
| `id` | slug, unique; also the page folder (`events/<id>/`) and calendar UID (`<id>@pda-board.github.io`). Don't change it once published. |
| `title`, `summary` | `summary` is 1–2 sentences, used in the lists, link previews, emails and calendars |
| `type` | `social`, `career`, `workshop`, `talk`, `award` or `other`: colours the first chip |
| `tags` | chips; the first one gets the type colour (e.g. `["Pitch competition", "Free"]`). Empty: the type name |
| `start`, `end` | Amsterdam local time `2026-11-10T17:30`, or `null` if the date is not known yet |
| `date_label` | used when `start` is `null`: `"TBA Dec 2026"`, `"Dec 2021"`, `"15 Jun 2026"` |
| `time_label` | optional text instead of the computed time, e.g. `"From 17:30"` |
| `location`, `location_url` | |
| `description` | longer text in the form format (see *Text format in emails and descriptions*): paragraphs, `[text](url)` links, `**bold**`, `## ` headings, `- ` lists, `![](url)` pictures |
| `programme` | `[{"time": "17:30", "item": "Borrel"}]` |
| `registration_url`, `registration_required`, `price` | Register buttons and "Free, but registration is mandatory." |
| `image`, `flyer_pdf` | site-relative paths, e.g. `img/flyers/glow-walk-2026.jpg` (the image is also the link-preview picture) |
| `logo` | optional https link or site-relative path: a small logo on the event page, next to the event in the newsletter, and at the top of the invite (the event form's *Logo* question) |
| `external_url` | "Details on tue.nl" style link |
| `featured` | `true`: this event drives the hero card and the spotlight while it is upcoming. Otherwise the next dated upcoming event does |
| `past_cta` | `{"label": "About the award", "href": "#award"}`: button shown once the event is past (default: its event page) |
| `published` | `false` hides the event and removes its page |
| `sequence` | calendar SEQUENCE; managed by the build (bumped when the calendar content changes), also read by the mail tool |

An event is "upcoming" until the day of its `end` (or `start`, or the last day
of its `date_label`) has passed.

### Sharing

Every upcoming event row, the spotlight and every event page have a **Share**
menu. The shared link is always `https://pda-tue.nl/events/<id>/`, whose preview
(WhatsApp, LinkedIn, Teams) shows the event title, summary and flyer.

- **Email via Outlook** opens a new Outlook on the web message with a ready-made
  text (title, date, place, summary, register link, event link); **Other email
  app** does the same through `mailto:`.
- **WhatsApp** and **LinkedIn** use their share links.
- **More apps** (phones and browsers that support it) opens the system share
  sheet, which is the way to Instagram; **Copy link** copies the event link and
  **Download image** saves the flyer for a story or post.
- **Add to Outlook calendar**, a Google Calendar link and the `.ics` file.

Without JavaScript the menu still opens and all options except Copy link and
More apps work. The script is `js/share.js`; all styling is in `css/site.css`.

Flyer QR codes point to `.../website/#next-event`, which always shows the
featured (or next) event.

## Flyers

Each flyer is an HTML page in `flyers/` (e.g. `flyers/glow-walk-2026.html`),
rendered with headless Chrome:

```sh
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
# 300 dpi A4 image (2481 x 3509); turn it into the print PDF with any image-to-PDF tool
"$CHROME" --headless=new --hide-scrollbars --allow-file-access-from-files \
  --force-device-scale-factor=3.125 --virtual-time-budget=8000 --window-size=794,1123 \
  --screenshot=flyer.png flyers/glow-walk-2026.html
```

Print the PDF built from that image rather than Chrome's own "print to PDF":
the neon glows do not survive as vectors. Web copies live in `img/flyers/`.

### How pda-tue.nl stays up to date

Every push to `main` triggers a GitHub webhook to `https://pda-tue.nl/deploy-hook.php`.
That page checks GitHub's signature and asks Plesk (from the server itself) to pull the repo,
and Plesk deploys `main` to `/httpdocs` automatically. The secret and the Plesk link live in
`deploy-hook-config.php` in the site's home folder (outside `httpdocs`, not in this repo).
If the hook ever breaks, the site keeps working: use **Pull now** in Plesk → Git.

## Automation for the board (Microsoft 365)

Board members never need GitHub. Everything runs from Microsoft Forms, Teams and Outlook,
with Power Automate flows owned by the website maintainer:

| Form (Board group in Forms) | Flow | What happens |
|---|---|---|
| **Join the TU/e Postdoc Association** (website "Join" button) | PDA - New member from Join form | Adds the person to `PDA contacts.xlsx` (Contacts) and sends the welcome email |
| **New PDA event** | PDA - New event | Confirms to the submitter and publishes the event on the site by itself (see below). "Put this event on the website? No, this is a test" keeps it entirely off GitHub and the site (the flow skips the inbox email); only the test emails go out. Optional announcement email, see *Who gets the email* |
| **PDA newsletter** | PDA - Newsletter | Builds the newsletter from the intro text, optional news and the upcoming events of the website (RSS `events/upcoming.xml`, so cancelled, removed and test events never appear); preview → Approve → sent, see *Who gets the email* |
| **Change or cancel a PDA event** | PDA - Change or cancel event | Change details, cancel (page stays, marked Cancelled, calendars updated), remove from the site, or undo a cancellation/removal. Event = its page link or exact title. Confirms to the submitter; never emails members |

The board forms are restricted to the Board group and are also tabs in the Board team's General channel.

**Automatic publishing.** The event and change flows email a plain-text command (base64 JSON between
`PDA-EVENT-BEGIN`/`PDA-EVENT-END`) from `postdoc_association@tue.nl` to the reply-by-email address of the
`[event-inbox]` issue. GitHub turns it into a comment by pda-board, and the `inbox` job in `events.yml`
applies it (`tools/site/ingest_issue.py`), rebuilds, pushes, and pda-tue.nl deploys. Nothing to click.
If a change does not show up, look at the latest comment on the `[event-inbox]` issue for the error.

**Who gets the email.** Both emailing forms ask:
*All PDA members* (after the submitter approves a preview), *The board only (test)*, or
*Selected board members only (test)* with their addresses in the next question. Board addresses come from
the Board team's member list; typed addresses match even when written as an alias (dots are ignored), and
anything that is not a board member is dropped (one per line, commas, semicolons and pasted
`Name <address>` lists all work). "All PDA members" needs the exact option text, and on the event form it
also needs the event to be on the website; anything else falls back to the selected-members list. Test sends
get `[TEST]` in the subject and the approval title says who will receive it. Approvals cannot be reassigned
and expire after 3 days (nothing is sent). The shared mailbox is always in To, so it also keeps a copy.

**Text format in emails and descriptions.** The long text questions (newsletter introduction and news,
event *More details*) understand a small format, explained under each question:
blank line = new paragraph; `[link text](https://...)` = a link (bare https:// addresses become links too);
`**bold**`; a line `## Title` starts a section (two or more sections in the news get a table of contents);
lines starting with `- ` make a list; `![](https://....png)` is a picture: alone in a paragraph it is full
width, several on one line make a row of small logos, and at the start of a paragraph with text after it it
sits small on the left of the text (a company logo next to its item). The event form's *Logo* question adds
the event's logo to the invite, the event page and, through `events/upcoming.xml`, to the event in the
newsletter. The newsletter's *Picture* question still puts one wide picture below the introduction.
Email programs only show images that are online, so put files on the website first: upload them to
`img/email/` in pda-board/website on GitHub (drag and drop, Commit) and use
`https://pda-tue.nl/img/email/<file>` a minute later.

The emails are built by the Office Script **PDA email text** (Excel > Automate, in `PDA contacts.xlsx`;
saved in the maintainer's OneDrive under Documents/Office Scripts). The flows call it with the Excel action
*Run script* (steps *Format intro*, *Format news* and *Format description*), so newsletter and invite text
never leaves Microsoft 365. A copy lives in `tools/office-scripts/PDA email text.ts`; if you change one, change
the other (the website's `markdown()` in `tools/site/build.py` reads the same format). A new maintainer opens
the script once and uses *Make a copy* (or shares it), then re-selects it in the three *Run script* steps.
To change the design of all emails, edit `tools/mail/templates/` and update the Templates sheet
(`python3 tools/mail/flow_templates.py --print`, paste the Html cell online).

**When something goes wrong.** Publishing errors are posted as a comment on the `[event-inbox]` issue.
GitHub notifies pda-board (the shared mailbox), and the flow **PDA - Website errors to maintainer** forwards
every GitHub email about `pda-board/website` (error comments, failed runs) to the maintainer,
Giacomo D'Amicantonio (g.d.amicantonio@tue.nl). A new maintainer changes the To address in that flow. Never close or lock that issue. A new event never
overwrites an existing one with the same page address (except a hidden test/removed one); changes go through
the change form. If a flow run fails half-way through a mass email, do not resubmit it: check the run history.

**Handing over to a new maintainer.** Everything runs as the maintainer's TU/e account. Before leaving:
1. Add the successor as co-owner of the five flows (New event, Newsletter, Change or cancel, New member,
   Website errors to maintainer) and change the To address of the last one.
2. Give them Send As / Full Access on `postdoc_association@tue.nl`.
3. Re-create every connection (Forms, Excel, Approvals, Teams, Outlook, RSS) under their account, give them
   the Office Script *PDA email text* (see *Text format*) and re-test.
4. Hand over the pda-board GitHub password and 2FA recovery codes; its password reset goes to the shared mailbox.
5. The inbox reply address is stored in the New event and Change flows (Send an HTTP request body); if the
   `[event-inbox]` issue is ever re-created, update both.
6. Hand over the Plesk login and the webhook secret (`~/deploy-hook-config.php` on the server and the GitHub
   webhook settings).

All emails go out from `postdoc_association@tue.nl`. The workbook `PDA contacts.xlsx` lives in the
Board team's Files (General). Its `Templates` sheet holds the email HTML the flows use; regenerate it with
`python3 tools/mail/flow_templates.py <workbook>` after changing `tools/mail/templates/`.
To unsubscribe someone, set their Status to `Unsubscribed` (do not delete the row).

## Where the site is published

- **https://pda-tue.nl/** is the main address. It is deployed from this repository
  (`https://github.com/pda-board/website`, branch `main`, root) through the
  university subdomain service. Pushing to `main` updates it.
- **https://pda-board.github.io/website/** (GitHub Pages, same branch) stays on:
  the 2026 GLOW Walk flyer's QR code points there.

## Editing

The page content is plain HTML in `index.html`: edit it freely outside the
`<!-- BUILD:… START -->` / `<!-- BUILD:… END -->` markers (what is between them
is rewritten by `tools/site/build.py`). Styling for all pages is in
`css/site.css`, with colours defined once as CSS variables in `:root`. All
in-site links are relative, because the site is served both from the domain
root (pda-tue.nl) and from a subpath (pda-board.github.io/website/).
