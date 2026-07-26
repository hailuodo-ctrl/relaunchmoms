# Morning Mind — Morning Focus Ritual

Morning Mind is a 15-minute morning brain-activation ritual designed to replace the habit of doom-scrolling. It is a static, client-side, offline-first web application featuring 14 focus/attention exercises, an adaptive difficulty engine, local storage persistence, and full Progressive Web App (PWA) capabilities.

---

## 🚀 Hostinger Upload & Deployment Steps

Since this application runs 100% in the browser with **no Node.js server, no database, and no server-side backend**, you can deploy it directly onto **Hostinger Shared Hosting** in seconds:

1. **Access File Manager**:
   - Log in to your **Hostinger hPanel**.
   - Navigate to **Files** -> **File Manager** and select your domain name.

2. **Upload Files to `public_html`**:
   - Open the `public_html` directory (this is your website root).
   - Upload **all files and folders** from this project directly into `public_html`.
   - Ensure the structure looks exactly like this inside your `public_html` directory:
     ```text
     public_html/
     ├── index.html
     ├── manifest.json
     ├── service-worker.js
     ├── .htaccess
     └── assets/
         ├── css/
         │   └── styles.css
         ├── icons/
         │   ├── icon.svg
         │   ├── icon-192.png
         │   └── icon-512.png
         └── js/
             ├── app.js
             ├── db.js
             ├── difficulty.js
             ├── session.js
             └── exercises/
                 ├── base.js
                 ├── b0_breathhold.js
                 ├── a1_reverse.js
                 ├── a2_rotating.js
                 ├── a3_rsvp.js
                 ├── b1_nback.js
                 ├── b2_stroop.js
                 ├── b3_rotation.js
                 ├── b4_schulte.js
                 ├── b5_mirror.js
                 ├── b6_cross.js
                 ├── b7_math.js
                 ├── b8_oddout.js
                 ├── b9_spatial.js
                 └── b10_breathing.js
     ```
   - **Important**: Make sure `index.html` is located directly in the root of `public_html` (not nested inside another folder).

3. **Verify the Live Site**:
   - Open your domain (e.g. `https://yourdomain.com`) in any web browser.
   - The app is now live! No build commands, dependencies, or server restarts are required.

---

## 📱 How to Install and Test the PWA

Morning Mind is configured as a fully compliant Progressive Web App, enabling users to "Add to Home Screen" for a native app feel and offline usage:

### How to Install
- **On Android (Chrome)**: When you visit the site, a banner will slide down asking you to "Add to Home Screen" or click the custom "Install" banner at the top of the Today screen. Alternatively, tap the three dots in Chrome's top right corner and select **Install App**.
- **On iOS (Safari)**: Visit the site in Safari, tap the **Share** button (arrow pointing up at the bottom), scroll down and tap **Add to Home Screen**.
- **On Desktop (Chrome/Edge)**: An install icon (a small monitor with an arrow) will appear on the right side of the address bar. Click it to install.

### How to Test Offline Mode
1. Open the application in your browser once while connected to the internet (this allows the Service Worker to install and cache all 26 core files).
2. Disconnect your device from the internet (turn on Airplane Mode or turn off Wi-Fi and Cellular Data).
3. Close the browser tab or PWA, then re-open it.
4. The application will load instantly and remain fully functional offline!

---

## ⚙️ Technical Architecture Summary

- **Adaptive Difficulty Engine (`difficulty.js`)**: Tracks user accuracy/speed per exercise. After each round, it updates a skill rating $S \in [0, 1]$ in `localStorage` via an Exponential Moving Average (EMA):
  $$S_{new} = S_{old} + 0.3 \times (\text{Performance} - S_{old})$$
  This skill rating is then mapped to game configurations (WPM speed, grid size, shape dimensions) via linear interpolation (lerp).
- **Audio Cues (`b1_nback.js`)**: Uses native speech synthesis combined with Web Audio API `OscillatorNode` pitches to generate auditory stimulation without downloading external audio files.
- **Custom Charts (`app.js`)**: Uses pure SVG elements and math scaling to render progress graphs offline without using heavy external library files.
- **Layout & Accessibility (`styles.css`)**: Built mobile-first with CSS variables, fluid glassmorphic cards, transition timers, and support for `prefers-reduced-motion` to disable animations for users with motion sensitivity.
