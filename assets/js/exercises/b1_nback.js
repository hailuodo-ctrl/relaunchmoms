// B1. Dual N-Back
import { BaseExercise } from './base.js';
import { DifficultyEngine } from '../difficulty.js';

const LETTERS = ['A', 'B', 'T', 'L', 'R', 'K'];
const TONES = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00]; // C4, D4, E4, F4, G4, A4

export class DualNBackExercise extends BaseExercise {
  constructor() {
    super(
      'b1_nback',
      'Dual N-Back',
      'Stresses working memory and active attention filtering'
    );
    this.n = 1;
    this.sequenceLength = 16;
    this.sequence = [];
    this.currentIndex = -1;
    
    // User responses for the current step
    this.positionPressed = false;
    this.audioPressed = false;
    
    // Stats collection
    this.targetsPosition = 0;
    this.hitsPosition = 0;
    this.falseAlarmsPosition = 0;
    
    this.targetsAudio = 0;
    this.hitsAudio = 0;
    this.falseAlarmsAudio = 0;
    
    // Audio Context
    this.audioCtx = null;
    this.stepTimeout = null;
    this.flashTimeout = null;
    this.state = 'ready'; // 'ready', 'playing', 'result'
    
    // Timing states
    this.stepStartTime = 0;
    this.stepElapsed = 0;
    this.pausedState = null;
  }

  start() {
    this.state = 'ready';
    this.currentIndex = -1;
    this.sequence = [];
    this.clearTimers();
    
    // Determine N based on skill (lerp between 1 and 3)
    this.n = DifficultyEngine.getParameter(this.id, { minVal: 1, maxVal: 3, roundToInt: true });
    
    this.targetsPosition = 0;
    this.hitsPosition = 0;
    this.falseAlarmsPosition = 0;
    this.targetsAudio = 0;
    this.hitsAudio = 0;
    this.falseAlarmsAudio = 0;

    // Initialize Web Audio context
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioContextClass();
    } catch (e) {
      console.warn("Web Audio API not supported", e);
    }

    this.render();
  }

  stop() {
    this.clearTimers();
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      this.audioCtx.close();
    }
  }

  clearTimers() {
    if (this.stepTimeout) {
      clearTimeout(this.stepTimeout);
      this.stepTimeout = null;
    }
    if (this.flashTimeout) {
      clearTimeout(this.flashTimeout);
      this.flashTimeout = null;
    }
  }

  generateSequence() {
    this.sequence = [];
    for (let i = 0; i < this.sequenceLength; i++) {
      let position = Math.floor(Math.random() * 9);
      let letterIndex = Math.floor(Math.random() * LETTERS.length);
      
      // Inject matches with ~30% probability after N steps to make the task engaging
      if (i >= this.n) {
        if (Math.random() < 0.3) {
          position = this.sequence[i - this.n].position;
        }
        if (Math.random() < 0.3) {
          letterIndex = this.sequence[i - this.n].letterIndex;
        }
      }
      
      this.sequence.push({ position, letterIndex });
    }
  }

  startGame() {
    this.state = 'playing';
    this.generateSequence();
    this.currentIndex = 0;
    this.render();
    
    // Enable keyboard event listener
    this.boundKeyPress = (e) => this.handleKeyPress(e);
    window.addEventListener('keydown', this.boundKeyPress);
    
    this.playStep();
  }

  pause() {
    this.pausedState = this.state;
    if (this.state === 'playing') {
      this.clearTimers();
      this.stepElapsed += (performance.now() - this.stepStartTime);
      if ('speechSynthesis' in window && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      this.clearGridFlashes();
    }
  }

  resume() {
    if (this.pausedState === 'playing') {
      this.state = 'playing';
      this.stepStartTime = performance.now();

      const currentStimulus = this.sequence[this.currentIndex];
      const remainingStepTime = 2500 - this.stepElapsed;

      // If flash was still active, restart it
      if (this.stepElapsed < 1000) {
        this.flashGridCell(currentStimulus.position);
        this.flashTimeout = setTimeout(() => {
          this.clearGridFlashes();
        }, 1000 - this.stepElapsed);
      }

      this.stepTimeout = setTimeout(() => {
        this.evaluateResponses();
        this.currentIndex++;

        if (this.currentIndex < this.sequence.length) {
          this.playStep();
        } else {
          this.finishGame();
        }
      }, remainingStepTime);
    }
  }

  playStep() {
    this.positionPressed = false;
    this.audioPressed = false;

    const currentStimulus = this.sequence[this.currentIndex];
    
    // 1. Show grid position visual cue
    this.flashGridCell(currentStimulus.position);

    // 2. Play audio cue (either spoken letter or pitch)
    this.playAudioCue(currentStimulus.letterIndex);

    // 3. Setup step duration timeouts
    this.stepStartTime = performance.now();
    this.stepElapsed = 0;
    
    const stepDuration = 2500; // 2.5 seconds per cue
    const flashDuration = 1000; // grid cell stays lit for 1.0s

    this.flashTimeout = setTimeout(() => {
      this.clearGridFlashes();
    }, flashDuration);

    this.stepTimeout = setTimeout(() => {
      this.evaluateResponses();
      this.currentIndex++;

      if (this.currentIndex < this.sequence.length) {
        this.playStep();
      } else {
        this.finishGame();
      }
    }, stepDuration);
  }

  flashGridCell(index) {
    this.clearGridFlashes();
    const cell = document.getElementById(`cell-${index}`);
    if (cell) {
      cell.classList.add('active');
    }
  }

  clearGridFlashes() {
    for (let i = 0; i < 9; i++) {
      const cell = document.getElementById(`cell-${i}`);
      if (cell) {
        cell.classList.remove('active');
      }
    }
  }

  playAudioCue(letterIndex) {
    const letter = LETTERS[letterIndex];
    
    // Try Speech Synthesis first (calm letters)
    if ('speechSynthesis' in window && window.speechSynthesis) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(letter);
      utterance.rate = 1.2;
      utterance.volume = 0.8;
      
      // Fallback on error to sound pitch
      utterance.onerror = () => {
        this.playOscillatorPitch(letterIndex);
      };
      
      window.speechSynthesis.speak(utterance);
    } else {
      this.playOscillatorPitch(letterIndex);
    }
  }

  playOscillatorPitch(index) {
    if (!this.audioCtx) return;
    
    // Resume context if suspended
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    try {
      const osc = this.audioCtx.createOscillator();
      const gainNode = this.audioCtx.createGain();
      
      osc.type = 'sine';
      osc.frequency.value = TONES[index];
      
      gainNode.gain.setValueAtTime(0, this.audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.15, this.audioCtx.currentTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.5);
      
      osc.connect(gainNode);
      gainNode.connect(this.audioCtx.destination);
      
      osc.start();
      osc.stop(this.audioCtx.currentTime + 0.5);
    } catch (e) {
      console.warn("Failed playing oscillator pitch", e);
    }
  }

  handleKeyPress(event) {
    if (this.state !== 'playing') return;

    if (event.key.toLowerCase() === 'a') {
      this.triggerMatch('position');
    } else if (event.key.toLowerCase() === 'l') {
      this.triggerMatch('audio');
    }
  }

  triggerMatch(type) {
    const btn = document.getElementById(`nback-btn-${type}`);
    if (btn) {
      btn.style.borderColor = 'var(--accent-primary)';
      btn.style.background = 'rgba(242, 166, 90, 0.1)';
      setTimeout(() => {
        btn.style.borderColor = '';
        btn.style.background = '';
      }, 150);
    }

    if (type === 'position') {
      this.positionPressed = true;
    } else if (type === 'audio') {
      this.audioPressed = true;
    }
  }

  evaluateResponses() {
    if (this.currentIndex < this.n) return; // Cannot match before N steps

    const currentStim = this.sequence[this.currentIndex];
    const nStepsBackStim = this.sequence[this.currentIndex - this.n];

    const isPositionMatch = (currentStim.position === nStepsBackStim.position);
    const isAudioMatch = (currentStim.letterIndex === nStepsBackStim.letterIndex);

    // Position Evaluation
    if (isPositionMatch) {
      this.targetsPosition++;
      if (this.positionPressed) this.hitsPosition++;
    } else {
      if (this.positionPressed) this.falseAlarmsPosition++;
    }

    // Audio Evaluation
    if (isAudioMatch) {
      this.targetsAudio++;
      if (this.audioPressed) this.hitsAudio++;
    } else {
      if (this.audioPressed) this.falseAlarmsAudio++;
    }
  }

  finishGame() {
    this.state = 'result';
    this.clearTimers();
    window.removeEventListener('keydown', this.boundKeyPress);

    // Calculate score
    const nonTargetsPosition = (this.sequenceLength - this.n) - this.targetsPosition;
    const nonTargetsAudio = (this.sequenceLength - this.n) - this.targetsAudio;

    const posScore = this.targetsPosition > 0 
      ? Math.max(0, (this.hitsPosition / this.targetsPosition) - (this.falseAlarmsPosition / Math.max(1, nonTargetsPosition))) 
      : 1.0;

    const audScore = this.targetsAudio > 0 
      ? Math.max(0, (this.hitsAudio / this.targetsAudio) - (this.falseAlarmsAudio / Math.max(1, nonTargetsAudio))) 
      : 1.0;

    const balancedScore = (posScore + audScore) / 2;

    this.render();

    setTimeout(() => {
      this.complete(balancedScore, {
        nLevel: this.n,
        posHits: this.hitsPosition,
        posTargets: this.targetsPosition,
        audHits: this.hitsAudio,
        audTargets: this.targetsAudio
      });
    }, 3000);
  }

  render() {
    this.container.innerHTML = '';

    const card = document.createElement('div');
    card.className = 'glass-panel exercise-card';

    // Header
    const header = document.createElement('div');
    header.className = 'exercise-header';
    
    const title = document.createElement('h2');
    title.textContent = `${this.name} (N=${this.n})`;
    
    const caption = document.createElement('div');
    caption.className = 'exercise-caption';
    caption.textContent = this.caption;

    header.appendChild(title);
    header.appendChild(caption);
    card.appendChild(header);

    // Body
    const body = document.createElement('div');
    body.className = 'exercise-body';

    if (this.state === 'ready') {
      const infoText = document.createElement('h3');
      infoText.style.marginBottom = '8px';
      infoText.textContent = `Level: ${this.n}-Back`;
      body.appendChild(infoText);

      const descText = document.createElement('p');
      descText.style.textAlign = 'center';
      descText.style.marginBottom = '24px';
      descText.innerHTML = `Tap <strong>Position Match</strong> when a cell is lit in the same spot as <strong>${this.n} step${this.n > 1 ? 's' : ''} ago</strong>.<br>Tap <strong>Audio Match</strong> when you hear the same cue as <strong>${this.n} step${this.n > 1 ? 's' : ''} ago</strong>.`;
      body.appendChild(descText);

      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent = 'Start Workout';
      btn.addEventListener('click', () => this.startGame());
      body.appendChild(btn);

    } else if (this.state === 'playing') {
      // Info strip
      const strip = document.createElement('div');
      strip.className = 'nback-info-strip';
      
      const stepInd = document.createElement('span');
      stepInd.textContent = `Cue ${this.currentIndex + 1} / ${this.sequenceLength}`;
      strip.appendChild(stepInd);

      const modeInd = document.createElement('span');
      modeInd.textContent = `N = ${this.n}`;
      strip.appendChild(modeInd);
      body.appendChild(strip);

      // Grid
      const grid = document.createElement('div');
      grid.className = 'grid-3x3';
      for (let i = 0; i < 9; i++) {
        const cell = document.createElement('div');
        cell.id = `cell-${i}`;
        cell.className = 'grid-cell';
        grid.appendChild(cell);
      }
      body.appendChild(grid);

      // Touch Buttons
      const actions = document.createElement('div');
      actions.className = 'nback-actions';

      const posBtn = document.createElement('button');
      posBtn.id = 'nback-btn-position';
      posBtn.className = 'nback-btn';
      posBtn.innerHTML = `Position Match<br><span style="font-size:0.7rem;opacity:0.5;">[A Key]</span>`;
      posBtn.addEventListener('click', () => this.triggerMatch('position'));
      
      const audBtn = document.createElement('button');
      audBtn.id = 'nback-btn-audio';
      audBtn.className = 'nback-btn';
      audBtn.innerHTML = `Audio Match<br><span style="font-size:0.7rem;opacity:0.5;">[L Key]</span>`;
      audBtn.addEventListener('click', () => this.triggerMatch('audio'));

      actions.appendChild(posBtn);
      actions.appendChild(audBtn);
      body.appendChild(actions);

    } else if (this.state === 'result') {
      const checkIcon = document.createElement('div');
      checkIcon.style.marginBottom = '16px';
      checkIcon.innerHTML = `<svg viewBox="0 0 24 24" width="64" height="64" fill="var(--accent-primary)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`;
      body.appendChild(checkIcon);

      const infoText = document.createElement('h3');
      infoText.textContent = 'Session Complete';
      infoText.style.marginBottom = '8px';
      body.appendChild(infoText);

      const details = document.createElement('p');
      details.style.textAlign = 'center';
      details.innerHTML = `N-Back Level: <strong>${this.n}</strong><br>
        Position Matches: ${this.hitsPosition} / ${this.targetsPosition}<br>
        Audio Matches: ${this.hitsAudio} / ${this.targetsAudio}`;
      body.appendChild(details);
    }

    card.appendChild(body);
    this.container.appendChild(card);
  }
}
