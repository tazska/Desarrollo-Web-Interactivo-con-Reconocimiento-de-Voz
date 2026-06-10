# Vocabulary Roulette

An interactive web application to practice English vocabulary and pronunciation using speech recognition. Built entirely with vanilla HTML, CSS, and JavaScript — no frameworks or external dependencies.

## Features

- **Roulette wheel** with 20 common English words, animated spin with realistic deceleration
- **Speech synthesis** — automatic pronunciation of each word in US English
- **Speech recognition** — evaluate the student's pronunciation using the Web Speech API
- **Real-time scoring** with accuracy percentage, hits, and errors
- **Dark mode** with persistent preference via localStorage
- **Confetti celebration** on correct answers
- **Audio feedback** — tick sounds during spin and success chime
- **Keyboard shortcuts** — Space/Enter to spin, L to listen, P to pronounce
- **History** of the last words played
- **Fully responsive** — works on desktop and mobile devices
- **Error handling** — graceful fallbacks when APIs are unavailable

## How to Use

1. Open `index.html` in a modern browser (Chrome recommended).
2. Click **SPIN** (or press Space) to spin the wheel.
3. The selected word is pronounced automatically.
4. Click **Pronounce** (or press P) and speak the word into your microphone.
5. Get instant feedback — correct answers add points and trigger confetti.
6. Track your progress in the Statistics panel.
7. Toggle dark mode with the top-right button.

## Browser Compatibility

| Feature                | Chrome | Firefox | Safari | Edge |
|------------------------|--------|---------|--------|------|
| Speech Synthesis       | ✓      | ✓       | ✓      | ✓    |
| Speech Recognition     | ✓      | ✗       | ✓      | ✓    |

> Speech recognition requires a secure context (localhost or HTTPS) in most browsers.

## Project Structure

```
├── index.html   Main HTML document
├── style.css    All styles, themes, animations, responsive rules
├── script.js    Application logic, wheel drawing, speech APIs, game state
├── README.md    This file
```

## License

MIT
