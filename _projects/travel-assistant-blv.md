---
order: 6.6
category: Misc Projects
name: AI Powered Travel Assistant for BLV
tools: [HTML, Javascript, chatGPT]
image: /assets/images/AVEC/page/tool.jpg
thumbnail: /assets/images/paper/travel-assistant-blv.jpg   # made in /lab/paper/ — the series image; `image` stays on the project page
description: With a fully BLV-accessible user interface, the traveler can use AVEC to generate a personalized, accessibility-centric itinerary and ask an AI chat assistant any questions that they may have.
# The grid on the home page: `tags` are the filters, `photos` the
# pictures (the first is the big one, up to three more go in the strip).
tags: [Other]
year: 2022
photos:
  - "/assets/images/AVEC/page/tool.jpg"
  - "/assets/images/AVEC/page/affinity.jpg"
  - "/assets/images/AVEC/page/team.jpg"
---

# A fully BLV-accessible UI that provides a customized, accessibility-centric itinerary

My colleagues Aya Mouallem, Chih-Ling Chang, Gene Kim and I made an AI powered travel
assistant for the BLV community. AVEC, an acronym for Accessible, Virtual Exploration
Customizability, also means alongside or together in French, representing togetherness
and inclusivity.

![Chih-Ling Chang, Aya Mouallem, Gene Kim and me](/assets/images/AVEC/page/team.jpg)

## Needfinding

We met two blind avid travellers in their 20s who enjoy travelling alone and with
sighted friends: an analyst at an education non-profit in Washington, DC, blind with no
useful vision, 24; and a consulting analyst in Ithaca, NY, 22, with a degenerative
disease and progressive loss of vision who can only see vague shapes now.

> “I don’t need that visual satisfaction… If you hear the birds chirping, the water
> rushing down, and you smell the grass, that makes me very happy. I think that
> experience, it supersedes the visual aspect.”
> — Nonvisual travel, P2

> “[My travel partner] is like, I can read a map, but my navigation is absolutely
> terrible. So I’ll tell her what to do… Then I’ll confirm, do you happen to see a
> number or something like that? And even though she’s not good at navigating, she could
> read the number to confirm. So it’s like a true partnership, which is really nice.”
> — Interdependence, P1

We were intrigued to realize that interviewees preferred more **selective autonomy**,
yearned for more **specific** information, and valued **interdependence** while
traveling. It would be game-changing to enhance the experience of nonvisual tourism by
providing **objective**, **real-time** feedback, that is **customizable** based on
interests.

## The core need

BLV travelers do not only want step-by-step guided navigation instructions from Point A
to B. They want support for **travel exploration**:

- **Customizable:** changing interests, contexts, goals
- **Multimodal:** haptic, audio (hands-free)
- **Aggregated:** information all in one place
- **Available:** prior to and during their trip, alone or with others

Prior work — NavStick (Columbia), SoundScape (MSR), Audio Virtual Exploration (MSR and
UW) — focused on optimizing point-to-point guided navigation instructions, not
exploration; on utilizing multimodal feedback; and on users setting POIs and manually
synchronizing resources cross-platform.

## The tool

The traveler fills in a user profile — Braille, mobility-related accessibility aid, how
they would like directions and distances communicated — and their places of interest.
AVEC plans the trip, and the AI travel assistant sits at the bottom of the page.

![AVEC’s user profile and interest customization form, the trip plan, and the AI travel assistant beneath it](/assets/images/AVEC/page/tool.jpg)

A point on a generated itinerary from LA Union Station to LACMA reads:

> Juan’s Grill will be on your left and usually plays mariachi music throughout the day.
> For reference, the address of this food truck is 37 Johnson Ave, Los Angeles, CA 90032,
> and the phone number is 310-345-6718 (via Google Business). […] The food truck also has
> a Braille menu available upon request. You can order and eat your food at the food truck
> tables or along the rest of your trip.

Asked “can you recommend some place to read a book nearby?”, the assistant answers with
the Benjamin Franklin Branch Library, the Y1 bus from LACMA and its ten-minute average
wait — and keeps giving accessibility-centric information: the library has Braille books,
large print books, and audio books, and a tactile map of the library sections (via
AccessNow). Asked for step by step instructions, it gives them against the profile’s
preferences — “walking along the sidewalk for 6 feet”, “turn left”.

## The study

Three user studies, two virtual and one in person. Think aloud method, field observation,
coded transcription, quantitative survey data. We coded deductively: green for what works,
orange for what didn’t work, pink for future changes, blue for unanswered questions,
yellow for themes.

![The deductive coding board: columns of green, orange, pink, blue and yellow notes under theme headings](/assets/images/AVEC/page/affinity.jpg)

## What we found

- **Aggregation of information.** All the users appreciated the all-in-one-place itinerary generation.
- **Accessible interface.** 100% answered AVEC was more accessible and more accessibility-centric than conventional tools.
- **Right amount of detail.** All the users strongly commended the level of detail. P1 praised “found them *very, very* helpful to know for planning”.
- **AI assistant.** 67% believed the AI chat assistant was very reliable, while 33% believed it was slightly reliable.
- **Customization.** Users enjoyed customization of profile and point of interest, but all the users noted that the “available categories were too broad”.

> “I would definitely use this tool for sure!” — P2

Users generally trust and enjoy using AI as a source of information: “Planning is
(generally) very stressful … I have more fun with the AI” (P1). And AI doesn’t diminish
interdependence, rather complements it:

> “Sometimes I like to … connect with, you know, people and sort of get a sense of like
> what the place is like. But at the same time, I shouldn’t have to always do that. So I
> really appreciate [the AI assistant].”
> — P2

We fully met a BLV-accessible travel planning interface, an accessibility-centric
itinerary that incorporates accessibility preferences, and seamless aggregation from
different sources. We partly met the level of detail — appreciated, but further
customization and format changes may be considered. Evaluating interdependence, and
providing smooth interaction between BLV users and AI, need further study.

## What we would change

1. **Multimodal** feedback
2. Allow for greater **customizability** for points of interest
3. Represent information in a more **structured format**
4. **Customization** for the amount of detail presented
5. Easier **switching** between AI assistant and itinerary
6. **Presenting the AI assistant first**, then generating an itinerary afterward
7. **Integration with GPS** and existing navigation apps
