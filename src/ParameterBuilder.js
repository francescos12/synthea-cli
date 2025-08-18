/**
 * ParameterBuilder constructs command-line arguments for Synthea execution
 * with proper parameter mapping, validation, and formatting.
 */
class ParameterBuilder {
  constructor() {
    // Map CLI options to Synthea parameter names
    this.parameterMap = {
      population: '-p',
      state: null, // Handled as positional argument
      city: null, // Handled as positional argument  
      seed: '-s',
      gender: '-g',
      age: '-a',
      modules: null, // Handled specially as --module
      keepPatients: '-k',
      exporter: null, // Handled specially as --exporter.*.export
      outputDir: null, // Handled specially as --exporter.baseDirectory
    };

    // Parameters that support multiple values
    this.multiValueParams = new Set(['modules', 'exporter']);

    // Parameters that need special formatting
    this.specialFormatParams = {
      age: this.formatAgeRange.bind(this),
      modules: this.formatModules.bind(this),
      exporter: this.formatExporters.bind(this),
      seed: this.formatSeed.bind(this)
    };

    // Valid exporters
    this.validExporters = new Set(['fhir', 'csv', 'text', 'cdw', 'bb2', 'cpcds']);
  }

  /**
   * Builds the complete argument array for Synthea execution
   * @param {object} options - CLI options object
   * @param {string} outputDir - Resolved output directory path
   * @returns {string[]} Array of command-line arguments
   */
  buildArguments(options, outputDir) {
    const args = [];

    // Add exporter.baseDirectory first (critical for output redirection)
    if (outputDir) {
      args.push(`--exporter.baseDirectory=${outputDir}`);
    }

    // Process standard parameters
    Object.entries(options).forEach(([key, value]) => {
      if (value === undefined || value === null || key === 'outputDir' || key === 'dryRun' || key === 'verbose' || key === 'additionalArgs') {
        return; // Skip undefined/null values and CLI-only options
      }

      this.addParameter(args, key, value);
    });

    // Add positional arguments at the end (state and city)
    if (options.state) {
      args.push(options.state);
      if (options.city) {
        args.push(options.city);
      }
    }

    // Add any additional arguments passed through (excluding CLI-only options)
    if (options.additionalArgs && Array.isArray(options.additionalArgs)) {
      const filteredArgs = options.additionalArgs.filter(arg => 
        !arg.includes('--dry-run') && !arg.includes('--verbose')
      );
      args.push(...filteredArgs);
    }

    return args;
  }

  /**
   * Adds a single parameter to the arguments array
   * @param {string[]} args - Arguments array to modify
   * @param {string} key - Parameter key
   * @param {any} value - Parameter value
   */
  addParameter(args, key, value) {
    const paramName = this.parameterMap[key];
    
    // Handle special cases first
    if (key === 'state') {
      // State is handled as positional argument at the end
      return;
    }
    
    if (key === 'city') {
      // City is handled as positional argument at the end  
      return;
    }
    
    if (key === 'modules') {
      // Handle modules specially as --module
      const moduleList = Array.isArray(value) ? value : value.split(',');
      moduleList.forEach(module => {
        args.push(`--module=${module.trim()}`);
      });
      return;
    }
    
    if (key === 'exporter') {
      // Handle exporters specially as --exporter.TYPE.export=true
      const exporterList = Array.isArray(value) ? value : value.split(',');
      exporterList.forEach(exporter => {
        const trimmed = exporter.trim().toLowerCase();
        if (this.validExporters.has(trimmed)) {
          args.push(`--exporter.${trimmed}.export=true`);
        }
      });
      return;
    }
    
    if (!paramName) {
      // Handle unknown parameters by converting camelCase to kebab-case
      const kebabKey = this.camelToKebab(key);
      args.push(`--${kebabKey}=${value}`);
      return;
    }

    // Apply special formatting if needed
    if (this.specialFormatParams[key]) {
      const formattedValue = this.specialFormatParams[key](value);
      if (formattedValue !== null) {
        if (Array.isArray(formattedValue)) {
          args.push(...formattedValue);
        } else {
          args.push(paramName, formattedValue);
        }
      }
      return;
    }

    // Handle multi-value parameters
    if (this.multiValueParams.has(key)) {
      const values = Array.isArray(value) ? value : value.split(',');
      values.forEach(val => {
        args.push(paramName, val.trim());
      });
      return;
    }

    // Standard single-value parameter - use separate arguments for short flags
    args.push(paramName, value.toString());
  }

  /**
   * Formats age range parameter
   * @param {string} ageRange - Age range string (e.g., "25-65")
   * @returns {string} Formatted age range
   */
  formatAgeRange(ageRange) {
    if (!ageRange) return null;
    
    // Validate age range format
    const agePattern = /^\d+(-\d+)?$/;
    if (!agePattern.test(ageRange)) {
      throw new Error(`Invalid age range format: ${ageRange}. Use format like "25" or "25-65"`);
    }
    
    return ageRange;
  }

  /**
   * Formats modules parameter
   * @param {string|string[]} modules - Modules to enable
   * @returns {string[]} Array of module parameters
   */
  formatModules(modules) {
    if (!modules) return null;
    
    const moduleList = Array.isArray(modules) ? modules : modules.split(',');
    const result = [];
    
    moduleList.forEach(module => {
      const trimmed = module.trim();
      if (trimmed) {
        result.push(`--module=${trimmed}`);
      }
    });
    
    return result.length > 0 ? result : null;
  }

  /**
   * Formats exporters parameter
   * @param {string|string[]} exporters - Exporters to enable
   * @returns {string[]} Array of exporter parameters
   */
  formatExporters(exporters) {
    if (!exporters) return null;
    
    const exporterList = Array.isArray(exporters) ? exporters : exporters.split(',');
    const result = [];
    
    exporterList.forEach(exporter => {
      const trimmed = exporter.trim().toLowerCase();
      if (trimmed && this.validExporters.has(trimmed)) {
        result.push(`--exporter.${trimmed}.export=true`);
      } else if (trimmed) {
        console.warn(`Warning: Unknown exporter '${trimmed}', skipping...`);
      }
    });
    
    return result.length > 0 ? result : null;
  }

  /**
   * Formats seed parameter
   * @param {string|number} seed - Random seed
   * @returns {string} Formatted seed
   */
  formatSeed(seed) {
    if (!seed) return null;
    
    const seedNum = parseInt(seed, 10);
    if (isNaN(seedNum)) {
      throw new Error(`Invalid seed value: ${seed}. Must be a number.`);
    }
    
    return seedNum.toString();
  }

  /**
   * Converts camelCase to kebab-case
   * @param {string} str - String to convert
   * @returns {string} kebab-case string
   */
  camelToKebab(str) {
    return str.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase();
  }

  /**
   * Validates parameter values before building arguments
   * @param {object} options - Options to validate
   * @returns {object} Validation result with errors array
   */
  validateParameters(options) {
    const errors = [];

    // Validate population
    if (options.population) {
      const pop = parseInt(options.population, 10);
      if (isNaN(pop) || pop <= 0) {
        errors.push(`Invalid population: ${options.population}. Must be a positive number.`);
      }
      if (pop > 10000) {
        console.warn('Warning: Large population size may take significant time to generate.');
      }
    }

    // Validate gender
    if (options.gender) {
      const validGenders = ['M', 'F', 'male', 'female'];
      if (!validGenders.includes(options.gender)) {
        errors.push(`Invalid gender: ${options.gender}. Must be one of: ${validGenders.join(', ')}`);
      }
    }

    // Validate age range
    if (options.age) {
      try {
        this.formatAgeRange(options.age);
      } catch (error) {
        errors.push(error.message);
      }
    }

    // Validate seed
    if (options.seed) {
      try {
        this.formatSeed(options.seed);
      } catch (error) {
        errors.push(error.message);
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Creates a human-readable summary of the parameters
   * @param {object} options - CLI options
   * @param {string} outputDir - Output directory
   * @returns {object} Summary object
   */
  createParameterSummary(options, outputDir) {
    const summary = {
      population: options.population || '1',
      location: this.formatLocation(options.state, options.city),
      outputDirectory: outputDir,
      exporters: this.parseExporters(options.exporter),
      additionalOptions: {}
    };

    // Add optional parameters
    if (options.seed) summary.seed = options.seed;
    if (options.gender) summary.gender = options.gender;
    if (options.age) summary.ageRange = options.age;
    if (options.modules) summary.modules = this.parseModules(options.modules);
    if (options.keepPatients) summary.keepPatients = options.keepPatients;

    // Add any additional arguments
    if (options.additionalArgs && options.additionalArgs.length > 0) {
      summary.additionalArguments = options.additionalArgs;
    }

    return summary;
  }

  /**
   * Formats location for display
   * @param {string} state - State name
   * @param {string} city - City name (optional)
   * @returns {string} Formatted location string
   */
  formatLocation(state, city) {
    if (city) {
      return `${city}, ${state}`;
    }
    return state || 'Massachusetts';
  }

  /**
   * Parses exporters for display
   * @param {string|string[]} exporters - Exporters option
   * @returns {string[]} Array of exporter names
   */
  parseExporters(exporters) {
    if (!exporters) return ['fhir'];
    
    const list = Array.isArray(exporters) ? exporters : exporters.split(',');
    return list.map(e => e.trim().toLowerCase()).filter(e => e);
  }

  /**
   * Parses modules for display
   * @param {string|string[]} modules - Modules option
   * @returns {string[]} Array of module names
   */
  parseModules(modules) {
    if (!modules) return [];
    
    const list = Array.isArray(modules) ? modules : modules.split(',');
    return list.map(m => m.trim()).filter(m => m);
  }
}

module.exports = { ParameterBuilder };