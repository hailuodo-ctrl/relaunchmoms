// B2. Stroop Task
import { BaseExercise } from './base.js';
import { DifficultyEngine } from '../difficulty.js';

const COLOR_MAP = {
  'RED': { hex: '#ef4444', label: 'Red' },
  'BLUE': { hex: '#3b82f6', label: 'Blue' },
  'GREEN': { hex: '#22c55e', label: 'Green' },
  'YELLOW': { hex: '#eab308', label: 'Yellow' }
};
const COLORS = Object.keys(COLOR_MAP);

export class StroopExercise extends BaseExercise {
  constructor() {
    super(
      'b2_stroop',
      'Stroop Task',
      'Trains the part of your mind that filters distraction and conflict'
    );
    this.totalTrials = 12;
    this.currentTrial = 0;
    this.results = []; // array of { correct, rt }
    
    // Difficulty factors
    this.timeLimit = 2.0; // in seconds
    this.incongruentProb = 0.6; // probability of incongruence
    
    this.trialWord = '';
    this.trialColor = '';
    this.trialStartTime = 0;
    this.trialElapsed = 0;
    this.timerInterval = null;
    this.timerTimeout = null;
    this.state = 'ready'; // 'ready', 'playing', 'result'
    this.pausedState = null;
  }

  start() {
    this.state = 'ready';
    this.currentTrial = 0;
    this.results = [];
    this.clearTimers();

    // Determine difficulty parameters based on skill level
    this.timeLimit = DifficultyEngine.getParameter(this.id, { minVal: 2.2, maxVal: 0.9, roundToInt: false }); // scales from 2.2s down to 0.9s
    this.incongruentProb = DifficultyEngine.getParameter(this.id, { minVal: 0.5, maxVal: 0.85, roundToInt: false });

    this.render();
  }

  stop() {
    this.clearTimers();
  }

  clearTimers() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.timerTimeout) {
      clearTimeout(this.timerTimeout);
      this.timerTimeout = null;
    }
  }

  startTask() {
    this.state = 'playing';
    this.currentTrial = 0;
    this.results = [];
    this.nextTrial();
  }

  pause() {
    this.pausedState = this.state;
    if (this.state === 'playing') {
      this.clearTimers();
      this.trialElapsed += (performance.now() - this.trialStartTime);
      const wordEl = document.getElementById('stroop-word-display');
      if (wordEl) wordEl.style.visibility = 'hidden';
    }
  }

  resume() {
    if (this.pausedState === 'playing') {
      this.state = 'playing';
      this.trialStartTime = performance.now() - this.trialElapsed;
      const remainingTime = (this.timeLimit * 1000) - this.trialElapsed;

      const wordEl = document.getElementById('stroop-word-display');
      if (wordEl) wordEl.style.visibility = 'visible';

      const progressFill = document.getElementById('stroop-time-fill');
      let timeLeft = remainingTime / 1000;

      this.timerInterval = setInterval(() => {
        const elapsed = (performance.now() - this.trialStartTime) / 1000;
        timeLeft = Math.max(0, this.timeLimit - elapsed);
        if (progressFill) {
          progressFill.style.width = `${(timeLeft / this.timeLimit) * 100}%`;
        }
      }, 50);

      this.timerTimeout = setTimeout(() => {
        this.handleAnswer(null); // Time out
      }, remainingTime);
    }
  }

  nextTrial() {
    this.clearTimers();
    this.trialElapsed = 0;

    if (this.currentTrial >= this.totalTrials) {
      this.finishTask();
      return;
    }

    // Determine if this trial is congruent or incongruent
    const isIncongruent = Math.random() < this.incongruentProb;
    
    // Pick word
    this.trialWord = COLORS[Math.floor(Math.random() * COLORS.length)];
    
    if (isIncongruent) {
      // Pick a conflicting ink color
      const remainingColors = COLORS.filter(c => c !== this.trialWord);
      this.trialColor = remainingColors[Math.floor(Math.random() * remainingColors.length)];
    } else {
      // Congruent
      this.trialColor = this.trialWord;
    }

    this.render();

    // Start timer
    this.trialStartTime = performance.now();
    let timeLeft = this.timeLimit;
    
    const progressFill = document.getElementById('stroop-time-fill');
    if (progressFill) progressFill.style.width = '100%';

    this.timerInterval = setInterval(() => {
      const elapsed = (performance.now() - this.trialStartTime) / 1000;
      timeLeft = Math.max(0, this.timeLimit - elapsed);
      if (progressFill) {
        progressFill.style.width = `${(timeLeft / this.timeLimit) * 100}%`;
      }
    }, 50);

    this.timerTimeout = setTimeout(() => {
      this.handleAnswer(null); // Time out
    }, this.timeLimit * 1000);
  }

  handleAnswer(selectedColor) {
    this.clearTimers();
    const endTime = performance.now();
    const rt = (endTime - this.trialStartTime) / 1000;

    const correct = (selectedColor === this.trialColor);
    this.results.push({ correct, rt: correct ? rt : this.timeLimit });

    // visual feedback flash
    const wordEl = document.getElementById('stroop-word-display');
    if (wordEl) {
      wordEl.style.transition = 'transform 0.1s ease';
      if (correct) {
        wordEl.style.transform = 'scale(1.1)';
      } else {
        wordEl.style.transform = 'translateX(10px)';
        // Shake
        setTimeout(() => wordEl.style.transform = 'translateX(-10px)', 80);
        setTimeout(() => wordEl.style.transform = 'translateX(5px)', 160);
        setTimeout(() => wordEl.style.transform = 'translateX(0)', 240);
      }
    }

    setTimeout(() => {
      this.currentTrial++;
      this.nextTrial();
    }, 350);
  }

  finishTask() {
    this.state = 'result';
    this.clearTimers();

    const correctCount = this.results.filter(r => r.correct).length;
    const accuracy = correctCount / this.totalTrials;
    
    // Average RT of correct trials
    const correctTrials = this.results.filter(r => r.correct);
    const meanRT = correctTrials.length > 0
      ? correctTrials.reduce((sum, r) => sum + r.rt, 0) / correctTrials.length
      : this.timeLimit;

    // target RT is 1.0 seconds
    const targetRT = 1.0;
    const speedFactor = Math.max(0.0, Math.min(1.0, targetRT / meanRT));
    
    // final performance rating
    const performance = accuracy * (0.4 + 0.6 * speedFactor);

    this.render();

    setTimeout(() => {
      this.complete(performance, {
        accuracy: accuracy,
        meanRT: meanRT,
        correctCount: correctCount,
        totalTrials: this.totalTrials
      });
    }, 2500);
  }

  render() {
    this.container.innerHTML = '';

    const card = document.createElement('div');
    card.className = 'glass-panel exercise-card';

    // Header
    const header = document.createElement('div');
    header.className = 'exercise-header';
    
    const title = document.createElement('h2');
    title.textContent = this.name;
    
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
      infoText.textContent = `Reaction Sprint: ${this.totalTrials} Trials`;
      body.appendChild(infoText);

      const descText = document.createElement('p');
      descText.style.textAlign = 'center';
      descText.style.marginBottom = '24px';
      descText.innerHTML = `Identify the <strong>color of the ink</strong>, NOT what the text spells.<br>Example: If the word is "RED" printed in blue ink, tap <strong>Blue</strong>.`;
      body.appendChild(descText);

      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent = 'Start Sprint';
      btn.addEventListener('click', () => this.startTask());
      body.appendChild(btn);

    } else if (this.state === 'playing') {
      // Progress bar for trial timer
      const barContainer = document.createElement('div');
      barContainer.style.width = '100%';
      barContainer.style.maxWidth = '280px';
      barContainer.style.height = '4px';
      barContainer.style.background = 'rgba(255, 255, 255, 0.05)';
      barContainer.style.borderRadius = '2px';
      barContainer.style.overflow = 'hidden';
      barContainer.style.marginBottom = '16px';

      const barFill = document.createElement('div');
      barFill.id = 'stroop-time-fill';
      barFill.style.height = '100%';
      barFill.style.width = '100%';
      barFill.style.background = 'var(--accent-primary)';
      barFill.style.transition = 'width 0.05s linear';
      barContainer.appendChild(barFill);
      body.appendChild(barContainer);

      // Trial Indicator
      const indicator = document.createElement('div');
      indicator.className = 'progress-label';
      indicator.style.marginBottom = '24px';
      indicator.textContent = `Trial ${this.currentTrial + 1} of ${this.totalTrials}`;
      body.appendChild(indicator);

      // Word display
      const wordText = document.createElement('div');
      wordText.id = 'stroop-word-display';
      wordText.className = 'stroop-word';
      wordText.textContent = this.trialWord;
      wordText.style.color = COLOR_MAP[this.trialColor].hex;
      body.appendChild(wordText);

      // Buttons
      const buttonsDiv = document.createElement('div');
      buttonsDiv.className = 'stroop-buttons';

      COLORS.forEach(col => {
        const btn = document.createElement('button');
        btn.className = 'stroop-btn';
        btn.textContent = COLOR_MAP[col].label;
        btn.addEventListener('click', () => this.handleAnswer(col));
        buttonsDiv.appendChild(btn);
      });
      body.appendChild(buttonsDiv);

    } else if (this.state === 'result') {
      const checkIcon = document.createElement('div');
      checkIcon.style.marginBottom = '16px';
      checkIcon.innerHTML = `<svg viewBox="0 0 24 24" width="64" height="64" fill="var(--accent-primary)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`;
      body.appendChild(checkIcon);

      const infoText = document.createElement('h3');
      infoText.textContent = 'Sprint Complete';
      infoText.style.marginBottom = '8px';
      body.appendChild(infoText);

      const correctCount = this.results.filter(r => r.correct).length;
      const correctTrials = this.results.filter(r => r.correct);
      const meanRT = correctTrials.length > 0
        ? correctTrials.reduce((sum, r) => sum + r.rt, 0) / correctTrials.length
        : this.timeLimit;

      const details = document.createElement('p');
      details.style.textAlign = 'center';
      details.innerHTML = `Accuracy: <strong>${Math.round((correctCount / this.totalTrials) * 100)}%</strong> (${correctCount}/${this.totalTrials})<br>
        Average Reaction Time: <strong>${meanRT.toFixed(2)}s</strong>`;
      body.appendChild(details);
    }

    card.appendChild(body);
    this.container.appendChild(card);
  }
}
