---
layout: page
title: Fugue
permalink: /fugue/
---

<img class="app-icon" src="/assets/fugue-icon.png" alt="The Fugue app icon" width="64" height="64">

Fugue is a writing app for the Mac that I'm building for myself, to replace Google Docs for my lyrics, scripts and stories. It's made for the way songwriters and dramatists actually work: trying a line five different ways, catching ideas before they disappear, and never losing a word.

<a href="/assets/fugue-screenshot.png"><img class="screenshot" src="/assets/fugue-screenshot.jpg" alt="Fugue on the Mac: a project's files on the left, a poem in the editor with its first verse marked as a variation, and that variation's takes on the right" width="1600" height="1000"></a>

## What it does

* **Variations and takes.** Mark a line or a verse as a variation and keep several takes of it side by side. Swap between them, compare them, and keep every wording you've tried.
* **Rhymes in the editor.** A built-in rhyming dictionary that works offline and instantly: perfect, near and loose rhymes, and phrases. A language model can add suggestions on top, if you want them.
* **Sketches.** Catch an idea from anywhere on the Mac with a keyboard shortcut or the menu bar: a lyric line, a character, a story beat. Search them, attach them to a project, and turn one into a document when it's ready.
* **Markdown and Fountain.** Write prose in markdown and scripts in Fountain, the plain-text screenplay format. Each project, folder or file can have its own.
* **Sync between Macs.** Write on one Mac and pick up on another.

## How it's built

Fugue is local-first. Every keystroke is saved on your own machine before anything else happens, and typing never waits on the network. Merging edits from different Macs is handled by [Automerge](https://automerge.org), so nothing gets clobbered when the same document changes in two places.

It's also built so that writing doesn't get lost. Nothing is ever overwritten, every document is mirrored to plain-text files on disk that any editor can open, and Fugue makes regular checked backups of everything.

It's a native SwiftUI app. An iPhone app for sketches is next, then an iPad app and a sync server.
