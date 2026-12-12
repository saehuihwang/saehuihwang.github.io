---
order: 8.5
category: Misc Projects
name: Leatherworking
description: Bags and straps, cut and saddle-stitched by hand.
image: /assets/images/crafts/20210531_184139.jpg
# The grid on the home page: `tags` are the filters, `photos` the
# pictures (the first is the big one, up to three more go in the strip).
tags: [Craft]
photos:
  - "/assets/images/crafts/20210531_184139.jpg"
  - "/assets/images/crafts/20210531_202329.jpg"
  - "/assets/images/crafts/20210507_200447.jpg"
---

{% capture carousel_images %}
/assets/images/crafts/20210531_184139.jpg
/assets/images/crafts/20210531_202329.jpg
/assets/images/crafts/20210507_200447.jpg
{% endcapture %}
{% include elements/carousel.html carousel_id="leather" carousel_images=carousel_images wide=true %}
