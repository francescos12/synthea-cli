/**
 * DefaultsManager - Comprehensive Synthea parameter defaults management for Gradle-based execution
 * 
 * This module provides:
 * 1. Complete default values extraction from synthea.properties
 * 2. Gradle-aware parameter resolution and validation
 * 3. Dynamic defaults discovery from Synthea installation
 * 4. Rich parameter categorization and metadata
 */

const fs = require('fs-extra');
const path = require('path');
const { ParameterDiscovery } = require('./ParameterDiscovery');
const { execSync } = require('child_process');

class DefaultsManager {
  constructor(configManager) {
    this.config = configManager;
    this.parameterDiscovery = new ParameterDiscovery();
    this.defaults = new Map();
    this.propertiesDefaults = new Map();
    this.gradleDefaults = new Map();
    this.initialized = false;
  }

  /**
   * Initialize defaults from all sources
   * @returns {Promise<void>}
   */
  async initialize() {
    if (this.initialized) return;

    try {
      // Load defaults from synthea.properties
      await this.loadPropertiesDefaults();
      
      // Load defaults from Gradle help output
      await this.loadGradleDefaults();
      
      // Merge all defaults
      this.mergeAllDefaults();
      
      this.initialized = true;
      console.log(`🔧 DefaultsManager initialized with ${this.defaults.size} parameters`);
    } catch (error) {
      console.warn('Warning: Could not fully initialize DefaultsManager:', error.message);
      // Initialize with basic defaults from ParameterDiscovery
      this.initializeBasicDefaults();
      this.initialized = true;
    }
  }

  /**
   * Load defaults from synthea.properties file
   * @returns {Promise<void>}
   */
  async loadPropertiesDefaults() {
    const config = this.config.getConfig();
    if (!config.syntheaPath) {
      throw new Error('Synthea path not configured');
    }

    const propertiesPath = path.join(config.syntheaPath, 'src', 'main', 'resources', 'synthea.properties');
    
    if (!await fs.pathExists(propertiesPath)) {
      throw new Error(`Properties file not found: ${propertiesPath}`);
    }

    const propertiesContent = await fs.readFile(propertiesPath, 'utf8');
    const lines = propertiesContent.split('\n');

    for (const line of lines) {
      const trimmed = line.trim();
      
      // Skip comments and empty lines
      if (trimmed.startsWith('#') || trimmed.startsWith('//') || !trimmed.includes('=')) {
        continue;
      }

      const [key, ...valueParts] = trimmed.split('=');
      const value = valueParts.join('=').trim();
      
      if (key && value !== '') {
        this.propertiesDefaults.set(key.trim(), value);
      }
    }

    console.log(`📄 Loaded ${this.propertiesDefaults.size} defaults from synthea.properties`);
  }

  /**
   * Load defaults from Gradle help output (if available)
   * @returns {Promise<void>}
   */
  async loadGradleDefaults() {
    const config = this.config.getConfig();
    if (!config.syntheaPath) return;

    try {
      const cmdInfo = this.config.getSyntheaCommand();
      
      // Try to get help output to discover more parameters
      const helpCommand = `${cmdInfo.command} run -Params="['-h']"`;
      const helpOutput = execSync(helpCommand, { 
        cwd: cmdInfo.cwd,
        encoding: 'utf8',
        timeout: 30000,
        stdio: ['ignore', 'pipe', 'pipe']
      });

      this.parseGradleHelpOutput(helpOutput);
      console.log(`⚙️ Loaded ${this.gradleDefaults.size} defaults from Gradle help`);
    } catch (error) {
      // Help might not be available or might fail, that's okay
      console.log('📝 Gradle help not available, using static defaults');
    }
  }

  /**
   * Parse Gradle help output to extract parameter information
   * @param {string} helpOutput - Help command output
   */
  parseGradleHelpOutput(helpOutput) {
    const lines = helpOutput.split('\n');
    let inOptionsSection = false;

    for (const line of lines) {
      const trimmed = line.trim();
      
      // Look for options section
      if (trimmed.toLowerCase().includes('options:') || trimmed.toLowerCase().includes('arguments:')) {
        inOptionsSection = true;
        continue;
      }

      // Parse option lines
      if (inOptionsSection && trimmed.startsWith('-')) {
        const optionMatch = trimmed.match(/^(-\w+|--[\w.]+)(?:\s+<([^>]+)>)?\s*(.*)$/);
        if (optionMatch) {
          const [, flag, type, description] = optionMatch;
          this.gradleDefaults.set(flag, {
            type: type || 'string',
            description: description || '',
            source: 'gradle_help'
          });
        }
      }
    }
  }

  /**
   * Merge all defaults sources into unified defaults map
   */
  mergeAllDefaults() {
    const allParams = this.parameterDiscovery.getAllParameters();

    // Start with parameter discovery defaults
    Object.entries(allParams).forEach(([categoryKey, category]) => {
      Object.entries(category.parameters).forEach(([paramKey, param]) => {
        this.defaults.set(paramKey, {
          key: paramKey,
          category: categoryKey,
          categoryName: category.category,
          categoryColor: category.color,
          flag: param.flag,
          type: param.type,
          description: param.description,
          default: param.default,
          configKey: param.configKey,
          validation: param.validation,
          example: param.example,
          source: 'discovery',
          hasPropertyDefault: false,
          hasGradleDefault: false,
          propertyValue: null,
          gradleValue: null
        });
      });
    });

    // Overlay properties file defaults
    for (const [propKey, propValue] of this.propertiesDefaults.entries()) {
      // Find parameters that match this property key
      for (const [paramKey, paramData] of this.defaults.entries()) {
        if (paramData.configKey === propKey) {
          paramData.hasPropertyDefault = true;
          paramData.propertyValue = propValue;
          paramData.default = propValue; // Override with actual property value
          break;
        }
      }
    }

    // Overlay gradle defaults
    for (const [gradleFlag, gradleData] of this.gradleDefaults.entries()) {
      for (const [paramKey, paramData] of this.defaults.entries()) {
        if (paramData.flag === gradleFlag) {
          paramData.hasGradleDefault = true;
          paramData.gradleValue = gradleData;
          break;
        }
      }
    }
  }

  /**
   * Initialize basic defaults from ParameterDiscovery if full initialization fails
   */
  initializeBasicDefaults() {
    const allParams = this.parameterDiscovery.getAllParameters();

    Object.entries(allParams).forEach(([categoryKey, category]) => {
      Object.entries(category.parameters).forEach(([paramKey, param]) => {
        this.defaults.set(paramKey, {
          key: paramKey,
          category: categoryKey,
          categoryName: category.category,
          categoryColor: category.color,
          flag: param.flag,
          type: param.type,
          description: param.description,
          default: param.default,
          configKey: param.configKey,
          validation: param.validation,
          example: param.example,
          source: 'discovery_basic',
          hasPropertyDefault: false,
          hasGradleDefault: false,
          propertyValue: null,
          gradleValue: null
        });
      });
    });

    console.log(`📋 Initialized with ${this.defaults.size} basic defaults`);
  }

  /**
   * Get all defaults organized by category
   * @returns {object} Defaults organized by category
   */
  getAllDefaults() {
    if (!this.initialized) {
      throw new Error('DefaultsManager not initialized. Call initialize() first.');
    }

    const categorized = {};
    
    for (const paramData of this.defaults.values()) {
      if (!categorized[paramData.category]) {
        categorized[paramData.category] = {
          categoryName: paramData.categoryName,
          categoryColor: paramData.categoryColor,
          parameters: {}
        };
      }
      
      categorized[paramData.category].parameters[paramData.key] = { ...paramData };
    }

    return categorized;
  }

  /**
   * Get default value for a specific parameter
   * @param {string} paramKey - Parameter key
   * @returns {any} Default value or null if not found
   */
  getDefault(paramKey) {
    if (!this.initialized) {
      throw new Error('DefaultsManager not initialized. Call initialize() first.');
    }

    const param = this.defaults.get(paramKey);
    return param ? param.default : null;
  }

  /**
   * Get complete parameter information including defaults
   * @param {string} paramKey - Parameter key
   * @returns {object|null} Complete parameter info or null if not found
   */
  getParameterInfo(paramKey) {
    if (!this.initialized) {
      throw new Error('DefaultsManager not initialized. Call initialize() first.');
    }

    return this.defaults.get(paramKey) || null;
  }

  /**
   * Get all parameters for a specific category
   * @param {string} categoryKey - Category key
   * @returns {object[]} Array of parameters in the category
   */
  getParametersByCategory(categoryKey) {
    if (!this.initialized) {
      throw new Error('DefaultsManager not initialized. Call initialize() first.');
    }

    const categoryParams = [];
    
    for (const paramData of this.defaults.values()) {
      if (paramData.category === categoryKey) {
        categoryParams.push({ ...paramData });
      }
    }

    return categoryParams.sort((a, b) => a.key.localeCompare(b.key));
  }

  /**
   * Search parameters by keyword
   * @param {string} keyword - Search keyword
   * @returns {object[]} Array of matching parameters
   */
  searchParameters(keyword) {
    if (!this.initialized) {
      throw new Error('DefaultsManager not initialized. Call initialize() first.');
    }

    const results = [];
    const searchTerm = keyword.toLowerCase();

    for (const paramData of this.defaults.values()) {
      const matches = 
        paramData.key.toLowerCase().includes(searchTerm) ||
        paramData.description.toLowerCase().includes(searchTerm) ||
        (paramData.flag && paramData.flag.toLowerCase().includes(searchTerm)) ||
        (paramData.configKey && paramData.configKey.toLowerCase().includes(searchTerm));

      if (matches) {
        results.push({ ...paramData });
      }
    }

    return results.sort((a, b) => a.key.localeCompare(b.key));
  }

  /**
   * Get parameter by flag
   * @param {string} flag - Parameter flag
   * @returns {object|null} Parameter info or null if not found
   */
  getParameterByFlag(flag) {
    if (!this.initialized) {
      throw new Error('DefaultsManager not initialized. Call initialize() first.');
    }

    for (const paramData of this.defaults.values()) {
      if (paramData.flag === flag) {
        return { ...paramData };
      }
    }

    return null;
  }

  /**
   * Validate a parameter value against its definition
   * @param {string} paramKey - Parameter key
   * @param {any} value - Value to validate
   * @returns {object} Validation result
   */
  validateParameterValue(paramKey, value) {
    if (!this.initialized) {
      throw new Error('DefaultsManager not initialized. Call initialize() first.');
    }

    return this.parameterDiscovery.validateParameter(paramKey, value);
  }

  /**
   * Get all available categories
   * @returns {object[]} Array of category information
   */
  getCategories() {
    if (!this.initialized) {
      throw new Error('DefaultsManager not initialized. Call initialize() first.');
    }

    const categories = new Map();
    
    for (const paramData of this.defaults.values()) {
      if (!categories.has(paramData.category)) {
        categories.set(paramData.category, {
          key: paramData.category,
          name: paramData.categoryName,
          color: paramData.categoryColor,
          count: 0
        });
      }
      categories.get(paramData.category).count++;
    }

    return Array.from(categories.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * Get statistics about loaded defaults
   * @returns {object} Statistics object
   */
  getStatistics() {
    if (!this.initialized) {
      throw new Error('DefaultsManager not initialized. Call initialize() first.');
    }

    const stats = {
      totalParameters: this.defaults.size,
      parametersWithPropertyDefaults: 0,
      parametersWithGradleDefaults: 0,
      parametersWithBothDefaults: 0,
      categories: this.getCategories().length,
      propertiesFileEntries: this.propertiesDefaults.size,
      gradleParametersDiscovered: this.gradleDefaults.size
    };

    for (const paramData of this.defaults.values()) {
      if (paramData.hasPropertyDefault) stats.parametersWithPropertyDefaults++;
      if (paramData.hasGradleDefault) stats.parametersWithGradleDefaults++;
      if (paramData.hasPropertyDefault && paramData.hasGradleDefault) stats.parametersWithBothDefaults++;
    }

    return stats;
  }

  /**
   * Export all defaults to a JSON file for debugging or preset creation
   * @param {string} outputPath - Output file path
   * @returns {Promise<void>}
   */
  async exportDefaults(outputPath) {
    if (!this.initialized) {
      throw new Error('DefaultsManager not initialized. Call initialize() first.');
    }

    const exportData = {
      metadata: {
        exportTime: new Date().toISOString(),
        statistics: this.getStatistics(),
        syntheaPath: this.config.getConfig().syntheaPath
      },
      defaults: this.getAllDefaults(),
      propertiesDefaults: Object.fromEntries(this.propertiesDefaults),
      gradleDefaults: Object.fromEntries(this.gradleDefaults)
    };

    await fs.writeJson(outputPath, exportData, { spaces: 2 });
    console.log(`📁 Exported defaults to: ${outputPath}`);
  }

  /**
   * Build Gradle-compatible command arguments from parameters
   * @param {object} userParams - User-specified parameters
   * @returns {object} Gradle command structure
   */
  buildGradleCommand(userParams = {}) {
    if (!this.initialized) {
      throw new Error('DefaultsManager not initialized. Call initialize() first.');
    }

    const cmdInfo = this.config.getSyntheaCommand();
    const args = [];
    const parameterStates = new Map();

    // Process each parameter
    for (const [paramKey, paramData] of this.defaults.entries()) {
      const userValue = userParams[paramKey];
      const hasUserValue = userValue !== undefined && userValue !== null;
      
      let effectiveValue = hasUserValue ? userValue : paramData.default;
      let state = hasUserValue ? 'USER_INPUT' : 'DEFAULT';

      // Special handling for certain parameter types
      if (paramData.type === 'boolean' && effectiveValue === 'false') {
        // Don't include false boolean flags
        continue;
      }

      if (effectiveValue && paramData.flag && paramData.flag !== 'positional') {
        if (paramData.type === 'boolean' && effectiveValue === 'true') {
          args.push(paramData.flag);
        } else if (paramData.type !== 'flag') {
          args.push(paramData.flag);
          args.push(effectiveValue.toString());
        }
      }

      // Track parameter state for display
      parameterStates.set(paramKey, {
        key: paramKey,
        flag: paramData.flag,
        value: effectiveValue,
        default: paramData.default,
        state: state,
        category: paramData.category,
        description: paramData.description,
        type: paramData.type
      });
    }

    return {
      command: cmdInfo.command,
      baseArgs: cmdInfo.args,
      syntheaArgs: args,
      workingDirectory: cmdInfo.cwd,
      parameterStates: Object.fromEntries(parameterStates),
      fullCommand: `${cmdInfo.command} ${cmdInfo.args.join(' ')} -Params="[${args.map(arg => `'${arg}'`).join(',')}]"`
    };
  }
}

module.exports = { DefaultsManager };