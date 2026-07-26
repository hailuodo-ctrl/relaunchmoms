// B9. Spatial Memory Flash (Corsi-style recall)
import { BaseExercise } from './base.js';
import { DifficultyEngine } from '../difficulty.js';

export class SpatialMemoryExercise extends BaseExercise {
  constructor() {
    super(
      'b9_spatial',
      'Spatial Memory Flash',
      'Exercises spatial recall and working memory in the hippocampus'
    );
    this.totalTrials = 5;
    this.currentTrial = 0;
    this.results = []; // array of scores (0 to 1 per trial)
    
    this.gridSize = 3; // 3x3 or 4x4
    this.numFlashCells = 3; // number of cells to remember
    this.flashDuration = 1.5; // seconds (2.0s down to 0.8s)
    
    this.targetCells = []; // indices of cells that lit up
    this.userCells = []; // indices of cells tapped by user
    
    this.flashTimeout = null;
    this.state = 'ready'; // 'ready', 'flashing', 'recalling', 'feedback', 'result'
    
    // Timing states
    this.flashStartTime = 0;
    this.flashElapsed = 0;
    this.pausedState = null;
  }

  start() {
    this.state = 'ready';
    this.currentTrial = 0;
    this.results = [];
    this.clearTimers();

    // Set difficulty parameters based on skill level
    this.gridSize = DifficultyEngine.getParameter(this.id, { minVal: 3, maxVal: 4, roundToInt: true });
    this.numFlashCells = DifficultyEngine.getParameter(this.id, { minVal: 3, maxVal: 6, roundToInt: true });
    this.flashDuration = DifficultyEngine.getParameter(this.id, { minVal: 2.0, maxVal: 0.8, roundToInt: false });

    // Sanity clamp: flash cells cannot exceed total grid cells minus 1
    const totalCells = this.gridSize * this.gridSize;
    if (this.numFlashCells >= totalCells) {
      this.numFlashCells = totalCells - 2;
    }

    this.render();
  }

  stop() {
    this.clearTimers();
  }

  clearTimers() {
    if (this.flashTimeout) {
      clearTimeout(this.flashTimeout);
      this.flashTimeout = null;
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
    if (this.state === 'flashing') {
      this.clearTimers();
      this.flashElapsed += (performance.now() - this.flashStartTime);
      const grid = this.container.querySelector('.spatial-grid');
      if (grid) grid.style.visibility = 'hidden';
    } else if (this.state === 'recalling') {
      const grid = this.container.querySelector('.spatial-grid');
      if (grid) grid.style.visibility = 'hidden';
    }
  }

  resume() {
    if (this.pausedState === 'flashing') {
      this.state = 'flashing';
      this.flashStartTime = performance.now() - this.flashElapsed;
      const grid = this.container.querySelector('.spatial-grid');
      if (grid) grid.style.visibility = 'visible';
      
      const remainingTime = (this.flashDuration * 1000) - this.flashElapsed;
      this.flashTimeout = setTimeout(() => {
        this.state = 'recalling';
        this.render();
      }, remainingTime);
    } else if (this.pausedState === 'recalling') {
      this.state = 'recalling';
      const grid = this.container.querySelector('.spatial-grid');
      if (grid) grid.style.visibility = 'visible';
    }
  }

  nextTrial() {
    this.clearTimers();
    this.flashElapsed = 0;
    this.userCells = [];

    if (this.currentTrial >= this.totalTrials) {
      this.finishTask();
      return;
    }

    // Generate random distinct target cells
    const totalCells = this.gridSize * this.gridSize;
    this.targetCells = [];
    while (this.targetCells.length < this.numFlashCells) {
      const idx = Math.floor(Math.random() * totalCells);
      if (!this.targetCells.includes(idx)) {
        this.targetCells.push(idx);
      }
    }

    this.state = 'flashing';
    this.render();

    // Flash timer
    this.flashStartTime = performance.now();
    this.flashTimeout = setTimeout(() => {
      this.state = 'recalling';
      this.render();
    }, this.flashDuration * 1000);
  }

  handleCellTap(index) {
    if (this.state !== 'recalling') return;
    
    // Ignore double taps on same cell
    if (this.userCells.includes(index)) return;

    this.userCells.push(index);
    
    // Highlight tapped cell immediately
    const cell = document.getElementById(`spatial-cell-${index}`);
    if (cell) {
      cell.classList.add('lit');
      cell.style.background = 'rgba(255,255,255,0.15)';
    }

    if (this.userCells.length === this.numFlashCells) {
      this.evaluateTrial();
    }
  }

  evaluateTrial() {
    this.state = 'feedback';
    
    // Calculate correct taps
    let matches = 0;
    this.userCells.forEach(idx => {
      if (this.targetCells.includes(idx)) {
        matches++;
      }
    });

    const score = matches / this.numFlashCells;
    this.results.push(score);

    // Show correct / incorrect highlights
    // Green for correct selections, Red for incorrect selections, Amber for missed targets
    for (let i = 0; i < this.gridSize * this.gridSize; i++) {
      const cell = document.getElementById(`spatial-cell-${i}`);
      if (cell) {
        cell.classList.remove('lit');
        cell.style.background = '';
        
        const isTarget = this.targetCells.includes(i);
        const isUserTapped = this.userCells.includes(i);
        
        if (isTarget && isUserTapped) {
          cell.style.borderColor = 'var(--success)';
          cell.style.background = 'rgba(34, 197, 94, 0.15)';
        } else if (!isTarget && isUserTapped) {
          cell.style.borderColor = 'var(--error)';
          cell.style.background = 'rgba(239, 68, 68, 0.15)';
        } else if (isTarget && !isUserTapped) {
          cell.style.borderColor = 'var(--accent-primary)';
          cell.style.background = 'rgba(242, 166, 90, 0.1)';
        }
      }
    }

    setTimeout(() => {
      this.currentTrial++;
      this.nextTrial();
    }, 1200);
  }

  finishTask() {
    this.state = 'result';
    this.clearTimers();

    const sumScore = this.results.reduce((a, b) => a + b, 0);
    const performance = this.totalTrials > 0 ? (sumScore / this.totalTrials) : 0.0;

    this.render();

    setTimeout(() => {
      this.complete(performance, {
        accuracy: performance,
        gridSize: `${this.gridSize}x${this.gridSize}`,
        numFlashCells: this.numFlashCells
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
      infoText.textContent = `Pattern Flash: ${this.totalTrials} Trials`;
      body.appendChild(infoText);

      const descText = document.createElement('p');
      descText.style.textAlign = 'center';
      descText.style.marginBottom = '24px';
      descText.innerHTML = `Memorize the locations of the <strong>${this.numFlashCells} highlighted cells</strong>.<br>They will flash for <strong>${this.flashDuration.toFixed(1)}s</strong>, then disappear. Tap to reproduce them.`;
      body.appendChild(descText);

      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent = 'Start Memory Test';
      btn.addEventListener('click', () => this.startTask());
      body.appendChild(btn);

    } else if (this.state === 'flashing' || this.state === 'recalling' || this.state === 'feedback') {
      // Trial Indicator
      const indicator = document.createElement('div');
      indicator.className = 'progress-label';
      indicator.style.marginBottom = '16px';
      
      if (this.state === 'flashing') {
        indicator.textContent = `MEMORIZE... (Trial ${this.currentTrial + 1} of ${this.totalTrials})`;
        indicator.style.color = 'var(--accent-primary)';
      } else if (this.state === 'recalling') {
        indicator.textContent = `TAP REMEMBERED TILES (${this.userCells.length}/${this.numFlashCells})`;
        indicator.style.color = 'var(--text-primary)';
      } else {
        indicator.textContent = 'FEEDBACK';
      }
      body.appendChild(indicator);

      // Grid
      const grid = document.createElement('div');
      grid.className = 'spatial-grid';
      grid.style.gridTemplateColumns = `repeat(${this.gridSize}, 1fr)`;
      grid.style.gridTemplateRows = `repeat(${this.gridSize}, 1fr)`;

      const totalCells = this.gridSize * this.gridSize;
      for (let i = 0; i < totalCells; i++) {
        const cell = document.createElement('div');
        cell.id = `spatial-cell-${i}`;
        cell.className = 'spatial-cell';
        
        // Highlight cell during flashing state
        if (this.state === 'flashing' && this.targetCells.includes(i)) {
          cell.classList.add('lit');
        }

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
      infoText.textContent = 'Memory Check Complete';
      infoText.style.marginBottom = '8px';
      body.appendChild(infoText);

      const sumScore = this.results.reduce((a, b) => a + b, 0);
      const performance = this.totalTrials > 0 ? (sumScore / this.totalTrials) : 0.0;

      const details = document.createElement('p');
      details.style.textAlign = 'center';
      details.innerHTML = `Accuracy: <strong>${Math.round(performance * 100)}%</strong><br>
        Grid Size: <strong>${this.gridSize}x${this.gridSize}</strong><br>
        Average tiles to remember: <strong>${this.numFlashCells}</strong>`;
      body.appendChild(details);
    }

    card.appendChild(body);
    this.container.appendChild(card);
  }
}
