const chalk = require('chalk');

/**
 * ProgressReporter provides advanced progress reporting with visual indicators,
 * estimated time remaining, and detailed stage tracking for installation operations.
 */
class ProgressReporter {
  constructor(options = {}) {
    this.options = {
      width: options.width || 40,
      showPercentage: options.showPercentage !== false,
      showStage: options.showStage !== false,
      showTime: options.showTime !== false,
      showETA: options.showETA !== false,
      clearOnComplete: options.clearOnComplete || false,
      style: options.style || 'bar', // 'bar', 'dots', 'spinner', 'simple'
      ...options
    };

    this.startTime = null;
    this.currentStage = null;
    this.currentMessage = null;
    this.currentPercentage = 0;
    this.stages = [];
    this.stageIndex = 0;
    this.isActive = false;
    this.spinnerFrames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    this.spinnerIndex = 0;
    this.spinnerInterval = null;
  }

  /**
   * Starts the progress reporting
   * @param {Array} stages - Array of stage names
   */
  start(stages = []) {
    this.startTime = Date.now();
    this.stages = stages;
    this.stageIndex = 0;
    this.currentPercentage = 0;
    this.isActive = true;

    if (this.options.style === 'spinner') {
      this.startSpinner();
    }

    this.render();
  }

  /**
   * Updates the current progress
   * @param {string} stage - Current stage name
   * @param {string} message - Progress message
   * @param {number} percentage - Progress percentage (0-100)
   */
  update(stage, message, percentage = null) {
    if (!this.isActive) return;

    this.currentStage = stage;
    this.currentMessage = message;
    
    if (percentage !== null) {
      this.currentPercentage = Math.max(0, Math.min(100, percentage));
    }

    // Update stage index if we have stages defined
    if (this.stages.length > 0) {
      const stageIndex = this.stages.indexOf(stage);
      if (stageIndex >= 0) {
        this.stageIndex = stageIndex;
        
        // Auto-calculate percentage based on stage progress
        if (percentage === null) {
          this.currentPercentage = Math.round((stageIndex / this.stages.length) * 100);
        }
      }
    }

    this.render();
  }

  /**
   * Completes the progress reporting
   * @param {string} message - Completion message
   */
  complete(message = 'Completed') {
    if (!this.isActive) return;

    this.currentPercentage = 100;
    this.currentMessage = message;
    this.isActive = false;

    if (this.spinnerInterval) {
      clearInterval(this.spinnerInterval);
      this.spinnerInterval = null;
    }

    this.render();

    if (this.options.clearOnComplete) {
      process.stdout.write('\r' + ' '.repeat(80) + '\r');
    } else {
      process.stdout.write('\n');
    }
  }

  /**
   * Reports an error and stops progress
   * @param {string} message - Error message
   */
  error(message) {
    if (!this.isActive) return;

    this.isActive = false;
    
    if (this.spinnerInterval) {
      clearInterval(this.spinnerInterval);
      this.spinnerInterval = null;
    }

    process.stdout.write('\r' + ' '.repeat(80) + '\r');
    console.log(chalk.red('❌ ' + message));
  }

  /**
   * Renders the current progress
   */
  render() {
    if (!this.isActive) {
      if (this.currentPercentage === 100) {
        this.renderComplete();
      }
      return;
    }

    let output = '';

    switch (this.options.style) {
      case 'bar':
        output = this.renderProgressBar();
        break;
      case 'dots':
        output = this.renderDots();
        break;
      case 'spinner':
        output = this.renderSpinner();
        break;
      case 'simple':
      default:
        output = this.renderSimple();
        break;
    }

    // Clear line and write new content
    process.stdout.write('\r' + ' '.repeat(80) + '\r' + output);
  }

  /**
   * Renders a progress bar
   * @returns {string} Progress bar string
   */
  renderProgressBar() {
    const percentage = this.currentPercentage;
    const filled = Math.round((percentage / 100) * this.options.width);
    const empty = this.options.width - filled;

    const bar = chalk.green('█'.repeat(filled)) + chalk.gray('░'.repeat(empty));
    const percentText = this.options.showPercentage ? ` ${percentage.toFixed(0)}%` : '';
    const stageText = this.options.showStage && this.currentStage ? ` [${this.currentStage}]` : '';
    const timeText = this.getTimeText();

    return `${bar}${percentText}${stageText} ${this.currentMessage || ''}${timeText}`;
  }

  /**
   * Renders dots progress
   * @returns {string} Dots progress string
   */
  renderDots() {
    const dotsCount = Math.round((this.currentPercentage / 100) * this.options.width);
    const dots = chalk.cyan('.'.repeat(dotsCount));
    const percentText = this.options.showPercentage ? ` ${this.currentPercentage.toFixed(0)}%` : '';
    const stageText = this.options.showStage && this.currentStage ? ` [${this.currentStage}]` : '';
    const timeText = this.getTimeText();

    return `${dots}${percentText}${stageText} ${this.currentMessage || ''}${timeText}`;
  }

  /**
   * Renders spinner progress
   * @returns {string} Spinner progress string
   */
  renderSpinner() {
    const spinner = chalk.cyan(this.spinnerFrames[this.spinnerIndex]);
    const percentText = this.options.showPercentage ? ` ${this.currentPercentage.toFixed(0)}%` : '';
    const stageText = this.options.showStage && this.currentStage ? ` [${this.currentStage}]` : '';
    const timeText = this.getTimeText();

    return `${spinner}${percentText}${stageText} ${this.currentMessage || ''}${timeText}`;
  }

  /**
   * Renders simple progress
   * @returns {string} Simple progress string
   */
  renderSimple() {
    const percentText = this.options.showPercentage ? `${this.currentPercentage.toFixed(0)}% ` : '';
    const stageText = this.options.showStage && this.currentStage ? `[${this.currentStage}] ` : '';
    const timeText = this.getTimeText();

    return `${percentText}${stageText}${this.currentMessage || ''}${timeText}`;
  }

  /**
   * Renders completion message
   */
  renderComplete() {
    const timeText = this.getTimeText();
    const completionMessage = chalk.green(`✅ ${this.currentMessage || 'Completed'}${timeText}`);
    process.stdout.write('\r' + ' '.repeat(80) + '\r' + completionMessage);
  }

  /**
   * Gets formatted time text
   * @returns {string} Time text
   */
  getTimeText() {
    if (!this.options.showTime && !this.options.showETA) {
      return '';
    }

    const elapsed = this.getElapsedTime();
    let timeText = '';

    if (this.options.showTime) {
      timeText += ` (${elapsed})`;
    }

    if (this.options.showETA && this.currentPercentage > 0 && this.currentPercentage < 100) {
      const eta = this.getETA();
      timeText += ` ETA: ${eta}`;
    }

    return chalk.gray(timeText);
  }

  /**
   * Gets elapsed time string
   * @returns {string} Elapsed time
   */
  getElapsedTime() {
    if (!this.startTime) return '0s';

    const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
    
    if (elapsed < 60) {
      return `${elapsed}s`;
    } else if (elapsed < 3600) {
      const minutes = Math.floor(elapsed / 60);
      const seconds = elapsed % 60;
      return `${minutes}m ${seconds}s`;
    } else {
      const hours = Math.floor(elapsed / 3600);
      const minutes = Math.floor((elapsed % 3600) / 60);
      return `${hours}h ${minutes}m`;
    }
  }

  /**
   * Gets estimated time of arrival
   * @returns {string} ETA string
   */
  getETA() {
    if (!this.startTime || this.currentPercentage <= 0) {
      return 'Unknown';
    }

    const elapsed = Date.now() - this.startTime;
    const rate = this.currentPercentage / elapsed;
    const remaining = (100 - this.currentPercentage) / rate;
    const eta = Math.floor(remaining / 1000);

    if (eta < 60) {
      return `${eta}s`;
    } else if (eta < 3600) {
      const minutes = Math.floor(eta / 60);
      const seconds = eta % 60;
      return `${minutes}m ${seconds}s`;
    } else {
      const hours = Math.floor(eta / 3600);
      const minutes = Math.floor((eta % 3600) / 60);
      return `${hours}h ${minutes}m`;
    }
  }

  /**
   * Starts the spinner animation
   */
  startSpinner() {
    if (this.spinnerInterval) return;

    this.spinnerInterval = setInterval(() => {
      this.spinnerIndex = (this.spinnerIndex + 1) % this.spinnerFrames.length;
      if (this.isActive) {
        this.render();
      }
    }, 100);
  }

  /**
   * Creates a progress callback function for use with other modules
   * @returns {Function} Progress callback function
   */
  createCallback() {
    return (progress) => {
      this.update(progress.stage, progress.message, progress.percentage);
    };
  }

  /**
   * Creates a step-based progress reporter
   * @param {Array} steps - Array of step names
   * @returns {Object} Step-based progress interface
   */
  createStepReporter(steps) {
    let currentStep = 0;
    
    return {
      start: () => {
        this.start(steps);
      },
      
      nextStep: (message = '') => {
        if (currentStep < steps.length) {
          const percentage = Math.round((currentStep / steps.length) * 100);
          this.update(steps[currentStep], message, percentage);
          currentStep++;
        }
      },
      
      updateCurrentStep: (message) => {
        if (currentStep > 0 && currentStep <= steps.length) {
          const percentage = Math.round(((currentStep - 1) / steps.length) * 100);
          this.update(steps[currentStep - 1], message, percentage);
        }
      },
      
      complete: (message = 'All steps completed') => {
        this.complete(message);
      },
      
      error: (message) => {
        this.error(message);
      }
    };
  }

  /**
   * Creates a multi-stage progress reporter with substeps
   * @param {Object} stageConfig - Configuration for stages and substeps
   * @returns {Object} Multi-stage progress interface
   */
  createMultiStageReporter(stageConfig) {
    const stages = Object.keys(stageConfig);
    let currentStageIndex = 0;
    let currentSubstep = 0;
    
    return {
      start: () => {
        this.start(stages);
      },
      
      startStage: (stageName, message = '') => {
        currentStageIndex = stages.indexOf(stageName);
        currentSubstep = 0;
        
        if (currentStageIndex >= 0) {
          const percentage = Math.round((currentStageIndex / stages.length) * 100);
          this.update(stageName, message, percentage);
        }
      },
      
      updateStage: (message, substepProgress = null) => {
        if (currentStageIndex >= 0 && currentStageIndex < stages.length) {
          const stageName = stages[currentStageIndex];
          let percentage = Math.round((currentStageIndex / stages.length) * 100);
          
          // Add substep progress within the current stage
          if (substepProgress !== null && substepProgress >= 0 && substepProgress <= 100) {
            const stageWeight = 100 / stages.length;
            percentage = Math.round((currentStageIndex / stages.length) * 100 + (substepProgress / 100) * stageWeight);
          }
          
          this.update(stageName, message, percentage);
        }
      },
      
      completeStage: (message = '') => {
        if (currentStageIndex >= 0 && currentStageIndex < stages.length) {
          const percentage = Math.round(((currentStageIndex + 1) / stages.length) * 100);
          this.update(stages[currentStageIndex], message, percentage);
        }
      },
      
      complete: (message = 'All stages completed') => {
        this.complete(message);
      },
      
      error: (message) => {
        this.error(message);
      }
    };
  }
}

module.exports = { ProgressReporter };