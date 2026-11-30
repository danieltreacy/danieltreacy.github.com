---
layout: page
title: Notes
permalink: /notes/
---

<p class="notes-intro">Short things, newest first. <a href="{{ "/feed/" | relative_url }}">Feed</a></p>

{% assign notes = site.notes | sort: "date" | reverse %}
{% if notes.size == 0 %}
<p class="notes-empty">Nothing here yet.</p>
{% endif %}
<div class="timeline">
{% for note in notes %}
{% include note.html note=note %}
{% endfor %}
</div>

{% include notes-scripts.html %}
