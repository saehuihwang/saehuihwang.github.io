---
order: 8.5
category: Misc Projects
name: Crafts
description: I am an avid crafter! I love pretty much anything that involves creating something with my hands.
image: /assets/images/crafts/20210531_184139.jpg
# The grid on the home page: `tags` are the filters, `photos` the
# pictures (the first is the big one, up to three more go in the strip).
tags: [Craft]
photos:
  - "/assets/images/crafts/20210531_184139.jpg"
  - "/assets/images/crafts/DRESS1.jpg"
  - "/assets/images/crafts/IMG_0749.jpg"
  - "/assets/images/crafts/!DRESS2.jpg"
---

{% capture carousel_images %}
/assets/images/crafts/20210531_184139.jpg
/assets/images/crafts/20210531_202329.jpg
/assets/images/crafts/DRESS1.jpg
/assets/images/crafts/!DRESS2.jpg
/assets/images/crafts/!DRESS3.jpg
/assets/images/crafts/IMG_0749.jpg
/assets/images/crafts/IMG_3334.jpg
/assets/images/crafts/20210507_200447.jpg
{% endcapture %}
{% include elements/carousel.html carousel_id="crafts" carousel_images=carousel_images wide=true %}

{% include elements/figure.html image="/assets/images/crafts/crafts-collage.png" alt="A collage of things I have made by hand" %}
