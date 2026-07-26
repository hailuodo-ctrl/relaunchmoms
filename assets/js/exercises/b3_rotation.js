// B3. Rotating Passage
import { BaseExercise } from './base.js';
import { DifficultyEngine } from '../difficulty.js';

const PASSAGES = [
  {
    text: "Start by doing what is necessary, then do what is possible, and suddenly you are doing the impossible. Focus is a quiet shield against the busy chaos of the outside world. Keep your breathing steady and notice how your mind settles.",
    question: "What was the passage advising you to do?",
    choices: [
      "Focus as a shield and breathe steadily.",
      "Check your digital notifications immediately.",
      "Prepare for an intensive physical workout.",
      "Do everything at once as fast as possible."
    ]
  },
  {
    text: "Silence is not empty; it is full of answers. When you wake up, your attention is clear and fresh. By training your mind to focus on difficult letters now, you build the cognitive strength required to manage your day.",
    question: "According to the passage, what is silence full of?",
    choices: [
      "It is full of answers.",
      "It is empty and lonely.",
      "It is full of anxiety and stress.",
      "It is full of morning alarms."
    ]
  },
  {
    text: "The energy you spend scrolling first thing in the morning is energy stolen from your deep goals. Choose clarity. Choose peace. Allow these rotating letters to anchor your gaze, forcing your brain to decode and parse slowly.",
    question: "Where is morning energy often stolen from?",
    choices: [
      "Stolen from deep goals by scrolling.",
      "Stolen by eating a heavy breakfast.",
      "Lost by meditating in the quiet.",
      "Stolen by waking up too early."
    ]
  }
];

export class MentalRotationExercise extends BaseExercise {
  constructor() {
    super(
      'b3_rotation',
      'Rotating Passage',
      'Forces active word parsing and decoding by rotating text characters'
    );
    this.sessionData = null;
    this.startTime = 0;
    this.elapsedTimeSoFar = 0;
    
    this.selectedChoice = null;
    this.isCorrect = false;
    this.state = 'reading'; // 'reading', 'check', 'result'
    this.pausedState = null;
  }

  start() {
    this.state = 'reading';
    this.startTime = Date.now();
    this.elapsedTimeSoFar = 0;
    this.selectedChoice = null;
    this.isCorrect = false;

    // Pick random passage
    this.sessionData = PASSAGES[Math.floor(Math.random() * PASSAGES.length)];

    this.render();
  }

  stop() {
    // No active timers
  }

  pause() {
    this.pausedState = this.state;
    this.elapsedTimeSoFar += (Date.now() - this.startTime);
    
    // Hide text during pause to prevent reading
    const viewport = document.getElementById('rotpassage-viewport');
    if (viewport) {
      viewport.style.visibility = 'hidden';
    }
  }

  resume() {
    this.startTime = Date.now() - this.elapsedTimeSoFar;
    this.elapsedTimeSoFar = 0;

    const viewport = document.getElementById('rotpassage-viewport');
    if (viewport) {
      viewport.style.visibility = 'visible';
    }
  }

  submitReading() {
    this.state = 'check';
    this.render();
  }

  selectChoice(choice) {
    this.selectedChoice = choice;
    this.isCorrect = (choice === this.sessionData.choices[0]); // First option is always correct in PASSAGES config

    const timeTaken = (Date.now() - this.startTime) / 1000;
    const accuracy = this.isCorrect ? 1.0 : 0.0;

    // Speed factor: target is 25 seconds for reading the passage
    const speedFactor = Math.min(1.0, 25.0 / timeTaken);
    const performance = accuracy * (0.6 + 0.4 * speedFactor);

    this.state = 'result';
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

    if (this.state === 'reading') {
      const modeLabel = document.createElement('div');
      modeLabel.className = 'progress-label';
      modeLabel.style.marginBottom = '12px';
      modeLabel.textContent = 'Decode and read the rotating passage:';
      body.appendChild(modeLabel);

      const viewport = document.createElement('div');
      viewport.id = 'rotpassage-viewport';
      viewport.className = 'rotating-passage-box';

      // Parse text and wrap each letter in a span with a random delay
      const text = this.sessionData.text;
      
      // Let's divide into words so we can keep spaces intact
      const words = text.split(' ');
      words.forEach((word, wIdx) => {
        const wordSpan = document.createElement('span');
        wordSpan.style.whiteSpace = 'nowrap';
        wordSpan.style.display = 'inline-block';
        
        for (let i = 0; i < word.length; i++) {
          const charSpan = document.createElement('span');
          charSpan.className = 'rotating-passage-char';
          charSpan.textContent = word[i];
          // Assign random phase delay so sways are out of sync
          charSpan.style.animationDelay = `${(Math.random() * -4.0).toFixed(2)}s`;
          wordSpan.appendChild(charSpan);
        }
        
        viewport.appendChild(wordSpan);
        
        // Add space between words
        if (wIdx < words.length - 1) {
          const space = document.createTextNode(' ');
          viewport.appendChild(space);
        }
      });

      body.appendChild(viewport);

      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent = "I've Finished Reading";
      btn.addEventListener('click', () => this.submitReading());
      body.appendChild(btn);

    } else if (this.state === 'check') {
      const question = document.createElement('h3');
      question.style.marginBottom = '16px';
      question.style.textAlign = 'center';
      question.textContent = this.sessionData.question;
      body.appendChild(question);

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
    }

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
    feedback.textContent = this.isCorrect ? 'Correct Recall' : 'Incorrect Choice';
    feedback.style.color = this.isCorrect ? 'var(--success)' : 'var(--error)';
    feedback.style.marginBottom = '8px';
    body.appendChild(feedback);

    const detailText = document.createElement('p');
    detailText.style.textAlign = 'center';
    detailText.innerHTML = `You completed reading the rotating passage.`;
    body.appendChild(detailText);

    card.appendChild(body);
    this.container.appendChild(card);
  }
}
