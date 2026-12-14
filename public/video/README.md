# Hero Ambient Video

Drop your muted, looping ambient cooking clip here as:

```
public/video/hero.mp4
```

### Recommended Encoding for Fast Mobile Ad Traffic (IG / FB / TikTok)
- **Codec**: H.264 (`libx264`), `yuv420p`, `-movflags +faststart`
- **Resolution**: 1280×720 (720p) or 1920×1080
- **Duration**: 8–14 seconds seamless loop
- **Audio**: Strip audio track (`-an`) to reduce payload
- **Target size**: 2–4 MB max for instant playback on cellular connections

Example `ffmpeg` command:
```bash
ffmpeg -i raw-kitchen-clip.mov -an -c:v libx264 -crf 26 -preset slow -vf "scale=1280:-2" -pix_fmt yuv420p -movflags +faststart public/video/hero.mp4
```

Until `hero.mp4` is added, the storefront automatically displays `/public/images/hero-poster.jpg` with an ambient Ken Burns + hearth-glow fallback animation behind the espresso/terracotta scrim.
