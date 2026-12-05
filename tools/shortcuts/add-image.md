# Adding images from your phone

An iOS Shortcut, **Add to blog**, that you run from the share sheet in
Photos. It:

1. shrinks the photo to 1600px wide (if it's bigger),
2. saves it as a JPEG with the metadata stripped, so no GPS location goes
   up with it,
3. asks you to describe it, which becomes the alt text and the file name,
4. uploads it to `assets/images/YYYY/MM/description-HHMMSS.jpg` through
   GitHub's API,
5. copies the markdown to your clipboard:

```
![Sandro's sketch on the piano](https://www.danieltreacy.com/assets/images/2026/12/sandro-s-sketch-on-the-piano-153012.jpg)
```

Paste that into the draft, then post it with **Post blog** or **Post note**
as usual. The image works in blog posts and in notes; the site already
keeps images inside the column.

The link is a full URL, not `/assets/...`, so the image also shows up in
feed readers and in the Buttondown emails. The time at the end of the file
name means two images with the same description never collide.

## 1. Make a token for it

Shortcuts can't read the token Drafts keeps, so this needs its own. Make it
the same way as the one in `tools/drafts/README.md`: a fine-grained token,
**Only select repositories** → `danieltreacy.github.com`,
**Contents: Read and write**, nothing else. Name it something like
"Shortcuts images", so you can revoke it on its own.

The token sits inside the Shortcut, so **don't share this Shortcut** with
anyone. If you ever do, revoke the token first.

## 2. Build the Shortcut

In the Shortcuts app, tap **+**, name it **Add to blog**, then tap the
**ⓘ** (details) button:

- Turn on **Show in Share Sheet**.
- Set it to receive **Images** only.
- **If there's no input:** *Ask For* → *Photos*. Then it works from the
  Shortcuts app or a home-screen icon too, not just the share sheet.

Then add these actions in order. Words in *italics* are magic variables:
tap the field and pick them from the variables bar.

**Check every action's input.** When you add an action, Shortcuts feeds
it the output of the action above it, which is often the wrong thing. The
classic: step 6 picks up *Width* from step 4 and uploads a picture of the
number "3024" instead of your photo. Tap each input and make sure it's the
variable the step names.

Each **If** should have exactly one condition. Newer versions of iOS may add
a blank second **Condition** row, which stops the Shortcut with "Please
choose a value for each parameter". Delete it with its **⊖** button.

**Keep the token and the photo**

1. **Text** — paste the GitHub token.
2. **Set Variable** — name `Token`, to the *Text*.
3. **Set Variable** — name `Photo`, to *Shortcut Input*.

**Shrink it if it's big**

4. **Get Details of Images** — *Width* of *Photo*.
5. **If** *Width* **is greater than** `1600`
6. &nbsp;&nbsp;**Resize Image** — *Photo* (not *Width*) to width `1600`, height `Auto Height`.
7. &nbsp;&nbsp;**Set Variable** — `Photo` to *Resized Image*.
8. **End If** (delete the empty *Otherwise* if Shortcuts adds one)

**Make it a JPEG without location data**

9. **Convert Image** — *Photo* to **JPEG**. Expand it: Quality about
   `0.8`, and turn **Preserve Metadata off**.

**Alt text and file name**

10. **Ask for Input** — Text, prompt `Describe the image`.
11. **Replace Text** — find `[\[\]]`, replace with nothing, in *Provided
    Input*. Expand it and turn on **Regular Expression**. (Square brackets
    would break the markdown.)
12. **Set Variable** — `Alt` to *Updated Text*.
13. **Change Case** — *Alt* to **lowercase**.
14. **Replace Text** — find `[^a-z0-9]+`, replace with `-`, Regular
    Expression on, in *Updated Text*.
15. **Match Text** — `[a-z0-9]+(-[a-z0-9]+){0,5}` in *Updated Text*. This
    keeps the first six words.
16. **Get Item from List** — **First Item** from *Matches*.
17. **Text** — *Item from List*`-`*Current Date*. Tap *Current Date*, set
    Date Format to **Custom** and type `HHmmss`.
18. **Replace Text** — find `^-`, replace with `image-`, Regular
    Expression on, in *Text*. (If you leave the description blank, the
    file is called `image-153012.jpg`.)
19. **Text** — `assets/images/`*Current Date*`/`*Updated Text*`.jpg`, with
    this *Current Date* set to Custom format `yyyy/MM`.
20. **Set Variable** — `Path` to *Text*.

**Upload it**

21. **Base64 Encode** — *Converted Image*. Expand it and set
    **Line Breaks: None**.
22. **Get Contents of URL** —
    `https://api.github.com/repos/danieltreacy/danieltreacy.github.com/contents/`*Path*
    Expand it:
    - **Method:** PUT
    - **Headers:**
      - `Authorization` → `Bearer `*Token* (with a space after Bearer)
      - `Accept` → `application/vnd.github+json`
      - `X-GitHub-Api-Version` → `2022-11-28`
    - **Request Body:** JSON
      - `message` (Text) → `Image: `*Path*
      - `content` (Text) → *Base64 Encoded*
      - `branch` (Text) → `master`

**Say what went wrong, or copy the markdown**

Shortcuts reads GitHub's reply as plain text, not a dictionary, so check the
text: only a successful upload's reply contains `"commit"`.

23. **Get Text from Input** — *Contents of URL*.
24. **If** *Text* **does not contain** `"commit"` (with the quote marks)
25. &nbsp;&nbsp;**Show Alert** — `Not uploaded: `*Text*
26. &nbsp;&nbsp;**Stop This Shortcut**
27. **End If** (delete the empty *Otherwise* if Shortcuts adds one)
28. **Text** — `![`*Alt*`](https://www.danieltreacy.com/`*Path*`)`
29. **Copy to Clipboard** — *Text*.
30. **Show Notification** — `Uploaded. Markdown copied.`

## 3. Try it

In Photos, pick a photo, tap Share, then **Add to blog**. Describe it, and
in a few seconds you'll get "Uploaded. Markdown copied." Paste into a
draft.

The image is live on the site a minute or two after it's uploaded (GitHub
Pages rebuilds for each one), so by the time you've written the post, it's
there.

## When something goes wrong

- **The image uploads but is 0 bytes:** a magic variable is wired to the
  wrong thing. Check step 9 converts *Photo*, step 21 encodes *Converted
  Image*, and step 22's `content` is the *Base64 Encoded* variable. To see
  what's being sent, put a **Quick Look** of *Base64 Encoded* just before
  step 22: it should be a huge block of characters, not blank.
- **"Bad credentials":** the token expired or was mistyped. Make a new one
  and paste it into step 1.
- **"Resource not accessible" or "Not Found":** the token can't write to
  the repo. Check its repository access and *Contents: Read and write*.
- **Nothing happens, or a strange error from GitHub:** open the Shortcut
  and check step 21 has **Line Breaks: None**, and step 22's headers and
  body keys are spelled exactly as above.

## Notes

- One photo at a time. If you share several, only the first is used.
- It works in Shortcuts on the Mac too: in the Shortcut's details, turn on
  **Use as Quick Action** and **Finder**, then right-click an image in
  Finder → Quick Actions → **Add to blog**.
- Accented letters are dropped from the file name ("café" → `caf`). The
  alt text keeps them.

## Captions

To put a caption under a photo, write it in italics on the line straight
after the image, with no blank line between:

```
![Blueberry hot sauce](https://www.danieltreacy.com/assets/images/...jpg)
*The good stuff, from the market*
```

On the site it shows as small grey text under the photo. In feed readers
and emails it's just an italic line under the image.
