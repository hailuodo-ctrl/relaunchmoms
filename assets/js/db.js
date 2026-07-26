// Morning Mind LocalStorage Database Module

const DEFAULT_SETTINGS = {
  theme: 'dark',
  sessionLength: 15, // 10, 15, or 20 minutes
  autoDifficulty: true,
  manualRsvpControls: false,
  enabledExercises: [
    'a1_reverse',
    'a2_rotating',
    'a3_rsvp',
    'b1_nback',
    'b2_stroop',
    'b3_rotation',
    'b4_schulte',
    'b5_mirror',
    'b6_cross',
    'b7_math',
    'b8_oddout',
    'b9_spatial'
  ]
};

export const DB = {
  init() {
    if (!localStorage.getItem('mm_settings')) {
      localStorage.setItem('mm_settings', JSON.stringify(DEFAULT_SETTINGS));
    }
    if (!localStorage.getItem('mm_streak')) {
      localStorage.setItem('mm_streak', JSON.stringify({ count: 0, lastCompletedDate: null }));
    }
    if (!localStorage.getItem('mm_skills')) {
      localStorage.setItem('mm_skills', JSON.stringify({}));
    }
    if (!localStorage.getItem('mm_history')) {
      localStorage.setItem('mm_history', JSON.stringify([]));
    }
    if (!localStorage.getItem('mm_best_scores')) {
      localStorage.setItem('mm_best_scores', JSON.stringify({}));
    }
    
    // Check if we need to reset the streak because the user missed a day
    this.checkStreakValidity();
  },

  getSettings() {
    try {
      const stored = localStorage.getItem('mm_settings');
      return stored ? { ...DEFAULT_SETTINGS, ...JSON.parse(stored) } : DEFAULT_SETTINGS;
    } catch (e) {
      return DEFAULT_SETTINGS;
    }
  },

  saveSettings(settings) {
    localStorage.setItem('mm_settings', JSON.stringify(settings));
  },

  getStreak() {
    try {
      return JSON.parse(localStorage.getItem('mm_streak')) || { count: 0, lastCompletedDate: null };
    } catch (e) {
      return { count: 0, lastCompletedDate: null };
    }
  },

  checkStreakValidity() {
    const streak = this.getStreak();
    if (!streak.lastCompletedDate) return;

    const todayStr = this.getTodayDateString();
    const lastDate = new Date(streak.lastCompletedDate);
    const today = new Date(todayStr);

    // Difference in calendar days
    const diffTime = Math.abs(today - lastDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // If more than 1 day has passed since the last completion, reset streak
    // Note: if diffDays === 1, it means yesterday, which is valid.
    // If diffDays > 1, the user missed a day.
    if (diffDays > 1) {
      streak.count = 0;
      localStorage.setItem('mm_streak', JSON.stringify(streak));
    }
  },

  incrementStreak() {
    const streak = this.getStreak();
    const todayStr = this.getTodayDateString();

    if (streak.lastCompletedDate === todayStr) {
      // Already completed today, do not increment again
      return streak;
    }

    if (streak.lastCompletedDate === this.getYesterdayDateString()) {
      // Completed yesterday, increment streak
      streak.count += 1;
    } else {
      // Streak was broken or brand new
      streak.count = 1;
    }

    streak.lastCompletedDate = todayStr;
    localStorage.setItem('mm_streak', JSON.stringify(streak));
    return streak;
  },

  getSkill(exerciseId) {
    try {
      const skills = JSON.parse(localStorage.getItem('mm_skills')) || {};
      return skills[exerciseId] !== undefined ? skills[exerciseId] : 0.0; // Default skill is 0.0
    } catch (e) {
      return 0.0;
    }
  },

  saveSkill(exerciseId, value) {
    try {
      const skills = JSON.parse(localStorage.getItem('mm_skills')) || {};
      skills[exerciseId] = Math.max(0.0, Math.min(1.0, value));
      localStorage.setItem('mm_skills', JSON.stringify(skills));
    } catch (e) {
      console.error('Error saving skill', e);
    }
  },

  getBestScores() {
    try {
      return JSON.parse(localStorage.getItem('mm_best_scores')) || {};
    } catch (e) {
      return {};
    }
  },

  updateBestScore(exerciseId, score) {
    try {
      const bestScores = this.getBestScores();
      const currentBest = bestScores[exerciseId] || 0;
      if (score > currentBest) {
        bestScores[exerciseId] = score;
        localStorage.setItem('mm_best_scores', JSON.stringify(bestScores));
      }
    } catch (e) {
      console.error('Error updating best score', e);
    }
  },

  logSession(exercisesData) {
    // exercisesData is an array of { id, score, difficulty, name }
    try {
      const history = this.getHistory();
      const todayStr = this.getTodayDateString();

      const sessionRecord = {
        date: todayStr,
        timestamp: Date.now(),
        exercises: exercisesData
      };

      history.push(sessionRecord);
      localStorage.setItem('mm_history', JSON.stringify(history));

      // Update best scores and streaks
      exercisesData.forEach(ex => {
        if (ex.score !== undefined) {
          this.updateBestScore(ex.id, ex.score);
        }
      });

      // Increment streak
      this.incrementStreak();
    } catch (e) {
      console.error('Error logging session', e);
    }
  },

  getHistory() {
    try {
      return JSON.parse(localStorage.getItem('mm_history')) || [];
    } catch (e) {
      return [];
    }
  },

  // Date Helpers
  getTodayDateString() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },

  getYesterdayDateString() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
};
