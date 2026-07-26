// B0. Breath-Holding Rounds (Session Opener)
import { BaseExercise } from './base.js';

export class BreathHoldingExercise extends BaseExercise {
  constructor() {
    super(
      'b0_breathhold',
      'Breath-Holding Rounds',
      'Wakes up the body and clears morning sleep inertia'
    );
    this.currentRound = 1;
    this.totalRounds = 5;
    this.holdTimes = [];
    
    // State machine: 'ready', 'holding', 'recovery'
    this.state = 'ready'; 
    this.startTime = 0;
    this.elapsedTime = 0;
    this.timerInterval = null;
    this.recoveryTimeout = null;
    this.recoveryTimer = null;
    this.recoveryTimeRemaining = 10;
    
    this.pausedState = null;
  }

  start() {
    this.currentRound = 1;
    this.holdTimes = [];
    this.state = 'ready';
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
    if (this.recoveryTimeout) {
      clearTimeout(this.recoveryTimeout);
      this.recoveryTimeout = null;
    }
    if (this.recoveryTimer) {
      clearInterval(this.recoveryTimer);
      this.recoveryTimer = null;
    }
  }

  pause() {
    this.pausedState = this.state;
    if (this.state === 'holding') {
      this.clearTimers();
    } else if (this.state === 'recovery') {
      this.clearTimers();
    }
  }

  resume() {
    if (this.pausedState === 'holding') {
      this.state = 'holding';
      this.startTime = Date.now() - (this.elapsedTime * 1000);
      this.timerInterval = setInterval(() => {
        this.elapsedTime = (Date.now() - this.startTime) / 1000;
        this.updateTimerDisplay();
      }, 100);
    } else if (this.pausedState === 'recovery') {
      this.state = 'recovery';
      
      this.recoveryTimer = setInterval(() => {
        this.recoveryTimeRemaining--;
        const displaySec = document.getElementById('bh-countdown-sec');
        if (displaySec) {
          displaySec.textContent = this.recoveryTimeRemaining;
        }
      }, 1000);

      this.recoveryTimeout = setTimeout(() => {
        this.clearTimers();
        this.currentRound++;
        this.state = 'ready';
        this.render();
      }, this.recoveryTimeRemaining * 1000);
    }
  }

  startHold() {
    this.state = 'holding';
    this.startTime = Date.now();
    this.elapsedTime = 0;
    
    this.timerInterval = setInterval(() => {
      this.elapsedTime = (Date.now() - this.startTime) / 1000;
      this.updateTimerDisplay();
    }, 100);

    this.render();
  }

  stopHold() {
    this.clearTimers();
    const finalTime = parseFloat(this.elapsedTime.toFixed(1));
    this.holdTimes.push(finalTime);
    
    if (this.currentRound >= this.totalRounds) {
      // Completed all 5 rounds
      this.finishExercise();
    } else {
      // Go to recovery
      this.startRecovery();
    }
  }

  startRecovery() {
    this.state = 'recovery';
    this.recoveryTimeRemaining = 10; // 10-second recovery
    
    this.recoveryTimer = setInterval(() => {
      this.recoveryTimeRemaining--;
      const displaySec = document.getElementById('bh-countdown-sec');
      if (displaySec) {
        displaySec.textContent = this.recoveryTimeRemaining;
      }
    }, 1000);

    this.recoveryTimeout = setTimeout(() => {
      this.clearTimers();
      this.currentRound++;
      this.state = 'ready';
      this.render();
    }, 10000);

    this.render();
  }

  finishExercise() {
    this.state = 'completed';
    this.render();
    
    // Save results in localStorage
    const bestHold = Math.max(...this.holdTimes);
    const avgHold = parseFloat((this.holdTimes.reduce((a, b) => a + b, 0) / this.totalRounds).toFixed(1));
    
    // We log 1.0 (100% completion performance)
    setTimeout(() => {
      this.complete(1.0, {
        holdTimes: this.holdTimes,
        bestHold: bestHold,
        avgHold: avgHold
      });
    }, 3000);
  }

  updateTimerDisplay() {
    const display = document.getElementById('bh-timer-text');
    if (display) {
      display.textContent = this.elapsedTime.toFixed(1) + 's';
    }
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

    // Round Indicator
    const roundIndicator = document.createElement('div');
    roundIndicator.className = 'lineup-num';
    roundIndicator.style.width = 'auto';
    roundIndicator.style.height = 'auto';
    roundIndicator.style.padding = '6px 16px';
    roundIndicator.style.borderRadius = '20px';
    roundIndicator.style.marginBottom = '20px';
    roundIndicator.style.fontSize = '0.9rem';
    
    if (this.state === 'completed') {
      roundIndicator.textContent = 'Completed';
    } else {
      roundIndicator.textContent = `Round ${this.currentRound} of ${this.totalRounds}`;
    }
    body.appendChild(roundIndicator);

    if (this.state === 'ready') {
      // Outer Circle
      const circle = document.createElement('div');
      circle.className = 'breathhold-circle-outer';
      
      const timerText = document.createElement('div');
      timerText.id = 'bh-timer-text';
      timerText.className = 'breathhold-timer';
      timerText.textContent = '0.0s';
      circle.appendChild(timerText);
      body.appendChild(circle);

      // Button
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.style.width = '100%';
      btn.style.maxWidth = '240px';
      btn.textContent = 'Start Hold';
      btn.addEventListener('click', () => this.startHold());
      body.appendChild(btn);

      // Safety Line
      const safety = document.createElement('div');
      safety.className = 'safety-note';
      safety.textContent = 'Only hold as long as feels comfortable. Never push to discomfort. Skip if pregnant or if you have heart/respiratory conditions.';
      body.appendChild(safety);

    } else if (this.state === 'holding') {
      // Outer Circle with holding pulse
      const circle = document.createElement('div');
      circle.className = 'breathhold-circle-outer holding';
      
      const timerText = document.createElement('div');
      timerText.id = 'bh-timer-text';
      timerText.className = 'breathhold-timer';
      timerText.textContent = this.elapsedTime.toFixed(1) + 's';
      circle.appendChild(timerText);
      body.appendChild(circle);

      // Instruction
      const instruction = document.createElement('div');
      instruction.className = 'breathhold-instruction';
      instruction.textContent = 'Holding breath...';
      body.appendChild(instruction);

      // Button
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.style.width = '100%';
      btn.style.maxWidth = '240px';
      btn.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
      btn.style.boxShadow = '0 4px 15px rgba(239, 68, 68, 0.2)';
      btn.style.color = '#ffffff';
      btn.textContent = 'Stop Hold';
      btn.addEventListener('click', () => this.stopHold());
      body.appendChild(btn);

    } else if (this.state === 'recovery') {
      // Outer Circle
      const circle = document.createElement('div');
      circle.className = 'breathhold-circle-outer';
      circle.style.borderColor = 'var(--success)';
      circle.style.boxShadow = 'none';
      
      const timerText = document.createElement('div');
      timerText.id = 'bh-countdown-sec';
      timerText.className = 'breathhold-timer';
      timerText.style.color = 'var(--success)';
      timerText.textContent = this.recoveryTimeRemaining;
      circle.appendChild(timerText);
      body.appendChild(circle);

      // Instruction
      const instruction = document.createElement('div');
      instruction.className = 'breathhold-instruction';
      instruction.style.color = 'var(--success)';
      instruction.textContent = 'Recovery: breathe normally';
      body.appendChild(instruction);

      // Disabled Button for visual feedback
      const btn = document.createElement('button');
      btn.className = 'btn btn-secondary';
      btn.style.width = '100%';
      btn.style.maxWidth = '240px';
      btn.disabled = true;
      btn.textContent = 'Resting...';
      body.appendChild(btn);

    } else if (this.state === 'completed') {
      // Outer Circle
      const circle = document.createElement('div');
      circle.className = 'breathhold-circle-outer';
      circle.style.borderColor = 'var(--success)';
      
      const icon = document.createElement('div');
      icon.innerHTML = `<svg viewBox="0 0 24 24" width="60" height="60" fill="var(--success)"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>`;
      circle.appendChild(icon);
      body.appendChild(circle);

      // Summary
      const summaryTitle = document.createElement('h3');
      summaryTitle.textContent = 'Breathing Session Complete';
      summaryTitle.style.marginBottom = '8px';
      body.appendChild(summaryTitle);

      const summaryDetails = document.createElement('p');
      summaryDetails.style.textAlign = 'center';
      summaryDetails.innerHTML = `Hold times: ${this.holdTimes.map(t => t + 's').join(', ')}<br><strong>Best Round: ${Math.max(...this.holdTimes)}s</strong>`;
      body.appendChild(summaryDetails);
    }

    card.appendChild(body);
    this.container.appendChild(card);
  }
}
