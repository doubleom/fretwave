const keys = 'C D♭ D E♭ E F F♯ G A♭ A B♭ B'.split(' ');
const scales = {
  'Major': [0,2,4,5,7,9,11],
  'Natural minor': [0,2,3,5,7,8,10],
  'Major pentatonic': [0,2,4,7,9],
  'Minor pentatonic': [0,3,5,7,10],
  'Blues': [0,3,5,6,7,10]
};
const intervals = ['1','♭2','2','♭3','3','4','♭5','5','♭6','6','♭7','7'];
const tuning = [64,59,55,50,45,40]; // MIDI, high E first
const key = document.querySelector('#key');
const scale = document.querySelector('#scale');
const board = document.querySelector('#board');
const tones = document.querySelector('#tones');
const play = document.querySelector('#play');
const modes = document.querySelectorAll('.switch button');
let showIntervals = false;
let audio, timer, voice;
const statusMessage = document.querySelector('#status');

// Prefer common minor key signatures over D-flat and A-flat minor.
function tonic(root) {
  if (scales[scale.value].includes(3)) {
    if (root === 1) return 'C♯';
    if (root === 8) return 'G♯';
  }
  return keys[root];
}

keys.forEach((name,index) => key.add(new Option(name,index)));
Object.keys(scales).forEach(name => scale.add(new Option(name)));
key.value = 9;
scale.value = 'Minor pentatonic';

// Spell each degree using its letter, including the flattened fifth in blues.
function spell(root, offset) {
  const letters = 'CDEFGAB';
  const degree = Number(intervals[offset].slice(-1));
  const index = (letters.indexOf(tonic(root)[0]) + degree - 1) % 7;
  const delta = (root + offset - scales.Major[index] + 18) % 12 - 6;
  return letters[index] + (delta < 0 ? '♭' : '♯').repeat(Math.abs(delta));
}

function silence() {
  if (!voice) return;
  const now = audio.currentTime;
  voice.gain.gain.cancelScheduledValues(now);
  voice.gain.gain.setTargetAtTime(0, now, .004);
  voice.oscillator.stop(now + .025);
  voice = null;
}

function audioError() {
  stop();
  statusMessage.textContent = 'Audio unavailable. Check browser sound permissions and try again.';
}

function sound(midi) {
  statusMessage.textContent = '';
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    audio ??= new Context();
    if (audio.state !== 'running') audio.resume().catch(audioError);
    silence();
    startTone(midi);
    return true;
  } catch {
    audioError();
    return false;
  }
}

function startTone(midi) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  oscillator.type = 'triangle';
  oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  gain.gain.setValueAtTime(0,now);
  gain.gain.linearRampToValueAtTime(.24,now + .01);
  gain.gain.exponentialRampToValueAtTime(.0001,now + .8);
  oscillator.connect(gain).connect(audio.destination);
  voice = { oscillator, gain };
  oscillator.onended = () => {
    if (voice?.oscillator === oscillator) voice = null;
    oscillator.disconnect();
    gain.disconnect();
  };
  oscillator.start();
  oscillator.stop(now + .81);
}

function stop() {
  silence();
  clearTimeout(timer);
  timer = null;
  play.textContent = '▶  Play scale';
  document.querySelectorAll('.sounding').forEach(el => el.classList.remove('sounding'));
}

play.onclick = () => {
  if (timer) return stop();
  const steps = [...scales[scale.value],12];
  let index = 0;
  function next() {
    if (index === steps.length) return stop();
    const offset = steps[index++];
    const midi = 48 + Number(key.value) + offset;
    if (!sound(midi)) return;
    board.querySelectorAll('button').forEach(el =>
      el.classList.toggle('sounding', Number(el.dataset.midi) === midi));
    timer = setTimeout(next,430);
  }
  play.textContent = '■  Stop';
  next();
};

function render() {
  stop();
  Array.from(key.options).forEach((option, i) => option.text = tonic(i));
  const root = Number(key.value);
  const steps = scales[scale.value];
  document.querySelector('.bar h2').textContent = tonic(root) + ' ' + scale.value;
  board.replaceChildren();
  tones.replaceChildren();

  board.append(document.createElement('div'));
  for (let fret = 0; fret <= 22; fret++) {
    const number = document.createElement('div');
    number.className = 'number';
    number.textContent = fret;
    board.append(number);
  }
  tuning.forEach((open,row) => {
    const label = document.createElement('div');
    label.className = 'string';
    label.textContent = keys[open % 12];
    label.setAttribute('aria-hidden', 'true');
    board.append(label);
    for (let fret = 0; fret <= 22; fret++) {
      const cell = document.createElement('div');
      cell.className = fret ? 'cell' : 'cell open';
      cell.style.setProperty('--weight', (1 + row * .45) + 'px');
      if (fret === 12 ? [1,3].includes(row) : row === 2 && [3,5,7,9,15,17,19,21].includes(fret))
        cell.classList.add('inlay');
      const midi = open + fret;
      const offset = (midi - root) % 12;
      if (steps.includes(offset)) {
        const note = document.createElement('button');
        const name = spell(root,offset);
        note.className = offset ? 'pitch' : 'pitch root';
        note.dataset.midi = midi;
        note.dataset.fret = fret;
        note.tabIndex = -1;
        note.textContent = showIntervals ? intervals[offset] : name;
        note.setAttribute('aria-label', 'String ' + (row+1) + ', fret ' + fret + ', ' + spoken(name) + (offset ? ', degree ' + spoken(intervals[offset]) : ', root'));
        note.onclick = () => { stop(); sound(midi); };
        cell.append(note);
      }
      board.append(cell);
    }
  });
  board.querySelector('button').tabIndex = 0;
  for (const offset of steps) {
    const tone = document.createElement('div');
    const badge = document.createElement('span');
    badge.className = offset ? 'pitch' : 'pitch root';
    badge.textContent = spell(root,offset);
    tone.append(badge, intervals[offset]);
    tones.append(tone);
  }
}
function spoken(label) {
  return label.replaceAll('♭', ' flat ').replaceAll('♯', ' sharp ').trim();
}

// Keep a single tab stop. Move vertically to the closest available fret.
board.onfocusin = ({target}) => {
  board.querySelector('button[tabindex="0"]').tabIndex = -1;
  target.tabIndex = 0;
};
board.onkeydown = event => {
  const {target, key} = event;
  if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(key)) return;
  event.preventDefault();
  const fret = Number(target.dataset.fret);
  const open = Number(target.dataset.midi) - fret;
  const row = tuning.indexOf(open) + (key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0);
  const notes = [...board.querySelectorAll('button')].filter(note =>
    Number(note.dataset.midi) - Number(note.dataset.fret) === tuning[row]);
  if (!notes.length) return;
  const index = notes.indexOf(target);
  const distance = note => Math.abs(Number(note.dataset.fret) - fret);
  const next = {
    Home: notes[0], End: notes.at(-1),
    ArrowLeft: notes[index - 1], ArrowRight: notes[index + 1]
  };
  const destination = index < 0
    ? notes.reduce((a,b) => distance(a) <= distance(b) ? a : b)
    : next[key];
  destination?.focus();
  destination?.scrollIntoView({block:'nearest', inline:'nearest'});
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
});
key.onchange = scale.onchange = render;
modes.forEach((button,index) => button.onclick = () => {
  showIntervals = Boolean(index);
  modes.forEach(mode => mode.setAttribute('aria-pressed',mode === button));
  render();
});

const wave = document.querySelector('#wave');
for (let i = 0; i < 17; i++) {
  const path = document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d', 'M0 45 C90 ' + (45-i*8) + ' 90 ' + (45+i*8) + ' 180 45 S270 ' + (45+i*8) + ' 360 45');
  wave.append(path);
}
render();
