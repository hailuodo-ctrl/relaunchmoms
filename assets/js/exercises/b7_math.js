// B7. Rapid Number Bonds / Mental Math Sprint
import { BaseExercise } from './base.js';
import { DifficultyEngine } from '../difficulty.js';

export class MentalMathExercise extends BaseExercise {
  constructor() {
    super(
      'b7_math',
      'Mental Math Sprint',
      'Exercises parietal number processing and fast memory retrieval'
    );
    this.totalQuestions = 10;
    this.currentQ = 0;
    this.correctCount = 0;
    this.results = []; // array of { correct, rt }
    
    this.operandA = 0;
    this.operandB = 0;
    this.operator = '+';
    this.correctAnswer = 0;
    this.userAnswer = '';
    
    this.timeLimit = 4.0; // seconds per question
    this.qStartTime = 0;
    this.qElapsed = 0;
    this.timerInterval = null;
    this.timerTimeout = null;
    
    this.state = 'ready'; // 'ready', 'playing', 'result'
    this.pausedState = null;
  }

  start() {
    this.state = 'ready';
    this.currentQ = 0;
    this.correctCount = 0;
    this.results = [];
    this.clearTimers();

    // Time limit decreases with skill level (from 5.0s down to 2.2s)
    this.timeLimit = DifficultyEngine.getParameter(this.id, { minVal: 5.0, maxVal: 2.2, roundToInt: false });

    this.render();
  }

  stop() {
    this.clearTimers();
    window.removeEventListener('keydown', this.boundKeyPress);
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

  generateQuestion() {
    const skill = DifficultyEngine.getParameter(this.id, { minVal: 0, maxVal: 1, roundToInt: false });
    
    // Determine difficulty tier
    if (skill < 0.25) {
      // Tier 1: Single-digit addition and subtraction (e.g., 3 + 5, 9 - 4)
      this.operator = Math.random() < 0.5 ? '+' : '-';
      if (this.operator === '+') {
        this.operandA = Math.floor(Math.random() * 8) + 1; // 1-8
        this.operandB = Math.floor(Math.random() * 8) + 1; // 1-8
        this.correctAnswer = this.operandA + this.operandB;
      } else {
        this.operandA = Math.floor(Math.random() * 8) + 2; // 2-9
        this.operandB = Math.floor(Math.random() * (this.operandA - 1)) + 1; // ensures positive result
        this.correctAnswer = this.operandA - this.operandB;
      }
    } else if (skill < 0.50) {
      // Tier 2: Double-digit addition/subtraction without carrying (e.g., 12 + 5, 28 - 6)
      this.operator = Math.random() < 0.5 ? '+' : '-';
      if (this.operator === '+') {
        this.operandA = Math.floor(Math.random() * 20) + 10; // 10-29
        this.operandB = Math.floor(Math.random() * 9) + 1; // 1-9 (avoid carry)
        // ensure units sum < 10
        const unitsA = this.operandA % 10;
        if (unitsA + this.operandB >= 10) {
          this.operandB = 9 - unitsA;
        }
        this.correctAnswer = this.operandA + this.operandB;
      } else {
        this.operandA = Math.floor(Math.random() * 30) + 10; // 10-39
        this.operandB = Math.floor(Math.random() * 9) + 1; // 1-9
        // ensure units subtraction positive
        const unitsA = this.operandA % 10;
        if (unitsA < this.operandB) {
          this.operandB = unitsA;
        }
        if (this.operandB === 0) this.operandB = 1;
        this.correctAnswer = this.operandA - this.operandB;
      }
    } else if (skill < 0.75) {
      // Tier 3: Single-digit multiplication (e.g., 6 * 7) and double-digit carry
      this.operator = Math.random() < 0.6 ? '*' : '+';
      if (this.operator === '*') {
        this.operandA = Math.floor(Math.random() * 8) + 2; // 2-9
        this.operandB = Math.floor(Math.random() * 8) + 2; // 2-9
        this.correctAnswer = this.operandA * this.operandB;
      } else {
        this.operandA = Math.floor(Math.random() * 30) + 15; // 15-44
        this.operandB = Math.floor(Math.random() * 20) + 5; // 5-24
        this.correctAnswer = this.operandA + this.operandB;
      }
    } else {
      // Tier 4: Double-digit carrying arithmetic, simple division (e.g. 54 / 6)
      this.operator = Math.random() < 0.4 ? '/' : (Math.random() < 0.5 ? '-' : '*');
      if (this.operator === '/') {
        this.operandB = Math.floor(Math.random() * 8) + 2; // 2-9 divisor
        const quotient = Math.floor(Math.random() * 8) + 2; // 2-9 quotient
        this.operandA = this.operandB * quotient;
        this.correctAnswer = quotient;
      } else if (this.operator === '*') {
        this.operandA = Math.floor(Math.random() * 7) + 3; // 3-9
        this.operandB = Math.floor(Math.random() * 12) + 6; // 6-17
        this.correctAnswer = this.operandA * this.operandB;
      } else {
        this.operandA = Math.floor(Math.random() * 60) + 30; // 30-89
        this.operandB = Math.floor(Math.random() * 25) + 10; // 10-34
        this.correctAnswer = this.operandA - this.operandB;
      }
    }
  }

  startGame() {
    this.state = 'playing';
    this.currentQ = 0;
    this.correctCount = 0;
    this.results = [];
    
    this.boundKeyPress = (e) => this.handleKeyPress(e);
    window.addEventListener('keydown', this.boundKeyPress);

    this.nextQuestion();
  }

  pause() {
    this.pausedState = this.state;
    if (this.state === 'playing') {
      this.clearTimers();
      this.qElapsed += (performance.now() - this.qStartTime);
      const probEl = document.getElementById('math-problem-display');
      if (probEl) probEl.style.visibility = 'hidden';
    }
  }

  resume() {
    if (this.pausedState === 'playing') {
      this.state = 'playing';
      this.qStartTime = performance.now() - this.qElapsed;
      const remainingTime = (this.timeLimit * 1000) - this.qElapsed;

      const probEl = document.getElementById('math-problem-display');
      if (probEl) probEl.style.visibility = 'visible';

      const progressFill = document.getElementById('math-time-fill');
      let timeLeft = remainingTime / 1000;

      this.timerInterval = setInterval(() => {
        const elapsed = (performance.now() - this.qStartTime) / 1000;
        timeLeft = Math.max(0, this.timeLimit - elapsed);
        if (progressFill) {
          progressFill.style.width = `${(timeLeft / this.timeLimit) * 100}%`;
        }
      }, 50);

      this.timerTimeout = setTimeout(() => {
        this.submitAnswer(true); // timeout forced submit
      }, remainingTime);
    }
  }

  nextQuestion() {
    this.clearTimers();
    this.qElapsed = 0;
    this.userAnswer = '';

    if (this.currentQ >= this.totalQuestions) {
      this.finishGame();
      return;
    }

    this.generateQuestion();
    this.render();

    this.qStartTime = performance.now();
    let timeLeft = this.timeLimit;
    const progressFill = document.getElementById('math-time-fill');
    if (progressFill) progressFill.style.width = '100%';

    this.timerInterval = setInterval(() => {
      const elapsed = (performance.now() - this.qStartTime) / 1000;
      timeLeft = Math.max(0, this.timeLimit - elapsed);
      if (progressFill) {
        progressFill.style.width = `${(timeLeft / this.timeLimit) * 100}%`;
      }
    }, 50);

    this.timerTimeout = setTimeout(() => {
      this.submitAnswer(true); // timeout forced submit
    }, this.timeLimit * 1000);
  }

  handleKeyPress(e) {
    if (this.state !== 'playing') return;

    if (e.key >= '0' && e.key <= '9') {
      this.pressKey(e.key);
    } else if (e.key === 'Backspace') {
      this.pressKey('del');
    } else if (e.key === 'Enter') {
      this.submitAnswer();
    }
  }

  pressKey(key) {
    if (key === 'del') {
      this.userAnswer = this.userAnswer.slice(0, -1);
    } else {
      // Limit answer length
      if (this.userAnswer.length < 4) {
        this.userAnswer += key;
      }
    }
    const display = document.getElementById('math-answer-display-text');
    if (display) {
      display.textContent = this.userAnswer || '?';
    }
  }

  submitAnswer(isTimeout = false) {
    this.clearTimers();
    const rt = (performance.now() - this.qStartTime) / 1000;
    
    let correct = false;
    if (!isTimeout && this.userAnswer !== '') {
      correct = (parseInt(this.userAnswer) === this.correctAnswer);
    }

    if (correct) this.correctCount++;
    this.results.push({ correct, rt: isTimeout ? this.timeLimit : rt });

    // Show quick visual flash on display
    const display = document.getElementById('math-answer-box');
    if (display) {
      if (correct) {
        display.style.borderColor = 'var(--success)';
        display.style.color = 'var(--success)';
      } else {
        display.style.borderColor = 'var(--error)';
        display.style.color = 'var(--error)';
      }
    }

    setTimeout(() => {
      this.currentQ++;
      this.nextQuestion();
    }, 300);
  }

  finishGame() {
    this.state = 'result';
    this.clearTimers();
    window.removeEventListener('keydown', this.boundKeyPress);

    const accuracy = this.correctCount / this.totalQuestions;
    const correctTrials = this.results.filter(r => r.correct);
    const meanRT = correctTrials.length > 0
      ? correctTrials.reduce((sum, r) => sum + r.rt, 0) / correctTrials.length
      : this.timeLimit;

    // Target average RT is 1.8 seconds per question
    const targetRT = 1.8;
    const speedFactor = Math.max(0.0, Math.min(1.0, targetRT / meanRT));
    const performance = accuracy * (0.4 + 0.6 * speedFactor);

    this.render();

    setTimeout(() => {
      this.complete(performance, {
        accuracy: accuracy,
        meanRT: meanRT,
        correctCount: this.correctCount,
        totalQuestions: this.totalQuestions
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
      infoText.textContent = `${this.totalQuestions} Math Bonds`;
      body.appendChild(infoText);

      const descText = document.createElement('p');
      descText.style.textAlign = 'center';
      descText.style.marginBottom = '24px';
      descText.innerHTML = `Solve arithmetic problems as quickly as possible.<br>Type your answer using the numpad and press <strong>Enter</strong> to submit.`;
      body.appendChild(descText);

      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent = 'Start Math Sprint';
      btn.addEventListener('click', () => this.startGame());
      body.appendChild(btn);

    } else if (this.state === 'playing') {
      // Progress bar for timer
      const barContainer = document.createElement('div');
      barContainer.style.width = '100%';
      barContainer.style.maxWidth = '260px';
      barContainer.style.height = '4px';
      barContainer.style.background = 'rgba(255, 255, 255, 0.05)';
      barContainer.style.borderRadius = '2px';
      barContainer.style.overflow = 'hidden';
      barContainer.style.marginBottom = '12px';

      const barFill = document.createElement('div');
      barFill.id = 'math-time-fill';
      barFill.style.height = '100%';
      barFill.style.width = '100%';
      barFill.style.background = 'var(--accent-primary)';
      barFill.style.transition = 'width 0.05s linear';
      barContainer.appendChild(barFill);
      body.appendChild(barContainer);

      // Question Indicator
      const indicator = document.createElement('div');
      indicator.className = 'progress-label';
      indicator.style.marginBottom = '14px';
      indicator.textContent = `Question ${this.currentQ + 1} of ${this.totalQuestions}`;
      body.appendChild(indicator);

      // Question Text
      const problem = document.createElement('div');
      problem.className = 'math-problem';
      
      const opSign = this.operator === '*' ? '×' : (this.operator === '/' ? '÷' : this.operator);
      problem.textContent = `${this.operandA} ${opSign} ${this.operandB} = ?`;
      body.appendChild(problem);

      // Answer display box
      const ansBox = document.createElement('div');
      ansBox.id = 'math-answer-box';
      ansBox.className = 'math-answer-display';
      
      const ansText = document.createElement('span');
      ansText.id = 'math-answer-display-text';
      ansText.textContent = '?';
      ansBox.appendChild(ansText);
      body.appendChild(ansBox);

      // Numpad
      const numpad = document.createElement('div');
      numpad.className = 'math-numpad';
      
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
      
      keys.forEach(k => {
        const btn = document.createElement('button');
        btn.className = 'numpad-btn';
        if (k === 'del') {
          btn.textContent = '⌫';
          btn.style.color = '#ef4444';
          btn.addEventListener('click', () => this.pressKey('del'));
        } else if (k === 'ok') {
          btn.textContent = '↵';
          btn.style.color = '#22c55e';
          btn.addEventListener('click', () => this.submitAnswer());
        } else {
          btn.textContent = k;
          btn.addEventListener('click', () => this.pressKey(k));
        }
        numpad.appendChild(btn);
      });
      
      body.appendChild(numpad);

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
      details.innerHTML = `Accuracy: <strong>${Math.round((correctCount / this.totalQuestions) * 100)}%</strong> (${correctCount}/${this.totalQuestions})<br>
        Average Speed: <strong>${meanRT.toFixed(2)}s per question</strong>`;
      body.appendChild(details);
    }

    card.appendChild(body);
    this.container.appendChild(card);
  }
}
