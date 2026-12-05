# Posting from Drafts

Two Drafts action scripts live here:

- `post-note.js` posts the current draft as a **note**.
- `post-blog.js` posts the current draft as a **blog post**.

Both use the same GitHub token, so you only set that up once.

To add images, see `tools/shortcuts/add-image.md`: a share-sheet Shortcut
that uploads a photo and copies the markdown to paste into a draft.

## Notes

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

### 2. Make the actions in Drafts

1. In Drafts, open the action list and create a new action. Name it
   something like **Post note**.
2. Add a **Script** step and paste in the whole of `post-note.js`.
3. Save it.
4. Do the same again for **Post blog**, pasting in `post-blog.js`.

Creating your own actions may need Drafts Pro.

### 3. Post your first note

Write a note, run **Post note**, and paste the token when Drafts asks for
it. Drafts keeps it in your device's keychain, so you're only asked once.
The token is never stored in the script or in this repo.

## Blog posts

`post-blog.js` commits `_posts/YYYY-MM-DD-title.md`, the same file
`bin/blog` writes: same name, front matter and URL. The first line of the
draft is the title (a leading `# ` is dropped, so a markdown heading works);
everything below it is the post, in markdown, as you'd write it in
`bin/blog`.

```
# Why Botticelli

The post starts here...
```

Before posting it shows the title and URL and asks you to confirm, since
a blog post is harder to take back than a note. Set
`CONFIRM_BEFORE_POSTING` to `false` to skip that. When it works it copies
the post's link and archives the draft, like the note action
(`ARCHIVE_AFTER_POSTING`).

The post is dated the moment you post it, in your phone's time zone. If a
post with the same date and title already exists, it fails with a 422 and
changes nothing.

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
- **422** (blog posts): a post with that date and title already exists.

If a note or post went through but doesn't appear on the site, check the latest
GitHub Pages build under the repo's **Actions** tab.

## Keeping them in step with bin/note and bin/blog

The file name, front matter, title and URL rules are duplicated in
`post-note.js` and `bin/note`, and in `post-blog.js` and `bin/blog`. If you
change one, change its partner, then re-paste the script into Drafts.
