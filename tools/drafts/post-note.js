// Drafts action: post the current draft as a note on danieltreacy.com.
//
// It commits _notes/YYYY-MM-DD-HHMMSS.md to GitHub, which rebuilds the site,
// so the note is live a minute or two later. The file is the same as one
// written by bin/note: same name, front matter, title and URL linking.
//
// Setup: see tools/drafts/README.md. Paste this whole file into a "Script"
// step of a Drafts action.

const OWNER = "danieltreacy";
const REPO = "danieltreacy.github.com";
const BRANCH = "master";
const SITE = "https://www.danieltreacy.com";
const ARCHIVE_AFTER_POSTING = true; // move the draft to the archive once it's posted

// ---------- The note file (keep in step with bin/note) ----------

function pad(n) {
  return String(n).padStart(2, "0");
}

// "2026-11-30-153012" for the file name, and the matching note id
function stamp(d) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "-" +
    pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
}

// "2026-11-30 15:30:12 +1100", in the phone's own time zone
function frontMatterDate(d) {
  const offset = -d.getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  const abs = Math.abs(offset);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " +
    pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()) + " " +
    sign + pad(Math.floor(abs / 60)) + pad(abs % 60);
}

// Only used for the page <title> and the feeds: the first line, without
// markdown, cut to 70 characters.
function titleFor(body) {
  const first = body.split("\n").find((line) => /\S/.test(line)) || "";
  return Array.from(
    first
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[*_`#>]/g, "")
      .trim()
  ).slice(0, 70).join("");
}

// Wrap bare URLs in <> so markdown links them. URLs already in [text](url)
// or <url> are left alone, and trailing punctuation stays outside the link.
function linkUrls(body) {
  return body.replace(/\bhttps?:\/\/\S+?(?=[.,;:!?)]*(?:\s|$))/gm, (url, offset, all) => {
    const before = all.slice(Math.max(0, offset - 2), offset);
    if (before.endsWith("<") || before.endsWith("[") || before === "](") return url;
    return "<" + url + ">";
  });
}

function noteFile(text, now) {
  const body = text.replace(/\s+$/, "");
  const title = titleFor(body).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const s = stamp(now);
  return {
    path: "_notes/" + s + ".md",
    id: s.slice(0, 4) + s.slice(5, 7) + s.slice(8, 10) + "-" + s.slice(11),
    title: titleFor(body),
    content: "---\ndate: " + frontMatterDate(now) + '\ntitle: "' + title + '"\n---\n\n' + linkUrls(body) + "\n",
  };
}

// Base64 of the UTF-8 bytes, which is what GitHub's API wants
function base64Utf8(str) {
  const bytes = [];
  for (const ch of str) {
    let c = ch.codePointAt(0);
    if (c < 0x80) bytes.push(c);
    else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else bytes.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
    out += chars[(n >> 18) & 63] + chars[(n >> 12) & 63] +
      (i + 1 < bytes.length ? chars[(n >> 6) & 63] : "=") +
      (i + 2 < bytes.length ? chars[n & 63] : "=");
  }
  return out;
}

// ---------- Posting, inside Drafts ----------

function main() {
  const text = draft.content;
  if (!/\S/.test(text)) {
    app.displayErrorMessage("This draft is empty.");
    context.cancel();
    return;
  }

  const credential = Credential.create("GitHub: " + REPO, "A fine-grained GitHub token with Contents read and write access to " + REPO + " only.");
  credential.addPasswordField("token", "GitHub token");
  if (!credential.authorize()) {
    context.fail("No GitHub token.");
    return;
  }

  const note = noteFile(text, new Date());
  const response = HTTP.create().request({
    url: "https://api.github.com/repos/" + OWNER + "/" + REPO + "/contents/" + note.path,
    method: "PUT",
    headers: {
      Authorization: "Bearer " + credential.getValue("token"),
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "drafts-post-note",
    },
    data: {
      message: "Note: " + note.title,
      content: base64Utf8(note.content),
      branch: BRANCH,
    },
  });

  if (response.statusCode === 201) {
    const url = SITE + "/notes/" + note.id + "/";
    app.setClipboard(url);
    app.displaySuccessMessage("Posted. Live in a minute or two; link copied.");
    if (ARCHIVE_AFTER_POSTING) {
      draft.isArchived = true;
      draft.update();
    }
    return;
  }

  let reason = response.responseText || "";
  try { reason = JSON.parse(reason).message || reason; } catch (e) {}
  if (response.statusCode === 401) {
    credential.forget(); // ask for a new token next time
    reason = "GitHub didn't accept the token (it may have expired). Run the action again to enter a new one.";
  } else if (response.statusCode === 403 || response.statusCode === 404) {
    reason = "The token can't write to " + REPO + ". Check it has Contents read and write access to that repository. (" + reason + ")";
  }
  context.fail("Not posted: " + response.statusCode + " " + reason);
}

if (typeof draft !== "undefined") {
  main();
} else if (typeof module !== "undefined") {
  module.exports = { noteFile, linkUrls, titleFor, base64Utf8 };
}
