/**
 * RichHelpManager - Comprehensive, color-coded help system for Synthea CLI
 * 
 * Features:
 * - Categorized parameter display with colors
 * - Interactive filtering and searching
 * - Usage examples for all parameters
 * - Parameter validation information
 * - Default value display
 * - Export format documentation
 */

const chalk = require('chalk');
const { ParameterDiscovery } = require('./ParameterDiscovery');

class RichHelpManager {
  constructor() {
    this.discovery = new ParameterDiscovery();
    this.initializeColors();
  }

  /**
   * Initialize color schemes for different categories
   */
  initializeColors() {
    this.colors = {
      bright_blue: chalk.blueBright,
      bright_green: chalk.greenBright,
      bright_yellow: chalk.yellowBright,
      bright_magenta: chalk.magentaBright,
      bright_cyan: chalk.cyanBright,
      bright_red: chalk.redBright,
      bright_white: chalk.whiteBright,
      green: chalk.green,
      yellow: chalk.yellow,
      magenta: chalk.magenta,
      cyan: chalk.cyan,
      red: chalk.red,
      blue: chalk.blue,
      dim_white: chalk.gray,
      dim_blue: chalk.blue.dim,
      dim_green: chalk.green.dim,
      dim_yellow: chalk.yellow.dim,
      dim_magenta: chalk.magenta.dim
    };
  }

  /**
   * Display comprehensive help information
   * @param {object} options - Help options
   */
  displayHelp(options = {}) {
    const { category, search, detailed, examples, validation } = options;

    this.displayBanner();

    if (search) {
      this.displaySearchResults(search);
      return;
    }

    if (category) {
      this.displayCategoryHelp(category, { detailed, examples, validation });
      return;
    }

    this.displayOverview();
    this.displayCategoryIndex();
    this.displayQuickStart();
    this.displayAdvancedOptions();
  }

  /**
   * Display application banner
   */
  displayBanner() {
    console.log(chalk.cyan.bold('\n╭─────────────────────────────────────────────────────────╮'));
    console.log(chalk.cyan.bold('│                                                         │'));
    console.log(chalk.cyan.bold('│  ') + chalk.white.bold('🧬 SYNTHEA CLI - Comprehensive Parameter Guide') + chalk.cyan.bold('    │'));
    console.log(chalk.cyan.bold('│                                                         │'));
    console.log(chalk.cyan.bold('│  ') + chalk.gray('Complete audit of ALL Synthea parameters') + chalk.cyan.bold('           │'));
    console.log(chalk.cyan.bold('│                                                         │'));
    console.log(chalk.cyan.bold('╰─────────────────────────────────────────────────────────╯\n'));
  }

  /**
   * Display help overview
   */
  displayOverview() {
    console.log(chalk.white.bold('OVERVIEW'));
    console.log(chalk.gray('─'.repeat(60)));
    console.log(chalk.white('This CLI provides access to ALL Synthea parameters discovered through:'));
    console.log(chalk.gray('• ') + chalk.cyan('Command-line argument parsing (App.java)'));
    console.log(chalk.gray('• ') + chalk.cyan('Configuration file options (synthea.properties)'));
    console.log(chalk.gray('• ') + chalk.cyan('Flexporter mapping capabilities (RunFlexporter.java)'));
    console.log(chalk.gray('• ') + chalk.cyan('Advanced module and export controls'));
    console.log(chalk.gray('• ') + chalk.cyan('Hidden and undocumented parameters'));
    console.log();
  }

  /**
   * Display category index with color coding
   */
  displayCategoryIndex() {
    console.log(chalk.white.bold('PARAMETER CATEGORIES'));
    console.log(chalk.gray('─'.repeat(60)));

    const parameters = this.discovery.getAllParameters();
    
    Object.entries(parameters).forEach(([key, category]) => {
      const color = this.colors[category.color] || chalk.white;
      const paramCount = Object.keys(category.parameters).length;
      
      console.log(
        color('● ') + 
        color.bold(category.category) + 
        chalk.gray(` (${paramCount} parameters)`)
      );
      console.log(chalk.gray(`  ${category.description}`));
      console.log(chalk.dim(`  Use: --help-category ${key}`));
      console.log();
    });
  }

  /**
   * Display quick start guide
   */
  displayQuickStart() {
    console.log(chalk.white.bold('QUICK START EXAMPLES'));
    console.log(chalk.gray('─'.repeat(60)));
    
    const examples = [
      {
        title: 'Basic Generation',
        command: 'synthea-cli -p 10 Massachusetts',
        description: 'Generate 10 patients in Massachusetts'
      },
      {
        title: 'Specific Demographics',
        command: 'synthea-cli -p 100 -g F -a 25-45 California',
        description: 'Generate 100 female patients aged 25-45 in California'
      },
      {
        title: 'Multiple Export Formats',
        command: 'synthea-cli -p 50 --exporter.fhir.export=true --exporter.csv.export=true',
        description: 'Generate 50 patients with both FHIR and CSV exports'
      },
      {
        title: 'Custom Output Directory',
        command: 'synthea-cli -p 25 --output ./my-patients/',
        description: 'Generate 25 patients in custom output directory'
      },
      {
        title: 'Reproducible Generation',
        command: 'synthea-cli -p 100 -s 12345',
        description: 'Generate 100 patients with fixed seed for reproducibility'
      },
      {
        title: 'Advanced Configuration',
        command: 'synthea-cli -c ./my-config.properties -p 1000',
        description: 'Use custom configuration file'
      }
    ];

    examples.forEach(example => {
      console.log(chalk.cyan.bold(example.title));
      console.log(chalk.white('  ' + example.command));
      console.log(chalk.gray('  ' + example.description));
      console.log();
    });
  }

  /**
   * Display advanced help options
   */
  displayAdvancedOptions() {
    console.log(chalk.white.bold('ADVANCED HELP OPTIONS'));
    console.log(chalk.gray('─'.repeat(60)));
    
    const helpOptions = [
      {
        option: '--help-category <category>',
        description: 'Show detailed help for specific category'
      },
      {
        option: '--help-search <keyword>',
        description: 'Search parameters by keyword'
      },
      {
        option: '--help-examples',
        description: 'Show comprehensive usage examples'
      },
      {
        option: '--help-validation',
        description: 'Show parameter validation rules'
      },
      {
        option: '--help-config',
        description: 'Show all configuration file options'
      },
      {
        option: '--help-export',
        description: 'Show all export format options'
      },
      {
        option: '--help-advanced',
        description: 'Show advanced and hidden parameters'
      }
    ];

    helpOptions.forEach(help => {
      console.log(chalk.yellow(help.option));
      console.log(chalk.gray('  ' + help.description));
    });

    console.log();
    console.log(chalk.dim('Categories: ' + Object.keys(this.discovery.getAllParameters()).join(', ')));
    console.log();
  }

  /**
   * Display help for a specific category
   * @param {string} categoryKey - Category key
   * @param {object} options - Display options
   */
  displayCategoryHelp(categoryKey, options = {}) {
    const parameters = this.discovery.getAllParameters();
    const category = parameters[categoryKey];

    if (!category) {
      console.log(chalk.red(`❌ Unknown category: ${categoryKey}`));
      console.log(chalk.gray('Available categories: ' + Object.keys(parameters).join(', ')));
      return;
    }

    const color = this.colors[category.color] || chalk.white;
    
    // Category header
    console.log(color.bold(`\n${category.category.toUpperCase()}`));
    console.log(chalk.gray('─'.repeat(category.category.length + 20)));
    console.log(chalk.white(category.description));
    console.log();

    // Parameters
    Object.entries(category.parameters).forEach(([key, param]) => {
      this.displayParameter(key, param, color, options);
    });

    // Category summary
    const paramCount = Object.keys(category.parameters).length;
    console.log(chalk.gray(`\nTotal parameters in ${category.category}: ${paramCount}`));
    console.log();
  }

  /**
   * Display a single parameter with details
   * @param {string} key - Parameter key
   * @param {object} param - Parameter object
   * @param {function} color - Color function
   * @param {object} options - Display options
   */
  displayParameter(key, param, color, options = {}) {
    const { detailed, examples, validation } = options;

    // Parameter name and flag
    console.log(color.bold(`${key}`) + (param.flag ? chalk.gray(` (${param.flag})`) : ''));
    
    // Description
    console.log(chalk.white(`  ${param.description}`));

    // Type and default
    const typeInfo = [];
    if (param.type) typeInfo.push(`Type: ${param.type}`);
    if (param.default) typeInfo.push(`Default: ${param.default}`);
    if (typeInfo.length > 0) {
      console.log(chalk.gray(`  ${typeInfo.join(' | ')}`));
    }

    // Example
    if (param.example) {
      console.log(chalk.cyan(`  Example: ${param.flag || '--' + param.configKey} ${param.example}`));
    }

    // Detailed information
    if (detailed) {
      if (param.configKey) {
        console.log(chalk.dim(`  Config Key: ${param.configKey}`));
      }
      if (param.values) {
        console.log(chalk.dim(`  Valid Values: ${param.values.join(', ')}`));
      }
    }

    // Validation rules
    if (validation && param.validation) {
      const rules = [];
      if (param.validation.min !== undefined) rules.push(`min: ${param.validation.min}`);
      if (param.validation.max !== undefined) rules.push(`max: ${param.validation.max}`);
      if (param.validation.pattern) rules.push(`pattern: ${param.validation.pattern}`);
      if (param.validation.enum) rules.push(`values: ${param.validation.enum.join(', ')}`);
      
      if (rules.length > 0) {
        console.log(chalk.yellow(`  Validation: ${rules.join(', ')}`));
      }
    }

    // Examples
    if (examples) {
      const paramExamples = this.discovery.getParameterExamples(key);
      if (paramExamples.length > 0) {
        console.log(chalk.green(`  Usage Examples:`));
        paramExamples.forEach(example => {
          console.log(chalk.green(`    ${example}`));
        });
      }
    }

    console.log();
  }

  /**
   * Display search results
   * @param {string} searchTerm - Search keyword
   */
  displaySearchResults(searchTerm) {
    const results = this.discovery.searchParameters(searchTerm);

    console.log(chalk.white.bold(`SEARCH RESULTS FOR: "${searchTerm}"`));
    console.log(chalk.gray('─'.repeat(60)));

    if (results.length === 0) {
      console.log(chalk.yellow('No parameters found matching your search.'));
      console.log(chalk.gray('Try a different keyword or use --help to see all categories.'));
      return;
    }

    console.log(chalk.gray(`Found ${results.length} parameter(s):\n`));

    results.forEach(result => {
      const color = this.colors[result.categoryColor] || chalk.white;
      
      console.log(color.bold(`${result.key}`) + chalk.gray(` (${result.flag || 'config-only'})`));
      console.log(chalk.white(`  ${result.description}`));
      console.log(chalk.dim(`  Category: ${result.categoryName}`));
      
      if (result.example) {
        console.log(chalk.cyan(`  Example: ${result.flag || '--' + result.configKey} ${result.example}`));
      }
      
      console.log();
    });
  }

  /**
   * Display configuration file help
   */
  displayConfigHelp() {
    console.log(chalk.white.bold('CONFIGURATION FILE OPTIONS'));
    console.log(chalk.gray('─'.repeat(60)));
    console.log(chalk.white('All parameters can be set in synthea.properties or a custom config file:'));
    console.log();

    const configKeys = this.discovery.getAllConfigKeys();
    
    configKeys.forEach(key => {
      console.log(chalk.cyan(key) + chalk.gray(' = ') + chalk.dim('value'));
    });

    console.log();
    console.log(chalk.gray(`Total configuration options: ${configKeys.length}`));
    console.log(chalk.gray('Use with: -c /path/to/your-config.properties'));
    console.log();
  }

  /**
   * Display export format help
   */
  displayExportHelp() {
    console.log(chalk.white.bold('EXPORT FORMAT OPTIONS'));
    console.log(chalk.gray('─'.repeat(60)));

    const exportCategories = [
      { key: 'fhir', name: 'FHIR Export Options' },
      { key: 'exportFormats', name: 'Other Export Formats' },
      { key: 'specializedExports', name: 'Specialized Exports' },
      { key: 'providers', name: 'Provider & Hospital Exports' },
      { key: 'symptoms', name: 'Symptoms Export' }
    ];

    exportCategories.forEach(cat => {
      const category = this.discovery.getParametersByCategory(cat.key);
      if (category) {
        console.log(chalk.cyan.bold(cat.name));
        
        Object.entries(category.parameters).forEach(([key, param]) => {
          console.log(chalk.white(`  ${key}`));
          console.log(chalk.gray(`    ${param.description}`));
          if (param.example) {
            console.log(chalk.dim(`    Example: ${param.flag} ${param.example}`));
          }
        });
        console.log();
      }
    });
  }

  /**
   * Display validation help
   */
  displayValidationHelp() {
    console.log(chalk.white.bold('PARAMETER VALIDATION RULES'));
    console.log(chalk.gray('─'.repeat(60)));

    const parameters = this.discovery.getAllParameters();
    
    Object.entries(parameters).forEach(([categoryKey, category]) => {
      const hasValidation = Object.values(category.parameters).some(p => p.validation);
      
      if (hasValidation) {
        const color = this.colors[category.color] || chalk.white;
        console.log(color.bold(category.category));
        
        Object.entries(category.parameters).forEach(([key, param]) => {
          if (param.validation) {
            console.log(chalk.white(`  ${key}:`));
            
            const validation = param.validation;
            if (validation.min !== undefined) {
              console.log(chalk.gray(`    Minimum: ${validation.min}`));
            }
            if (validation.max !== undefined) {
              console.log(chalk.gray(`    Maximum: ${validation.max}`));
            }
            if (validation.pattern) {
              console.log(chalk.gray(`    Pattern: ${validation.pattern}`));
            }
            if (validation.enum) {
              console.log(chalk.gray(`    Valid values: ${validation.enum.join(', ')}`));
            }
            if (validation.format) {
              console.log(chalk.gray(`    Format: ${validation.format}`));
            }
          }
        });
        console.log();
      }
    });
  }

  /**
   * Display comprehensive examples
   */
  displayExamplesHelp() {
    console.log(chalk.white.bold('COMPREHENSIVE USAGE EXAMPLES'));
    console.log(chalk.gray('─'.repeat(60)));

    const exampleCategories = [
      {
        title: 'Basic Population Generation',
        examples: [
          'synthea-cli -p 100',
          'synthea-cli -p 1000 Massachusetts',
          'synthea-cli -p 500 California "Los Angeles"'
        ]
      },
      {
        title: 'Demographic Filtering',
        examples: [
          'synthea-cli -p 100 -g M',
          'synthea-cli -p 100 -g F -a 25-65',
          'synthea-cli -p 50 -a 18-25 Texas'
        ]
      },
      {
        title: 'Reproducible Generation',
        examples: [
          'synthea-cli -p 100 -s 12345',
          'synthea-cli -p 100 -s 12345 -cs 67890',
          'synthea-cli -p 100 -s 12345 -r 20240101'
        ]
      },
      {
        title: 'Export Format Control',
        examples: [
          'synthea-cli -p 100 --exporter.fhir.export=true',
          'synthea-cli -p 100 --exporter.csv.export=true',
          'synthea-cli -p 100 --exporter.fhir.export=true --exporter.csv.export=true'
        ]
      },
      {
        title: 'Advanced FHIR Options',
        examples: [
          'synthea-cli -p 100 --exporter.fhir.use_us_core_ig=true',
          'synthea-cli -p 100 --exporter.fhir.transaction_bundle=true',
          'synthea-cli -p 100 --exporter.fhir.bulk_data=true'
        ]
      },
      {
        title: 'Custom Configuration',
        examples: [
          'synthea-cli -c ./my-config.properties -p 100',
          'synthea-cli -d ./my-modules/ -p 100',
          'synthea-cli -k ./keep-diabetes.json -p 1000'
        ]
      },
      {
        title: 'Provider and Hospital Data',
        examples: [
          'synthea-cli -p 100 --exporter.hospital.fhir.export=true',
          'synthea-cli -p 100 --exporter.practitioner.fhir.export=true'
        ]
      },
      {
        title: 'Performance Optimization',
        examples: [
          'synthea-cli -p 10000 --generate.thread_pool_size=8',
          'synthea-cli -p 5000 --generate.log_patients.detail=none'
        ]
      },
      {
        title: 'Flexporter Integration',
        examples: [
          'synthea-cli -p 100 -fm ./mappings/us-core.json',
          'synthea-cli -p 100 -fm ./mappings/custom.json -ig ./ig/us-core/'
        ]
      }
    ];

    exampleCategories.forEach(category => {
      console.log(chalk.cyan.bold(category.title));
      category.examples.forEach(example => {
        console.log(chalk.white(`  ${example}`));
      });
      console.log();
    });
  }

  /**
   * Get help text for autocomplete/shell completion
   * @returns {string[]} Array of help options
   */
  getCompletionHelp() {
    const options = [
      '--help',
      '--help-category',
      '--help-search',
      '--help-examples',
      '--help-validation',
      '--help-config',
      '--help-export',
      '--help-advanced'
    ];

    const categories = Object.keys(this.discovery.getAllParameters());
    
    return {
      options,
      categories,
      flags: this.getAllFlags()
    };
  }

  /**
   * Get all parameter flags for completion
   * @returns {string[]} Array of all flags
   */
  getAllFlags() {
    const flags = new Set();
    const parameters = this.discovery.getAllParameters();

    Object.values(parameters).forEach(category => {
      Object.values(category.parameters).forEach(param => {
        if (param.flag && param.flag !== 'positional') {
          flags.add(param.flag);
        }
        if (param.configKey) {
          flags.add(`--${param.configKey}`);
        }
      });
    });

    return Array.from(flags).sort();
  }
}

module.exports = { RichHelpManager };