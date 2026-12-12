---
order: 7
category: Misc Projects
wide: true
name: Silly Bots
tools: [MediaPipe, Inverse Kinematics, Servos]
image: /assets/images/sillybots/slide-04.jpg
thumbnail: /assets/images/paper/silly-bots.jpg   # made in /lab/paper/ — the series image; `image` stays on the project page
description: Handwriting is outdated. Put on a clown nose instead.
# The grid on the home page: `tags` are the filters, `photos` the
# pictures (the first is the big one, up to three more go in the strip).
tags: [Hardware]
year: 2026
photos:
  - "/assets/images/sillybots/slide-04.jpg"
  - "/assets/images/sillybots/slide-09.jpg"
  - "/assets/images/sillybots/slide-08.jpg"
  - "/assets/images/sillybots/slide-03.jpg"
---

# Handwriting is outdated. Put on a clown nose instead.

{% capture carousel_images %}
/assets/images/sillybots/slide-01.jpg
/assets/images/sillybots/slide-02.jpg
/assets/images/sillybots/slide-03.jpg
/assets/images/sillybots/slide-04.jpg
/assets/images/sillybots/slide-05.gif
/assets/images/sillybots/slide-06.jpg
/assets/images/sillybots/slide-07.gif
/assets/images/sillybots/slide-08.jpg
/assets/images/sillybots/slide-09.jpg
/assets/images/sillybots/slide-10.jpg
/assets/images/sillybots/slide-11.jpg
/assets/images/sillybots/slide-12.jpg
{% endcapture %}
{% include elements/carousel.html carousel_id="sillybots" carousel_images=carousel_images deck=true %}
