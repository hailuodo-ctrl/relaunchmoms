// Morning Mind Adaptive Difficulty Engine Module
import { DB } from './db.js';

const ALPHA = 0.3; // Exponential Moving Average smoothing factor

export const DifficultyEngine = {
  /**
   * Update the skill level for a specific exercise based on performance.
   * @param {string} exerciseId 
   * @param {number} performance Score/accuracy between 0.0 and 1.0
   * @returns {number} The new skill value
   */
  updateSkill(exerciseId, performance) {
    const settings = DB.getSettings();
    if (!settings.autoDifficulty) {
      return DB.getSkill(exerciseId); // Do not update if autoDifficulty is off
    }

    const currentSkill = DB.getSkill(exerciseId);
    
    // Performance must be bounded between 0 and 1
    const clampedPerformance = Math.max(0.0, Math.min(1.0, performance));
    
    // Apply Exponential Moving Average formula
    // skill_new = skill_old + alpha * (performance - skill_old)
    let newSkill = currentSkill + ALPHA * (clampedPerformance - currentSkill);
    
    // Safety clamp
    newSkill = Math.max(0.0, Math.min(1.0, newSkill));
    
    DB.saveSkill(exerciseId, newSkill);
    return newSkill;
  },

  /**
   * Linear interpolation helper.
   * @param {number} min 
   * @param {number} max 
   * @param {number} skill 
   * @returns {number}
   */
  lerp(min, max, skill) {
    return min + skill * (max - min);
  },

  /**
   * Get difficulty configuration mapped from current skill.
   * @param {string} exerciseId 
   * @param {object} range { minVal, maxVal, roundToInt }
   * @returns {number} The active parameter level
   */
  getParameter(exerciseId, range) {
    const settings = DB.getSettings();
    // If autoDifficulty is off, default to 0.5 skill (midpoint)
    const skill = settings.autoDifficulty ? DB.getSkill(exerciseId) : 0.5;
    
    const value = this.lerp(range.minVal, range.maxVal, skill);
    return range.roundToInt ? Math.round(value) : value;
  }
};
