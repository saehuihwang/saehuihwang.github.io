---
order: 6.5
category: Misc Projects
name: Silly Bots
tools: [MediaPipe, Inverse Kinematics, Servos]
image: /assets/images/sillybots/final-robot.jpg
thumbnail: /assets/images/paper/silly-bots.jpg   # made in /lab/paper/ — the series image; `image` stays on the project page
description: Handwriting is outdated. Put on a clown nose instead.
# The grid on the home page: `tags` are the filters, `photos` the
# pictures (the first is the big one, up to three more go in the strip).
tags: [Hardware]
year: 2026
photos:
  - "/assets/images/sillybots/nose.mp4"
  - "/assets/images/sillybots/robot.mp4"
  - "/assets/images/sillybots/final-robot.jpg"
---

# Handwriting is outdated. Put on a clown nose instead.

{% include work/drawing.html stem="/assets/images/sillybots/sketch-nose" w=1036 h=908 alt="A sketch: a figure in a clown nose draws a line in the air beside a laptop" %}

## Goals

Build the most inefficient input for a writing device.

## How it works

Write with nose &rarr; **mediapipe** (AI!) &rarr; nose landmark (x, y) &rarr; **inverse
kinematics solver** (MATH!) &rarr; **pantograph drawing!!** (ROBOTS!) and **beautiful
visualization** (SIM!).

{% include work/drawing.html stem="/assets/images/sillybots/sketch-pantograph" w=989 h=773 alt="A sketch of the pantograph linkage drawing a zig-zag" %}

## Step 1: move your nose

### 1a. Put on your homemade clown nose!

{% capture carousel_images %}
/assets/images/sillybots/nose-1.jpg
/assets/images/sillybots/nose-2.jpg
/assets/images/sillybots/nose-3.jpg
/assets/images/sillybots/nose-4.jpg
{% endcapture %}
{% include elements/carousel.html carousel_id="noses" carousel_images=carousel_images %}

### 1b. Position yourself in front of the camera and move your nose!

{% include work/loop.html src="/assets/images/sillybots/nose.mp4" %}

### 1c. Confirm your X Y coordinates!

![The app showing the nose trajectory plotted from start to end, with Retake and Next](/assets/images/sillybots/trajectory.png)

## Step 2: robot writes for you

### 2a. Internal calculations

aka LOTS OF MATTHHHHHH &gt;:(

### 2b. Robot goes for it!!!

{% include work/loop.html src="/assets/images/sillybots/robot.mp4" %}

## Math!!!!

![A whiteboard headed TEAM WRITE WRONG, with the linkage drawn and the position equations worked out](/assets/images/sillybots/whiteboard.jpg)

![Two of us working the geometry out at the whiteboard](/assets/images/sillybots/whiteboard-working.jpg)

## Robot photos!!!!

{% capture carousel_images %}
/assets/images/sillybots/servos.jpg
/assets/images/sillybots/prototypes.jpg
/assets/images/sillybots/sewing.jpg
/assets/images/sillybots/final-robot.jpg
{% endcapture %}
{% include elements/carousel.html carousel_id="robots" carousel_images=carousel_images %}

In order: the moment we got the servos to work, preliminary prototypes, sewing a clown
nose, and the final robot!

![The team at the end of the build](/assets/images/sillybots/team.jpg)
