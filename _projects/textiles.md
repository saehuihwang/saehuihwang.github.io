---
order: 8.6
category: Misc Projects
name: Textiles
description: A sewn dress and a hand-knit cardigan.
image: /assets/images/crafts/!DRESS3.jpg
# The grid on the home page: `tags` are the filters, `photos` the
# pictures (the first is the big one, up to three more go in the strip).
tags: [Craft]
photos:
  - "/assets/images/crafts/!DRESS3.jpg"
  - "/assets/images/crafts/DRESS1.jpg"
  - "/assets/images/crafts/!DRESS2.jpg"
  - "/assets/images/crafts/IMG_0749.jpg"
---

{% capture carousel_images %}
/assets/images/crafts/!DRESS3.jpg
/assets/images/crafts/DRESS1.jpg
/assets/images/crafts/!DRESS2.jpg
/assets/images/crafts/IMG_0749.jpg
{% endcapture %}
{% include elements/carousel.html carousel_id="textiles" carousel_images=carousel_images wide=true %}
