/**
 * ParameterStateTracker - Advanced parameter state management for Synthea CLI
 * 
 * This module provides:
 * 1. Real-time parameter state tracking and change detection
 * 2. Parameter value validation and constraint checking
 * 3. Change history and rollback capabilities
 * 4. Parameter conflict detection and resolution
 * 5. State persistence and restoration
 */

const EventEmitter = require('events');

class ParameterStateTracker extends EventEmitter {
  constructor(defaultsManager) {
    super();
    this.defaultsManager = defaultsManager;
    this.currentState = new Map();
    this.changeHistory = [];
    this.conflicts = new Map();
    this.validationErrors = new Map();
    this.initialized = false;
  }

  /**
   * Initialize the state tracker with defaults
   * @returns {Promise<void>}
   */
  async initialize() {
    if (this.initialized) return;

    if (!this.defaultsManager.initialized) {
      await this.defaultsManager.initialize();
    }

    // Initialize current state with all defaults
    const allDefaults = this.defaultsManager.getAllDefaults();
    
    for (const [categoryKey, category] of Object.entries(allDefaults)) {
      for (const [paramKey, param] of Object.entries(category.parameters)) {
        this.currentState.set(paramKey, {
          key: paramKey,
          value: param.default,
          originalDefault: param.default,
          state: 'DEFAULT',
          lastModified: new Date(),
          source: 'initialization',
          category: categoryKey,
          flag: param.flag,
          type: param.type,
          validation: param.validation,
          description: param.description
        });
      }
    }

    this.initialized = true;
    this.emit('initialized', { parameterCount: this.currentState.size });
  }

  /**
   * Set a parameter value with validation and state tracking
   * @param {string} paramKey - Parameter key
   * @param {any} value - New value
   * @param {string} source - Source of the change (user, preset, etc.)
   * @returns {object} Result of the operation
   */
  setParameter(paramKey, value, source = 'user') {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    const currentParam = this.currentState.get(paramKey);
    if (!currentParam) {
      return {
        success: false,
        error: `Unknown parameter: ${paramKey}`,
        suggestions: this.getSimilarParameterNames(paramKey)
      };
    }

    // Validate the new value
    const validation = this.validateParameterValue(paramKey, value);
    if (!validation.valid) {
      this.validationErrors.set(paramKey, validation.errors);
      return {
        success: false,
        error: `Validation failed for ${paramKey}: ${validation.errors.join(', ')}`,
        validation: validation
      };
    }

    // Clear any previous validation errors
    this.validationErrors.delete(paramKey);

    // Record the change in history
    const previousValue = currentParam.value;
    const previousState = currentParam.state;
    
    this.changeHistory.push({
      timestamp: new Date(),
      paramKey,
      previousValue,
      newValue: value,
      previousState,
      newState: this.determineParameterState(currentParam, value),
      source
    });

    // Update the parameter state
    const updatedParam = {
      ...currentParam,
      value: value,
      state: this.determineParameterState(currentParam, value),
      lastModified: new Date(),
      source: source
    };

    this.currentState.set(paramKey, updatedParam);

    // Check for conflicts
    this.checkForConflicts(paramKey, value);

    // Emit change event
    this.emit('parameterChanged', {
      paramKey,
      previousValue,
      newValue: value,
      previousState,
      newState: updatedParam.state,
      source
    });

    return {
      success: true,
      parameter: updatedParam,
      previousValue,
      changeId: this.changeHistory.length - 1
    };
  }

  /**
   * Get current value of a parameter
   * @param {string} paramKey - Parameter key
   * @returns {any} Current value or undefined if parameter doesn't exist
   */
  getParameter(paramKey) {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    const param = this.currentState.get(paramKey);
    return param ? param.value : undefined;
  }

  /**
   * Get complete parameter state information
   * @param {string} paramKey - Parameter key
   * @returns {object|null} Complete parameter state or null if not found
   */
  getParameterState(paramKey) {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    return this.currentState.get(paramKey) || null;
  }

  /**
   * Get all current parameter states
   * @returns {object} All parameter states as object
   */
  getAllParameterStates() {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    const states = {};
    for (const [key, param] of this.currentState.entries()) {
      states[key] = { ...param };
    }
    return states;
  }

  /**
   * Reset a parameter to its default value
   * @param {string} paramKey - Parameter key
   * @param {string} source - Source of the reset
   * @returns {object} Result of the operation
   */
  resetParameter(paramKey, source = 'user_reset') {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    const param = this.currentState.get(paramKey);
    if (!param) {
      return {
        success: false,
        error: `Unknown parameter: ${paramKey}`
      };
    }

    return this.setParameter(paramKey, param.originalDefault, source);
  }

  /**
   * Reset all parameters to their defaults
   * @param {string} source - Source of the reset
   * @returns {object} Result summary
   */
  resetAllParameters(source = 'user_reset_all') {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    const results = [];
    let successCount = 0;
    let errorCount = 0;

    for (const [paramKey, param] of this.currentState.entries()) {
      const result = this.resetParameter(paramKey, source);
      results.push({ paramKey, ...result });
      
      if (result.success) {
        successCount++;
      } else {
        errorCount++;
      }
    }

    this.emit('allParametersReset', { successCount, errorCount, source });

    return {
      success: errorCount === 0,
      successCount,
      errorCount,
      results
    };
  }

  /**
   * Apply multiple parameter changes in batch
   * @param {object} parameters - Object with parameter key-value pairs
   * @param {string} source - Source of the changes
   * @returns {object} Batch operation result
   */
  setParametersBatch(parameters, source = 'batch') {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    const results = [];
    let successCount = 0;
    let errorCount = 0;

    // Validate all parameters first
    const validationResults = {};
    for (const [paramKey, value] of Object.entries(parameters)) {
      const validation = this.validateParameterValue(paramKey, value);
      validationResults[paramKey] = validation;
      if (!validation.valid) {
        errorCount++;
      }
    }

    // If all validations pass, apply all changes
    if (errorCount === 0) {
      for (const [paramKey, value] of Object.entries(parameters)) {
        const result = this.setParameter(paramKey, value, source);
        results.push({ paramKey, ...result });
        
        if (result.success) {
          successCount++;
        } else {
          errorCount++;
        }
      }
    } else {
      // Return validation errors without making changes
      for (const [paramKey, validation] of Object.entries(validationResults)) {
        if (!validation.valid) {
          results.push({
            paramKey,
            success: false,
            error: `Validation failed: ${validation.errors.join(', ')}`,
            validation
          });
        }
      }
    }

    this.emit('batchParametersChanged', {
      successCount,
      errorCount,
      source,
      parameters: Object.keys(parameters)
    });

    return {
      success: errorCount === 0,
      successCount,
      errorCount,
      results
    };
  }

  /**
   * Get parameters that have been changed from defaults
   * @returns {object[]} Array of changed parameters
   */
  getChangedParameters() {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    const changed = [];
    for (const param of this.currentState.values()) {
      if (param.state !== 'DEFAULT') {
        changed.push({ ...param });
      }
    }

    return changed.sort((a, b) => b.lastModified - a.lastModified);
  }

  /**
   * Get change history
   * @param {number} limit - Maximum number of changes to return
   * @returns {object[]} Array of changes
   */
  getChangeHistory(limit = 50) {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    return this.changeHistory
      .slice(-limit)
      .reverse()
      .map(change => ({ ...change }));
  }

  /**
   * Rollback to a specific change in history
   * @param {number} changeId - Change ID to rollback to
   * @param {string} source - Source of the rollback
   * @returns {object} Rollback result
   */
  rollbackToChange(changeId, source = 'rollback') {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    if (changeId < 0 || changeId >= this.changeHistory.length) {
      return {
        success: false,
        error: `Invalid change ID: ${changeId}`
      };
    }

    const targetChange = this.changeHistory[changeId];
    const result = this.setParameter(targetChange.paramKey, targetChange.previousValue, source);

    this.emit('parameterRolledBack', {
      changeId,
      paramKey: targetChange.paramKey,
      restoredValue: targetChange.previousValue,
      source
    });

    return result;
  }

  /**
   * Get current validation errors
   * @returns {object} Validation errors by parameter key
   */
  getValidationErrors() {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    return Object.fromEntries(this.validationErrors);
  }

  /**
   * Get current parameter conflicts
   * @returns {object} Conflicts by parameter key
   */
  getConflicts() {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    return Object.fromEntries(this.conflicts);
  }

  /**
   * Export current state to JSON
   * @returns {object} Exportable state object
   */
  exportState() {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    return {
      metadata: {
        exportTime: new Date().toISOString(),
        version: '1.0.0'
      },
      parameters: Object.fromEntries(this.currentState),
      changeHistory: this.changeHistory,
      validationErrors: Object.fromEntries(this.validationErrors),
      conflicts: Object.fromEntries(this.conflicts)
    };
  }

  /**
   * Import state from JSON
   * @param {object} stateData - State data to import
   * @param {string} source - Source of the import
   * @returns {object} Import result
   */
  importState(stateData, source = 'import') {
    if (!this.initialized) {
      throw new Error('ParameterStateTracker not initialized. Call initialize() first.');
    }

    try {
      // Validate the imported data structure
      if (!stateData.parameters) {
        throw new Error('Invalid state data: missing parameters');
      }

      const importResults = [];
      let successCount = 0;
      let errorCount = 0;

      // Import parameters
      for (const [paramKey, paramData] of Object.entries(stateData.parameters)) {
        if (this.currentState.has(paramKey)) {
          const result = this.setParameter(paramKey, paramData.value, source);
          importResults.push({ paramKey, ...result });
          
          if (result.success) {
            successCount++;
          } else {
            errorCount++;
          }
        } else {
          importResults.push({
            paramKey,
            success: false,
            error: `Unknown parameter in import: ${paramKey}`
          });
          errorCount++;
        }
      }

      this.emit('stateImported', {
        successCount,
        errorCount,
        source,
        importTime: new Date()
      });

      return {
        success: errorCount === 0,
        successCount,
        errorCount,
        results: importResults
      };
    } catch (error) {
      return {
        success: false,
        error: `Import failed: ${error.message}`
      };
    }
  }

  // Private helper methods

  /**
   * Determine parameter state based on value comparison
   * @param {object} param - Parameter object
   * @param {any} value - New value
   * @returns {string} Parameter state
   */
  determineParameterState(param, value) {
    if (value === param.originalDefault) {
      return 'DEFAULT';
    } else if (param.state === 'DEFAULT') {
      return 'USER_INPUT';
    } else {
      return 'CHANGED';
    }
  }

  /**
   * Validate parameter value using DefaultsManager
   * @param {string} paramKey - Parameter key
   * @param {any} value - Value to validate
   * @returns {object} Validation result
   */
  validateParameterValue(paramKey, value) {
    return this.defaultsManager.validateParameterValue(paramKey, value);
  }

  /**
   * Check for parameter conflicts
   * @param {string} paramKey - Parameter key
   * @param {any} value - Parameter value
   */
  checkForConflicts(paramKey, value) {
    // Clear existing conflicts for this parameter
    this.conflicts.delete(paramKey);

    // Check for specific conflict patterns
    const conflicts = [];

    // Example: Check for mutually exclusive parameters
    if (paramKey === 'onlyDeadPatients' && value === 'true') {
      const aliveParam = this.currentState.get('onlyAlivePatients');
      if (aliveParam && aliveParam.value === 'true') {
        conflicts.push('Cannot have both onlyDeadPatients and onlyAlivePatients set to true');
      }
    }

    if (paramKey === 'onlyAlivePatients' && value === 'true') {
      const deadParam = this.currentState.get('onlyDeadPatients');
      if (deadParam && deadParam.value === 'true') {
        conflicts.push('Cannot have both onlyAlivePatients and onlyDeadPatients set to true');
      }
    }

    // Add more conflict checks as needed...

    if (conflicts.length > 0) {
      this.conflicts.set(paramKey, conflicts);
      this.emit('conflictDetected', { paramKey, conflicts });
    }
  }

  /**
   * Get similar parameter names for suggestions
   * @param {string} paramKey - Parameter key
   * @returns {string[]} Array of similar parameter names
   */
  getSimilarParameterNames(paramKey) {
    const allKeys = Array.from(this.currentState.keys());
    const similar = [];

    for (const key of allKeys) {
      if (key.toLowerCase().includes(paramKey.toLowerCase()) ||
          paramKey.toLowerCase().includes(key.toLowerCase())) {
        similar.push(key);
      }
    }

    return similar.slice(0, 5); // Return top 5 suggestions
  }
}

module.exports = { ParameterStateTracker };