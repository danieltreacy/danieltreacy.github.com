---
layout: page
title: Feed
permalink: /feed/
---

There's no algorithm here, so if you want to know when I publish something, subscribe to a feed. Copy one of these addresses into a feed reader app, such as [NetNewsWire](https://netnewswire.com) or [Reeder](https://reederapp.com/).

{% assign feeds = site.data.feeds %}
<ul class="feed-list">
  {% for feed in feeds %}
  <li class="feed-item">
    <div class="feed-item-head">
      <h2 class="feed-item-name">{{ feed.name }}</h2>
      <a class="feed-item-open" href="{{ feed.path | relative_url }}">Open</a>
    </div>
    <p class="feed-item-desc">{{ feed.description }}</p>
    <div class="feed-item-url">
      <code>{{ feed.path | absolute_url }}</code>
      <button class="feed-copy" type="button" data-url="{{ feed.path | absolute_url }}" hidden>Copy</button>
    </div>
  </li>
  {% endfor %}
</ul>

{% include subscribe.html place="feed" on_feed_page=true %}

<script>
  (function () {
    if (!navigator.clipboard) return;
    document.querySelectorAll(".feed-copy").forEach(function (btn) {
      btn.hidden = false;
      btn.addEventListener("click", function () {
        navigator.clipboard.writeText(btn.dataset.url).then(function () {
          btn.textContent = "Copied";
          setTimeout(function () { btn.textContent = "Copy"; }, 1800);
        }).catch(function () {});
      });
    });
  })();
</script>
