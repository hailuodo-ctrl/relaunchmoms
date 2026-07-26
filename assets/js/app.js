// Morning Mind Main Application Entry Point
import { DB } from './db.js';
import { SessionCoordinator } from './session.js';

// Global variables for PWA Install Prompt
let deferredPrompt = null;

// SPA View Coordinator
const App = {
  views: ['home', 'runner', 'completion', 'progress', 'settings'],
  activeView: 'home',

  init() {
    // Initialize Database
    DB.init();

    // Set Theme
    const settings = DB.getSettings();
    document.documentElement.setAttribute('data-theme', settings.theme);

    // Register PWA Service Worker
    this.registerServiceWorker();

    // Bind DOM events
    this.bindNavigation();
    this.bindPWAInstall();
    this.bindActions();

    // Initial View Render
    this.switchView('home');
    this.updateStreakDisplay();
    this.renderTodayLineupPreview();
  },

  registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./service-worker.js')
          .then((reg) => console.log('[Service Worker] Registered successfully:', reg.scope))
          .catch((err) => console.warn('[Service Worker] Registration failed:', err));
      });
    }
  },

  switchView(viewName) {
    if (!this.views.includes(viewName)) return;
    this.activeView = viewName;

    // Show/hide view containers
    this.views.forEach(v => {
      const el = document.getElementById(`view-${v}`);
      if (el) {
        if (v === viewName) {
          el.classList.add('active');
        } else {
          el.classList.remove('active');
        }
      }
    });

    // Update nav active classes (only home, progress, settings have nav items)
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
      const target = item.dataset.view;
      if (target === viewName) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Hide/show bottom nav bar
    const bottomNav = document.getElementById('bottom-navigation-bar');
    if (bottomNav) {
      if (viewName === 'runner' || viewName === 'completion') {
        bottomNav.style.display = 'none';
      } else {
        bottomNav.style.display = 'flex';
      }
    }

    // Screen specific logic
    if (viewName === 'home') {
      this.updateHomeProgressRing();
      this.updateStreakDisplay();
      this.renderTodayLineupPreview();
    } else if (viewName === 'progress') {
      this.renderProgressStats();
    } else if (viewName === 'settings') {
      this.renderSettingsPanel();
    }
  },

  bindNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
      item.addEventListener('click', () => {
        const view = item.dataset.view;
        this.switchView(view);
      });
    });
  },

  bindPWAInstall() {
    const installBanner = document.getElementById('pwa-install-banner');
    const installBtn = document.getElementById('btn-pwa-install');

    window.addEventListener('beforeinstallprompt', (e) => {
      // Prevent standard mini-infobar from showing on mobile
      e.preventDefault();
      deferredPrompt = e;
      
      // Reveal our premium install promo banner
      if (installBanner) {
        installBanner.classList.add('visible');
      }
    });

    if (installBtn) {
      installBtn.addEventListener('click', () => {
        if (!deferredPrompt) return;
        
        // Show browser native install prompt
        deferredPrompt.prompt();
        
        // Wait for user choices
        deferredPrompt.userChoice.then((choiceResult) => {
          if (choiceResult.outcome === 'accepted') {
            console.log('User accepted the PWA install prompt');
          }
          deferredPrompt = null;
          if (installBanner) {
            installBanner.classList.remove('visible');
          }
        });
      });
    }

    window.addEventListener('appinstalled', () => {
      console.log('Morning Mind was installed successfully');
      deferredPrompt = null;
      if (installBanner) {
        installBanner.classList.remove('visible');
      }
    });
  },

  bindActions() {
    // Start session button
    const startBtn = document.getElementById('btn-start-session');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        this.switchView('runner');
        SessionCoordinator.startSession(
          document.getElementById('runner-exercise-slot'),
          (results, elapsedSecs) => this.showSessionCompletion(results, elapsedSecs)
        );
      });
    }

    // Quit session button
    const quitBtn = document.getElementById('btn-quit-session');
    if (quitBtn) {
      quitBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to quit today\'s ritual? Your progress for today will not be saved.')) {
          SessionCoordinator.stopSession();
          this.switchView('home');
        }
      });
    }

    // Back to home from completion screen
    const completeDoneBtn = document.getElementById('btn-complete-done');
    if (completeDoneBtn) {
      completeDoneBtn.addEventListener('click', () => {
        this.switchView('home');
      });
    }
  },

  updateStreakDisplay() {
    const streak = DB.getStreak();
    const streakNum = document.getElementById('streak-count-number');
    const streakLabel = document.getElementById('streak-label-text');
    
    if (streakNum) {
      streakNum.textContent = streak.count;
    }
    if (streakLabel) {
      streakLabel.textContent = `${streak.count} day streak`;
    }
  },

  updateHomeProgressRing() {
    const history = DB.getHistory();
    const todayStr = DB.getTodayDateString();
    
    // Check if session completed today
    const completedToday = history.some(rec => rec.date === todayStr);

    const fillBar = document.getElementById('home-progress-fill');
    const percentDisplay = document.querySelector('.progress-percent');
    const statusText = document.getElementById('home-progress-status');
    
    if (completedToday) {
      if (fillBar) fillBar.style.width = '100%';
      if (percentDisplay) percentDisplay.textContent = '100%';
      if (statusText) statusText.textContent = 'Completed for today';
    } else {
      if (fillBar) fillBar.style.width = '0%';
      if (percentDisplay) percentDisplay.textContent = '0%';
      if (statusText) statusText.textContent = 'Not completed today';
    }

    // SVG circle fallback if present
    const circle = document.querySelector('.progress-ring__circle');
    if (circle) {
      const radius = circle.r.baseVal.value;
      const circumference = radius * 2 * Math.PI;
      circle.style.strokeDasharray = `${circumference} ${circumference}`;
      circle.style.strokeDashoffset = completedToday ? 0 : circumference;
    }
  },

  renderTodayLineupPreview() {
    const lineup = SessionCoordinator.generateTodayLineup();
    const container = document.getElementById('today-lineup-container');
    if (!container) return;

    container.innerHTML = '';

    // Take A and B exercises for preview (skip breathing/breathhold)
    let previewIndex = 1;
    lineup.forEach(id => {
      if (id === 'b10_breathing' || id === 'b0_breathhold') return;
      
      const ExClass = SessionCoordinator.exerciseMap[id];
      if (!ExClass) return;

      const temp = new ExClass();
      
      const item = document.createElement('div');
      item.className = 'lineup-item';
      
      const num = document.createElement('div');
      num.className = 'lineup-num';
      num.textContent = previewIndex++;
      
      const info = document.createElement('div');
      info.className = 'lineup-info';
      
      const name = document.createElement('div');
      name.className = 'lineup-name';
      name.textContent = temp.name;
      
      const desc = document.createElement('div');
      desc.className = 'lineup-desc';
      desc.textContent = temp.caption;

      info.appendChild(name);
      info.appendChild(desc);
      item.appendChild(num);
      item.appendChild(info);
      container.appendChild(item);
    });
  },

  showSessionCompletion(results, elapsedSecs) {
    this.switchView('completion');

    // Fill completion list
    const statsContainer = document.getElementById('completion-stats-list');
    if (statsContainer) {
      statsContainer.innerHTML = '';

      results.forEach(res => {
        // Exclude breathing transition logs from statistics details
        if (res.id === 'b10_breathing') return;

        const row = document.createElement('div');
        row.className = 'completion-stat-row';

        const label = document.createElement('span');
        label.className = 'completion-stat-label';
        label.textContent = res.name;

        const val = document.createElement('span');
        val.className = 'completion-stat-value';
        
        if (res.id === 'b0_breathhold') {
          val.textContent = `Best: ${res.bestHold}s`;
        } else {
          val.textContent = `${Math.round(res.score * 100)}% accuracy`;
        }

        row.appendChild(label);
        row.appendChild(val);
        statsContainer.appendChild(row);
      });
    }

    // Duration display
    const timeDisplay = document.getElementById('completion-time-elapsed');
    if (timeDisplay) {
      const mins = Math.floor(elapsedSecs / 60);
      const secs = elapsedSecs % 60;
      timeDisplay.textContent = `Total session duration: ${mins}m ${secs}s`;
    }
  },

  renderProgressStats() {
    const history = DB.getHistory();
    const streak = DB.getStreak();
    
    // Streak stats
    const curStreakEl = document.getElementById('stat-current-streak');
    const totalSessionsEl = document.getElementById('stat-total-sessions');
    
    if (curStreakEl) curStreakEl.textContent = streak.count;
    if (totalSessionsEl) totalSessionsEl.textContent = history.length;

    // Render Custom SVG line chart for breath holding hold times
    this.renderHoldTimeSVGChart();
  },

  renderHoldTimeSVGChart() {
    const chartContainer = document.getElementById('hold-times-chart-slot');
    if (!chartContainer) return;
    chartContainer.innerHTML = '';

    const history = DB.getHistory();
    
    // Filter out sessions that have b0_breathhold records
    const chartData = [];
    history.forEach(rec => {
      const bhEx = rec.exercises.find(e => e.id === 'b0_breathhold');
      if (bhEx && bhEx.bestHold !== undefined) {
        chartData.push({
          date: rec.date.substring(5), // YYYY-MM-DD -> MM-DD
          bestHold: bhEx.bestHold
        });
      }
    });

    if (chartData.length === 0) {
      chartContainer.innerHTML = `
        <div style="height: 100%; display: flex; align-items: center; justify-content: center; color: var(--text-secondary); text-align: center; padding: 20px;">
          Complete today's session to begin charting your progress.
        </div>
      `;
      return;
    }

    // Keep last 7 logs
    const points = chartData.slice(-7);

    const svgWidth = chartContainer.clientWidth || 340;
    const svgHeight = 165;
    
    const paddingX = 40;
    const paddingY = 25;
    
    const chartW = svgWidth - paddingX * 2;
    const chartH = svgHeight - paddingY * 2;

    // Find max hold value for Y scaling
    const maxHold = Math.max(...points.map(p => p.bestHold), 15); // minimum ceiling of 15s
    const yMaxVal = Math.ceil(maxHold + 5);

    // Generate grid lines and X/Y coordinates
    const projectX = (index) => {
      if (points.length <= 1) return paddingX + chartW / 2;
      return paddingX + (index / (points.length - 1)) * chartW;
    };
    
    const projectY = (val) => {
      return paddingY + chartH - (val / yMaxVal) * chartH;
    };

    // Build SVG elements
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);

    // Definitions for gradients
    const defs = document.createElementNS(svgNS, 'defs');
    defs.innerHTML = `
      <linearGradient id="chart-line-gradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--accent-primary)"/>
        <stop offset="100%" stop-color="var(--accent-secondary)"/>
      </linearGradient>
      <linearGradient id="chart-fill-gradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--accent-primary)" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="var(--accent-primary)" stop-opacity="0"/>
      </linearGradient>
    `;
    svg.appendChild(defs);

    // Draw horizontal grid lines and labels
    const gridRows = 3;
    for (let i = 0; i <= gridRows; i++) {
      const val = Math.round((yMaxVal / gridRows) * i);
      const y = projectY(val);
      
      // Grid line
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', paddingX);
      line.setAttribute('y1', y);
      line.setAttribute('x2', svgWidth - paddingX);
      line.setAttribute('y2', y);
      line.setAttribute('stroke', 'rgba(255,255,255,0.04)');
      line.setAttribute('stroke-width', '1');
      svg.appendChild(line);

      // Y Label
      const txt = document.createElementNS(svgNS, 'text');
      txt.setAttribute('x', paddingX - 10);
      txt.setAttribute('y', y + 4);
      txt.setAttribute('fill', 'var(--text-secondary)');
      txt.setAttribute('font-size', '10');
      txt.setAttribute('text-anchor', 'end');
      txt.textContent = `${val}s`;
      svg.appendChild(txt);
    }

    // Plot data coordinates
    const coords = points.map((p, idx) => ({
      x: projectX(idx),
      y: projectY(p.bestHold),
      label: p.date,
      val: p.bestHold
    }));

    // Area Fill
    if (coords.length > 0) {
      const areaPathPoints = [
        `${coords[0].x},${projectY(0)}`,
        ...coords.map(c => `${c.x},${c.y}`),
        `${coords[coords.length - 1].x},${projectY(0)}`
      ].join(' ');

      const area = document.createElementNS(svgNS, 'polygon');
      area.setAttribute('points', areaPathPoints);
      area.setAttribute('fill', 'url(#chart-fill-gradient)');
      svg.appendChild(area);
    }

    // Line Path
    if (coords.length > 0) {
      const linePathPoints = coords.map(c => `${c.x},${c.y}`).join(' ');
      const polyline = document.createElementNS(svgNS, 'polyline');
      polyline.setAttribute('points', linePathPoints);
      polyline.setAttribute('stroke', 'url(#chart-line-gradient)');
      polyline.setAttribute('stroke-width', '3');
      polyline.setAttribute('fill', 'none');
      polyline.setAttribute('stroke-linecap', 'round');
      svg.appendChild(polyline);
    }

    // Draw dots and X labels
    coords.forEach(c => {
      // Dot
      const dot = document.createElementNS(svgNS, 'circle');
      dot.setAttribute('cx', c.x);
      dot.setAttribute('cy', c.y);
      dot.setAttribute('r', '4');
      dot.setAttribute('fill', 'var(--text-primary)');
      dot.setAttribute('stroke', 'var(--accent-primary)');
      dot.setAttribute('stroke-width', '2');
      svg.appendChild(dot);

      // Value label on top of dot
      const valTxt = document.createElementNS(svgNS, 'text');
      valTxt.setAttribute('x', c.x);
      valTxt.setAttribute('y', c.y - 10);
      valTxt.setAttribute('fill', 'var(--text-primary)');
      valTxt.setAttribute('font-size', '9');
      valTxt.setAttribute('font-weight', 'bold');
      valTxt.setAttribute('text-anchor', 'middle');
      valTxt.textContent = `${c.val}s`;
      svg.appendChild(valTxt);

      // X Date label
      const dateTxt = document.createElementNS(svgNS, 'text');
      dateTxt.setAttribute('x', c.x);
      dateTxt.setAttribute('y', svgHeight - paddingY + 16);
      dateTxt.setAttribute('fill', 'var(--text-secondary)');
      dateTxt.setAttribute('font-size', '9');
      dateTxt.setAttribute('text-anchor', 'middle');
      dateTxt.textContent = c.label;
      svg.appendChild(dateTxt);
    });

    chartContainer.appendChild(svg);
  },

  renderSettingsPanel() {
    const settings = DB.getSettings();
    
    // Difficulty toggle
    const diffToggle = document.getElementById('toggle-auto-difficulty');
    if (diffToggle) {
      diffToggle.checked = settings.autoDifficulty;
    }

    // Manual RSVP toggle
    const rsvpToggle = document.getElementById('toggle-manual-rsvp');
    if (rsvpToggle) {
      rsvpToggle.checked = settings.manualRsvpControls || false;
    }

    // Theme selector
    const themeSelect = document.getElementById('select-app-theme');
    if (themeSelect) {
      themeSelect.value = settings.theme;
    }

    // Session length select
    const lenSelect = document.getElementById('select-session-length');
    if (lenSelect) {
      lenSelect.value = settings.sessionLength;
    }

    // Render exercise toggle switches
    const listContainer = document.getElementById('settings-exercise-toggles');
    if (!listContainer) return;
    listContainer.innerHTML = '';

    // Full list of available games
    const allExercises = [
      { id: 'a1_reverse', name: 'A1. Reverse Reading' },
      { id: 'a2_rotating', name: 'A2. Rotating Text' },
      { id: 'a3_rsvp', name: 'A3. RSVP Speed Reading' },
      { id: 'b1_nback', name: 'B1. Dual N-Back' },
      { id: 'b2_stroop', name: 'B2. Stroop Task' },
      { id: 'b3_rotation', name: 'B3. Rotating Passage' },
      { id: 'b4_schulte', name: 'B4. Schulte Table' },
      { id: 'b5_mirror', name: 'B5. Mirror Reading' },
      { id: 'b6_cross', name: 'B6. Cross-Lateral Tap Pattern' },
      { id: 'b7_math', name: 'B7. Mental Math Sprint' },
      { id: 'b8_oddout', name: 'B8. Pattern Break' },
      { id: 'b9_spatial', name: 'B9. Spatial Memory Flash' }
    ];

    allExercises.forEach(ex => {
      const row = document.createElement('div');
      row.className = 'exercise-toggle-item';

      const label = document.createElement('span');
      label.className = 'settings-label';
      label.textContent = ex.name;
      row.appendChild(label);

      const toggle = document.createElement('label');
      toggle.className = 'toggle-switch';

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.dataset.id = ex.id;
      input.checked = settings.enabledExercises.includes(ex.id);
      input.addEventListener('change', () => this.handleExerciseToggleChange());

      const slider = document.createElement('span');
      slider.className = 'toggle-slider';

      toggle.appendChild(input);
      toggle.appendChild(slider);
      row.appendChild(toggle);

      listContainer.appendChild(row);
    });
  },

  handleExerciseToggleChange() {
    const settings = DB.getSettings();
    const checkedInputs = document.querySelectorAll('#settings-exercise-toggles input[type="checkbox"]:checked');
    
    // Enforce at least 2 active exercises in rotation
    if (checkedInputs.length < 2) {
      alert('You must keep at least 2 exercises enabled to ensure session variety.');
      this.renderSettingsPanel(); // Re-render to undo choice
      return;
    }

    const newEnabled = Array.from(checkedInputs).map(input => input.dataset.id);
    settings.enabledExercises = newEnabled;
    DB.saveSettings(settings);
  },

  updateSettingsFromUI() {
    const settings = DB.getSettings();

    // Auto difficulty
    const diffToggle = document.getElementById('toggle-auto-difficulty');
    if (diffToggle) {
      settings.autoDifficulty = diffToggle.checked;
    }

    // Manual RSVP
    const rsvpToggle = document.getElementById('toggle-manual-rsvp');
    if (rsvpToggle) {
      settings.manualRsvpControls = rsvpToggle.checked;
    }

    // Theme selector
    const themeSelect = document.getElementById('select-app-theme');
    if (themeSelect) {
      settings.theme = themeSelect.value;
      // apply theme immediately
      document.documentElement.setAttribute('data-theme', settings.theme);
    }

    // Session length
    const lenSelect = document.getElementById('select-session-length');
    if (lenSelect) {
      settings.sessionLength = parseInt(lenSelect.value);
    }

    DB.saveSettings(settings);
  }
};

// Global Events for Setting Changes
document.addEventListener('DOMContentLoaded', () => {
  App.init();

  // Settings binds
  const diffToggle = document.getElementById('toggle-auto-difficulty');
  if (diffToggle) {
    diffToggle.addEventListener('change', () => App.updateSettingsFromUI());
  }

  const rsvpToggle = document.getElementById('toggle-manual-rsvp');
  if (rsvpToggle) {
    rsvpToggle.addEventListener('change', () => App.updateSettingsFromUI());
  }

  const themeSelect = document.getElementById('select-app-theme');
  if (themeSelect) {
    themeSelect.addEventListener('change', () => App.updateSettingsFromUI());
  }

  const lenSelect = document.getElementById('select-session-length');
  if (lenSelect) {
    lenSelect.addEventListener('change', () => App.updateSettingsFromUI());
  }

  // Developer Reset Data trigger (hidden setting)
  const resetBtn = document.getElementById('btn-reset-data');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (confirm('WARNING: This will delete all streaks, logs, scores, and skill levels. This cannot be undone. Proceed?')) {
        localStorage.clear();
        location.reload();
      }
    });
  }
});
