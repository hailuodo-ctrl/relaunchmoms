// B6. Cross-Lateral Tap Pattern
import { BaseExercise } from './base.js';
import { DifficultyEngine } from '../difficulty.js';

export class CrossLateralTapExercise extends BaseExercise {
  constructor() {
    super(
      'b6_cross',
      'Cross-Lateral Tap Pattern',
      'Coordinates both brain hemispheres and activates the supplementary motor area'
    );
    this.duration = 15; // seconds
    this.nodes = []; // { id, side, targetTime, hit, element }
    
    this.startTime = 0;
    this.elapsedTimeSoFar = 0;
    this.running = false;
    this.animationId = null;
    this.onTimeTaps = 0;
    this.totalNodesCount = 0;
    
    this.tempo = 1.0; // Seconds between beats
    this.tolerance = 0.20; // 200ms hit window
    this.state = 'ready'; // 'ready', 'playing', 'result'
    this.pausedState = null;
  }

  start() {
    this.state = 'ready';
    this.nodes = [];
    this.onTimeTaps = 0;
    this.running = false;
    this.elapsedTimeSoFar = 0;
    
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }

    // Determine difficulty parameters
    // Skill scales tempo (spacing between beats from 1.3s down to 0.75s)
    this.tempo = DifficultyEngine.getParameter(this.id, { minVal: 1.3, maxVal: 0.75, roundToInt: false });

    this.render();
  }

  stop() {
    this.running = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    window.removeEventListener('keydown', this.boundKeyPress);
  }

  pause() {
    this.pausedState = this.state;
    if (this.state === 'playing') {
      this.running = false;
      this.elapsedTimeSoFar = performance.now() - this.startTime;
    }
  }

  resume() {
    if (this.pausedState === 'playing') {
      this.state = 'playing';
      this.running = true;
      this.startTime = performance.now() - this.elapsedTimeSoFar;
      requestAnimationFrame(() => this.loop());
    }
  }

  generateBeats() {
    const sequence = [];
    const numBeats = 14;
    
    // Choose sequence complexity based on tempo (difficulty)
    // Simple alternating L-R-L-R at low levels
    // Complex patterns like L-R-R-L-R-L-L-R at higher levels
    const useComplexPattern = this.tempo < 1.0;
    const pattern = useComplexPattern 
      ? ['left', 'right', 'right', 'left', 'right', 'left', 'left', 'right', 'left', 'right', 'right', 'left', 'right', 'left']
      : ['left', 'right', 'left', 'right', 'left', 'right', 'left', 'right', 'left', 'right', 'left', 'right', 'left', 'right'];

    for (let i = 0; i < numBeats; i++) {
      const targetTime = 1.5 + (i * this.tempo); // start first beat at 1.5s
      sequence.push({
        id: i,
        side: pattern[i % pattern.length],
        targetTime: targetTime,
        hit: false,
        element: null
      });
    }

    this.nodes = sequence;
    this.totalNodesCount = numBeats;
  }

  startGame() {
    this.state = 'playing';
    this.generateBeats();
    this.startTime = performance.now();
    this.elapsedTimeSoFar = 0;
    this.running = true;
    this.render();

    // Bind event listeners
    this.boundKeyPress = (e) => this.handleKeyPress(e);
    window.addEventListener('keydown', this.boundKeyPress);

    // Start rendering loop
    requestAnimationFrame(() => this.loop());
  }

  handleKeyPress(e) {
    if (this.state !== 'playing') return;

    if (e.key.toLowerCase() === 'a') {
      this.triggerTap('left');
    } else if (e.key.toLowerCase() === 'l') {
      this.triggerTap('right');
    }
  }

  triggerTap(side) {
    // Visual button depress
    const btn = document.getElementById(`rhythm-trigger-${side}`);
    if (btn) {
      btn.style.background = 'rgba(242, 166, 90, 0.2)';
      btn.style.borderColor = 'var(--accent-primary)';
      setTimeout(() => {
        btn.style.background = '';
        btn.style.borderColor = '';
      }, 100);
    }

    const currentTime = (performance.now() - this.startTime) / 1000;
    
    // Find closest unhit node in the same side
    let closestNode = null;
    let minDiff = Infinity;
    
    this.nodes.forEach(node => {
      if (node.side === side && !node.hit) {
        const diff = Math.abs(currentTime - node.targetTime);
        if (diff < minDiff) {
          minDiff = diff;
          closestNode = node;
        }
      }
    });

    if (closestNode && minDiff <= this.tolerance) {
      closestNode.hit = true;
      this.onTimeTaps++;
      
      // Visual notification on container
      const track = document.getElementById('rhythm-lane-view');
      if (track) {
        const feedbackText = document.createElement('div');
        feedbackText.style.position = 'absolute';
        feedbackText.style.bottom = '80px';
        feedbackText.style.left = side === 'left' ? '33%' : '67%';
        feedbackText.style.transform = 'translateX(-50%)';
        feedbackText.style.fontSize = '0.9rem';
        feedbackText.style.fontWeight = 'bold';
        feedbackText.style.color = 'var(--success)';
        feedbackText.style.animation = 'fadeOutUp 0.5s ease-out forwards';
        feedbackText.textContent = minDiff < 0.10 ? 'Perfect!' : 'On Time';
        track.appendChild(feedbackText);
        setTimeout(() => feedbackText.remove(), 500);
      }

      // Hide or fade node element
      if (closestNode.element) {
        closestNode.element.style.background = 'var(--success)';
        closestNode.element.style.transform = 'translate(-50%, -50%) scale(1.4)';
        closestNode.element.style.opacity = '0';
        closestNode.element.style.transition = 'all 0.15s ease';
      }
    }
  }

  loop() {
    if (!this.running) return;

    const currentTime = (performance.now() - this.startTime) / 1000;
    const laneHeight = 260;
    const strikeY = laneHeight - 40; // 40px from bottom
    const speed = 120; // pixels per second

    const track = document.getElementById('rhythm-lane-view');
    if (!track) return;

    // Draw / update node elements
    this.nodes.forEach(node => {
      // If node is already past the hit window and not hit, mark as missed
      if (!node.hit && (currentTime - node.targetTime) > this.tolerance) {
        node.hit = true; // Mark as hit to ignore in future check
        
        // Show miss feedback
        const feedbackText = document.createElement('div');
        feedbackText.style.position = 'absolute';
        feedbackText.style.bottom = '80px';
        feedbackText.style.left = node.side === 'left' ? '33%' : '67%';
        feedbackText.style.transform = 'translateX(-50%)';
        feedbackText.style.fontSize = '0.8rem';
        feedbackText.style.color = 'var(--error)';
        feedbackText.style.animation = 'fadeOutUp 0.5s ease-out forwards';
        feedbackText.textContent = 'Miss';
        track.appendChild(feedbackText);
        setTimeout(() => feedbackText.remove(), 500);
      }

      // Render nodes
      const timeDiff = node.targetTime - currentTime;
      const y = strikeY - (timeDiff * speed);

      if (y > -20 && y < laneHeight + 20) {
        if (!node.element) {
          const el = document.createElement('div');
          el.className = `rhythm-node ${node.side}`;
          el.textContent = node.side === 'left' ? 'L' : 'R';
          track.appendChild(el);
          node.element = el;
        }
        node.element.style.top = `${y}px`;
      } else {
        if (node.element) {
          node.element.remove();
          node.element = null;
        }
      }
    });

    // Check game end
    const lastNode = this.nodes[this.nodes.length - 1];
    if (currentTime > (lastNode.targetTime + 1.0)) {
      this.running = false;
      this.finishGame();
      return;
    }

    this.animationId = requestAnimationFrame(() => this.loop());
  }

  finishGame() {
    this.state = 'result';
    this.running = false;
    window.removeEventListener('keydown', this.boundKeyPress);

    const performance = this.totalNodesCount > 0 ? (this.onTimeTaps / this.totalNodesCount) : 0.0;

    this.render();

    setTimeout(() => {
      this.complete(performance, {
        onTimeTaps: this.onTimeTaps,
        totalNodes: this.totalNodesCount,
        accuracy: performance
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
      infoText.textContent = 'Follow the Rhythm';
      body.appendChild(infoText);

      const descText = document.createElement('p');
      descText.style.textAlign = 'center';
      descText.style.marginBottom = '24px';
      descText.innerHTML = `Tap targets exactly when falling nodes align with the horizontal strike line.<br>Left: <strong>A Key</strong> / Left Area<br>Right: <strong>L Key</strong> / Right Area`;
      body.appendChild(descText);

      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent = 'Start Rhythms';
      btn.addEventListener('click', () => this.startGame());
      body.appendChild(btn);

    } else if (this.state === 'playing') {
      // Lane View
      const laneView = document.createElement('div');
      laneView.id = 'rhythm-lane-view';
      laneView.className = 'rhythm-lane';

      const strikeLine = document.createElement('div');
      strikeLine.className = 'rhythm-strike-line';
      laneView.appendChild(strikeLine);
      body.appendChild(laneView);

      // Trigger buttons for mobile
      const triggers = document.createElement('div');
      triggers.className = 'rhythm-triggers';

      const leftBtn = document.createElement('button');
      leftBtn.id = 'rhythm-trigger-left';
      leftBtn.className = 'rhythm-trigger-btn';
      leftBtn.innerHTML = `L<br><span style="font-size:0.7rem;opacity:0.5;">[A]</span>`;
      leftBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.triggerTap('left');
      });
      leftBtn.addEventListener('mousedown', () => this.triggerTap('left'));

      const rightBtn = document.createElement('button');
      rightBtn.id = 'rhythm-trigger-right';
      rightBtn.className = 'rhythm-trigger-btn';
      rightBtn.innerHTML = `R<br><span style="font-size:0.7rem;opacity:0.5;">[L]</span>`;
      rightBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.triggerTap('right');
      });
      rightBtn.addEventListener('mousedown', () => this.triggerTap('right'));

      triggers.appendChild(leftBtn);
      triggers.appendChild(rightBtn);
      body.appendChild(triggers);

    } else if (this.state === 'result') {
      const checkIcon = document.createElement('div');
      checkIcon.style.marginBottom = '16px';
      checkIcon.innerHTML = `<svg viewBox="0 0 24 24" width="64" height="64" fill="var(--accent-primary)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`;
      body.appendChild(checkIcon);

      const infoText = document.createElement('h3');
      infoText.textContent = 'Rhythm Training Complete';
      infoText.style.marginBottom = '8px';
      body.appendChild(infoText);

      const details = document.createElement('p');
      details.style.textAlign = 'center';
      details.innerHTML = `Accuracy: <strong>${Math.round((this.onTimeTaps / this.totalNodesCount) * 100)}%</strong><br>
        On-time Taps: <strong>${this.onTimeTaps} / ${this.totalNodesCount}</strong>`;
      body.appendChild(details);
    }

    // Add CSS Keyframe animation dynamically if not present
    if (!document.getElementById('rhythm-anim-styles')) {
      const style = document.createElement('style');
      style.id = 'rhythm-anim-styles';
      style.textContent = `
        @keyframes fadeOutUp {
          from {
            opacity: 1;
            transform: translate(-50%, 0);
          }
          to {
            opacity: 0;
            transform: translate(-50%, -20px);
          }
        }
      `;
      document.head.appendChild(style);
    }

    card.appendChild(body);
    this.container.appendChild(card);
  }
}
