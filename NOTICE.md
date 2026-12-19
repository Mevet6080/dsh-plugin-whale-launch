# Third-party artwork and code provenance

## Pixel-whale frame atlas

`assets/breach-atlas.webp` (and the inlined copy inside `client.js`) is
redistributed from the DeepSeek Harness package
`@deepseek-ai/dsh-client-ui-brand-official` version `0.2.2-rc.5`,
file `lib/assets/breach-atlas-43c5305a3d4d.webp`.

- Upstream licence: MIT, Copyright (c) 2026 DeepSeek (full text below).
- Upstream provenance as documented by that package: the frames are sampled
  at 24 fps from 1.5–7.2 s of a user-provided showcase video (`orca.mp4`),
  stored losslessly as 137 cells of 192 × 108 px in twelve columns. The red
  and green channels encode, at 32 levels each, the dot radius and the dot
  opacity of the pixel whale.
- This bundle only reads those channels to repaint the same decorative whale;
  it ships no other DeepSeek artwork.

The splash code in `client.js` / `client.src.js` is an independent
implementation written for this bundle; the dot and code-fill drawing
approach follows the same published rendering idea (circle radius from the
red channel, opacity from the green channel, lettering clipped by an alpha
mask).

## MIT licence of the upstream package

```
MIT License

Copyright (c) 2026 DeepSeek

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
