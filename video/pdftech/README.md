# PDFTech promotional video

The seven scenes are editable in `scenes.mjs`. That file contains the shared brand palette, glass panels, shipping-label artwork, marketplace cards and per-format timing. `score.mjs` synthesizes the original stereo score and effects. `render.mjs` draws the frames and encodes the MP4s using FFmpeg.

| Export | Frame | Duration | Audio |
| --- | --- | --- | --- |
| `pdftech-hero.mp4` | 1920 × 1080 | 32 s | Silent |
| `pdftech-reel.mp4` | 1080 × 1920 | 32 s | Original stereo score |
| `pdftech-square.mp4` | 1080 × 1080 | 21 s | Original stereo score |

All exports use 24 fps, H.264, 4:2:0 colour and fast-start MP4 metadata. The hero fades through its background at the loop point. All narration is conveyed in on-screen copy. The shipping label diagrams use decorative barcodes and contain no names, addresses or tracking numbers. Mixed-marketplace AI routing uses the repository’s roadmap artwork and carries a visible coming-soon label throughout the scene.

## Export from the repository root

Use Node.js with the repository dependencies installed (`npm ci`) and FFmpeg with `libx264` on `PATH`. On PowerShell, set `$env:PDFTECH_FFMPEG` to the full executable path when using a standalone copy.

```powershell
node video/pdftech/render.mjs all
```

Pass `hero`, `reel`, or `square` to render one edition. The outputs are written to `public/videos/pdftech/`. For a still preview, supply a second argument in seconds. For example, `node video/pdftech/render.mjs reel 15` writes a PNG to `.test-output/`.

## Verify the exports

```powershell
node video/pdftech/verify.mjs
```

The check reads the MP4 container, verifies fast-start, resolution, duration, frame count and audio requirements, then fully decodes each video and audio stream.
