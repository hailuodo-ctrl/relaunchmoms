// A1. Reverse Reading
import { BaseExercise } from './base.js';
import { DifficultyEngine } from '../difficulty.js';

const SENTENCES = [
  "Awaken your mind gently and embrace the focus of this new morning.",
  "A calm morning routine leads to a clear and productive day ahead.",
  "Put down your phone, breathe deeply, and feel the present moment.",
  "Attention is a muscle that grows stronger with daily practice.",
  "Create a peaceful space for your thoughts before the day begins.",
  "Rise above the noise of social media and find your inner clarity.",
  "Every sunrise is a fresh invitation to live with intention and purpose.",
  "Clear thoughts are the foundation of a purposeful and productive life.",
  "Silence the digital noise and focus on what truly matters today."
];

export class ReverseReadingExercise extends BaseExercise {
  constructor() {
    super(
      'a1_reverse',
      'Reverse Reading',
      'Forces effortful attention through backwards semantic processing'
    );
    this.originalText = '';
    this.wordsToVerify = [];
    this.startTime = 0;
    this.elapsedTimeSoFar = 0;
    this.state = 'reading'; // 'reading', 'check', 'result'
    this.pausedState = null;
  }

  start() {
    this.state = 'reading';
    this.startTime = Date.now();
    this.elapsedTimeSoFar = 0;

    // Determine difficulty (number of words)
    const numWordsRange = { minVal: 6, maxVal: 13, roundToInt: true };
    const numWords = DifficultyEngine.getParameter(this.id, numWordsRange);

    // Pick a sentence and trim it to desired length
    const rawSentence = SENTENCES[Math.floor(Math.random() * SENTENCES.length)];
    const words = rawSentence.split(/\s+/);
    this.originalText = words.slice(0, numWords).join(' ');

    // The first 3 words read backwards are the last 3 words of the text in reverse order
    const trimmedWords = words.slice(0, numWords);
    const reversedWords = [...trimmedWords].reverse();
    this.wordsToVerify = reversedWords.slice(0, 3).map(w => this.cleanWord(w));

    this.render();
  }

  stop() {
    // Nothing to clear
  }

  pause() {
    this.pausedState = this.state;
    // Calculate elapsed time before pausing
    this.elapsedTimeSoFar += (Date.now() - this.startTime);
    
    // Hide text during pause to prevent reading
    const textContainer = document.getElementById('rev-text-viewport');
    if (textContainer) {
      textContainer.style.visibility = 'hidden';
    }
  }

  resume() {
    // Restore start time based on accumulated elapsed time
    this.startTime = Date.now() - this.elapsedTimeSoFar;
    this.elapsedTimeSoFar = 0;

    // Show text again
    const textContainer = document.getElementById('rev-text-viewport');
    if (textContainer) {
      textContainer.style.visibility = 'visible';
    }
  }

  cleanWord(word) {
    return word.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").trim();
  }

  submitReading() {
    this.state = 'check';
    this.render();
    setTimeout(() => {
      const input = document.getElementById('rev-input');
      if (input) input.focus();
    }, 100);
  }

  verifyComprehension() {
    const inputElement = document.getElementById('rev-input');
    if (!inputElement) return;

    const userInput = inputElement.value.trim();
    const userWords = userInput.split(/\s+/).map(w => this.cleanWord(w));
    
    // Check if the user typed the correct first 3 words in order (last 3 words of paragraph reversed)
    let matches = 0;
    for (let i = 0; i < 3; i++) {
      if (userWords[i] && this.wordsToVerify[i] && userWords[i] === this.wordsToVerify[i]) {
        matches++;
      }
    }

    const accuracy = matches / 3;
    const timeTaken = (Date.now() - this.startTime) / 1000;
    
    // Speed factor: target is 2.5 seconds per word
    const targetTime = this.originalText.split(' ').length * 2.5; 
    const speedFactor = Math.min(1.0, targetTime / timeTaken);
    
    const performance = accuracy * (0.6 + 0.4 * speedFactor);
    
    this.state = 'result';
    this.render();

    setTimeout(() => {
      this.complete(performance, {
        accuracy: accuracy,
        timeTaken: timeTaken,
        length: this.originalText.split(' ').length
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
      modeLabel.innerHTML = 'Instruction: Read from <strong>last word (bottom-right)</strong> back to <strong>first word (top-left)</strong>';
      body.appendChild(modeLabel);

      const textContainer = document.createElement('div');
      textContainer.id = 'rev-text-viewport';
      textContainer.className = 'reverse-text-container';
      textContainer.textContent = this.originalText;
      body.appendChild(textContainer);

      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent = "I've Finished Reading";
      btn.addEventListener('click', () => this.submitReading());
      body.appendChild(btn);

    } else if (this.state === 'check') {
      const question = document.createElement('h3');
      question.style.marginBottom = '12px';
      question.style.textAlign = 'center';
      question.textContent = 'Verification Check';
      body.appendChild(question);

      const promptText = document.createElement('p');
      promptText.style.textAlign = 'center';
      promptText.style.marginBottom = '20px';
      promptText.textContent = 'Type the FIRST 3 words you read (the last 3 words of the paragraph in reverse order):';
      body.appendChild(promptText);

      const checkForm = document.createElement('div');
      checkForm.className = 'comprehension-check';

      const input = document.createElement('input');
      input.type = 'text';
      input.id = 'rev-input';
      input.className = 'text-input';
      input.placeholder = 'word1 word2 word3';
      input.autocomplete = 'off';
      input.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') this.verifyComprehension();
      });
      checkForm.appendChild(input);

      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent = 'Verify';
      btn.addEventListener('click', () => this.verifyComprehension());
      checkForm.appendChild(btn);

      body.appendChild(checkForm);

    } else if (this.state === 'result') {
      const resultIcon = document.createElement('div');
      resultIcon.style.marginBottom = '16px';
      resultIcon.innerHTML = `<svg viewBox="0 0 24 24" width="60" height="60" fill="var(--accent-primary)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`;
      body.appendChild(resultIcon);

      const infoText = document.createElement('h3');
      infoText.textContent = 'Comprehension Logged';
      infoText.style.marginBottom = '8px';
      body.appendChild(infoText);

      const descText = document.createElement('p');
      descText.style.textAlign = 'center';
      descText.innerHTML = `Original: "${this.originalText}"<br>Expected entries: "${this.wordsToVerify.join(' ')}"`;
      body.appendChild(descText);
    }

    card.appendChild(body);
    this.container.appendChild(card);
  }
}
