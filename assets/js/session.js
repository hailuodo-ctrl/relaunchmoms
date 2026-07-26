// Morning Mind Session Coordinator Module
import { DB } from './db.js';

// Import Exercises
import { BreathHoldingExercise } from './exercises/b0_breathhold.js';
import { ReverseReadingExercise } from './exercises/a1_reverse.js';
import { RotatingTextExercise } from './exercises/a2_rotating.js';
import { RsvpspeedReadingExercise } from './exercises/a3_rsvp.js';
import { DualNBackExercise } from './exercises/b1_nback.js';
import { StroopExercise } from './exercises/b2_stroop.js';
import { MentalRotationExercise } from './exercises/b3_rotation.js';
import { SchulteExercise } from './exercises/b4_schulte.js';
import { MirrorReadingExercise } from './exercises/b5_mirror.js';
import { CrossLateralTapExercise } from './exercises/b6_cross.js';
import { MentalMathExercise } from './exercises/b7_math.js';
import { OddOneOutExercise } from './exercises/b8_oddout.js';
import { SpatialMemoryExercise } from './exercises/b9_spatial.js';
import { BoxBreathingExercise } from './exercises/b10_breathing.js';

// Seedable PRNG (Linear Congruential Generator)
function seedRandom(seedStr) {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = seedStr.charCodeAt(i) + ((hash << 5) - hash);
  }
  return function() {
    hash = (hash * 1664525 + 1013904223) % 4294967296;
    return (hash >>> 0) / 4294967296;
  };
}

export const SessionCoordinator = {
  // Map exercise ID to class constructor
  exerciseMap: {
    'b0_breathhold': BreathHoldingExercise,
    'a1_reverse': ReverseReadingExercise,
    'a2_rotating': RotatingTextExercise,
    'a3_rsvp': RsvpspeedReadingExercise,
    'b1_nback': DualNBackExercise,
    'b2_stroop': StroopExercise,
    'b3_rotation': MentalRotationExercise,
    'b4_schulte': SchulteExercise,
    'b5_mirror': MirrorReadingExercise,
    'b6_cross': CrossLateralTapExercise,
    'b7_math': MentalMathExercise,
    'b8_oddout': OddOneOutExercise,
    'b9_spatial': SpatialMemoryExercise,
    'b10_breathing': BoxBreathingExercise
  },

  activeSession: null,
  currentStepIdx: 0,
  sessionScoreLog: [],
  sessionTimer: null,
  sessionElapsedSec: 0,
  transitionTimer: null,
  currentExerciseInstance: null,
  onSessionCompleteCallback: null,

  /**
   * Generates today's exercise sequence using the date as a random seed.
   * @returns {array} List of exercise IDs
   */
  generateTodayLineup() {
    const settings = DB.getSettings();
    const enabled = settings.enabledExercises || [];
    
    const todayStr = DB.getTodayDateString();
    const rand = seedRandom(todayStr);

    const lineup = [];

    // 1. B0 is ALWAYS first (5 rounds breath-holding)
    lineup.push('b0_breathhold');

    // 2. B10 Box-Breathing (Open)
    lineup.push('b10_breathing');

    // Filter Group A and B based on enabled settings
    const groupAPool = ['a1_reverse', 'a2_rotating', 'a3_rsvp'].filter(id => enabled.includes(id));
    const groupBPool = [
      'b1_nback', 'b2_stroop', 'b3_rotation', 'b4_schulte',
      'b5_mirror', 'b6_cross', 'b7_math', 'b8_oddout', 'b9_spatial'
    ].filter(id => enabled.includes(id));

    // Combine for selection
    const chosenA = groupAPool.length > 0 ? groupAPool[Math.floor(rand() * groupAPool.length)] : null;
    
    // 3. One from Group A
    if (chosenA) {
      lineup.push(chosenA);
    }

    // 4. 3 rotating exercises from the rest of enabled exercises
    // Merge both pools, exclude already chosen Group A exercise
    const remainingPool = [...groupAPool, ...groupBPool].filter(id => id !== chosenA && id !== 'b0_breathhold');
    
    // Shuffle the remaining pool deterministically using seed
    const shuffledRemaining = [...remainingPool];
    for (let i = shuffledRemaining.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [shuffledRemaining[i], shuffledRemaining[j]] = [shuffledRemaining[j], shuffledRemaining[i]];
    }

    // Take up to 3 exercises (or 4 if length of session is set to 20 minutes)
    // 10 mins: 2 exercises, 15 mins: 3 exercises, 20 mins: 4 exercises
    let rotCount = 3;
    if (settings.sessionLength === 10) rotCount = 2;
    if (settings.sessionLength === 20) rotCount = 4;

    const rotated = shuffledRemaining.slice(0, rotCount);
    rotated.forEach(id => lineup.push(id));

    // 5. B10 Box-Breathing (Close)
    lineup.push('b10_breathing');

    return lineup;
  },

  isPaused: false,
  inTransition: false,
  transitionTimeLeft: 6,

  /**
   * Starts a new session.
   * @param {HTMLElement} container View element to render exercises into
   * @param {function} onCompleteCallback Fired when entire session completes
   */
  startSession(container, onCompleteCallback) {
    this.container = container;
    this.onCompleteCallback = onCompleteCallback;
    this.activeSession = this.generateTodayLineup();
    this.currentStepIdx = 0;
    this.sessionScoreLog = [];
    this.isPaused = false;
    this.inTransition = false;
    this.transitionTimeLeft = 6;
    
    // Session overall timer
    this.sessionElapsedSec = 0;
    if (this.sessionTimer) clearInterval(this.sessionTimer);
    this.sessionTimer = setInterval(() => {
      this.sessionElapsedSec++;
      this.updateSessionTimerUI();
    }, 1000);

    // Bind Controls
    this.bindRunnerControls();

    this.runNextStep();
  },

  stopSession() {
    this.isPaused = false;
    this.inTransition = false;
    if (this.sessionTimer) {
      clearInterval(this.sessionTimer);
      this.sessionTimer = null;
    }
    if (this.transitionTimer) {
      clearInterval(this.transitionTimer);
      this.transitionTimer = null;
    }
    if (this.currentExerciseInstance) {
      this.currentExerciseInstance.stop();
      this.currentExerciseInstance = null;
    }
    this.unbindRunnerControls();
  },

  bindRunnerControls() {
    const pauseBtn = document.getElementById('btn-pause-session');
    const skipBtn = document.getElementById('btn-skip-session');
    const resumeBtn = document.getElementById('btn-resume-session');

    if (pauseBtn) {
      this.onPauseClick = () => this.pauseSession();
      pauseBtn.addEventListener('click', this.onPauseClick);
    }
    if (skipBtn) {
      this.onSkipClick = () => this.skipExercise();
      skipBtn.addEventListener('click', this.onSkipClick);
    }
    if (resumeBtn) {
      this.onResumeClick = () => this.resumeSession();
      resumeBtn.addEventListener('click', this.onResumeClick);
    }
  },

  unbindRunnerControls() {
    const pauseBtn = document.getElementById('btn-pause-session');
    const skipBtn = document.getElementById('btn-skip-session');
    const resumeBtn = document.getElementById('btn-resume-session');

    if (pauseBtn && this.onPauseClick) {
      pauseBtn.removeEventListener('click', this.onPauseClick);
    }
    if (skipBtn && this.onSkipClick) {
      skipBtn.removeEventListener('click', this.onSkipClick);
    }
    if (resumeBtn && this.onResumeClick) {
      resumeBtn.removeEventListener('click', this.onResumeClick);
    }

    const overlay = document.getElementById('runner-pause-overlay');
    if (overlay) overlay.style.display = 'none';
  },

  pauseSession() {
    if (this.isPaused) return;
    this.isPaused = true;

    // Pause session timer
    if (this.sessionTimer) {
      clearInterval(this.sessionTimer);
      this.sessionTimer = null;
    }

    // Pause transition timer if active
    if (this.inTransition && this.transitionTimer) {
      clearInterval(this.transitionTimer);
      this.transitionTimer = null;
    }

    // Pause active exercise
    if (!this.inTransition && this.currentExerciseInstance && typeof this.currentExerciseInstance.pause === 'function') {
      this.currentExerciseInstance.pause();
    }

    // Show Pause Overlay
    const overlay = document.getElementById('runner-pause-overlay');
    if (overlay) overlay.style.display = 'flex';
  },

  resumeSession() {
    if (!this.isPaused) return;
    this.isPaused = false;

    // Hide Pause Overlay
    const overlay = document.getElementById('runner-pause-overlay');
    if (overlay) overlay.style.display = 'none';

    // Resume session timer
    if (!this.sessionTimer) {
      this.sessionTimer = setInterval(() => {
        this.sessionElapsedSec++;
        this.updateSessionTimerUI();
      }, 1000);
    }

    // Resume transition or exercise
    if (this.inTransition) {
      this.startTransitionCountdown();
    } else if (this.currentExerciseInstance && typeof this.currentExerciseInstance.resume === 'function') {
      this.currentExerciseInstance.resume();
    }
  },

  skipExercise() {
    if (!this.currentExerciseInstance) return;

    if (this.isPaused) {
      this.resumeSession();
    }

    // Stop current exercise
    this.currentExerciseInstance.stop();

    if (this.transitionTimer) {
      clearInterval(this.transitionTimer);
      this.transitionTimer = null;
    }

    // Log skipped score of 0.0
    this.sessionScoreLog.push({
      id: this.currentExerciseInstance.id,
      name: this.currentExerciseInstance.name,
      score: 0.0,
      skipped: true
    });

    this.currentStepIdx++;
    this.inTransition = false;
    this.runNextStep();
  },

  updateSessionTimerUI() {
    const timerText = document.getElementById('runner-timer-display');
    if (timerText) {
      const mins = String(Math.floor(this.sessionElapsedSec / 60)).padStart(2, '0');
      const secs = String(this.sessionElapsedSec % 60).padStart(2, '0');
      timerText.textContent = `${mins}:${secs}`;
    }
  },

  runNextStep() {
    if (this.currentStepIdx >= this.activeSession.length) {
      this.finishSession();
      return;
    }

    // Update overall progress bar
    const progressFill = document.getElementById('runner-progress-fill');
    if (progressFill) {
      const pct = (this.currentStepIdx / this.activeSession.length) * 100;
      progressFill.style.width = `${pct}%`;
    }

    const exId = this.activeSession[this.currentStepIdx];
    const ExClass = this.exerciseMap[exId];
    
    if (!ExClass) {
      console.error(`Exercise not found: ${exId}`);
      this.currentStepIdx++;
      this.runNextStep();
      return;
    }

    // Instantiate exercise
    this.currentExerciseInstance = new ExClass();

    if (this.currentStepIdx === 0) {
      // Start B0 directly
      this.loadAndStartExercise();
    } else {
      this.showTransitionCard();
    }
  },

  showTransitionCard() {
    this.container.innerHTML = '';
    this.inTransition = true;
    this.transitionTimeLeft = 6;
    
    const nextEx = this.currentExerciseInstance;
    
    const card = document.createElement('div');
    card.className = 'glass-panel transition-card';

    const prep = document.createElement('p');
    prep.className = 'progress-label';
    prep.textContent = `Coming Up next (${this.currentStepIdx + 1}/${this.activeSession.length})`;
    card.appendChild(prep);

    const title = document.createElement('h2');
    title.className = 'transition-title';
    title.textContent = nextEx.name;
    card.appendChild(title);

    const desc = document.createElement('p');
    desc.className = 'transition-desc';
    desc.textContent = nextEx.caption;
    card.appendChild(desc);

    const countDiv = document.createElement('div');
    countDiv.className = 'transition-countdown';
    
    const countVal = document.createElement('span');
    countVal.id = 'transition-count-span';
    countVal.textContent = this.transitionTimeLeft;
    countDiv.appendChild(countVal);
    card.appendChild(countDiv);

    this.container.appendChild(card);

    this.startTransitionCountdown();
  },

  startTransitionCountdown() {
    if (this.transitionTimer) clearInterval(this.transitionTimer);
    
    this.transitionTimer = setInterval(() => {
      this.transitionTimeLeft--;
      const countVal = document.getElementById('transition-count-span');
      if (countVal) countVal.textContent = this.transitionTimeLeft;
      
      if (this.transitionTimeLeft <= 0) {
        clearInterval(this.transitionTimer);
        this.transitionTimer = null;
        this.inTransition = false;
        this.loadAndStartExercise();
      }
    }, 1000);
  },

  loadAndStartExercise() {
    const nextEx = this.currentExerciseInstance;
    this.inTransition = false;
    
    nextEx.init(this.container, (result) => {
      // onComplete callback from exercise
      this.sessionScoreLog.push(result);
      
      // Advance to next exercise
      this.currentStepIdx++;
      this.runNextStep();
    });

    nextEx.start();
  },

  finishSession() {
    this.stopSession();

    // Update progress fill to 100%
    const progressFill = document.getElementById('runner-progress-fill');
    if (progressFill) {
      progressFill.style.width = '100%';
    }

    // Save session logs in database
    DB.logSession(this.sessionScoreLog);

    if (this.onSessionCompleteCallback) {
      this.onSessionCompleteCallback(this.sessionScoreLog, this.sessionElapsedSec);
    }
  }
};
