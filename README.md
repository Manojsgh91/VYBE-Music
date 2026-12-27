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

## Online song discovery and downloads
- Audius discovery is integrated for song/artist search and latest releases.
- VYBE streams tracks through the Audius public API.
- The Download control is shown only when the artist has enabled downloads on Audius; the app uses Audius' track download endpoint rather than scraping a streaming website.
- On Android, downloaded audio is copied into VYBE's private app storage and added to the library for offline playback.
- Other providers are not enabled yet. Free Music Archive currently does not permit third-party apps to scrape its search pages or hotlink its hosted audio; any future integration needs explicit approval and licence checks. Each track's permissions must be respected.
- Availability, API limits, artist settings, and provider terms may change. This first integration is an MVP and needs real-device testing.
