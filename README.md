# Chat App — Deployment Guide

A simple person-to-person real-time chat app.
Built with: Node.js + Socket.IO (backend) + plain HTML/JS (frontend)

---

## Files
```
chat-app/
 ├── package.json
 ├── server/
 │    └── server.js       ← backend
 └── public/
      └── index.html      ← frontend (auto-served by backend)
```

---

## Deploy FREE on Railway (easiest, 5 minutes)

1. Go to https://railway.app and sign up (free)
2. Click **New Project → Deploy from GitHub repo**
   - OR click **New Project → Empty project → Add service → GitHub repo**
3. Upload this folder to a GitHub repo (github.com → New repo → upload files)
4. Railway auto-detects Node.js and runs `npm start`
5. Click **Settings → Networking → Generate Domain**
6. You get a URL like: `https://your-app.up.railway.app`
7. Open that URL on your phone — done!

---

## Deploy on Render (also free)

1. Go to https://render.com
2. New → Web Service → connect GitHub repo
3. Build command: `npm install`
4. Start command: `npm start`
5. Free tier gives you a public URL

---

## Run locally (for testing)

```bash
cd chat-app
npm install
npm start
# Open http://localhost:3000 in your browser
```

To test on your phone locally:
- Find your computer's local IP (e.g. 192.168.1.5)
- Open http://192.168.1.5:3000 on your phone
- Both devices must be on the same WiFi

---

## Usage

1. Person A opens the URL, taps **Sign up**, creates an account
2. Person B does the same on their phone
3. Each person sees the other in the contacts list
4. Tap a name → start chatting in real time

---

## Notes

- Messages are stored in memory — they reset if server restarts
- For permanent message storage, add MongoDB Atlas (free tier) later
- The app works on any phone browser (Chrome, Safari, etc.)
- No app store, no installation needed — just open the URL

---

## Environment Variables (optional for production)

Set in Railway/Render dashboard:
```
JWT_SECRET=some_long_random_string_here
PORT=3000
```
