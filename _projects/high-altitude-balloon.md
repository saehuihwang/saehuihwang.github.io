---
order: 6.4
category: Misc Projects
name: High Altitude Balloon 
tools: [ESP32]
image: /assets/images/HAB.jpeg
thumbnail: /assets/images/paper/high-altitude-balloon.jpg   # made in /lab/paper/ — the series image; `image` stays on the project page
description: Going to Space!
#pdf: /assets/pdf/reports/portable-ecg.pdf
# The grid on the home page: `tags` are the filters, `photos` the
# pictures (the first is the big one, up to three more go in the strip).
tags: [Hardware]
photos:
  - "/assets/images/HAB.jpeg"
  - "/assets/images/recovery.jpeg"
  - "/assets/images/Optimized-flight path.png"
---

# Building Payloads to send to Space

Using a thermal vacuum chamber, we characterized and tested various electrical systems and used this knowledge to create payloads for a high altitude balloon (HAB). We were a team of 25 Caltech students divided into different subteams - Flight Planning, Ground Logistics, Launch Coordination, and Tracking & Recovery


## Flight Planning
I was part of the Flight Planning subteam, in which we selected the launch location and calculated the projected flight path with the help of http://predict.habhub.org/. We created the Go vs. No-Go criteria encompassing factors such as weather and landing locations. It was a challenge to find a flight path that would not fly into restricted airport space. Who knew there are so many tiny airports everywhere! We planned the flight path so the payloads would land in the desert, away from populated areas. 

Below is a visualization of our predicted path(s) in green as well as the actual path from the GPS. 

![alt text](/assets/images/Optimized-flight path.png "Flight Path")

## Launch

We left campus at around 5AM to get to the launch site, and launched the balloon by 8AM. As soon as we launched, every team member hopped into the car to track the balloon on the ground. Ham radios and APRS (Automatic Packet Reporting System) were used. We roamed around the desert following the balloon around in hopes to be the first to catch the payload when it lands. 
![alt text](/assets/images/recovery.jpeg "Recover")

{% include elements/video.html video_ids="lCmHNYg-FR0" %}
