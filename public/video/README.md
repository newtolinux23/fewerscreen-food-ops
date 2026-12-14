# Hero Ambient Video — The Chef By The Cooper

Drop your muted, looping ambient cooking clip here as:

```
public/video/hero.mp4
```

### Zero-404 Auto-Detection
`src/app/page.tsx` automatically checks whether `public/video/hero.mp4` exists before rendering `<video>`.
- Before `hero.mp4` is added: zero 404 requests are logged in `next dev`, and the storefront renders `/public/images/hero-poster.jpg` with the animated Ken Burns + warm hearth fallback behind the espresso/terracotta scrim.
- Once `hero.mp4` is added: reload (or rebuild in production) and the muted looping background clip fades in automatically.

### Recommended Encoding for Fast Mobile Ad Traffic (IG / FB / TikTok)
- **Codec**: H.264 (`libx264`), `yuv420p`, `-movflags +faststart`
- **Resolution**: 1280×720 (720p) or 1920×1080
- **Duration**: 8–14 seconds seamless loop
- **Audio**: Strip audio track (`-an`) to reduce payload
- **Target size**: 2–4 MB max for instant playback on cellular connections

```bash
ffmpeg -i raw-kitchen-clip.mov -an -c:v libx264 -crf 26 -preset slow -vf "scale=1280:-2" -pix_fmt yuv420p -movflags +faststart public/video/hero.mp4
```
