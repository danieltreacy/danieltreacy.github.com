// Drafts action: post the current draft as a blog post on danieltreacy.com.
//
// The draft's first line is the title (a leading "# " is dropped); the rest
// is the post, in markdown. It commits _posts/YYYY-MM-DD-title.md to GitHub,
// which rebuilds the site, so the post is live a minute or two later. The
// file is the same as one written by bin/blog: same name, front matter and URL.
//
// Setup: see tools/drafts/README.md. Paste this whole file into a "Script"
// step of a Drafts action.

const OWNER = "danieltreacy";
const REPO = "danieltreacy.github.com";
const BRANCH = "master";
const SITE = "https://www.danieltreacy.com";
const CONFIRM_BEFORE_POSTING = true; // show the title and URL and ask before posting
const ARCHIVE_AFTER_POSTING = true; // move the draft to the archive once it's posted

// ---------- The post file (keep in step with bin/blog) ----------

function pad(n) {
  return String(n).padStart(2, "0");
}

// "2026-11-30", in the phone's own time zone
function day(d) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

// "2026-11-30 15:30:12 +1100", in the phone's own time zone
function frontMatterDate(d) {
  const offset = -d.getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  const abs = Math.abs(offset);
  return day(d) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()) + " " +
    sign + pad(Math.floor(abs / 60)) + pad(abs % 60);
}

// "Sandro's Café" -> "sandro-s-cafe", as bin/blog does
function slugify(title) {
  const slug = title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "untitled";
}

// Split the draft into its title (first non-blank line) and body (the rest).
function splitDraft(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const i = lines.findIndex((line) => /\S/.test(line));
  if (i < 0) return { title: "", body: "" };
  const title = lines[i].replace(/^#+\s*/, "").trim();
  const body = lines.slice(i + 1).join("\n").replace(/^\s*\n/, "").replace(/\s+$/, "");
  return { title, body };
}

function postFile(text, now) {
  const { title, body } = splitDraft(text);
  const slug = slugify(title);
  const d = day(now);
  const yamlTitle = title.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return {
    title,
    body,
    path: "_posts/" + d + "-" + slug + ".md",
    url: SITE + "/" + d.replace(/-/g, "/") + "/" + slug + ".html",
    content: "---\nlayout: post\ntitle: \"" + yamlTitle + "\"\ndate: " + frontMatterDate(now) + "\n---\n\n" + body + "\n",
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
  const post = postFile(draft.content, new Date());
  if (!post.title) {
    app.displayErrorMessage("This draft is empty.");
    context.cancel();
    return;
  }
  if (!/\S/.test(post.body)) {
    app.displayErrorMessage("The post has a title but no body. The first line is the title; write the post below it.");
    context.cancel();
    return;
  }

  if (CONFIRM_BEFORE_POSTING) {
    const p = Prompt.create();
    p.title = "Post to the blog?";
    p.message = post.title + "\n\n" + post.url;
    p.addButton("Post");
    if (!p.show()) {
      context.cancel();
      return;
    }
  }

  // Same credential as the Post note action, so one token serves both.
  const credential = Credential.create("GitHub: " + REPO, "A fine-grained GitHub token with Contents read and write access to " + REPO + " only.");
  credential.addPasswordField("token", "GitHub token");
  if (!credential.authorize()) {
    context.fail("No GitHub token.");
    return;
  }

  const response = HTTP.create().request({
    url: "https://api.github.com/repos/" + OWNER + "/" + REPO + "/contents/" + post.path,
    method: "PUT",
    headers: {
      Authorization: "Bearer " + credential.getValue("token"),
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "drafts-post-blog",
    },
    data: {
      message: "Post: " + post.title,
      content: base64Utf8(post.content),
      branch: BRANCH,
    },
  });

  if (response.statusCode === 201) {
    app.setClipboard(post.url);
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
  } else if (response.statusCode === 422) {
    reason = post.path + " already exists. Change the title, or edit the existing post. (" + reason + ")";
  }
  context.fail("Not posted: " + response.statusCode + " " + reason);
}

if (typeof draft !== "undefined") {
  main();
} else if (typeof module !== "undefined") {
  module.exports = { postFile, splitDraft, slugify, base64Utf8 };
}
