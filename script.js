/* ==========================================================================
   Vocabulary Roulette - Main Application Script
   ========================================================================== */

// --- Constants ---

const WORDS = [
  'apple', 'dog', 'cat', 'house', 'school',
  'water', 'book', 'teacher', 'computer', 'music',
  'car', 'sun', 'tree', 'phone', 'friend',
  'family', 'food', 'table', 'chair', 'bird'
];

const SEGMENT_COUNT = WORDS.length; // 20

const COLORS = [
  '#E74C3C', '#3498DB', '#2ECC71', '#E67E22', '#9B59B6',
  '#1ABC9C', '#D35400', '#2980B9', '#C0392B', '#27AE60',
  '#8E44AD', '#16A085', '#A0522D', '#2C3E50', '#F39C12',
  '#7F8C8D', '#E91E63', '#00838F', '#BF360C', '#4A148C'
];

const TICK_COLORS = [
  '#FFFFFF', 'rgba(255,255,255,0.6)', '#FFFFFF', 'rgba(255,255,255,0.6)', '#FFFFFF',
  'rgba(255,255,255,0.6)', '#FFFFFF', 'rgba(255,255,255,0.6)', '#FFFFFF', 'rgba(255,255,255,0.6)',
  '#FFFFFF', 'rgba(255,255,255,0.6)', '#FFFFFF', 'rgba(255,255,255,0.6)', '#FFFFFF',
  'rgba(255,255,255,0.6)', '#FFFFFF', 'rgba(255,255,255,0.6)', '#FFFFFF', 'rgba(255,255,255,0.6)'
];

const DEG_PER_SEGMENT = 360 / SEGMENT_COUNT; // 18 degrees

// Spin physics parameters
const SPIN_INITIAL_MIN = 20;
const SPIN_INITIAL_MAX = 35;
const SPIN_FRICTION = 0.98;
const SPIN_THRESHOLD = 0.3;

// --- State ---
let currentRotation = 0;
let angularVelocity = 0;
let isSpinning = false;
let currentWord = null;
let currentWordIndex = -1;
let score = 0;
let hits = 0;
let errors = 0;
let isDarkMode = false;
let history = [];
let isListening = false;
let isSpeaking = false;
let animationId = null;
let audioCtx = null;
let lastTickSegment = -1;
let recognition = null;
let speechRecognitionSupported = false;
let speechSynthesisSupported = false;

// --- DOM References ---
const canvas = document.getElementById('wheelCanvas');
const ctx = canvas.getContext('2d');

const spinBtn = document.getElementById('spinBtn');
const listenBtn = document.getElementById('listenBtn');
const speakBtn = document.getElementById('speakBtn');
const themeToggle = document.getElementById('themeToggle');
const resetStatsBtn = document.getElementById('resetStatsBtn');

const currentWordEl = document.getElementById('currentWord');
const feedbackEl = document.getElementById('feedback');
const scoreEl = document.getElementById('score');
const hitsEl = document.getElementById('hits');
const errorsEl = document.getElementById('errors');
const accuracyEl = document.getElementById('accuracy');
const historyListEl = document.getElementById('historyList');
const statusBar = document.getElementById('statusBar');
const wordCard = document.querySelector('.word-card');

// --- Canvas Sizing (HiDPI-aware) ---

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const displayWidth = rect.width || 320;
  const displayHeight = rect.height || 320;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = displayWidth * dpr;
  canvas.height = displayHeight * dpr;
  ctx.scale(dpr, dpr);
  // Store logical size for drawing
  canvas._logicalWidth = displayWidth;
  canvas._logicalHeight = displayHeight;
  drawWheel(currentRotation);
}

// --- Wheel Drawing ---

function drawWheel(rotation) {
  const w = canvas._logicalWidth || canvas.width;
  const h = canvas._logicalHeight || canvas.height;
  const centerX = w / 2;
  const centerY = h / 2;
  const radius = Math.min(centerX, centerY) - 8;
  const rotationRad = (rotation || 0) * Math.PI / 180;

  ctx.clearRect(0, 0, w, h);

  // Draw outer ring
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius + 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fill();

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rotationRad);

  for (let i = 0; i < SEGMENT_COUNT; i++) {
    const startAngle = (i * DEG_PER_SEGMENT - 90) * Math.PI / 180;
    const endAngle = ((i + 1) * DEG_PER_SEGMENT - 90) * Math.PI / 180;
    const midAngle = (startAngle + endAngle) / 2;

    // Draw segment fill
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.fill();

    // Segment border
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Draw text
    ctx.save();
    ctx.rotate(midAngle);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = TICK_COLORS[i % TICK_COLORS.length];
    const word = WORDS[i];
    const maxWidth = radius * 0.65;
    // Dynamic font size based on word length
    let fontSize = Math.min(13, Math.floor(radius * 0.11));
    if (word.length > 7) fontSize = Math.min(fontSize, 10);
    if (word.length > 9) fontSize = Math.min(fontSize, 8);
    ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
    // Add shadow for readability
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 2;
    ctx.fillText(word, radius - 12, 0);
    ctx.restore();
  }

  // Center circle
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner decorative circle
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.09, 0, Math.PI * 2);
  ctx.fillStyle = 'var(--primary, #6C5CE7)';
  ctx.fill();

  ctx.restore();

  // Draw outer border ring
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius + 2, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

// --- Determine Winning Segment ---

function getSelectedIndex(rotation) {
  const norm = (( -rotation % 360) + 360) % 360;
  return Math.floor(norm / DEG_PER_SEGMENT) % SEGMENT_COUNT;
}

// --- Sound Effects (Web Audio API) ---

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function playTick() {
  try {
    const ac = getAudioContext();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.frequency.value = 1200;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.08, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.04);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.04);
  } catch (_) { /* Silently fail for audio issues */ }
}

function playSpinStart() {
  try {
    const ac = getAudioContext();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.frequency.setValueAtTime(200, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(600, ac.currentTime + 0.3);
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.1, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.3);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.3);
  } catch (_) {}
}

function playSuccess() {
  try {
    const ac = getAudioContext();
    const notes = [523, 659, 784];
    notes.forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.frequency.value = freq;
      osc.type = 'sine';
      const t = ac.currentTime + i * 0.12;
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  } catch (_) {}
}

// --- Spin Animation ---

function spinWheel() {
  if (isSpinning) return;

  // Reset feedback for new spin
  setFeedback('', 'idle');

  isSpinning = true;
  spinBtn.disabled = true;
  listenBtn.disabled = true;
  speakBtn.disabled = true;
  currentWord = null;
  currentWordIndex = -1;
  currentWordEl.textContent = '...';
  wordCard.classList.remove('pop', 'shake');

  playSpinStart();

  // Random initial velocity (degrees per frame)
  angularVelocity = SPIN_INITIAL_MIN + Math.random() * (SPIN_INITIAL_MAX - SPIN_INITIAL_MIN);
  // Ensure at least a few full rotations by adding a base rotation
  currentRotation += 360 * (2 + Math.random() * 3);

  // Reset tick tracker
  lastTickSegment = getSelectedIndex(currentRotation);

  animate();
}

function animate() {
  angularVelocity *= SPIN_FRICTION;

  if (angularVelocity < SPIN_THRESHOLD && isSpinning) {
    // Spin complete
    angularVelocity = 0;
    isSpinning = false;
    spinBtn.disabled = false;
    onSpinComplete();
    return;
  }

  currentRotation += angularVelocity;

  // Tick sound when passing segment boundaries
  const currentSeg = getSelectedIndex(currentRotation);
  if (currentSeg !== lastTickSegment) {
    playTick();
    lastTickSegment = currentSeg;
  }

  drawWheel(currentRotation);
  animationId = requestAnimationFrame(animate);
}

function onSpinComplete() {
  const index = getSelectedIndex(currentRotation);
  currentWordIndex = index;
  currentWord = WORDS[index];
  currentWordEl.textContent = currentWord;
  wordCard.classList.remove('shake');
  wordCard.classList.add('pop');

  listenBtn.disabled = !speechSynthesisSupported;
  speakBtn.disabled = !speechRecognitionSupported;
  speakBtn.classList.remove('listening-active');

  drawWheel(currentRotation);

  if (speechSynthesisSupported) {
    speakWord(currentWord);
  }

  setFeedback('', 'idle');
  showStatus('Word selected! Listen or pronounce it.');
}

// --- Speech: Pronounce (Synthesis) ---

function speakWord(word, callback) {
  if (!speechSynthesisSupported) {
    showStatus('Speech synthesis not supported.', 'error');
    if (callback) callback();
    return;
  }

  if (isSpeaking) {
    window.speechSynthesis.cancel();
  }

  isSpeaking = true;
  listenBtn.disabled = true;

  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = 'en-US';
  utterance.rate = 0.9;
  utterance.pitch = 1.0;

  // Try to find a good English voice
  const voices = window.speechSynthesis.getVoices();
  const enVoice = voices.find(v => v.lang.startsWith('en') && v.lang.includes('US'))
                || voices.find(v => v.lang.startsWith('en'));
  if (enVoice) utterance.voice = enVoice;

  utterance.onend = () => {
    isSpeaking = false;
    listenBtn.disabled = !(currentWord && speechSynthesisSupported);
  };

  utterance.onerror = () => {
    isSpeaking = false;
    listenBtn.disabled = !(currentWord && speechSynthesisSupported);
    showStatus('Error during pronunciation.', 'error');
  };

  window.speechSynthesis.speak(utterance);
}

// --- Speech: Recognition ---

function startRecognition() {
  if (!currentWord) {
    showStatus('Spin the wheel first!', 'error');
    return;
  }

  if (isListening) return;

  if (!speechRecognitionSupported) {
    setFeedback('Speech recognition not available in this browser', 'error');
    return;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  // Create recognition instance
  recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  isListening = true;
  speakBtn.classList.add('listening-active');
  speakBtn.disabled = true;
  listenBtn.disabled = true;
  spinBtn.disabled = true;

  setFeedback('Listening...', 'listening');

  recognition.onresult = function(event) {
    const transcript = event.results[0][0].transcript.trim().toLowerCase();
    onRecognitionResult(transcript);
  };

  recognition.onerror = function(event) {
    isListening = false;
    speakBtn.classList.remove('listening-active');
    speakBtn.disabled = !(currentWord && speechRecognitionSupported);
    listenBtn.disabled = !(currentWord && speechSynthesisSupported);
    spinBtn.disabled = false;

    switch (event.error) {
      case 'not-allowed':
        showStatus('Microphone permission denied. Please allow access.', 'error');
        setFeedback('Microphone access denied', 'error');
        break;
      case 'no-speech':
        setFeedback('No speech detected. Try again.', 'error');
        break;
      case 'audio-capture':
        showStatus('No microphone found.', 'error');
        setFeedback('No microphone available', 'error');
        break;
      default:
        showStatus(`Recognition error: ${event.error}`, 'error');
        setFeedback('Recognition error. Try again.', 'error');
    }
  };

  recognition.onend = function() {
    isListening = false;
    speakBtn.classList.remove('listening-active');
    if (!currentWord) {
      speakBtn.disabled = true;
      listenBtn.disabled = true;
    } else {
      speakBtn.disabled = !speechRecognitionSupported;
      listenBtn.disabled = !speechSynthesisSupported;
    }
    spinBtn.disabled = false;
  };

  try {
    recognition.start();
  } catch (e) {
    isListening = false;
    speakBtn.classList.remove('listening-active');
    speakBtn.disabled = !(currentWord && speechRecognitionSupported);
    listenBtn.disabled = !(currentWord && speechSynthesisSupported);
    spinBtn.disabled = false;
    showStatus('Failed to start recognition.', 'error');
    setFeedback('Recognition failed', 'error');
  }
}

function onRecognitionResult(transcript) {
  const expected = currentWord.toLowerCase().trim();

  if (transcript === expected) {
    score++;
    hits++;
    history.push(currentWord);
    updateStats();
    updateHistory();
    setFeedback(
      '<span class="feedback-result success">&#10004; Correct!</span>',
      'success'
    );
    playSuccess();
    createConfetti();
    showStatus('Great pronunciation! +1 point');
    wordCard.classList.remove('shake');
    wordCard.classList.add('pop');

    currentWord = null;
    currentWordIndex = -1;
    currentWordEl.textContent = 'Press SPIN';
    listenBtn.disabled = true;
    speakBtn.disabled = !speechRecognitionSupported;
  } else {
    errors++;
    updateStats();
    setFeedback(
      '<span class="feedback-result error">&#10008; Incorrect</span>' +
      '<span class="feedback-detail">You said: <em>' + escapeHtml(transcript) + '</em></span>' +
      '<span class="feedback-detail">Expected: <strong>' + currentWord + '</strong></span>',
      'error'
    );
    showStatus('Try pronouncing it again!');
    wordCard.classList.remove('pop');
    wordCard.classList.add('shake');

    speakBtn.disabled = !speechRecognitionSupported;
    listenBtn.disabled = !speechSynthesisSupported;
  }

  speakBtn.classList.remove('listening-active');
  isListening = false;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(text));
  return div.innerHTML;
}

// --- Confetti Celebration ---

function createConfetti() {
  const container = document.createElement('div');
  container.className = 'confetti-container';
  document.body.appendChild(container);

  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#F7DC6F',
                  '#BB8FCE', '#E91E63', '#00CEC9', '#FF9F43', '#54A0FF'];

  for (let i = 0; i < 60; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    const size = 6 + Math.random() * 8;
    piece.style.width = size + 'px';
    piece.style.height = size * (0.4 + Math.random() * 0.6) + 'px';
    piece.style.left = Math.random() * 100 + '%';
    piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    piece.style.animationDuration = (1.5 + Math.random() * 2) + 's';
    piece.style.animationDelay = Math.random() * 0.8 + 's';
    piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    container.appendChild(piece);
  }

  setTimeout(() => {
    container.remove();
  }, 4000);
}

// --- UI Helpers ---

function setFeedback(message, type) {
  feedbackEl.innerHTML = message;
  feedbackEl.className = 'feedback ' + type;
}

function showStatus(message, type) {
  statusBar.textContent = message;
  statusBar.className = 'status-bar visible' + (type === 'error' ? ' error' : '');
  clearTimeout(statusBar._timeout);
  statusBar._timeout = setTimeout(() => {
    statusBar.classList.remove('visible');
  }, 3000);
}

function updateStats() {
  scoreEl.textContent = score;
  hitsEl.textContent = hits;
  errorsEl.textContent = errors;
  const total = hits + errors;
  const pct = total === 0 ? 0 : Math.round((hits / total) * 100);
  accuracyEl.textContent = pct + '%';
}

function updateHistory() {
  if (history.length === 0) {
    historyListEl.innerHTML = '<span class="history-empty">No words yet</span>';
    return;
  }
  const items = history.map(word =>
    `<span class="history-item">${word}</span>`
  ).join('');
  historyListEl.innerHTML = items;
}

function resetStats() {
  if (isSpinning || isListening) return;
  score = 0;
  hits = 0;
  errors = 0;
  history = [];
  updateStats();
  updateHistory();
  if (speechRecognitionSupported) {
    setFeedback('', 'idle');
  }
  showStatus('Statistics have been reset.');
}

// --- Dark Mode ---

function toggleDarkMode() {
  isDarkMode = !isDarkMode;
  document.body.className = isDarkMode ? 'dark-mode' : 'light-mode';
  const icon = document.querySelector('.theme-icon');
  icon.textContent = isDarkMode ? '\u2600' : '\u263E';
  localStorage.setItem('vocabRouletteDarkMode', isDarkMode);
}

function loadThemePreference() {
  const stored = localStorage.getItem('vocabRouletteDarkMode');
  if (stored === 'true') {
    isDarkMode = true;
    document.body.className = 'dark-mode';
    document.querySelector('.theme-icon').textContent = '\u2600';
  }
}

// --- Feature Detection ---

function detectFeatures() {
  speechSynthesisSupported = 'speechSynthesis' in window;
  speechRecognitionSupported = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;

  const isSecure = window.isSecureContext;

  if (!speechSynthesisSupported) {
    listenBtn.disabled = true;
    listenBtn.title = 'Speech synthesis not supported in this browser';
    showStatus('Speech synthesis not supported.', 'error');
  }

  if (!speechRecognitionSupported) {
    speakBtn.disabled = true;
    speakBtn.title = 'Speech recognition not supported in this browser';
    setFeedback('⚠ Speech recognition unavailable. Try Chrome or Edge.', 'warning');
  } else {
    speakBtn.title = 'Click and speak the word into your microphone';
    if (!isSecure) {
      setFeedback('⚠ Microphone requires HTTPS or localhost to work.', 'warning');
    }
  }
}

// --- Event Listeners ---

spinBtn.addEventListener('click', spinWheel);

listenBtn.addEventListener('click', function() {
  if (currentWord) {
    speakWord(currentWord);
  }
});

speakBtn.addEventListener('click', startRecognition);

themeToggle.addEventListener('click', toggleDarkMode);

resetStatsBtn.addEventListener('click', resetStats);

window.addEventListener('resize', resizeCanvas);

if (speechSynthesisSupported) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = function() {
    window.speechSynthesis.getVoices();
  };
}

// --- Initialization ---

function init() {
  loadThemePreference();
  detectFeatures();
  resizeCanvas();
  updateStats();
  if (speechRecognitionSupported) {
    setFeedback('Press SPIN to start!', 'idle');
  }
  currentWordEl.textContent = 'Press SPIN';
}

// --- Keyboard shortcuts ---
document.addEventListener('keydown', function(e) {
  if (e.key === ' ' || e.key === 'Enter') {
    const active = document.activeElement;
    if (active && active.tagName === 'BUTTON') return; // let buttons handle their own click
    if (!isSpinning) spinWheel();
    e.preventDefault();
  }
  if (e.key === 'l' || e.key === 'L') {
    if (!listenBtn.disabled) listenBtn.click();
  }
  if ((e.key === 'p' || e.key === 'P') && speechRecognitionSupported) {
    if (!speakBtn.disabled) speakBtn.click();
  }
});

init();
