/**
 * PDA email text: turns what a board member typed in a form into email HTML.
 *
 * Lives in the workbook "PDA contacts.xlsx" (Automate > PDA email text) and is run by the
 * flows "PDA - New event" and "PDA - Newsletter" with the Excel action "Run script".
 * This file is a copy for the repo: if you change the script in Excel, paste it here too.
 *
 * The text format (the forms explain it, and the website reads the same format):
 *   blank line            new paragraph (a single Enter is a line break)
 *   [text](https://...)   a link on "text"; a bare https:// address also becomes a link
 *   **bold**              bold
 *   ## Heading            a section heading (2 or more in the news make a table of contents)
 *   - item                bullet list (every line of the paragraph starts with "- ")
 *   ![](https://...png)   a picture. Alone in a paragraph: full width. Several on one line:
 *                         small, side by side. At the start of a paragraph with text after it:
 *                         small, on the left of the text (a company logo next to its item).
 *
 * kind: "intro" (newsletter intro), "news" (newsletter news, returns a whole card row or ""),
 *       "description" (event invite). logo: optional https link, shown above a description.
 */
function main(workbook: ExcelScript.Workbook, text: string, kind: string, logo?: string): string {
  return format(text, kind, logo);
}

const FONT = "font-family:Arial, Lato, Helvetica, sans-serif;";
const P_STYLE = "margin:0 0 16px 0; " + FONT + " font-size:16px; line-height:24px; color:#1A1A1F;";
const H2_STYLE = "margin:8px 0 10px 0; " + FONT + " font-size:18px; line-height:24px; font-weight:bold; color:#0E2470;";
const LINK = ' class="t-link" style="color:#C72125;"';
const IMG_RE = /!\[([^\]\n]*)\]\(([^()\s]+)\)/g;
const LINK_SRC = "\\[([^\\]\\n]+)\\]\\(([^()\\s]+)\\)";
const BARE_SRC = "(^|[^\\w(\"'=/])(https?://[^\\s<>()\\[\\]]+[^\\s<>()\\[\\].,;:!?'\"])";

/** All matches of a pattern, without matchAll (not available in every Office Scripts runtime). */
function findAll(source: string, text: string): RegExpExecArray[] {
  const re = new RegExp(source, "g");
  const out: RegExpExecArray[] = [];
  let m = re.exec(text);
  while (m) {
    out.push(m);
    m = re.exec(text);
  }
  return out;
}

function format(text: string, kind: string, logo?: string): string {
  // \u200b: zero-width spaces copied from the form's help text.
  const blocks = (text || "").replace(/[\r\u200b]/g, "").trim().split(/\n\s*\n/);
  const heads: string[] = [];
  const out: string[] = [];
  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.replace(/\s+$/, "")).filter((l) => l.trim() !== "");
    while (lines.length && /^##\s/.test(lines[0])) {
      const title = lines.shift().replace(/^##\s+/, "");
      const id = "s" + (heads.length + 1);
      heads.push('<a href="#' + id + '"' + LINK + ">" + inline(title) + "</a>");
      out.push('<h2 id="' + id + '" class="t-navy" style="' + H2_STYLE + '"><a name="' + id + '"></a>' + inline(title) + "</h2>");
    }
    if (!lines.length) continue;
    if (lines.every((l) => /^\s*- /.test(l))) {
      out.push('<ul style="margin:0 0 16px 0; padding-left:22px;">' +
        lines.map((l) => '<li class="t-ink" style="' + P_STYLE.replace("0 0 16px 0", "0 0 6px 0") + '">' +
          inline(l.replace(/^\s*- /, "")) + "</li>").join("") + "</ul>");
      continue;
    }
    const body = lines.join("\n");
    const imgs = findAll(IMG_RE.source, body).map((m) => ({ alt: m[1], url: m[2] })).filter((i) => safe(i.url));
    const rest = body.replace(IMG_RE, "").trim();
    if (imgs.length && !rest) {
      if (imgs.length === 1) {
        out.push('<p style="margin:0 0 16px 0;">' + img(imgs[0].url, imgs[0].alt, 536) + "</p>");
      } else {
        out.push('<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px 0;"><tr>' +
          imgs.map((i) => '<td valign="middle" style="padding:0 16px 0 0;">' + img(i.url, i.alt, 120) + "</td>").join("") +
          "</tr></table>");
      }
    } else if (imgs.length && /^!\[/.test(body)) {
      out.push('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px 0;"><tr>' +
        '<td width="100" valign="top" style="padding:2px 16px 0 0;">' + img(imgs[0].url, imgs[0].alt, 100) + "</td>" +
        '<td valign="top"><p class="t-ink" style="' + P_STYLE.replace("0 0 16px 0", "0") + '">' + para(rest) + "</p></td></tr></table>");
    } else {
      out.push('<p class="t-ink" style="' + P_STYLE + '">' + para(body.replace(IMG_RE, "").trim()) + "</p>");
    }
  }
  let html = out.join("\n");
  if (kind === "description" && logo && safe(logo.trim())) {
    html = '<p style="margin:0 0 16px 0;">' + img(logo.trim(), "", 120) + "</p>\n" + html;
  }
  if (kind !== "news") return html;
  if (!html) return "";
  let toc = "";
  if (heads.length >= 2) {
    toc = '<p class="t-ink" style="' + P_STYLE.replace("0 0 16px 0", "0 0 4px 0") + '"><strong>In this newsletter</strong></p>' +
      '<ul style="margin:0 0 20px 0; padding-left:22px;">' +
      heads.map((h) => '<li class="t-ink" style="' + P_STYLE.replace("0 0 16px 0", "0 0 4px 0") + '">' + h + "</li>").join("") + "</ul>";
  }
  const title = heads.length ? "" : '<h2 class="t-navy" style="' + H2_STYLE.replace("8px 0 10px 0", "0 0 10px 0") + '">News</h2>';
  return '<tr><td class="bg-card px" bgcolor="#FFFFFF" style="background-color:#FFFFFF; padding:16px 32px 8px 32px;">' +
    title + toc + html + "</td></tr>";
}

function para(text: string): string {
  return inline(text).replace(/\n/g, "<br>");
}

/** [text](url) links, bare links and **bold**; everything else is escaped. */
function inline(text: string): string {
  let out = "";
  let pos = 0;
  for (const m of findAll(LINK_SRC, text)) {
    out += bare(text.slice(pos, m.index));
    out += safe(m[2]) ? '<a href="' + esc(m[2]) + '"' + LINK + ">" + esc(m[1]) + "</a>" : esc(m[1]);
    pos = m.index + m[0].length;
  }
  out += bare(text.slice(pos));
  return out.replace(/\*\*(\S(?:.*?\S)?)\*\*/g, "<strong>$1</strong>");
}

function bare(text: string): string {
  let out = "";
  let pos = 0;
  for (const m of findAll(BARE_SRC, text)) {
    const start = m.index + m[1].length;
    out += esc(text.slice(pos, start)) + '<a href="' + esc(m[2]) + '"' + LINK + ">" + esc(m[2]) + "</a>";
    pos = start + m[2].length;
  }
  return out + esc(text.slice(pos));
}

function img(url: string, alt: string, width: number): string {
  return '<img src="' + esc(url) + '" alt="' + esc(alt) + '" width="' + width + '" style="display:block; width:' + width +
    'px; max-width:100%; height:auto; border:0;">';
}

/** Only https, http and mailto links, with no spaces or control characters. */
function safe(url: string): boolean {
  return /^(https?:\/\/|mailto:)/i.test(url) && !/[\x00-\x20\x7f"<>]/.test(url);
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
