# VYBE Music

A mobile-first music player built with React, TypeScript and Vite.

## Current MVP
- Internet radio discovery through the free Radio Browser directory
- Playback of live station streams over Wi-Fi or mobile data
- Import and playback of audio files stored on your device
- Play/pause, seek for local tracks, volume, next/previous
- Favourites and a responsive mobile-first player interface
- PWA manifest and original SVG launcher icon

## Online music and licensing
The initial online catalogue is internet radio, not an on-demand commercial music catalogue. Station streams are supplied by third parties and availability can vary. VYBE does not host those recordings. On-demand tracks will require an authorised catalogue/API or artist-authorised uploads. The app will not scrape Spotify or YouTube or distribute copyrighted recordings without permission.

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

A GitHub Actions workflow builds the web app on pushes and pull requests to main.

## Cost approach
The project uses open-source app tooling and a free radio directory. No paid APIs, subscriptions, payment processing, or paid hosting are enabled.

## Roadmap
- Validate builds and playback across browsers/devices
- Improve playlists, queue management and persistence
- Add a properly licensed on-demand catalogue/artist upload pathway
- Package for Android after the web MVP is verified
