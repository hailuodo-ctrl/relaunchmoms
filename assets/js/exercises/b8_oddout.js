// B8. Odd-One-Out / Pattern Break
import { BaseExercise } from './base.js';
import { DifficultyEngine } from '../difficulty.js';

export class OddOneOutExercise extends BaseExercise {
  constructor() {
    super(
      'b8_oddout',
      'Pattern Break',
      'Trains pattern recognition, visual scanning, and inhibition'
    );
    this.totalTrials = 8;
    this.currentTrial = 0;
    this.correctCount = 0;
    this.results = []; // { correct, rt }
    
    this.gridSize = 3; // 3x3 to 5x5
    this.timeLimit = 5.0; // seconds per item
    this.angleDiff = 45; // Degrees difference for odd item (45 down to 12)
    
    this.oddIndex = -1;
    this.baseAngle = 0;
    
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
    this.correctCount = 0;
    this.results = [];
    this.clearTimers();

    // Scale complexity and reduce time limit with skill level
    this.gridSize = DifficultyEngine.getParameter(this.id, { minVal: 3, maxVal: 5, roundToInt: true });
    this.timeLimit = DifficultyEngine.getParameter(this.id, { minVal: 6.0, maxVal: 2.2, roundToInt: false });
    this.angleDiff = DifficultyEngine.getParameter(this.id, { minVal: 45, maxVal: 15, roundToInt: false });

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
      const grid = this.container.querySelector('.oddout-grid');
      if (grid) grid.style.visibility = 'hidden';
    }
  }

  resume() {
    if (this.pausedState === 'playing') {
      this.state = 'playing';
      this.trialStartTime = performance.now() - this.trialElapsed;
      const remainingTime = (this.timeLimit * 1000) - this.trialElapsed;

      const grid = this.container.querySelector('.oddout-grid');
      if (grid) grid.style.visibility = 'visible';

      const progressFill = document.getElementById('oddout-time-fill');
      let timeLeft = remainingTime / 1000;

      this.timerInterval = setInterval(() => {
        const elapsed = (performance.now() - this.trialStartTime) / 1000;
        timeLeft = Math.max(0, this.timeLimit - elapsed);
        if (progressFill) {
          progressFill.style.width = `${(timeLeft / this.timeLimit) * 100}%`;
        }
      }, 50);

      this.timerTimeout = setTimeout(() => {
        this.handleAnswer(-1); // timeout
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

    const totalCells = this.gridSize * this.gridSize;
    this.oddIndex = Math.floor(Math.random() * totalCells);
    
    // Choose a random base angle for the normal items (e.g. 0 to 360)
    this.baseAngle = Math.floor(Math.random() * 360);

    this.render();

    this.trialStartTime = performance.now();
    let timeLeft = this.timeLimit;
    const progressFill = document.getElementById('oddout-time-fill');
    if (progressFill) progressFill.style.width = '100%';

    this.timerInterval = setInterval(() => {
      const elapsed = (performance.now() - this.trialStartTime) / 1000;
      timeLeft = Math.max(0, this.timeLimit - elapsed);
      if (progressFill) {
        progressFill.style.width = `${(timeLeft / this.timeLimit) * 100}%`;
      }
    }, 50);

    this.timerTimeout = setTimeout(() => {
      this.handleAnswer(-1); // timeout
    }, this.timeLimit * 1000);
  }

  handleAnswer(clickedIndex) {
    this.clearTimers();
    const rt = (performance.now() - this.trialStartTime) / 1000;

    const correct = (clickedIndex === this.oddIndex);
    if (correct) this.correctCount++;
    
    this.results.push({ correct, rt: correct ? rt : this.timeLimit });

    // Show visual feedback on the grid
    for (let i = 0; i < this.gridSize * this.gridSize; i++) {
      const cell = document.getElementById(`oddout-cell-${i}`);
      if (cell) {
        if (i === this.oddIndex) {
          cell.style.borderColor = 'var(--success)';
          cell.style.background = 'rgba(34, 197, 94, 0.1)';
        } else if (i === clickedIndex) {
          cell.style.borderColor = 'var(--error)';
          cell.style.background = 'rgba(239, 68, 68, 0.1)';
        }
      }
    }

    setTimeout(() => {
      this.currentTrial++;
      this.nextTrial();
    }, 450);
  }

  finishTask() {
    this.state = 'result';
    this.clearTimers();

    const accuracy = this.correctCount / this.totalTrials;
    const correctTrials = this.results.filter(r => r.correct);
    const meanRT = correctTrials.length > 0
      ? correctTrials.reduce((sum, r) => sum + r.rt, 0) / correctTrials.length
      : this.timeLimit;

    // Target average RT is 1.6 seconds per item
    const targetRT = 1.6;
    const speedFactor = Math.max(0.0, Math.min(1.0, targetRT / meanRT));
    const performance = accuracy * (0.4 + 0.6 * speedFactor);

    this.render();

    setTimeout(() => {
      this.complete(performance, {
        accuracy: accuracy,
        meanRT: meanRT,
        correctCount: this.correctCount,
        totalTrials: this.totalTrials,
        gridSize: `${this.gridSize}x${this.gridSize}`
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
      infoText.textContent = `Visual Scanning: ${this.totalTrials} Rounds`;
      body.appendChild(infoText);

      const descText = document.createElement('p');
      descText.style.textAlign = 'center';
      descText.style.marginBottom = '24px';
      descText.innerHTML = `Identify the <strong>single odd item</strong> that has a different rotation compared to all others.<br>Act quickly before the timer runs out.`;
      body.appendChild(descText);

      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent = 'Start Scanning';
      btn.addEventListener('click', () => this.startTask());
      body.appendChild(btn);

    } else if (this.state === 'playing') {
      // Progress bar for timer
      const barContainer = document.createElement('div');
      barContainer.style.width = '100%';
      barContainer.style.maxWidth = '280px';
      barContainer.style.height = '4px';
      barContainer.style.background = 'rgba(255, 255, 255, 0.05)';
      barContainer.style.borderRadius = '2px';
      barContainer.style.overflow = 'hidden';
      barContainer.style.marginBottom = '12px';

      const barFill = document.createElement('div');
      barFill.id = 'oddout-time-fill';
      barFill.style.height = '100%';
      barFill.style.width = '100%';
      barFill.style.background = 'var(--accent-primary)';
      barFill.style.transition = 'width 0.05s linear';
      barContainer.appendChild(barFill);
      body.appendChild(barContainer);

      // Round Indicator
      const indicator = document.createElement('div');
      indicator.className = 'progress-label';
      indicator.style.marginBottom = '16px';
      indicator.textContent = `Round ${this.currentTrial + 1} of ${this.totalTrials}`;
      body.appendChild(indicator);

      // Grid
      const grid = document.createElement('div');
      grid.className = 'oddout-grid';
      grid.style.gridTemplateColumns = `repeat(${this.gridSize}, 1fr)`;
      grid.style.gridTemplateRows = `repeat(${this.gridSize}, 1fr)`;

      const totalCells = this.gridSize * this.gridSize;
      
      for (let i = 0; i < totalCells; i++) {
        const cell = document.createElement('div');
        cell.id = `oddout-cell-${i}`;
        cell.className = 'oddout-cell';
        
        // Decide rotation angle
        const isOdd = (i === this.oddIndex);
        const rotationAngle = isOdd 
          ? (this.baseAngle + this.angleDiff) 
          : this.baseAngle;

        // Render an SVG needle icon inside the cell
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 40 40');
        svg.style.transform = `rotate(${rotationAngle}deg)`;
        
        // Draw compass needle
        svg.innerHTML = `
          <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="2"/>
          <line x1="20" y1="20" x2="20" y2="8" stroke="var(--accent-primary)" stroke-width="3" stroke-linecap="round"/>
          <circle cx="20" cy="20" r="3" fill="var(--accent-secondary)"/>
        `;
        
        cell.appendChild(svg);
        cell.addEventListener('click', () => this.handleCellTap(i));
        grid.appendChild(cell);
      }
      
      body.appendChild(grid);

    } else if (this.state === 'result') {
      const checkIcon = document.createElement('div');
      checkIcon.style.marginBottom = '16px';
      checkIcon.innerHTML = `<svg viewBox="0 0 24 24" width="64" height="64" fill="var(--accent-primary)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`;
      body.appendChild(checkIcon);

      const infoText = document.createElement('h3');
      infoText.textContent = 'Scanning Complete';
      infoText.style.marginBottom = '8px';
      body.appendChild(infoText);

      const details = document.createElement('p');
      details.style.textAlign = 'center';
      details.innerHTML = `Accuracy: <strong>${Math.round((this.correctCount / this.totalTrials) * 100)}%</strong> (${this.correctCount}/${this.totalTrials})<br>
        Grid Complexity: <strong>${this.gridSize}x${this.gridSize}</strong><br>
        Subtlety: <strong>${this.angleDiff.toFixed(1)}° difference</strong>`;
      body.appendChild(details);
    }

    card.appendChild(body);
    this.container.appendChild(card);
  }

  handleCellTap(index) {
    if (this.state !== 'playing') return;
    this.handleAnswer(index);
  }
}
