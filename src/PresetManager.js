/**
 * PresetManager - Advanced preset management system for Synthea CLI
 * 
 * This module provides:
 * 1. Named preset creation, storage, and loading
 * 2. Parameter merging and override capabilities
 * 3. Preset versioning and validation
 * 4. Import/export functionality for preset sharing
 * 5. Preset templates and inheritance
 */

const fs = require('fs-extra');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

class PresetManager {
  constructor(configManager, defaultsManager) {
    this.config = configManager;
    this.defaultsManager = defaultsManager;
    this.presetsDir = path.join(os.homedir(), '.synthea-cli', 'presets');
    this.presets = new Map();
    this.templates = new Map();
    this.initialized = false;
  }

  /**
   * Initialize the preset manager
   * @returns {Promise<void>}
   */
  async initialize() {
    if (this.initialized) return;

    // Ensure presets directory exists
    await fs.ensureDir(this.presetsDir);

    // Load existing presets
    await this.loadAllPresets();

    // Initialize built-in templates
    this.initializeBuiltInTemplates();

    this.initialized = true;
    console.log(`🎯 PresetManager initialized with ${this.presets.size} presets`);
  }

  /**
   * Create a new preset from current parameters
   * @param {string} name - Preset name
   * @param {object} parameters - Parameter values
   * @param {object} metadata - Additional metadata
   * @returns {Promise<object>} Creation result
   */
  async createPreset(name, parameters, metadata = {}) {
    if (!this.initialized) {
      throw new Error('PresetManager not initialized. Call initialize() first.');
    }

    // Validate preset name
    const nameValidation = this.validatePresetName(name);
    if (!nameValidation.valid) {
      return {
        success: false,
        error: nameValidation.error
      };
    }

    // Check if preset already exists
    if (this.presets.has(name)) {
      return {
        success: false,
        error: `Preset '${name}' already exists. Use updatePreset() to modify it.`
      };
    }

    // Validate parameters
    const paramValidation = await this.validatePresetParameters(parameters);
    if (!paramValidation.valid) {
      return {
        success: false,
        error: `Parameter validation failed: ${paramValidation.errors.join(', ')}`,
        validation: paramValidation
      };
    }

    // Create preset object
    const preset = {
      name,
      id: this.generatePresetId(name),
      version: '1.0.0',
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
      author: os.userInfo().username,
      description: metadata.description || `Custom preset: ${name}`,
      tags: metadata.tags || [],
      parameters: this.sanitizeParameters(parameters),
      metadata: {
        ...metadata,
        parameterCount: Object.keys(parameters).length,
        checksum: this.calculateChecksum(parameters)
      }
    };

    // Save preset
    await this.savePreset(preset);
    this.presets.set(name, preset);

    return {
      success: true,
      preset: { ...preset },
      path: this.getPresetPath(name)
    };
  }

  /**
   * Load a preset by name
   * @param {string} name - Preset name
   * @returns {object|null} Preset object or null if not found
   */
  getPreset(name) {
    if (!this.initialized) {
      throw new Error('PresetManager not initialized. Call initialize() first.');
    }

    return this.presets.get(name) || null;
  }

  /**
   * Update an existing preset
   * @param {string} name - Preset name
   * @param {object} parameters - Updated parameters
   * @param {object} metadata - Updated metadata
   * @returns {Promise<object>} Update result
   */
  async updatePreset(name, parameters, metadata = {}) {
    if (!this.initialized) {
      throw new Error('PresetManager not initialized. Call initialize() first.');
    }

    const existingPreset = this.presets.get(name);
    if (!existingPreset) {
      return {
        success: false,
        error: `Preset '${name}' not found`
      };
    }

    // Validate parameters
    const paramValidation = await this.validatePresetParameters(parameters);
    if (!paramValidation.valid) {
      return {
        success: false,
        error: `Parameter validation failed: ${paramValidation.errors.join(', ')}`,
        validation: paramValidation
      };
    }

    // Update preset
    const updatedPreset = {
      ...existingPreset,
      updated: new Date().toISOString(),
      description: metadata.description || existingPreset.description,
      tags: metadata.tags || existingPreset.tags,
      parameters: this.sanitizeParameters(parameters),
      metadata: {
        ...existingPreset.metadata,
        ...metadata,
        parameterCount: Object.keys(parameters).length,
        checksum: this.calculateChecksum(parameters)
      }
    };

    // Increment version
    updatedPreset.version = this.incrementVersion(existingPreset.version);

    // Save updated preset
    await this.savePreset(updatedPreset);
    this.presets.set(name, updatedPreset);

    return {
      success: true,
      preset: { ...updatedPreset },
      previousVersion: existingPreset.version,
      path: this.getPresetPath(name)
    };
  }

  /**
   * Delete a preset
   * @param {string} name - Preset name
   * @returns {Promise<object>} Deletion result
   */
  async deletePreset(name) {
    if (!this.initialized) {
      throw new Error('PresetManager not initialized. Call initialize() first.');
    }

    const preset = this.presets.get(name);
    if (!preset) {
      return {
        success: false,
        error: `Preset '${name}' not found`
      };
    }

    // Remove preset file
    const presetPath = this.getPresetPath(name);
    await fs.remove(presetPath);

    // Remove from memory
    this.presets.delete(name);

    return {
      success: true,
      deletedPreset: preset.name,
      path: presetPath
    };
  }

  /**
   * List all available presets
   * @param {object} options - Filtering options
   * @returns {object[]} Array of preset summaries
   */
  listPresets(options = {}) {
    if (!this.initialized) {
      throw new Error('PresetManager not initialized. Call initialize() first.');
    }

    const { tag, author, sortBy = 'name', order = 'asc' } = options;
    let presets = Array.from(this.presets.values());

    // Apply filters
    if (tag) {
      presets = presets.filter(preset => preset.tags.includes(tag));
    }

    if (author) {
      presets = presets.filter(preset => preset.author === author);
    }

    // Sort presets
    presets.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'created':
          aValue = new Date(a.created);
          bValue = new Date(b.created);
          break;
        case 'updated':
          aValue = new Date(a.updated);
          bValue = new Date(b.updated);
          break;
        case 'name':
        default:
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
      }

      if (order === 'desc') {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      } else {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      }
    });

    // Return summary information
    return presets.map(preset => ({
      name: preset.name,
      id: preset.id,
      version: preset.version,
      created: preset.created,
      updated: preset.updated,
      author: preset.author,
      description: preset.description,
      tags: preset.tags,
      parameterCount: preset.metadata.parameterCount
    }));
  }

  /**
   * Apply a preset with optional parameter overrides
   * @param {string} name - Preset name
   * @param {object} overrides - Parameter overrides
   * @returns {object} Applied parameters and metadata
   */
  async applyPreset(name, overrides = {}) {
    if (!this.initialized) {
      throw new Error('PresetManager not initialized. Call initialize() first.');
    }

    const preset = this.presets.get(name);
    if (!preset) {
      return {
        success: false,
        error: `Preset '${name}' not found`
      };
    }

    // Merge preset parameters with overrides
    const mergedParameters = await this.mergeParameters(preset.parameters, overrides);

    return {
      success: true,
      preset: preset.name,
      version: preset.version,
      parameters: mergedParameters.parameters,
      overrides: mergedParameters.overrides,
      conflicts: mergedParameters.conflicts,
      metadata: {
        appliedAt: new Date().toISOString(),
        presetId: preset.id,
        presetVersion: preset.version,
        overrideCount: Object.keys(overrides).length
      }
    };
  }

  /**
   * Export preset to file
   * @param {string} name - Preset name
   * @param {string} outputPath - Output file path
   * @param {object} options - Export options
   * @returns {Promise<object>} Export result
   */
  async exportPreset(name, outputPath, options = {}) {
    if (!this.initialized) {
      throw new Error('PresetManager not initialized. Call initialize() first.');
    }

    const preset = this.presets.get(name);
    if (!preset) {
      return {
        success: false,
        error: `Preset '${name}' not found`
      };
    }

    const exportData = {
      formatVersion: '1.0.0',
      exportedAt: new Date().toISOString(),
      exportedBy: os.userInfo().username,
      preset: {
        ...preset,
        metadata: {
          ...preset.metadata,
          exported: true,
          originalLocation: this.getPresetPath(name)
        }
      }
    };

    // Add additional export metadata if requested
    if (options.includeSystemInfo) {
      exportData.systemInfo = {
        platform: process.platform,
        nodeVersion: process.version,
        syntheaPath: this.config.getConfig().syntheaPath
      };
    }

    await fs.writeJson(outputPath, exportData, { spaces: 2 });

    return {
      success: true,
      exportPath: outputPath,
      preset: preset.name,
      size: (await fs.stat(outputPath)).size
    };
  }

  /**
   * Import preset from file
   * @param {string} filePath - Import file path
   * @param {object} options - Import options
   * @returns {Promise<object>} Import result
   */
  async importPreset(filePath, options = {}) {
    if (!this.initialized) {
      throw new Error('PresetManager not initialized. Call initialize() first.');
    }

    try {
      const importData = await fs.readJson(filePath);
      
      // Validate import format
      if (!importData.preset || !importData.preset.name) {
        return {
          success: false,
          error: 'Invalid preset file format'
        };
      }

      const preset = importData.preset;
      const { overwrite = false, rename = null } = options;

      // Handle name conflicts
      let finalName = rename || preset.name;
      if (this.presets.has(finalName) && !overwrite) {
        if (!rename) {
          // Auto-generate new name
          finalName = this.generateUniqueName(preset.name);
        } else {
          return {
            success: false,
            error: `Preset '${finalName}' already exists. Use overwrite=true to replace it.`
          };
        }
      }

      // Validate imported parameters
      const paramValidation = await this.validatePresetParameters(preset.parameters);
      if (!paramValidation.valid) {
        return {
          success: false,
          error: `Imported preset has invalid parameters: ${paramValidation.errors.join(', ')}`,
          validation: paramValidation
        };
      }

      // Create new preset with imported data
      const importedPreset = {
        ...preset,
        name: finalName,
        id: this.generatePresetId(finalName),
        imported: new Date().toISOString(),
        importedFrom: filePath,
        metadata: {
          ...preset.metadata,
          imported: true,
          originalName: preset.name,
          importedBy: os.userInfo().username
        }
      };

      // Save imported preset
      await this.savePreset(importedPreset);
      this.presets.set(finalName, importedPreset);

      return {
        success: true,
        preset: importedPreset.name,
        originalName: preset.name,
        renamed: finalName !== preset.name,
        path: this.getPresetPath(finalName)
      };
    } catch (error) {
      return {
        success: false,
        error: `Import failed: ${error.message}`
      };
    }
  }

  /**
   * Clone an existing preset with modifications
   * @param {string} sourceName - Source preset name
   * @param {string} newName - New preset name
   * @param {object} modifications - Parameter modifications
   * @param {object} metadata - New metadata
   * @returns {Promise<object>} Clone result
   */
  async clonePreset(sourceName, newName, modifications = {}, metadata = {}) {
    if (!this.initialized) {
      throw new Error('PresetManager not initialized. Call initialize() first.');
    }

    const sourcePreset = this.presets.get(sourceName);
    if (!sourcePreset) {
      return {
        success: false,
        error: `Source preset '${sourceName}' not found`
      };
    }

    // Merge source parameters with modifications
    const mergedParams = { ...sourcePreset.parameters, ...modifications };

    // Create new preset
    return await this.createPreset(newName, mergedParams, {
      description: metadata.description || `Cloned from ${sourceName}`,
      tags: metadata.tags || [...sourcePreset.tags, 'cloned'],
      clonedFrom: sourceName,
      clonedAt: new Date().toISOString(),
      ...metadata
    });
  }

  /**
   * Get preset statistics
   * @returns {object} Statistics object
   */
  getStatistics() {
    if (!this.initialized) {
      throw new Error('PresetManager not initialized. Call initialize() first.');
    }

    const stats = {
      totalPresets: this.presets.size,
      authors: new Set(),
      tags: new Map(),
      totalParameters: 0,
      createdToday: 0,
      updatedToday: 0
    };

    const today = new Date().toDateString();

    for (const preset of this.presets.values()) {
      stats.authors.add(preset.author);
      stats.totalParameters += preset.metadata.parameterCount;

      if (new Date(preset.created).toDateString() === today) {
        stats.createdToday++;
      }

      if (new Date(preset.updated).toDateString() === today) {
        stats.updatedToday++;
      }

      for (const tag of preset.tags) {
        stats.tags.set(tag, (stats.tags.get(tag) || 0) + 1);
      }
    }

    return {
      ...stats,
      authors: Array.from(stats.authors),
      tags: Object.fromEntries(stats.tags),
      averageParametersPerPreset: stats.totalParameters / (stats.totalPresets || 1)
    };
  }

  // Private helper methods

  /**
   * Load all presets from disk
   * @returns {Promise<void>}
   */
  async loadAllPresets() {
    try {
      const files = await fs.readdir(this.presetsDir);
      const presetFiles = files.filter(file => file.endsWith('.json'));

      for (const file of presetFiles) {
        try {
          const filePath = path.join(this.presetsDir, file);
          const preset = await fs.readJson(filePath);
          
          if (preset.name && preset.parameters) {
            this.presets.set(preset.name, preset);
          }
        } catch (error) {
          console.warn(`Warning: Could not load preset file ${file}:`, error.message);
        }
      }
    } catch (error) {
      // Presets directory might not exist yet, that's okay
    }
  }

  /**
   * Save a preset to disk
   * @param {object} preset - Preset object
   * @returns {Promise<void>}
   */
  async savePreset(preset) {
    const filePath = this.getPresetPath(preset.name);
    await fs.writeJson(filePath, preset, { spaces: 2 });
  }

  /**
   * Get file path for a preset
   * @param {string} name - Preset name
   * @returns {string} File path
   */
  getPresetPath(name) {
    const safeName = name.replace(/[^a-zA-Z0-9_-]/g, '_');
    return path.join(this.presetsDir, `${safeName}.json`);
  }

  /**
   * Validate preset name
   * @param {string} name - Preset name
   * @returns {object} Validation result
   */
  validatePresetName(name) {
    if (!name || typeof name !== 'string') {
      return { valid: false, error: 'Preset name is required and must be a string' };
    }

    if (name.length < 1 || name.length > 50) {
      return { valid: false, error: 'Preset name must be between 1 and 50 characters' };
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
      return { valid: false, error: 'Preset name can only contain letters, numbers, underscores, and hyphens' };
    }

    return { valid: true };
  }

  /**
   * Validate preset parameters
   * @param {object} parameters - Parameters to validate
   * @returns {Promise<object>} Validation result
   */
  async validatePresetParameters(parameters) {
    if (!this.defaultsManager.initialized) {
      await this.defaultsManager.initialize();
    }

    const errors = [];
    
    for (const [paramKey, value] of Object.entries(parameters)) {
      const validation = this.defaultsManager.validateParameterValue(paramKey, value);
      if (!validation.valid) {
        errors.push(`${paramKey}: ${validation.errors.join(', ')}`);
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Sanitize parameters for storage
   * @param {object} parameters - Parameters to sanitize
   * @returns {object} Sanitized parameters
   */
  sanitizeParameters(parameters) {
    const sanitized = {};
    
    for (const [key, value] of Object.entries(parameters)) {
      // Remove undefined and null values
      if (value !== undefined && value !== null) {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }

  /**
   * Generate unique preset ID
   * @param {string} name - Preset name
   * @returns {string} Unique ID
   */
  generatePresetId(name) {
    const timestamp = Date.now();
    const hash = crypto.createHash('md5').update(name + timestamp).digest('hex');
    return `${name}_${hash.substring(0, 8)}`;
  }

  /**
   * Calculate checksum for parameters
   * @param {object} parameters - Parameters object
   * @returns {string} Checksum
   */
  calculateChecksum(parameters) {
    const sorted = JSON.stringify(parameters, Object.keys(parameters).sort());
    return crypto.createHash('sha256').update(sorted).digest('hex').substring(0, 16);
  }

  /**
   * Increment version string
   * @param {string} version - Current version
   * @returns {string} Next version
   */
  incrementVersion(version) {
    const parts = version.split('.').map(Number);
    parts[2] = (parts[2] || 0) + 1;
    return parts.join('.');
  }

  /**
   * Generate unique name for conflicts
   * @param {string} baseName - Base name
   * @returns {string} Unique name
   */
  generateUniqueName(baseName) {
    let counter = 1;
    let newName = `${baseName}_${counter}`;
    
    while (this.presets.has(newName)) {
      counter++;
      newName = `${baseName}_${counter}`;
    }

    return newName;
  }

  /**
   * Merge parameters with overrides
   * @param {object} baseParameters - Base parameters
   * @param {object} overrides - Override parameters
   * @returns {Promise<object>} Merge result
   */
  async mergeParameters(baseParameters, overrides) {
    const merged = { ...baseParameters };
    const conflicts = [];
    const appliedOverrides = {};

    for (const [key, value] of Object.entries(overrides)) {
      if (baseParameters.hasOwnProperty(key) && baseParameters[key] !== value) {
        conflicts.push({
          parameter: key,
          presetValue: baseParameters[key],
          overrideValue: value,
          resolved: 'override_wins'
        });
      }

      merged[key] = value;
      appliedOverrides[key] = value;
    }

    return {
      parameters: merged,
      overrides: appliedOverrides,
      conflicts
    };
  }

  /**
   * Initialize built-in preset templates
   */
  initializeBuiltInTemplates() {
    // Research template
    this.templates.set('research', {
      name: 'Research Dataset',
      description: 'Template for generating research datasets',
      parameters: {
        population: '1000',
        yearsOfHistory: '20',
        exportMetadata: 'true',
        fhirExport: 'true',
        csvExport: 'true'
      },
      tags: ['research', 'dataset', 'builtin']
    });

    // Clinical trial template
    this.templates.set('clinical-trial', {
      name: 'Clinical Trial',
      description: 'Template for clinical trial patient populations',
      parameters: {
        population: '500',
        onlyAlivePatients: 'true',
        age: '18-65',
        yearsOfHistory: '5'
      },
      tags: ['clinical', 'trial', 'builtin']
    });

    // Testing template
    this.templates.set('testing', {
      name: 'Testing',
      description: 'Small dataset for testing purposes',
      parameters: {
        population: '10',
        seed: '12345',
        logDetail: 'detailed'
      },
      tags: ['testing', 'development', 'builtin']
    });
  }
}

module.exports = { PresetManager };