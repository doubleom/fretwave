# Fretwave guitar scale explorer

Serve the three app files locally with Python 3 from the repository root.

```sh
mkdir dist
cp index.html style.css app.js dist/
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8000/ in your browser. Press Ctrl+C to stop the server. Refresh the copies after editing. For deployment serve only these three files over HTTPS. Configure the host to send the additional HTTP header `Content-Security-Policy: frame-ancestors 'none'` to prevent other sites embedding the app.

## Privacy

Notes and settings stay in memory on your device. Fretwave uses no cookies, analytics, microphone or third-party scripts. The hosting provider may log requests and IP addresses.

## How to play

- Choose one of 12 keys and Major, Natural minor, Major pentatonic, Minor pentatonic or Blues (minor blues).
- Read the neck from high E at the top to low E at the bottom. Fret 0 means an open string. Swipe horizontally to reach fret 22 on a phone.
- Orange marks the root. Mint marks the remaining scale tones. Switch to Intervals to see degrees relative to the major scale.
- Tap a highlighted note to hear its pitch or use Play scale for an ascending octave.

### Quick check

Select C Major. The tones should be C D E F G A B, with orange roots on the A string at frets 3 and 15. Switch to A Blues and Intervals. The sequence should be 1 ♭3 4 ♭5 5 ♭7. Check that playback stops when you change keys.

### Playing and navigating

The pinned string names keep high E at the top as you scroll. A double ring marks roots in addition to the orange fill. Tab to the fretboard, then use Left and Right for adjacent scale tones, Up and Down for the nearest tone on another string, and Home or End for the first or last tone on that string. Press Enter or Space to play.

Playback uses a synthesized tone, A4 = 440 Hz. Play scale starts in octave 3 and highlights positions at the sounding pitch. Stop cuts playback short. Minor and blues scales use C♯ and G♯ in place of D♭ and A♭ to simplify reading. Blues uses a flattened fifth alongside the perfect fifth.

### Automated checks

The app has no runtime dependencies. For the optional browser tests, install Python 3 and run these commands from the project directory.

```sh
python -m pip install playwright
python -m playwright install chromium
python review.py
```

The tests use system Chromium when available and otherwise use Playwright's Chromium. Check scrolling, VoiceOver, audio interruptions and speaker output separately on a real iPhone.
