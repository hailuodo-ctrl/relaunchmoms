// B4. Schulte Table
import { BaseExercise } from './base.js';
import { DifficultyEngine } from '../difficulty.js';

export class SchulteExercise extends BaseExercise {
  constructor() {
    super(
      'b4_schulte',
      'Schulte Table',
      'Trains peripheral vision, visual scanning, and broad attention'
    );
    this.gridSize = 4; // 4x4, 5x5, 6x6
    this.numbers = [];
    this.nextTarget = 1;
    this.startTime = 0;
    this.elapsedTimeSoFar = 0;
    this.wrongTaps = 0;
    this.state = 'ready'; // 'ready', 'playing', 'result'
    this.pausedState = null;
  }

  start() {
    this.state = 'ready';
    this.nextTarget = 1;
    this.wrongTaps = 0;

    // Grid size scales with difficulty (4x4 to 6x6)
    this.gridSize = DifficultyEngine.getParameter(this.id, { minVal: 4, maxVal: 6, roundToInt: true });

    this.render();
  }

  stop() {
    // No timers to clean
  }

  pause() {
    this.pausedState = this.state;
    if (this.state === 'playing') {
      this.elapsedTimeSoFar += (Date.now() - this.startTime);
      const grid = this.container.querySelector('.schulte-grid');
      if (grid) grid.style.visibility = 'hidden';
    }
  }

  resume() {
    if (this.pausedState === 'playing') {
      this.state = 'playing';
      this.startTime = Date.now() - this.elapsedTimeSoFar;
      this.elapsedTimeSoFar = 0;
      const grid = this.container.querySelector('.schulte-grid');
      if (grid) grid.style.visibility = 'visible';
    }
  }

  startGame() {
    this.state = 'playing';
    this.nextTarget = 1;
    this.wrongTaps = 0;
    this.elapsedTimeSoFar = 0;

    // Generate and shuffle numbers
    const totalCells = this.gridSize * this.gridSize;
    this.numbers = [];
    for (let i = 1; i <= totalCells; i++) {
      this.numbers.push(i);
    }
    
    // Fisher-Yates Shuffle
    for (let i = this.numbers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.numbers[i], this.numbers[j]] = [this.numbers[j], this.numbers[i]];
    }

    this.render();
    this.startTime = Date.now();
  }

  handleCellTap(cellNum, cellElement) {
    if (this.state !== 'playing') return;

    if (cellNum === this.nextTarget) {
      // Correct tap!
      cellElement.style.background = 'rgba(34, 197, 94, 0.15)';
      cellElement.style.borderColor = 'var(--success)';
      cellElement.style.color = 'var(--success)';
      cellElement.style.opacity = '0.5';
      cellElement.style.cursor = 'default';
      
      this.nextTarget++;
      const nextTargetEl = document.getElementById('schulte-next-target');
      if (nextTargetEl) {
        nextTargetEl.textContent = this.nextTarget <= (this.gridSize * this.gridSize) ? this.nextTarget : 'Done';
      }

      if (this.nextTarget > (this.gridSize * this.gridSize)) {
        this.finishGame();
      }
    } else {
      // Incorrect tap
      if (cellElement.style.opacity !== '0.5') { // don't count taps on already solved cells
        this.wrongTaps++;
        cellElement.style.background = 'rgba(239, 68, 68, 0.15)';
        cellElement.style.borderColor = 'var(--error)';
        cellElement.style.color = 'var(--error)';
        
        // Reset colors after a brief flash
        setTimeout(() => {
          if (this.state === 'playing' && cellElement.style.opacity !== '0.5') {
            cellElement.style.background = '';
            cellElement.style.borderColor = '';
            cellElement.style.color = '';
          }
        }, 300);
      }
    }
  }

  finishGame() {
    this.state = 'result';
    const timeTaken = (Date.now() - this.startTime) / 1000;
    
    // 1.5s penalty per wrong tap
    const adjustedTime = timeTaken + (this.wrongTaps * 1.5);
    
    // Target time: 1.0s per cell for 4x4 (16s), 1.2s per cell for 5x5 (30s), 1.4s per cell for 6x6 (50s)
    const timePerCellTarget = this.gridSize === 4 ? 1.0 : (this.gridSize === 5 ? 1.2 : 1.4);
    const targetTime = (this.gridSize * this.gridSize) * timePerCellTarget;
    
    const performance = Math.max(0.0, Math.min(1.0, targetTime / adjustedTime));

    this.render();

    setTimeout(() => {
      this.complete(performance, {
        gridSize: `${this.gridSize}x${this.gridSize}`,
        timeTaken: timeTaken,
        wrongTaps: this.wrongTaps,
        adjustedTime: adjustedTime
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
      infoText.textContent = `Grid size: ${this.gridSize} x ${this.gridSize}`;
      body.appendChild(infoText);

      const descText = document.createElement('p');
      descText.style.textAlign = 'center';
      descText.style.marginBottom = '24px';
      descText.innerHTML = `Keep your eyes fixed on the <strong>center orange dot</strong>.<br>Locate and tap numbers <strong>1 to ${this.gridSize*this.gridSize}</strong> in order as fast as possible using your peripheral vision.`;
      body.appendChild(descText);

      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent = 'Start Exercise';
      btn.addEventListener('click', () => this.startGame());
      body.appendChild(btn);

    } else if (this.state === 'playing') {
      // Next target cue
      const targetCue = document.createElement('div');
      targetCue.style.marginBottom = '16px';
      targetCue.style.fontSize = '0.95rem';
      targetCue.innerHTML = `Look at center dot. Tap: <strong style="color:var(--accent-primary);" id="schulte-next-target">1</strong>`;
      body.appendChild(targetCue);

      // Schulte Grid
      const grid = document.createElement('div');
      grid.className = 'schulte-grid';
      grid.style.gridTemplateColumns = `repeat(${this.gridSize}, 1fr)`;
      grid.style.gridTemplateRows = `repeat(${this.gridSize}, 1fr)`;

      this.numbers.forEach(num => {
        const cell = document.createElement('div');
        cell.className = 'schulte-cell';
        cell.textContent = num;
        cell.addEventListener('click', () => this.handleCellTap(num, cell));
        grid.appendChild(cell);
      });

      // Central fixation dot
      const centerDot = document.createElement('div');
      centerDot.className = 'schulte-center-dot';
      grid.appendChild(centerDot);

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

      const totalCells = this.gridSize * this.gridSize;
      const lastSession = this.numbers; // dummy

      // Fetch actual stats from results
      const timeTaken = (Date.now() - this.startTime) / 1000;

      const details = document.createElement('p');
      details.style.textAlign = 'center';
      details.innerHTML = `Grid Size: <strong>${this.gridSize}x${this.gridSize} (${totalCells} cells)</strong><br>
        Time: <strong>${timeTaken.toFixed(1)}s</strong><br>
        Misses: <strong>${this.wrongTaps}</strong>`;
      body.appendChild(details);
    }

    card.appendChild(body);
    this.container.appendChild(card);
  }
}
