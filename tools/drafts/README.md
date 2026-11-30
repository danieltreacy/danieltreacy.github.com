# Posting notes from Drafts

`post-note.js` is a Drafts action script. It posts the current draft as a
note, by committing `_notes/YYYY-MM-DD-HHMMSS.md` to this repo through
GitHub's API. GitHub Pages then rebuilds the site, and the note is live a
minute or two later. The file it writes is identical to one from `bin/note`:
same name, date, title and URL linking.

When it works, Drafts shows "Posted", copies the note's link to the
clipboard, and archives the draft. To keep drafts in the inbox instead, set
`ARCHIVE_AFTER_POSTING` to `false` at the top of the script.

## One-time setup

### 1. Make a GitHub token

On github.com: **Settings → Developer settings → Personal access tokens →
Fine-grained tokens → Generate new token**.

- **Expiration:** your choice. A year is reasonable; you'll be asked for a
  new token when it runs out.
- **Repository access:** *Only select repositories* → `danieltreacy.github.com`.
- **Permissions:** *Contents* → **Read and write**. Nothing else.

Copy the token. It's only shown once.

This token can only edit this one repository. If your phone is lost, delete
it on the same GitHub page and nothing else is exposed.

### 2. Make the action in Drafts

1. In Drafts, open the action list and create a new action. Name it
   something like **Post note**.
2. Add a **Script** step and paste in the whole of `post-note.js`.
3. Save it.

Creating your own actions may need Drafts Pro.

### 3. Post your first note

Write a note, run **Post note**, and paste the token when Drafts asks for
it. Drafts keeps it in your device's keychain, so you're only asked once.
The token is never stored in the script or in this repo.

## Writing notes

Write them the same way as with `bin/note`: markdown, with bare URLs
turned into links. The first line becomes the title in feeds and the
browser tab.

## When something goes wrong

The action fails with a message saying why, and the draft stays put so
nothing is lost:

- **401:** GitHub rejected the token, usually because it expired. The
  action forgets it, so run it again and paste a new one.
- **403 or 404:** the token can't write to this repo. Check its repository
  access and the *Contents: Read and write* permission.

If the note was posted but doesn't appear on the site, check the latest
GitHub Pages build under the repo's **Actions** tab.

## Keeping it in step with bin/note

The file name, front matter, title and URL rules are duplicated in
`post-note.js` and `bin/note`. If you change one, change the other, then
re-paste the script into Drafts.
