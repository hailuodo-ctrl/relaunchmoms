// B5. Mirror Reading
import { BaseExercise } from './base.js';
import { DifficultyEngine } from '../difficulty.js';

const SESSIONS = [
  {
    text: "Clarity of mind is the ultimate focus.",
    choices: [
      "Clarity of mind is the ultimate focus.",
      "Clarity of thoughts is the ultimate focus.",
      "Clarity of mind is the immediate focus.",
      "Control of mind is the ultimate focus."
    ]
  },
  {
    text: "Release digital tension and feel present.",
    choices: [
      "Release digital tension and feel present.",
      "Reduce digital tension and feel relaxed.",
      "Release social media and feel present.",
      "Release digital pressure and feel calm."
    ]
  },
  {
    text: "Today is a clean slate for intentions.",
    choices: [
      "Today is a clean slate for intentions.",
      "Today is a fresh slate for actions.",
      "Tomorrow is a clean slate for intentions.",
      "Today is a clear slate for reflections."
    ]
  },
  {
    text: "Quiet mornings lead to productive days.",
    choices: [
      "Quiet mornings lead to productive days.",
      "Quiet evenings lead to productive days.",
      "Calm mornings lead to active days.",
      "Quiet mornings lead to organized days."
    ]
  },
  {
    text: "Attention is built by practicing focus.",
    choices: [
      "Attention is built by practicing focus.",
      "Attention is trained by practicing focus.",
      "Memory is built by practicing recall.",
      "Attention is built by avoiding focus."
    ]
  }
];

export class MirrorReadingExercise extends BaseExercise {
  constructor() {
    super(
      'b5_mirror',
      'Mirror Reading',
      'Stimulates visual word-form processing under geometric transformation'
    );
    this.sessionData = null;
    this.startTime = 0;
    this.elapsedTimeSoFar = 0;
    this.selectedChoice = null;
    this.isCorrect = false;
    this.pausedState = null;
  }

  pause() {
    this.pausedState = this.state;
    if (this.state === 'reading') {
      this.elapsedTimeSoFar += (Date.now() - this.startTime);
      const textContainer = this.container.querySelector('.reverse-text-container');
      if (textContainer) textContainer.style.visibility = 'hidden';
    }
  }

  resume() {
    if (this.pausedState === 'reading') {
      this.state = 'reading';
      this.startTime = Date.now() - this.elapsedTimeSoFar;
      this.elapsedTimeSoFar = 0;
      const textContainer = this.container.querySelector('.reverse-text-container');
      if (textContainer) textContainer.style.visibility = 'visible';
    }
  }

  start() {
    this.startTime = Date.now();
    this.elapsedTimeSoFar = 0;
    this.selectedChoice = null;
    this.isCorrect = false;

    // Pick random session
    this.sessionData = SESSIONS[Math.floor(Math.random() * SESSIONS.length)];

    this.render();
  }

  stop() {
    // No timers to clean
  }

  selectChoice(choice) {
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
        timeTaken: timeTaken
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

    // Mirrored Text Container
    const textContainer = document.createElement('div');
    textContainer.className = 'reverse-text-container';
    textContainer.style.transform = 'scaleX(-1)'; // Mirror effect
    textContainer.style.webkitTransform = 'scaleX(-1)';
    textContainer.style.letterSpacing = '0.05em';
    textContainer.style.fontSize = '1.35rem';
    textContainer.textContent = this.sessionData.text;
    body.appendChild(textContainer);

    // Multiple Choice options (shuffled)
    const choicesList = document.createElement('div');
    choicesList.className = 'multiple-choice';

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
    feedback.textContent = this.isCorrect ? 'Correct Decoding' : 'Incorrect Choice';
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
