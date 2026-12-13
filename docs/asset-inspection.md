# OBSIDIAN source footage

FFprobe and representative frames were used to inspect `asset-source/home-avatar.mp4`. The source SHA-256 before and after implementation is `b95b786f28c23625ad721924b0faa1afeaaa9e3d69876e70bf33ca1167dc15dc`.

| Property | Measurement |
| --- | --- |
| Container and video stream duration | 13.013 s and 13.000 s |
| Last video presentation timestamp | 12.958333 s |
| Dimensions and aspect ratio | 1920 × 1080, 16:9 display, 1:1 sample |
| Frame rate and count | Constant 24/1 fps, 312 decoded frames |
| Codec and pixel format | H.264, YUV 4:2:0 |
| Size | 5,531,028 bytes |
| Colour metadata | SMPTE 170M matrix, limited range, BT.709 primaries, IEC 61966-2-1 transfer |
| Rotation | 0° |

The edit points represent visually selected scene landmarks. The manifest stores the exact presentation timestamps of retained frames.

| Source time | Visual landmark |
| --- | --- |
| 0.00 s | Rear-facing figure, arms outstretched on the stairs |
| 0.50 s | An inward camera move becomes visible in the figure and stairs |
| 2.25 s | Start of the rapid arm-lowering passage |
| 4.42 s | Right-side orbit begins |
| 5.50 s | Right profile and sunglasses become recognizable |
| 7.75 s | Frontal identity read |
| 9.38 s | Frontal approach tightens the suit and face composition |
| 12.05 s | Near-static final portrait alignment |
| 12.958333 s | Final frame used throughout the reading stage |

The development contact sheet is generated at `artifacts/video/contact-sheet.webp`. Selective sampling is densest around arm lowering and between the start of the orbit and the portrait approach.
