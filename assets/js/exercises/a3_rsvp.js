// A3. RSVP Speed Reading (Spritz Style)
import { BaseExercise } from './base.js';
import { DifficultyEngine } from '../difficulty.js';
import { DB } from '../db.js';

const RSVP_LEVELS = [
  {
    level: 1,
    wpm: 238,
    text: "If you can read this then you are at the starting point of the reading speed. This is the most common reading speed that anyone can easily read."
  },
  {
    level: 2,
    wpm: 300,
    text: "This is the intermediate level where a few people can easily read it. At three hundred words per minute, your mind starts to group words together instead of reading letter by letter."
  },
  {
    level: 3,
    wpm: 400,
    text: "You are now entering the advanced flow zone. At four hundred words per minute, your eyes stop subvocalizing each word and begin grasping entire concepts as singular visual thoughts."
  },
  {
    level: 4,
    wpm: 500,
    text: "At five hundred words per minute, the speed feels intense but manageable. Keep your eyes steady on the orange anchor. Your brain is processing visual shapes faster than you realize."
  },
  {
    level: 5,
    wpm: 600,
    text: "This is the executive level. Six hundred words per minute requires absolute presence. Let go of distractions, do not look away, and let the stream flow directly into your mind."
  }
];

export class RsvpspeedReadingExercise extends BaseExercise {
  constructor() {
    super(
      'a3_rsvp',
      'RSVP Speed Reading',
      'Minimizes eye movement and increases visual processing speed'
    );
    this.currentLevelIdx = 0; // 0 to 4 mapping to Level 1 to 5
    this.words = [];
    this.currentIdx = 0;
    
    // Animation/Timing state
    this.running = false;
    this.lastTime = 0;
    this.accumulatedTime = 0;
    this.wordDuration = 0;
    this.state = 'ready'; // 'ready', 'reading', 'completed'
  }

  start() {
    this.state = 'ready';
    this.currentIdx = 0;
    this.accumulatedTime = 0;
    this.running = false;

    // Get current auto level index
    const autoLevel = DifficultyEngine.getParameter(this.id, { minVal: 1, maxVal: 5, roundToInt: true });
    this.currentLevelIdx = autoLevel - 1; // map 1-5 to 0-4

    this.render();
  }

  stop() {
    this.running = false;
  }

  pause() {
    this.running = false;
    // Halts RAF loop execution
  }

  resume() {
    if (this.state === 'reading' && !this.running) {
      this.running = true;
      this.lastTime = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    }
  }

  changeLevel(direction) {
    let newIdx = this.currentLevelIdx + direction;
    if (newIdx >= 0 && newIdx < RSVP_LEVELS.length) {
      this.currentLevelIdx = newIdx;
      this.render();
    }
  }

  startStream() {
    const levelData = RSVP_LEVELS[this.currentLevelIdx];
    this.words = levelData.text.split(/\s+/);
    this.wpm = levelData.wpm;

    this.state = 'reading';
    this.running = true;
    this.lastTime = performance.now();
    this.accumulatedTime = 0;
    this.currentIdx = 0;
    this.wordDuration = this.calculateWordDuration(this.words[0]);

    this.render();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  calculateWordDuration(word) {
    const baseDur = 60000 / this.wpm;
    const lengthMultiplier = 1 + Math.max(0, word.length - 6) * 0.05;
    return baseDur * lengthMultiplier;
  }

  getOrpIndex(word) {
    const len = word.length;
    if (len <= 1) return 0;
    if (len <= 5) return 1;
    if (len <= 9) return 2;
    if (len <= 13) return 3;
    return 4;
  }

  loop(timestamp) {
    if (!this.running) return;

    const delta = timestamp - this.lastTime;
    this.lastTime = timestamp;
    
    this.accumulatedTime += delta;

    if (this.accumulatedTime >= this.wordDuration) {
      this.accumulatedTime -= this.wordDuration;
      this.currentIdx++;

      if (this.currentIdx >= this.words.length) {
        this.running = false;
        this.finishExercise();
        return;
      }

      this.wordDuration = this.calculateWordDuration(this.words[this.currentIdx]);
      this.updateWordDisplay();
    }

    requestAnimationFrame((ts) => this.loop(ts));
  }

  updateWordDisplay() {
    const word = this.words[this.currentIdx];
    const leftSpan = document.getElementById('rsvp-left');
    const orpSpan = document.getElementById('rsvp-orp');
    const rightSpan = document.getElementById('rsvp-right');

    if (leftSpan && orpSpan && rightSpan) {
      const orpIdx = this.getOrpIndex(word);
      leftSpan.textContent = word.substring(0, orpIdx);
      orpSpan.textContent = word.charAt(orpIdx);
      rightSpan.textContent = word.substring(orpIdx + 1);
    }
  }

  finishExercise() {
    this.state = 'completed';
    this.render();

    // Map level index to performance rating
    // Level 1 = 0.5, Level 5 = 1.0
    const performance = 0.5 + (this.currentLevelIdx / 4) * 0.5;

    setTimeout(() => {
      this.complete(performance, {
        level: this.currentLevelIdx + 1,
        wpm: this.wpm,
        wordCount: this.words.length
      });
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

    const levelData = RSVP_LEVELS[this.currentLevelIdx];
    const settings = DB.getSettings();

    if (this.state === 'ready') {
      const infoText = document.createElement('h3');
      infoText.style.marginBottom = '8px';
      infoText.textContent = `Level ${levelData.level} — ${levelData.wpm} WPM`;
      body.appendChild(infoText);

      const speedCategory = document.createElement('div');
      speedCategory.className = 'progress-label';
      speedCategory.style.marginBottom = '16px';
      speedCategory.style.color = 'var(--accent-primary)';
      speedCategory.textContent = levelData.level === 1 ? 'Most common reading speed' : (levelData.level === 2 ? 'Intermediate reading speed' : 'Advanced focus reading speed');
      body.appendChild(speedCategory);

      const descText = document.createElement('p');
      descText.style.textAlign = 'center';
      descText.style.marginBottom = '24px';
      descText.textContent = 'Keep your eyes focused on the center orange letter. The text will stream word by word.';
      body.appendChild(descText);

      const startBtn = document.createElement('button');
      startBtn.className = 'btn btn-primary';
      startBtn.style.marginBottom = '24px';
      startBtn.textContent = 'Start Streaming';
      startBtn.addEventListener('click', () => this.startStream());
      body.appendChild(startBtn);

      // Manual Navigation Buttons (Visible when manual controls setting is enabled)
      if (settings.manualRsvpControls) {
        const navDiv = document.createElement('div');
        navDiv.className = 'nback-actions';
        navDiv.style.width = '100%';
        navDiv.style.maxWidth = '280px';

        const prevBtn = document.createElement('button');
        prevBtn.className = 'nback-btn';
        prevBtn.innerHTML = '◀ Prev Level';
        prevBtn.disabled = (this.currentLevelIdx === 0);
        prevBtn.addEventListener('click', () => this.changeLevel(-1));

        const nextBtn = document.createElement('button');
        nextBtn.className = 'nback-btn';
        nextBtn.innerHTML = 'Next Level ▶';
        nextBtn.disabled = (this.currentLevelIdx === RSVP_LEVELS.length - 1);
        nextBtn.addEventListener('click', () => this.changeLevel(1));

        navDiv.appendChild(prevBtn);
        navDiv.appendChild(nextBtn);
        body.appendChild(navDiv);
      }

    } else if (this.state === 'reading') {
      const windowDiv = document.createElement('div');
      windowDiv.className = 'rsvp-window';

      const guide = document.createElement('div');
      guide.className = 'rsvp-guide-lines';
      windowDiv.appendChild(guide);

      const wrapper = document.createElement('div');
      wrapper.className = 'rsvp-word-wrapper';

      const left = document.createElement('span');
      left.id = 'rsvp-left';
      left.className = 'rsvp-part-left';
      
      const orp = document.createElement('span');
      orp.id = 'rsvp-orp';
      orp.className = 'rsvp-part-orp';
      
      const right = document.createElement('span');
      right.id = 'rsvp-right';
      right.className = 'rsvp-part-right';

      wrapper.appendChild(left);
      wrapper.appendChild(orp);
      wrapper.appendChild(right);
      windowDiv.appendChild(wrapper);
      
      body.appendChild(windowDiv);

      // Render the first word
      const word = this.words[this.currentIdx];
      const orpIdx = this.getOrpIndex(word);
      left.textContent = word.substring(0, orpIdx);
      orp.textContent = word.charAt(orpIdx);
      right.textContent = word.substring(orpIdx + 1);

      const progress = document.createElement('div');
      progress.style.marginTop = '20px';
      progress.style.fontSize = '0.8rem';
      progress.style.color = 'var(--text-secondary)';
      progress.textContent = `Level ${levelData.level} — Streaming at ${this.wpm} WPM...`;
      body.appendChild(progress);

    } else if (this.state === 'completed') {
      const checkIcon = document.createElement('div');
      checkIcon.style.marginBottom = '16px';
      checkIcon.innerHTML = `<svg viewBox="0 0 24 24" width="64" height="64" fill="var(--success)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>`;
      body.appendChild(checkIcon);

      const infoText = document.createElement('h3');
      infoText.textContent = `Level ${levelData.level} Completed`;
      infoText.style.marginBottom = '8px';
      body.appendChild(infoText);

      const details = document.createElement('p');
      details.style.textAlign = 'center';
      details.textContent = `Successfully read ${this.words.length} words at ${this.wpm} WPM.`;
      body.appendChild(details);
    }

    card.appendChild(body);
    this.container.appendChild(card);
  }
}
