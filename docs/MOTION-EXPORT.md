# Motion exports

## Animated WebP

Choose **Export → Animated WebP** to render a three-second looping image at 12 fps. The frame sequence is encoded locally and assembled into a WebP RIFF animation. Some social platforms flatten animated images or reject WebP uploads. Use MP4 when a platform requires video.

## iPhone Live Photo

Choose **Export → iPhone Live Photo** to download a ZIP containing a same-name JPEG and MOV. The JPEG carries an Apple maker-note identifier. The MOV carries the matching QuickTime content identifier and a timed still-image marker. The cover is taken from the midpoint of the three-second animation.

This is an experimental resource-pair export. Extract the ZIP and import both resources together using a tool that supports Live Photo pairing. Saving the JPEG and MOV separately in Files may produce two ordinary assets. Compatibility depends on the importer and OS version. The generated 720 × 1280 sample was accepted by macOS PhotoKit. iPhone Photos import and lock-screen playback require device testing. Lock-screen motion is not promised.

H.264 encoding requires browser support for WebCodecs. If unavailable, choose WebP or video. All rendering and file creation happen locally.

## Development

The marker in `src/assets/still-marker.mov` was generated with AVFoundation using `scripts/make-marker.swift`. It contains only a timed metadata track and a small marker sample. To regenerate it on macOS, run the script with a new output path and review the resulting track before replacing the asset.

Research references

- [Apple Live Photo metadata](https://developer.apple.com/documentation/avfoundation/avcapturephotosettings/livephotomoviemetadata)
- [WebP container specification](https://developers.google.com/speed/webp/docs/riff_container)
- [Live Photo resource research](https://github.com/Hiwoniu/live-photos), MIT licensed
- [Interactive Three.js tree](https://github.com/HairuFan/interactive-xmas-tree), MIT licensed

The scene and container code in this project are independently implemented.
