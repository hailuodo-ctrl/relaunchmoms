// A2. Rotating Text
import { BaseExercise } from './base.js';
import { DifficultyEngine } from '../difficulty.js';

const SESSIONS = [
  {
    text: "A quiet morning prepares your mind for focus.",
    choices: [
      "A quiet morning prepares your mind for focus.",
      "A quick morning prepares your mind for action.",
      "A quiet evening prepares your mind for sleep.",
      "A quiet morning prevents your mind from focusing."
    ]
  },
  {
    text: "Breathe in the fresh air and feel energized.",
    choices: [
      "Breathe in the fresh air and feel energized.",
      "Breathe in the warm air and feel relaxed.",
      "Breathe out the stale air and feel energized.",
      "Breathe in the fresh aroma and feel peaceful."
    ]
  },
  {
    text: "Choose presence over distraction starting today.",
    choices: [
      "Choose presence over distraction starting today.",
      "Choose productivity over relaxation starting today.",
      "Choose presence over digital distraction starting tomorrow.",
      "Choose comfort over difficulty starting today."
    ]
  },
  {
    text: "Every small step leads to greater clarity.",
    choices: [
      "Every small step leads to greater clarity.",
      "Every single step leads to better energy.",
      "Every small task leads to higher focus.",
      "Every small step leads to visual clarity."
    ]
  },
  {
    text: "Train your attention to ignore the noise.",
    choices: [
      "Train your attention to ignore the noise.",
      "Train your memory to remember the noise.",
      "Train your attention to filter the news.",
      "Train your mindset to ignore the stress."
    ]
  }
];

export class RotatingTextExercise extends BaseExercise {
  constructor() {
    super(
      'a2_rotating',
      'Rotating Text',
      'Sharpens visual parsing and mental realignment'
    );
    this.sessionData = null;
    this.animationFrameId = null;
    this.amplitude = 15; // A in degrees
    this.frequency = 1.0; // omega in rad/s
    this.startTime = 0;
    this.elapsedTimeSoFar = 0;
    this.selectedChoice = null;
    this.isCorrect = false;
    this.pausedState = null;
  }

  start() {
    this.startTime = Date.now();
    this.elapsedTimeSoFar = 0;
    this.selectedChoice = null;
    this.isCorrect = false;

    // Pick random session
    this.sessionData = SESSIONS[Math.floor(Math.random() * SESSIONS.length)];

    // Get difficulty parameters
    this.amplitude = DifficultyEngine.getParameter(this.id, { minVal: 15, maxVal: 65, roundToInt: false });
    this.frequency = DifficultyEngine.getParameter(this.id, { minVal: 1.2, maxVal: 4.0, roundToInt: false });

    this.render();
    this.startAnimation();
  }

  stop() {
    this.stopAnimation();
  }

  pause() {
    this.pausedState = this.state;
    if (this.state === 'reading') {
      this.elapsedTimeSoFar += (Date.now() - this.startTime);
      this.stopAnimation();
      const box = this.container.querySelector('.rotating-words-box');
      if (box) box.style.visibility = 'hidden';
    }
  }

  resume() {
    if (this.pausedState === 'reading') {
      this.startTime = Date.now() - this.elapsedTimeSoFar;
      this.elapsedTimeSoFar = 0;
      const box = this.container.querySelector('.rotating-words-box');
      if (box) box.style.visibility = 'visible';
      this.startAnimation();
    }
  }

  startAnimation() {
    const chars = this.container.querySelectorAll('.rotating-char');
    const phases = [];
    
    // Assign random phase to each character
    chars.forEach(() => {
      phases.push(Math.random() * Math.PI * 2);
    });

    const animate = () => {
      const t = (Date.now() - this.startTime) / 1000;
      
      chars.forEach((char, index) => {
        const phi = phases[index];
        // theta = A * sin(omega * t + phi)
        const theta = this.amplitude * Math.sin(this.frequency * t + phi);
        char.style.transform = `rotate(${theta}deg)`;
      });

      this.animationFrameId = requestAnimationFrame(animate);
    };

    this.animationFrameId = requestAnimationFrame(animate);
  }

  stopAnimation() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  selectChoice(choice) {
    this.stopAnimation();
    this.selectedChoice = choice;
    this.isCorrect = (choice === this.sessionData.text);

    const timeTaken = (Date.now() - this.startTime) / 1000;
    const accuracy = this.isCorrect ? 1.0 : 0.0;

    // Speed factor: target is 8 seconds
    const speedFactor = Math.min(1.0, 8.0 / timeTaken);
    const performance = accuracy * (0.5 + 0.5 * speedFactor);

    this.renderResult();

    setTimeout(() => {
      this.complete(performance, {
        accuracy: accuracy,
        timeTaken: timeTaken,
        amplitude: this.amplitude,
        frequency: this.frequency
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

    // Rotating Words Box
    const wordsBox = document.createElement('div');
    wordsBox.className = 'rotating-words-box';

    // Build characters with spans
    const sentence = this.sessionData.text;
    const words = sentence.split(' ');
    
    words.forEach((word, wIdx) => {
      const wordSpan = document.createElement('span');
      wordSpan.style.whiteSpace = 'nowrap';
      wordSpan.style.display = 'inline-block';
      wordSpan.style.marginRight = '8px';

      for (let i = 0; i < word.length; i++) {
        const charSpan = document.createElement('span');
        charSpan.className = 'rotating-char';
        charSpan.style.display = 'inline-block';
        charSpan.textContent = word[i];
        wordSpan.appendChild(charSpan);
      }
      wordsBox.appendChild(wordSpan);
    });

    body.appendChild(wordsBox);

    // Multiple Choice options (shuffled)
    const choicesList = document.createElement('div');
    choicesList.className = 'multiple-choice';

    // Copy and shuffle choices
    const choices = [...this.sessionData.choices].sort(() => Math.random() - 0.5);

    choices.forEach(choice => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.textContent = choice;
      btn.addEventListener('click', () => this.selectChoice(choice));
      choicesList.appendChild(btn);
    });

    body.appendChild(choicesList);
    card.appendChild(body);
    this.container.appendChild(card);
  }

  renderResult() {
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

    const resultIcon = document.createElement('div');
    resultIcon.style.marginBottom = '20px';

    if (this.isCorrect) {
      resultIcon.innerHTML = `<svg viewBox="0 0 24 24" width="64" height="64" fill="var(--success)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>`;
    } else {
      resultIcon.innerHTML = `<svg viewBox="0 0 24 24" width="64" height="64" fill="var(--error)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11H7v-2h10v2z"/></svg>`;
    }
    body.appendChild(resultIcon);

    const feedback = document.createElement('h3');
    feedback.textContent = this.isCorrect ? 'Correct Recognition' : 'Incorrect Choice';
    feedback.style.color = this.isCorrect ? 'var(--success)' : 'var(--error)';
    feedback.style.marginBottom = '8px';
    body.appendChild(feedback);

    const detailText = document.createElement('p');
    detailText.style.textAlign = 'center';
    detailText.innerHTML = `Sentence was:<br><strong>"${this.sessionData.text}"</strong>`;
    body.appendChild(detailText);

    card.appendChild(body);
    this.container.appendChild(card);
  }
}
