// Morning Mind Base Exercise Class
import { DifficultyEngine } from '../difficulty.js';

export class BaseExercise {
  constructor(id, name, caption) {
    this.id = id;
    this.name = name;
    this.caption = caption;
    this.container = null; // The DOM element allocated for this exercise
    this.onCompleteCallback = null;
    this.skill = 0.0;
  }

  /**
   * Initializes the exercise layout and registers standard properties.
   * @param {HTMLElement} container DOM element to render into
   * @param {function} onCompleteCallback Callback when exercise is completed
   */
  init(container, onCompleteCallback) {
    this.container = container;
    this.onCompleteCallback = onCompleteCallback;
    this.container.innerHTML = ''; // Clear container
  }

  /**
   * Starts the exercise. Must be overridden by subclasses.
   */
  start() {
    console.warn(`[BaseExercise] start() not implemented for ${this.name}`);
  }

  /**
   * Stops the exercise, cleaning up all timers, intervals, event listeners, and audio.
   * Must be overridden by subclasses.
   */
  stop() {
    console.warn(`[BaseExercise] stop() not implemented for ${this.name}`);
  }

  /**
   * Triggers the completion callback, reporting performance.
   * @param {number} performance Score/accuracy between 0.0 and 1.0
   * @param {object} extraData Optional extra performance statistics to log
   */
  complete(performance, extraData = {}) {
    // Update adaptive difficulty skill level
    const newSkill = DifficultyEngine.updateSkill(this.id, performance);
    
    if (this.onCompleteCallback) {
      this.onCompleteCallback({
        id: this.id,
        name: this.name,
        score: performance, // accuracy/completion rating
        skill: newSkill,
        ...extraData
      });
    }
  }

  /**
   * Pauses exercise timers and animations. Overridden by subclasses.
   */
  pause() {
    // Default implementation does nothing
  }

  /**
   * Resumes exercise timers and animations. Overridden by subclasses.
   */
  resume() {
    // Default implementation does nothing
  }
}
