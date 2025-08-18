/**
 * RichDisplayEngine - Advanced parameter visualization for Gradle-based Synthea CLI
 * 
 * This module provides:
 * 1. Rich parameter display with color-coded status indicators
 * 2. Gradle command preview with full execution context
 * 3. Parameter categorization and organization
 * 4. Interactive parameter state tracking and visualization
 * 5. Beautiful, informative CLI output with emoji indicators
 */

const chalk = require('chalk');
const boxen = require('boxen');
const table = require('table').table;
const stripAnsi = require('strip-ansi');

class RichDisplayEngine {
  constructor() {
    this.displayConfig = {
      // Color scheme for different parameter states
      colors: {
        DEFAULT: chalk.dim,
        CHANGED: chalk.yellow,
        USER_INPUT: chalk.green.bold,
        CATEGORY_HEADER: chalk.blue.bold,
        VALUE: chalk.cyan,
        FLAG: chalk.magenta,
        COMMAND: chalk.white.bold
      },
      
      // Status indicators
      indicators: {
        DEFAULT: '✅',
        CHANGED: '🔧', 
        USER_INPUT: '📝',
        CATEGORY: '📂',
        COMMAND: '⚙️',
        SUCCESS: '✨',
        WARNING: '⚠️',
        ERROR: '❌'
      },

      // Box styles for different sections
      boxStyles: {
        main: {
          padding: 1,
          margin: 1,
          borderStyle: 'round',
          borderColor: 'blue'
        },
        command: {
          padding: 1,
          margin: { top: 1, bottom: 1, left: 0, right: 0 },
          borderStyle: 'single',
          borderColor: 'cyan'
        },
        category: {
          padding: { top: 0, bottom: 0, left: 1, right: 1 },
          margin: { top: 1, bottom: 0, left: 0, right: 0 },
          borderStyle: 'round',
          borderColor: 'yellow'
        }
      }
    };
  }

  /**
   * Display comprehensive parameter overview with all states
   * @param {object} gradleCommand - Gradle command structure from DefaultsManager
   * @param {object} options - Display options
   */
  displayParameterOverview(gradleCommand, options = {}) {
    const {
      showAllDefaults = false,
      showOnlyChanged = false,
      groupByCategory = true,
      includeDescription = true,
      maxDescriptionLength = 60
    } = options;

    console.log(this.createMainHeader('Synthea CLI Parameter Overview'));

    // Display execution summary
    this.displayExecutionSummary(gradleCommand);

    // Display parameters
    if (groupByCategory) {
      this.displayParametersByCategory(
        gradleCommand.parameterStates,
        { showAllDefaults, showOnlyChanged, includeDescription, maxDescriptionLength }
      );
    } else {
      this.displayParametersFlat(
        gradleCommand.parameterStates,
        { showAllDefaults, showOnlyChanged, includeDescription, maxDescriptionLength }
      );
    }

    // Display gradle command preview
    this.displayGradleCommandPreview(gradleCommand);
  }

  /**
   * Create main header with styling
   * @param {string} title - Header title
   * @returns {string} Styled header
   */
  createMainHeader(title) {
    const header = boxen(
      this.displayConfig.colors.CATEGORY_HEADER(title),
      {
        ...this.displayConfig.boxStyles.main,
        title: this.displayConfig.indicators.SUCCESS + ' Synthea CLI',
        titleAlignment: 'center'
      }
    );
    return header;
  }

  /**
   * Display execution summary
   * @param {object} gradleCommand - Gradle command structure
   */
  displayExecutionSummary(gradleCommand) {
    const stats = this.calculateParameterStats(gradleCommand.parameterStates);
    
    const summaryLines = [
      `${this.displayConfig.indicators.COMMAND} Working Directory: ${this.displayConfig.colors.VALUE(gradleCommand.workingDirectory)}`,
      `${this.displayConfig.indicators.CATEGORY} Total Parameters: ${this.displayConfig.colors.VALUE(stats.total)}`,
      `${this.displayConfig.indicators.DEFAULT} Using Defaults: ${this.displayConfig.colors.DEFAULT(stats.defaults)}`,
      `${this.displayConfig.indicators.CHANGED} Modified: ${this.displayConfig.colors.CHANGED(stats.changed)}`,
      `${this.displayConfig.indicators.USER_INPUT} User Input: ${this.displayConfig.colors.USER_INPUT(stats.userInput)}`
    ];

    const summaryBox = boxen(
      summaryLines.join('\n'),
      {
        ...this.displayConfig.boxStyles.command,
        title: 'Execution Summary',
        titleAlignment: 'left'
      }
    );

    console.log(summaryBox);
  }

  /**
   * Display parameters grouped by category
   * @param {object} parameterStates - Parameter states from DefaultsManager
   * @param {object} options - Display options
   */
  displayParametersByCategory(parameterStates, options) {
    const categorized = this.categorizeParameters(parameterStates);
    
    for (const [categoryKey, categoryData] of Object.entries(categorized)) {
      if (options.showOnlyChanged && !categoryData.hasChanges) {
        continue;
      }

      this.displayCategory(categoryKey, categoryData, options);
    }
  }

  /**
   * Display a single category of parameters
   * @param {string} categoryKey - Category key
   * @param {object} categoryData - Category data with parameters
   * @param {object} options - Display options
   */
  displayCategory(categoryKey, categoryData, options) {
    const categoryHeader = `${this.displayConfig.indicators.CATEGORY} ${categoryData.name} (${categoryData.parameters.length} parameters)`;
    
    console.log(this.displayConfig.colors.CATEGORY_HEADER(categoryHeader));
    
    // Create table for parameters
    const tableData = [
      ['Status', 'Parameter', 'Value', 'Default', 'Description']
    ];

    for (const param of categoryData.parameters) {
      if (options.showOnlyChanged && param.state === 'DEFAULT') {
        continue;
      }

      if (!options.showAllDefaults && param.state === 'DEFAULT' && param.value === param.default) {
        continue;
      }

      const row = this.createParameterTableRow(param, options);
      tableData.push(row);
    }

    if (tableData.length > 1) { // Has data beyond header
      const tableConfig = {
        border: {
          topBody: '─',
          topJoin: '┬',
          topLeft: '┌',
          topRight: '┐',
          bottomBody: '─',
          bottomJoin: '┴',
          bottomLeft: '└',
          bottomRight: '┘',
          bodyLeft: '│',
          bodyRight: '│',
          bodyJoin: '│',
          joinBody: '─',
          joinLeft: '├',
          joinRight: '┤',
          joinJoin: '┼'
        },
        columnDefault: {
          wrapWord: true
        },
        columns: [
          { width: 8 },
          { width: 20 },
          { width: 15 },
          { width: 15 },
          { width: options.maxDescriptionLength || 40 }
        ]
      };

      console.log(table(tableData, tableConfig));
    } else {
      console.log(this.displayConfig.colors.DEFAULT('  (No parameters to display)\n'));
    }
  }

  /**
   * Create a table row for a parameter
   * @param {object} param - Parameter data
   * @param {object} options - Display options
   * @returns {string[]} Table row data
   */
  createParameterTableRow(param, options) {
    const statusIndicator = this.getParameterStatusIndicator(param);
    const parameterName = this.displayConfig.colors.FLAG(param.key);
    const value = this.formatParameterValue(param.value, param.type, param.state);
    const defaultValue = this.displayConfig.colors.DEFAULT(param.default || '(none)');
    const description = this.truncateDescription(param.description || '', options.maxDescriptionLength);

    return [statusIndicator, parameterName, value, defaultValue, description];
  }

  /**
   * Get status indicator for a parameter
   * @param {object} param - Parameter data
   * @returns {string} Colored status indicator
   */
  getParameterStatusIndicator(param) {
    const indicator = this.displayConfig.indicators[param.state] || this.displayConfig.indicators.DEFAULT;
    const color = this.displayConfig.colors[param.state] || this.displayConfig.colors.DEFAULT;
    return color(indicator);
  }

  /**
   * Format parameter value with appropriate styling
   * @param {any} value - Parameter value
   * @param {string} type - Parameter type
   * @param {string} state - Parameter state
   * @returns {string} Formatted value
   */
  formatParameterValue(value, type, state) {
    if (value === undefined || value === null) {
      return this.displayConfig.colors.DEFAULT('(unset)');
    }

    const color = this.displayConfig.colors[state] || this.displayConfig.colors.VALUE;
    
    switch (type) {
      case 'boolean':
        return color(value ? '✓ true' : '✗ false');
      case 'file':
      case 'directory':
        return color(value.toString().length > 30 ? '...' + value.toString().slice(-27) : value.toString());
      default:
        return color(value.toString());
    }
  }

  /**
   * Truncate description to fit display
   * @param {string} description - Parameter description
   * @param {number} maxLength - Maximum length
   * @returns {string} Truncated description
   */
  truncateDescription(description, maxLength) {
    if (!description) return '';
    if (description.length <= maxLength) return description;
    return description.substring(0, maxLength - 3) + '...';
  }

  /**
   * Display Gradle command preview
   * @param {object} gradleCommand - Gradle command structure
   */
  displayGradleCommandPreview(gradleCommand) {
    const commandLines = [
      `${this.displayConfig.colors.COMMAND('Command:')} ${gradleCommand.command}`,
      `${this.displayConfig.colors.COMMAND('Base Args:')} ${gradleCommand.baseArgs.join(' ')}`,
      `${this.displayConfig.colors.COMMAND('Synthea Args:')} ${gradleCommand.syntheaArgs.join(' ')}`,
      '',
      `${this.displayConfig.colors.COMMAND('Full Command:')}`,
      this.displayConfig.colors.VALUE(gradleCommand.fullCommand)
    ];

    const commandBox = boxen(
      commandLines.join('\n'),
      {
        ...this.displayConfig.boxStyles.command,
        title: `${this.displayConfig.indicators.COMMAND} Gradle Command Preview`,
        titleAlignment: 'left'
      }
    );

    console.log(commandBox);
  }

  /**
   * Display parameters in flat list format
   * @param {object} parameterStates - Parameter states
   * @param {object} options - Display options
   */
  displayParametersFlat(parameterStates, options) {
    const parameters = Object.values(parameterStates);
    
    const filteredParams = parameters.filter(param => {
      if (options.showOnlyChanged && param.state === 'DEFAULT') return false;
      if (!options.showAllDefaults && param.state === 'DEFAULT' && param.value === param.default) return false;
      return true;
    });

    if (filteredParams.length === 0) {
      console.log(this.displayConfig.colors.DEFAULT('\nNo parameters to display.\n'));
      return;
    }

    const tableData = [
      ['Status', 'Parameter', 'Value', 'Default', 'Category', 'Description']
    ];

    for (const param of filteredParams) {
      const row = [
        ...this.createParameterTableRow(param, options),
        this.displayConfig.colors.DEFAULT(param.category)
      ];
      row.splice(4, 0, row.pop()); // Move category before description
      tableData.push(row);
    }

    const tableConfig = {
      border: {
        topBody: '─',
        topJoin: '┬',
        topLeft: '┌',
        topRight: '┐',
        bottomBody: '─',
        bottomJoin: '┴',
        bottomLeft: '└',
        bottomRight: '┘',
        bodyLeft: '│',
        bodyRight: '│',
        bodyJoin: '│',
        joinBody: '─',
        joinLeft: '├',
        joinRight: '┤',
        joinJoin: '┼'
      },
      columns: [
        { width: 8 },
        { width: 20 },
        { width: 15 },
        { width: 15 },
        { width: 12 },
        { width: 30 }
      ]
    };

    console.log(table(tableData, tableConfig));
  }

  /**
   * Categorize parameters by their category
   * @param {object} parameterStates - Parameter states
   * @returns {object} Categorized parameters
   */
  categorizeParameters(parameterStates) {
    const categorized = {};
    
    for (const param of Object.values(parameterStates)) {
      if (!categorized[param.category]) {
        categorized[param.category] = {
          name: param.category,
          parameters: [],
          hasChanges: false
        };
      }
      
      categorized[param.category].parameters.push(param);
      
      if (param.state !== 'DEFAULT') {
        categorized[param.category].hasChanges = true;
      }
    }

    // Sort parameters within each category
    for (const categoryData of Object.values(categorized)) {
      categoryData.parameters.sort((a, b) => {
        // Sort by state first (USER_INPUT, CHANGED, DEFAULT), then by name
        const stateOrder = { 'USER_INPUT': 0, 'CHANGED': 1, 'DEFAULT': 2 };
        const stateComparison = (stateOrder[a.state] || 3) - (stateOrder[b.state] || 3);
        if (stateComparison !== 0) return stateComparison;
        return a.key.localeCompare(b.key);
      });
    }

    return categorized;
  }

  /**
   * Calculate parameter statistics
   * @param {object} parameterStates - Parameter states
   * @returns {object} Statistics
   */
  calculateParameterStats(parameterStates) {
    const stats = {
      total: 0,
      defaults: 0,
      changed: 0,
      userInput: 0
    };

    for (const param of Object.values(parameterStates)) {
      stats.total++;
      switch (param.state) {
        case 'DEFAULT':
          stats.defaults++;
          break;
        case 'CHANGED':
          stats.changed++;
          break;
        case 'USER_INPUT':
          stats.userInput++;
          break;
      }
    }

    return stats;
  }

  /**
   * Display parameter search results
   * @param {object[]} searchResults - Search results from DefaultsManager
   * @param {string} searchTerm - Original search term
   */
  displaySearchResults(searchResults, searchTerm) {
    const header = `Search Results for "${searchTerm}" (${searchResults.length} matches)`;
    console.log(this.displayConfig.colors.CATEGORY_HEADER(`\n🔍 ${header}\n`));

    if (searchResults.length === 0) {
      console.log(this.displayConfig.colors.DEFAULT('No matching parameters found.\n'));
      return;
    }

    const tableData = [
      ['Parameter', 'Flag', 'Type', 'Default', 'Description']
    ];

    for (const param of searchResults) {
      tableData.push([
        this.displayConfig.colors.FLAG(param.key),
        this.displayConfig.colors.VALUE(param.flag || '(none)'),
        this.displayConfig.colors.DEFAULT(param.type || 'string'),
        this.displayConfig.colors.VALUE(param.default || '(none)'),
        this.truncateDescription(param.description || '', 40)
      ]);
    }

    const tableConfig = {
      border: {
        topBody: '─',
        topJoin: '┬',
        topLeft: '┌',
        topRight: '┐',
        bottomBody: '─',
        bottomJoin: '┴',
        bottomLeft: '└',
        bottomRight: '┘',
        bodyLeft: '│',
        bodyRight: '│',
        bodyJoin: '│',
        joinBody: '─',
        joinLeft: '├',
        joinRight: '┤',
        joinJoin: '┼'
      },
      columns: [
        { width: 20 },
        { width: 15 },
        { width: 10 },
        { width: 15 },
        { width: 40 }
      ]
    };

    console.log(table(tableData, tableConfig));
  }

  /**
   * Display category overview
   * @param {object[]} categories - Categories from DefaultsManager
   */
  displayCategories(categories) {
    console.log(this.displayConfig.colors.CATEGORY_HEADER('\n📂 Parameter Categories\n'));

    const tableData = [
      ['Category', 'Parameters', 'Description']
    ];

    for (const category of categories) {
      tableData.push([
        this.displayConfig.colors.FLAG(category.name),
        this.displayConfig.colors.VALUE(category.count.toString()),
        this.displayConfig.colors.DEFAULT(category.key)
      ]);
    }

    const tableConfig = {
      border: {
        topBody: '─',
        topJoin: '┬',
        topLeft: '┌',
        topRight: '┐',
        bottomBody: '─',
        bottomJoin: '┴',
        bottomLeft: '└',
        bottomRight: '┘',
        bodyLeft: '│',
        bodyRight: '│',
        bodyJoin: '│',
        joinBody: '─',
        joinLeft: '├',
        joinRight: '┤',
        joinJoin: '┼'
      },
      columns: [
        { width: 25 },
        { width: 12 },
        { width: 40 }
      ]
    };

    console.log(table(tableData, tableConfig));
  }

  /**
   * Display success message
   * @param {string} message - Success message
   */
  displaySuccess(message) {
    console.log(`\n${this.displayConfig.indicators.SUCCESS} ${this.displayConfig.colors.USER_INPUT(message)}\n`);
  }

  /**
   * Display warning message
   * @param {string} message - Warning message
   */
  displayWarning(message) {
    console.log(`\n${this.displayConfig.indicators.WARNING} ${this.displayConfig.colors.CHANGED(message)}\n`);
  }

  /**
   * Display error message
   * @param {string} message - Error message
   */
  displayError(message) {
    console.log(`\n${this.displayConfig.indicators.ERROR} ${chalk.red(message)}\n`);
  }

  /**
   * Display loading/progress message
   * @param {string} message - Progress message
   */
  displayProgress(message) {
    console.log(`${this.displayConfig.indicators.COMMAND} ${this.displayConfig.colors.VALUE(message)}`);
  }
}

module.exports = { RichDisplayEngine };