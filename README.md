# Fireworks 2027

English · [中文](README.zh-CN.md)

An 82-second New Year film that runs live in your browser. You fall from space into Kuala Lumpur, ride a dragon between the Twin Towers, and watch two dragons collide into 2027 at midnight.

**[▶ Watch it live](https://happynewyear-2027-chewwj.vercel.app/)** (turn the sound on)

[![Four moments from the film: the dive from space, the dragon ride, the collision at midnight, and the galaxy of wishes](docs/preview.webp)](https://happynewyear-2027-chewwj.vercel.app/)

There is no video, no image and no library in it. It is one HTML file: raw WebGL2, about 140 KB of code, and a score synthesised from scratch.

## Watch it

Open [the live version](https://happynewyear-2027-chewwj.vercel.app/), or download [`dist/index.html`](dist/index.html) and open it. It needs a browser with WebGL2.

To put your own copy online, upload the `dist` folder to any static host.

## Send it to someone

Add a name to the link and it gets written in the sky:

```
https://happynewyear-2027-chewwj.vercel.app/#to=Mum
```

The end screen has a button that makes these links. The name sits after the `#`, so browsers never send it to the server.

If the page is opened before midnight on 31 December, a second button waits and starts the show so that 2027 lands on 00:00:00 by the viewer's own clock.

![Stills in landscape: the ride, 2027, the wishes, and 福](docs/stills.jpg)

## Make it yours

| To change | Edit |
| --- | --- |
| The name in the credits | `MAKER` in `src/main.js` |
| The countdown phrases and all the wishes | `src/wishes.js` |
| Every shell, camera move and cue | `src/show.js` |
| The year | `NEW_YEAR` in `src/main.js`, then the text `2026` and `2027` in `src/` |

Then build it. There is nothing to install besides Node:

```
node build.mjs
```

If you move events in `src/show.js`, make the music again before building, because it follows the same timeline. This needs ffmpeg:

```
node score.mjs
```

## How it works

- **One timeline.** `src/show.js` lists every event once. The picture and the music both read from it, so they cannot drift apart.
- **Sparks without memory.** Each spark's position is worked out in the vertex shader from the current time alone. Any moment can be drawn on its own, which is also how the video export works.
- **Dragons.** `src/dragon.js` builds one mesh in code (scales, horns, whiskers, claws) and bends it along a moving path on the GPU.
- **Earth.** `src/world.js` draws it from a list of coastline points and city coordinates.
- **The wishes.** 150 of them share one texture and stream past the camera in a single instanced draw.
- **The score.** `score.mjs` synthesises a pipa, war drums, gongs, piano and a hall reverb, sample by sample. The style nods to the pipa classic *Ambush from Ten Sides* (十面埋伏).
- **Light.** HDR rendering with bloom, and a lake that reflects a mirrored second pass.

## Export stills and video

`lab.mjs` renders in a hidden Chrome or Edge window:

```
node lab.mjs sheet stills.jpg 540 960 4 24.4,42.4,65,71
node lab.mjs film story.mp4 0 60
```

Video needs ffmpeg, and `node score.mjs` run once for the sound.

## Good to know

- It ran at about 60 fps on a laptop with integrated AMD Radeon graphics, in a small 504 × 748 window. When a device is slower, it lowers its own resolution. It has had little testing on phones.
- The skyline is a simplified, rearranged Malaysia: the Petronas Twin Towers, Merdeka 118, KL Tower, The Exchange 106, Universiti Malaya's Dewan Tunku Canselor, and Ipoh's railway station and limestone hills.
- The wishes and captions are in Chinese.

## Credits

Made by ChewWJ. Inspired by [flight-to-2027](https://github.com/cccwinp/flight-to-2027) by cccwinp; it uses no code or assets from that project.

[MIT License](LICENSE)
