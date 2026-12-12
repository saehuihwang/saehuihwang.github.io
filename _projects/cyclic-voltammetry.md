---
order: 14
category: Misc Projects
name: Open Source Hardware - Cyclic Voltammetry
tools: [Arduino, Python]
image: https://github.com/saehuihwang/cyclic_voltammetry/blob/main/media/CV_schematic_bb.png?raw=true
thumbnail: /assets/images/paper/cyclic-voltammetry.jpg   # made in /lab/paper/ — the series image; `image` stays on the project page
description: An arduino based cyclic voltametry instrument (CV)
# The grid on the home page: `tags` are the filters, `photos` the
# pictures (the first is the big one, up to three more go in the strip).
tags: [Hardware]
photos:
  - "https://github.com/saehuihwang/cyclic_voltammetry/blob/main/media/CV_schematic_bb.png?raw=true"
  - "https://github.com/saehuihwang/cyclic_voltammetry/blob/main/media/UI.png?raw=true"
  - "https://github.com/saehuihwang/cyclic_voltammetry/blob/main/media/scan_rate.png?raw=true"
---

# Open Source Hardware Project : Cyclic Voltammetry

#### [Source Code](https://github.com/saehuihwang/cyclic_voltammetry)

Here, a functional cyclic voltametry (CV) device is presented. A three-electrode electrochemical cell is composed of a working electrode, a reference electrode, and a counter electrode. The working principle of cyclic voltammetry is that a range of voltages is applied to a working electrode and the resulting current is measured. This current can tell us information about an electrochemical redox reaction. Oxidation occurs at the working electrode, reduction occurs at the counter electrode.

Following conventional CV design, a triangle wave is applied at the working electrode and current flowing between the working and counter electrode is measured. By plotting the current vs applied potential, a traditional "duck plot" can be obtained.

![alt text](https://github.com/saehuihwang/cyclic_voltammetry/blob/main/media/CV_schematic_bb.png?raw=true)

### Duck plots

The Randles-Sevcik equation can be used to extract useful information about the electrochemical reaction. Detailed analysis can be found in the project report.

Below are some examples of duck plots with varying parameters such as scan rate and concentration.

![alt text](https://github.com/saehuihwang/cyclic_voltammetry/blob/main/media/scan_rate.png?raw=true)
![alt text](https://github.com/saehuihwang/cyclic_voltammetry/blob/main/media/unknown_conc_calibration.png?raw=true)

### App & User Interface

To run the app, run

`bokeh serve --show cv_app.py`

On the command line.  
The following user interface will show, displaying the scan rate adjusting sliders and a plotting interface
![alt text](https://github.com/saehuihwang/cyclic_voltammetry/blob/main/media/UI.png?raw=true)
