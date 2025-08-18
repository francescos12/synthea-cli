/**
 * ParameterMerger - Advanced parameter conflict resolution and merging for Synthea CLI
 * 
 * This module provides:
 * 1. Intelligent parameter merging with conflict detection
 * 2. Priority-based conflict resolution strategies
 * 3. Parameter dependency validation and enforcement
 * 4. Type-aware value coercion and validation
 * 5. Merge preview and analysis capabilities
 */

class ParameterMerger {
  constructor(defaultsManager) {
    this.defaultsManager = defaultsManager;
    this.mergeStrategies = new Map();
    this.conflictResolvers = new Map();
    this.dependencyRules = new Map();
    
    this.initializeMergeStrategies();
    this.initializeConflictResolvers();
    this.initializeDependencyRules();
  }

  /**
   * Merge multiple parameter sources with conflict resolution
   * @param {object[]} parameterSources - Array of parameter source objects
   * @param {object} options - Merge options
   * @returns {object} Merge result with resolved conflicts
   */
  mergeParameters(parameterSources, options = {}) {
    const {
      strategy = 'priority_override',
      validateDependencies = true,
      coerceTypes = true,
      reportConflicts = true
    } = options;

    const result = {
      parameters: {},
      conflicts: [],
      dependencies: [],
      warnings: [],
      errors: [],
      metadata: {
        sourceCount: parameterSources.length,
        strategy: strategy,
        mergedAt: new Date().toISOString()
      }
    };

    // Process each parameter across all sources
    const allParameterKeys = this.getAllParameterKeys(parameterSources);
    
    for (const paramKey of allParameterKeys) {
      const parameterValues = this.extractParameterValues(paramKey, parameterSources);
      const mergeResult = this.mergeParameter(paramKey, parameterValues, strategy, options);
      
      result.parameters[paramKey] = mergeResult.value;
      
      if (mergeResult.conflicts.length > 0) {
        result.conflicts.push(...mergeResult.conflicts);
      }
      
      if (mergeResult.warnings.length > 0) {
        result.warnings.push(...mergeResult.warnings);
      }
      
      if (mergeResult.errors.length > 0) {
        result.errors.push(...mergeResult.errors);
      }
    }

    // Validate dependencies if requested
    if (validateDependencies) {
      const dependencyResult = this.validateDependencies(result.parameters);
      result.dependencies = dependencyResult.violations;
      result.warnings.push(...dependencyResult.warnings);
      result.errors.push(...dependencyResult.errors);
    }

    // Apply type coercion if requested
    if (coerceTypes) {
      const coercionResult = this.coerceParameterTypes(result.parameters);
      result.parameters = coercionResult.parameters;
      result.warnings.push(...coercionResult.warnings);
      result.errors.push(...coercionResult.errors);
    }

    return result;
  }

  /**
   * Merge a single parameter from multiple sources
   * @param {string} paramKey - Parameter key
   * @param {object[]} parameterValues - Array of parameter value objects
   * @param {string} strategy - Merge strategy
   * @param {object} options - Merge options
   * @returns {object} Single parameter merge result
   */
  mergeParameter(paramKey, parameterValues, strategy, options) {
    const result = {
      value: null,
      conflicts: [],
      warnings: [],
      errors: [],
      resolution: null
    };

    // Filter out undefined/null values
    const validValues = parameterValues.filter(pv => 
      pv.value !== undefined && 
      pv.value !== null && 
      pv.value !== ''
    );

    if (validValues.length === 0) {
      // No valid values, use default
      const defaultValue = this.defaultsManager.getDefault(paramKey);
      result.value = defaultValue;
      result.resolution = 'default_fallback';
      return result;
    }

    if (validValues.length === 1) {
      // No conflicts, use the single value
      result.value = validValues[0].value;
      result.resolution = 'no_conflict';
      return result;
    }

    // Multiple values - check for conflicts
    const uniqueValues = [...new Set(validValues.map(pv => JSON.stringify(pv.value)))];
    
    if (uniqueValues.length === 1) {
      // All values are the same, no conflict
      result.value = validValues[0].value;
      result.resolution = 'identical_values';
      return result;
    }

    // We have a conflict - apply resolution strategy
    const conflictInfo = {
      parameter: paramKey,
      values: validValues,
      uniqueValueCount: uniqueValues.length
    };

    result.conflicts.push(conflictInfo);

    // Apply merge strategy
    const strategyFunction = this.mergeStrategies.get(strategy);
    if (strategyFunction) {
      const strategyResult = strategyFunction.call(this, paramKey, validValues, options);
      result.value = strategyResult.value;
      result.resolution = strategyResult.resolution;
      result.warnings.push(...(strategyResult.warnings || []));
      result.errors.push(...(strategyResult.errors || []));
    } else {
      // Default to last value wins
      result.value = validValues[validValues.length - 1].value;
      result.resolution = 'last_wins_fallback';
      result.warnings.push(`Unknown merge strategy '${strategy}', using last value`);
    }

    return result;
  }

  /**
   * Preview merge operation without executing it
   * @param {object[]} parameterSources - Parameter sources
   * @param {object} options - Preview options
   * @returns {object} Preview result
   */
  previewMerge(parameterSources, options = {}) {
    const preview = {
      wouldConflict: [],
      wouldChange: [],
      wouldUseDefaults: [],
      statistics: {
        totalParameters: 0,
        conflictCount: 0,
        changeCount: 0,
        defaultCount: 0
      }
    };

    const allParameterKeys = this.getAllParameterKeys(parameterSources);
    
    for (const paramKey of allParameterKeys) {
      const parameterValues = this.extractParameterValues(paramKey, parameterSources);
      const validValues = parameterValues.filter(pv => 
        pv.value !== undefined && 
        pv.value !== null && 
        pv.value !== ''
      );

      preview.statistics.totalParameters++;

      if (validValues.length === 0) {
        preview.wouldUseDefaults.push({
          parameter: paramKey,
          defaultValue: this.defaultsManager.getDefault(paramKey)
        });
        preview.statistics.defaultCount++;
      } else if (validValues.length > 1) {
        const uniqueValues = [...new Set(validValues.map(pv => JSON.stringify(pv.value)))];
        
        if (uniqueValues.length > 1) {
          preview.wouldConflict.push({
            parameter: paramKey,
            conflictingValues: validValues,
            resolution: options.strategy || 'priority_override'
          });
          preview.statistics.conflictCount++;
        }
      }

      // Check if value would change from current state
      const currentValue = this.defaultsManager.getDefault(paramKey);
      const finalValue = validValues.length > 0 ? validValues[validValues.length - 1].value : currentValue;
      
      if (currentValue !== finalValue) {
        preview.wouldChange.push({
          parameter: paramKey,
          currentValue,
          newValue: finalValue
        });
        preview.statistics.changeCount++;
      }
    }

    return preview;
  }

  /**
   * Validate parameter dependencies
   * @param {object} parameters - Parameters to validate
   * @returns {object} Dependency validation result
   */
  validateDependencies(parameters) {
    const result = {
      violations: [],
      warnings: [],
      errors: []
    };

    for (const [ruleKey, rule] of this.dependencyRules.entries()) {
      const violation = rule.validate(parameters);
      
      if (violation) {
        result.violations.push({
          rule: ruleKey,
          violation: violation,
          severity: rule.severity || 'warning',
          suggestion: rule.suggestion || null
        });

        if (rule.severity === 'error') {
          result.errors.push(`Dependency violation: ${violation}`);
        } else {
          result.warnings.push(`Dependency warning: ${violation}`);
        }
      }
    }

    return result;
  }

  /**
   * Coerce parameter types based on their definitions
   * @param {object} parameters - Parameters to coerce
   * @returns {object} Type coercion result
   */
  coerceParameterTypes(parameters) {
    const result = {
      parameters: {},
      warnings: [],
      errors: []
    };

    for (const [paramKey, value] of Object.entries(parameters)) {
      const paramInfo = this.defaultsManager.getParameterInfo(paramKey);
      
      if (!paramInfo) {
        result.parameters[paramKey] = value;
        result.warnings.push(`Unknown parameter '${paramKey}', skipping type coercion`);
        continue;
      }

      try {
        const coercedValue = this.coerceValue(value, paramInfo.type, paramInfo.validation);
        result.parameters[paramKey] = coercedValue;
        
        if (coercedValue !== value) {
          result.warnings.push(`Coerced '${paramKey}' from ${typeof value} to ${typeof coercedValue}`);
        }
      } catch (error) {
        result.parameters[paramKey] = value;
        result.errors.push(`Failed to coerce '${paramKey}': ${error.message}`);
      }
    }

    return result;
  }

  // Private helper methods

  /**
   * Get all unique parameter keys from sources
   * @param {object[]} parameterSources - Parameter sources
   * @returns {string[]} Array of parameter keys
   */
  getAllParameterKeys(parameterSources) {
    const keys = new Set();
    
    for (const source of parameterSources) {
      if (source.parameters) {
        Object.keys(source.parameters).forEach(key => keys.add(key));
      }
    }

    return Array.from(keys);
  }

  /**
   * Extract parameter values from all sources
   * @param {string} paramKey - Parameter key
   * @param {object[]} parameterSources - Parameter sources
   * @returns {object[]} Array of parameter value objects
   */
  extractParameterValues(paramKey, parameterSources) {
    const values = [];
    
    for (let i = 0; i < parameterSources.length; i++) {
      const source = parameterSources[i];
      
      if (source.parameters && source.parameters.hasOwnProperty(paramKey)) {
        values.push({
          value: source.parameters[paramKey],
          source: source.name || `source_${i}`,
          priority: source.priority || i,
          metadata: source.metadata || {}
        });
      }
    }

    return values;
  }

  /**
   * Coerce a value to a specific type
   * @param {any} value - Value to coerce
   * @param {string} type - Target type
   * @param {object} validation - Validation rules
   * @returns {any} Coerced value
   */
  coerceValue(value, type, validation = {}) {
    switch (type) {
      case 'integer':
        const intValue = parseInt(value, 10);
        if (isNaN(intValue)) {
          throw new Error(`Cannot coerce '${value}' to integer`);
        }
        return intValue;

      case 'double':
      case 'float':
        const floatValue = parseFloat(value);
        if (isNaN(floatValue)) {
          throw new Error(`Cannot coerce '${value}' to number`);
        }
        return floatValue;

      case 'boolean':
        if (typeof value === 'boolean') return value;
        if (typeof value === 'string') {
          const lowerValue = value.toLowerCase();
          if (['true', 'yes', '1', 'on'].includes(lowerValue)) return true;
          if (['false', 'no', '0', 'off'].includes(lowerValue)) return false;
        }
        throw new Error(`Cannot coerce '${value}' to boolean`);

      case 'string':
        return String(value);

      case 'list':
        if (Array.isArray(value)) return value;
        if (typeof value === 'string') {
          const separator = validation.separator || ',';
          return value.split(separator).map(item => item.trim());
        }
        throw new Error(`Cannot coerce '${value}' to list`);

      default:
        return value;
    }
  }

  /**
   * Initialize merge strategies
   */
  initializeMergeStrategies() {
    // Priority override: higher priority wins
    this.mergeStrategies.set('priority_override', (paramKey, values, options) => {
      const sorted = values.sort((a, b) => (b.priority || 0) - (a.priority || 0));
      return {
        value: sorted[0].value,
        resolution: 'priority_override',
        winner: sorted[0].source
      };
    });

    // Last wins: most recent value wins
    this.mergeStrategies.set('last_wins', (paramKey, values, options) => {
      return {
        value: values[values.length - 1].value,
        resolution: 'last_wins',
        winner: values[values.length - 1].source
      };
    });

    // First wins: first value wins
    this.mergeStrategies.set('first_wins', (paramKey, values, options) => {
      return {
        value: values[0].value,
        resolution: 'first_wins',
        winner: values[0].source
      };
    });

    // User override: prefer user-specified values
    this.mergeStrategies.set('user_override', (paramKey, values, options) => {
      const userValue = values.find(v => v.source === 'user' || v.source === 'cli');
      if (userValue) {
        return {
          value: userValue.value,
          resolution: 'user_override',
          winner: userValue.source
        };
      }
      
      // Fallback to priority
      return this.mergeStrategies.get('priority_override')(paramKey, values, options);
    });

    // Explicit choice: require explicit conflict resolution
    this.mergeStrategies.set('explicit_choice', (paramKey, values, options) => {
      const choice = options.explicitChoices && options.explicitChoices[paramKey];
      if (choice !== undefined) {
        const chosenValue = values.find(v => v.source === choice);
        if (chosenValue) {
          return {
            value: chosenValue.value,
            resolution: 'explicit_choice',
            winner: choice
          };
        }
      }
      
      return {
        value: null,
        resolution: 'explicit_choice_required',
        errors: [`Explicit choice required for conflicting parameter '${paramKey}'`]
      };
    });
  }

  /**
   * Initialize conflict resolvers
   */
  initializeConflictResolvers() {
    // Add specific conflict resolution rules here
    this.conflictResolvers.set('mutually_exclusive', (paramKey, values) => {
      // Handle mutually exclusive parameters
      const exclusiveGroups = {
        'onlyDeadPatients': ['onlyAlivePatients'],
        'onlyAlivePatients': ['onlyDeadPatients']
      };

      if (exclusiveGroups[paramKey]) {
        return {
          type: 'mutually_exclusive',
          conflictsWith: exclusiveGroups[paramKey],
          resolution: 'disable_conflicting'
        };
      }

      return null;
    });
  }

  /**
   * Initialize dependency rules
   */
  initializeDependencyRules() {
    // Rule: bulk data requires FHIR export
    this.dependencyRules.set('bulk_data_requires_fhir', {
      validate: (params) => {
        if (params.bulkData === 'true' && params.fhirExport !== 'true') {
          return 'Bulk data export requires FHIR export to be enabled';
        }
        return null;
      },
      severity: 'error',
      suggestion: 'Enable FHIR export when using bulk data'
    });

    // Rule: CSV included/excluded files are mutually exclusive
    this.dependencyRules.set('csv_include_exclude_exclusive', {
      validate: (params) => {
        if (params.csvIncludedFiles && params.csvExcludedFiles) {
          return 'Cannot specify both CSV included and excluded files';
        }
        return null;
      },
      severity: 'error',
      suggestion: 'Use either included files OR excluded files, not both'
    });

    // Rule: Age range format validation
    this.dependencyRules.set('age_range_format', {
      validate: (params) => {
        if (params.age && !/^\d+(-\d+)?$/.test(params.age)) {
          return 'Age range must be in format "min-max" or single number';
        }
        return null;
      },
      severity: 'error',
      suggestion: 'Use format like "25-65" or "18"'
    });

    // Rule: Population size recommendations
    this.dependencyRules.set('population_size_recommendation', {
      validate: (params) => {
        const population = parseInt(params.population, 10);
        if (population > 10000) {
          return 'Large population sizes may take significant time and memory';
        }
        return null;
      },
      severity: 'warning',
      suggestion: 'Consider using smaller population for testing'
    });

    // Rule: Dead/alive patient exclusivity
    this.dependencyRules.set('dead_alive_exclusive', {
      validate: (params) => {
        if (params.onlyDeadPatients === 'true' && params.onlyAlivePatients === 'true') {
          return 'Cannot have both onlyDeadPatients and onlyAlivePatients enabled';
        }
        return null;
      },
      severity: 'error',
      suggestion: 'Choose either dead patients OR alive patients, not both'
    });
  }
}

module.exports = { ParameterMerger };