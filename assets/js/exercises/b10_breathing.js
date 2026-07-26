// B10. Box-Breathing Wind-Up / Wind-Down
import { BaseExercise } from './base.js';

export class BoxBreathingExercise extends BaseExercise {
  constructor() {
    super(
      'b10_breathing',
      'Box Breathing',
      'Regulates autonomic nervous system state and anchors focus'
    );
    this.totalDuration = 64; // 4 complete cycles of 16 seconds
    this.elapsedTime = 0;
    this.timerInterval = null;
    
    // Cycle state: 0 = Inhale, 1 = Hold (full), 2 = Exhale, 3 = Hold (empty)
    this.phase = 0; 
    this.phaseTimeRemaining = 4;
    this.phases = [
      { name: 'Breathe In', scale: 2.0, color: 'var(--accent-primary)' },
      { name: 'Hold', scale: 2.0, color: 'var(--accent-secondary)' },
      { name: 'Breathe Out', scale: 1.0, color: 'var(--accent-secondary)' },
      { name: 'Hold', scale: 1.0, color: 'var(--panel-border)' }
    ];
    this.pausedState = null;
  }

  start() {
    this.elapsedTime = 0;
    this.phase = 0;
    this.phaseTimeRemaining = 4;
    this.pausedState = null;
    this.clearTimers();

    this.render();
    
    // Core animation transition trigger
    setTimeout(() => {
      this.triggerPhaseAnimation();
    }, 100);

    this.timerInterval = setInterval(() => {
      this.tick();
    }, 1000);
  }

  tick() {
    this.elapsedTime++;
    this.phaseTimeRemaining--;

    if (this.phaseTimeRemaining <= 0) {
      // Move to next phase
      this.phase = (this.phase + 1) % 4;
      this.phaseTimeRemaining = 4;
      this.triggerPhaseAnimation();
    }

    this.updateDisplay();

    if (this.elapsedTime >= this.totalDuration) {
      this.finishExercise();
    }
  }

  stop() {
    this.clearTimers();
  }

  clearTimers() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  pause() {
    this.pausedState = 'playing';
    this.clearTimers();

    // Freeze breathing circle animation transition
    const innerCircle = document.getElementById('bb-circle-inner');
    if (innerCircle) {
      const computedStyle = window.getComputedStyle(innerCircle);
      const computedTransform = computedStyle.transform;
      innerCircle.style.transition = 'none';
      innerCircle.style.transform = computedTransform;
    }
  }

  resume() {
    if (this.pausedState === 'playing') {
      this.pausedState = null;

      // Resume transition scale with remaining time
      const innerCircle = document.getElementById('bb-circle-inner');
      if (innerCircle) {
        const currentPhase = this.phases[this.phase];
        const isTransitionPhase = (this.phase === 0 || this.phase === 2);
        
        // Re-apply remaining duration transition
        innerCircle.style.transition = isTransitionPhase 
          ? `transform ${this.phaseTimeRemaining}s linear` 
          : 'transform 0.5s ease-out';
        innerCircle.style.transform = `scale(${currentPhase.scale})`;
      }

      this.timerInterval = setInterval(() => {
        this.tick();
      }, 1000);
    }
  }

  triggerPhaseAnimation() {
    const outerCircle = document.getElementById('bb-circle-outer');
    const innerCircle = document.getElementById('bb-circle-inner');
    const label = document.getElementById('bb-phase-label');
    
    if (!outerCircle || !innerCircle) return;

    const currentPhase = this.phases[this.phase];
    
    // Update labels and colors
    if (label) {
      label.textContent = currentPhase.name;
      label.style.color = currentPhase.color;
    }

    outerCircle.style.borderColor = currentPhase.color;
    
    // Handle scaling, respecting prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    
    if (prefersReducedMotion) {
      // Fade opacity instead of scaling
      innerCircle.style.transform = 'scale(1.5)';
      innerCircle.style.opacity = this.phase === 0 || this.phase === 1 ? '1.0' : '0.3';
    } else {
      // Smooth scale transition over 4s for Inhale/Exhale
      const isTransitionPhase = (this.phase === 0 || this.phase === 2);
      innerCircle.style.transition = isTransitionPhase ? 'transform 4s linear' : 'transform 0.5s ease-out';
      innerCircle.style.transform = `scale(${currentPhase.scale})`;
      innerCircle.style.opacity = this.phase === 3 ? '0.3' : '0.85';
    }
  }

  updateDisplay() {
    const timeDisplay = document.getElementById('bb-countdown-text');
    const totalProgress = document.getElementById('bb-total-progress');
    
    if (timeDisplay) {
      timeDisplay.textContent = this.phaseTimeRemaining;
    }
    if (totalProgress) {
      totalProgress.textContent = `${Math.round((this.elapsedTime / this.totalDuration) * 100)}% Complete`;
    }
  }

  finishExercise() {
    this.clearTimers();
    this.container.innerHTML = '';
    
    const card = document.createElement('div');
    card.className = 'glass-panel exercise-card';
    
    const body = document.createElement('div');
    body.className = 'exercise-body';
    body.style.textAlign = 'center';
    
    const circle = document.createElement('div');
    circle.className = 'breathhold-circle-outer';
    circle.style.borderColor = 'var(--success)';
    
    const icon = document.createElement('div');
    icon.innerHTML = `<svg viewBox="0 0 24 24" width="60" height="60" fill="var(--success)"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>`;
    circle.appendChild(icon);
    body.appendChild(circle);

    const title = document.createElement('h3');
    title.textContent = 'Mind Anchored';
    title.style.marginBottom = '8px';
    body.appendChild(title);

    const desc = document.createElement('p');
    desc.textContent = 'Breathing cycle completed successfully.';
    body.appendChild(desc);
    
    card.appendChild(body);
    this.container.appendChild(card);

    // Complete automatically after 2s, box breathing performance is always 1.0 (satisfaction)
    setTimeout(() => {
      this.complete(1.0);
    }, 2000);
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

    // Outer Animated Circle
    const outerCircle = document.createElement('div');
    outerCircle.id = 'bb-circle-outer';
    outerCircle.className = 'breathing-circle-outer';

    // Inner Scale Circle
    const innerCircle = document.createElement('div');
    innerCircle.id = 'bb-circle-inner';
    innerCircle.className = 'breathing-circle-inner';
    outerCircle.appendChild(innerCircle);
    body.appendChild(outerCircle);

    // Phase Label
    const phaseLabel = document.createElement('div');
    phaseLabel.id = 'bb-phase-label';
    phaseLabel.className = 'breathing-phase-text';
    phaseLabel.textContent = 'Get Ready';
    body.appendChild(phaseLabel);

    // Phase Seconds Countdown
    const countdown = document.createElement('div');
    countdown.id = 'bb-countdown-text';
    countdown.className = 'breathing-countdown-text';
    countdown.textContent = '4';
    body.appendChild(countdown);

    // Total session progress indicator
    const totalProg = document.createElement('div');
    totalProg.id = 'bb-total-progress';
    totalProg.style.marginTop = '24px';
    totalProg.style.fontSize = '0.8rem';
    totalProg.style.color = 'var(--text-secondary)';
    totalProg.textContent = '0% Complete';
    body.appendChild(totalProg);

    card.appendChild(body);
    this.container.appendChild(card);
  }
}
