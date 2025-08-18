const { spawn } = require('child_process');
const chalk = require('chalk');
const fs = require('fs-extra');
const path = require('path');
const { PathResolver } = require('./PathResolver');
const { ParameterBuilder } = require('./ParameterBuilder');

/**
 * SyntheaRunner orchestrates the execution of Synthea with proper error handling,
 * output management, and user feedback.
 */
class SyntheaRunner {
  constructor(configManager) {
    this.config = configManager;
    this.pathResolver = new PathResolver();
    this.parameterBuilder = new ParameterBuilder();
  }

  /**
   * Main method to generate synthetic patient data
   * @param {object} options - CLI options object
   * @returns {Promise<void>}
   */
  async generate(options) {
    try {
      // Validate configuration
      await this.validateConfiguration();

      // Validate parameters
      const validation = this.parameterBuilder.validateParameters(options);
      if (!validation.isValid) {
        throw new Error(`Parameter validation failed:\n${validation.errors.join('\n')}`);
      }

      // Resolve and validate output directory
      const outputDir = this.pathResolver.resolveOutputDirectory(options.outputDir);
      await this.pathResolver.validateOutputDirectory(outputDir);

      // Build command arguments
      const args = this.parameterBuilder.buildArguments(options, outputDir);

      // Show execution summary
      this.showExecutionSummary(options, outputDir);

      // Dry run mode
      if (options.dryRun) {
        this.showDryRunCommand(args);
        return;
      }

      // Execute Synthea
      await this.executeSynthea(args, options.verbose);

      // Show completion summary
      await this.showCompletionSummary(outputDir, options.exporter);

    } catch (error) {
      this.handleError(error, options.verbose);
      throw error;
    }
  }

  /**
   * Validates the current configuration
   * @returns {Promise<void>}
   */
  async validateConfiguration() {
    const isValid = await this.config.validateSyntheaInstallation();
    if (!isValid) {
      throw new Error('Synthea installation validation failed. Please check your configuration.');
    }
  }

  /**
   * Shows execution summary before running
   * @param {object} options - CLI options
   * @param {string} outputDir - Resolved output directory
   */
  showExecutionSummary(options, outputDir) {
    const summary = this.parameterBuilder.createParameterSummary(options, outputDir);
    const outputSummary = this.pathResolver.createOutputSummary(outputDir, summary.exporters);

    console.log(chalk.blue('📋 Execution Summary:'));
    console.log(chalk.yellow('  Population:'), summary.population, 'patients');
    console.log(chalk.yellow('  Location:'), summary.location);
    console.log(chalk.yellow('  Output Directory:'), outputSummary.baseDirectory);
    console.log(chalk.yellow('  Exporters:'), summary.exporters.join(', '));

    if (summary.seed) {
      console.log(chalk.yellow('  Random Seed:'), summary.seed);
    }
    if (summary.gender) {
      console.log(chalk.yellow('  Gender Filter:'), summary.gender);
    }
    if (summary.ageRange) {
      console.log(chalk.yellow('  Age Range:'), summary.ageRange);
    }
    if (summary.modules && summary.modules.length > 0) {
      console.log(chalk.yellow('  Custom Modules:'), summary.modules.join(', '));
    }
    if (summary.additionalArguments && summary.additionalArguments.length > 0) {
      console.log(chalk.yellow('  Additional Args:'), summary.additionalArguments.join(' '));
    }

    console.log(); // Empty line for spacing
  }

  /**
   * Shows the command that would be executed in dry-run mode
   * @param {string[]} args - Command arguments
   */
  showDryRunCommand(args) {
    const config = this.config.getConfig();
    const cmdInfo = this.config.getSyntheaCommand();

    // Format arguments exactly like run_synthea script
    const syntheaArgs = args.map(arg => `'${arg}'`).join(',');
    const fullCommand = `${cmdInfo.command} ${cmdInfo.args.join(' ')} -Params="[${syntheaArgs}]"`;

    console.log(chalk.magenta('🔍 Dry Run - Command that would be executed:\n'));
    console.log(chalk.cyan('Working Directory:'), cmdInfo.cwd);
    console.log(chalk.cyan('Command:'), cmdInfo.command);
    console.log(chalk.cyan('Gradle Args:'), cmdInfo.args.join(' '));
    console.log(chalk.cyan('Synthea Args:'), args.join(' '));
    console.log();
    console.log(chalk.gray('Full command:'));
    console.log(chalk.gray(`cd "${cmdInfo.cwd}"`));
    console.log(chalk.gray(fullCommand));
  }

  /**
   * Executes Synthea with the given arguments
   * @param {string[]} args - Command arguments
   * @param {boolean} verbose - Enable verbose output
   * @returns {Promise<void>}
   */
  async executeSynthea(args, verbose = false) {
    const config = this.config.getConfig();
    const cmdInfo = this.config.getSyntheaCommand();

    // Format arguments for Synthea - exactly like run_synthea script
    // Build the SYNTHEA_ARGS string with single quotes around each argument
    const syntheaArgs = args.map(arg => `'${arg}'`).join(',');
    
    // Build the full command as a single string for shell execution
    // This ensures the brackets and quotes are interpreted correctly
    const fullCommand = `${cmdInfo.command} ${cmdInfo.args.join(' ')} -Params="[${syntheaArgs}]"`;

    console.log(chalk.blue('🚀 Starting Synthea generation...\n'));

    if (verbose) {
      console.log(chalk.gray('Executing command:'));
      console.log(chalk.gray(fullCommand));
      console.log(chalk.gray(`Working directory: ${cmdInfo.cwd}\n`));
    }

    return new Promise((resolve, reject) => {
      // Execute as a single shell command string
      const process = spawn(fullCommand, [], {
        cwd: cmdInfo.cwd,
        stdio: verbose ? 'inherit' : ['ignore', 'pipe', 'pipe'],
        shell: true
      });

      let stdout = '';
      let stderr = '';

      if (!verbose) {
        // Capture output for processing
        process.stdout?.on('data', (data) => {
          stdout += data.toString();
          // Show progress indicators
          if (data.toString().includes('Generating')) {
            process.stdout.write(chalk.green('.'));
          }
        });

        process.stderr?.on('data', (data) => {
          stderr += data.toString();
        });
      }

      process.on('error', (error) => {
        reject(new Error(`Failed to start Synthea process: ${error.message}`));
      });

      process.on('close', (code) => {
        if (!verbose) {
          console.log(); // New line after progress dots
        }

        if (code === 0) {
          if (verbose) {
            console.log(chalk.green('✅ Synthea execution completed successfully'));
          }
          resolve();
        } else {
          const errorMessage = this.parseErrorOutput(stderr, stdout);
          reject(new Error(`Synthea execution failed (exit code ${code}): ${errorMessage}`));
        }
      });

      // Handle process timeout (30 minutes max)
      const timeout = setTimeout(() => {
        process.kill('SIGTERM');
        reject(new Error('Synthea execution timed out after 30 minutes'));
      }, 30 * 60 * 1000);

      process.on('close', () => {
        clearTimeout(timeout);
      });
    });
  }

  /**
   * Parses error output to provide meaningful error messages
   * @param {string} stderr - Standard error output
   * @param {string} stdout - Standard output
   * @returns {string} Parsed error message
   */
  parseErrorOutput(stderr, stdout) {
    // Common Synthea error patterns
    const errorPatterns = [
      { pattern: /OutOfMemoryError/, message: 'Out of memory. Try reducing population size or increase memory allocation.' },
      { pattern: /No such file or directory/, message: 'Synthea installation files are missing or corrupted.' },
      { pattern: /Unable to access jarfile/, message: 'Gradle wrapper or JAR files are missing.' },
      { pattern: /Could not find or load main class/, message: 'Java classpath issues. Try rebuilding Synthea.' },
      { pattern: /Module .* not found/, message: 'Specified module does not exist. Check available modules.' },
      { pattern: /Invalid age range/, message: 'Age range format is invalid. Use format like "25-65".' },
      { pattern: /Permission denied/, message: 'Permission denied. Check file/directory permissions.' }
    ];

    const fullOutput = stderr + stdout;

    for (const { pattern, message } of errorPatterns) {
      if (pattern.test(fullOutput)) {
        return message;
      }
    }

    // Return the first few lines of stderr if no pattern matches
    const errorLines = stderr.split('\n').filter(line => line.trim()).slice(0, 3);
    return errorLines.length > 0 ? errorLines.join('\n') : 'Unknown error occurred';
  }

  /**
   * Shows completion summary with output information
   * @param {string} outputDir - Output directory
   * @param {string|string[]} exporters - Enabled exporters
   * @returns {Promise<void>}
   */
  async showCompletionSummary(outputDir, exporters = ['fhir']) {
    const exporterList = this.parameterBuilder.parseExporters(exporters);
    const outputSummary = this.pathResolver.createOutputSummary(outputDir, exporterList);

    console.log(chalk.green('📁 Output Summary:'));
    console.log(chalk.yellow('  Base Directory:'), outputSummary.baseDirectory);

    // Check and report on generated files
    for (const [exporter, info] of Object.entries(outputSummary.outputs)) {
      const fileCount = await this.countFilesInDirectory(info.absolutePath);
      const status = fileCount > 0 ? chalk.green(`${fileCount} files`) : chalk.gray('no files');
      console.log(chalk.yellow(`  ${exporter.toUpperCase()} Output:`), info.directory, `(${status})`);
    }

    // Show some example commands for next steps
    console.log(chalk.blue('\n🔧 Next Steps:'));
    console.log(chalk.gray('  View FHIR files:'), `ls "${outputSummary.outputs.fhir?.absolutePath || outputDir}"`);
    console.log(chalk.gray('  Process with FHIRspeak:'), `python processing/tools/flattenbundle.py --input "${outputDir}/*.json"`);
  }

  /**
   * Counts files in a directory
   * @param {string} dirPath - Directory path
   * @returns {Promise<number>} Number of files
   */
  async countFilesInDirectory(dirPath) {
    try {
      if (!await fs.pathExists(dirPath)) {
        return 0;
      }
      const files = await fs.readdir(dirPath);
      return files.filter(file => !file.startsWith('.')).length;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Gets information about the Synthea installation
   * @returns {Promise<object>} Installation information
   */
  async getInfo() {
    const config = this.config.getConfig();
    const modules = this.config.getAvailableModules();

    return {
      syntheaPath: config.syntheaPath,
      version: await this.getSyntheaVersion(),
      modules: modules,
      javaPath: config.javaPath
    };
  }

  /**
   * Attempts to get Synthea version
   * @returns {Promise<string|null>} Version string or null if unavailable
   */
  async getSyntheaVersion() {
    try {
      const config = this.config.getConfig();
      const versionFile = path.join(config.syntheaPath, 'src', 'main', 'resources', 'version.txt');
      
      if (await fs.pathExists(versionFile)) {
        const version = await fs.readFile(versionFile, 'utf8');
        return version.trim();
      }
    } catch (error) {
      // Version not available
    }
    
    return null;
  }

  /**
   * Handles errors with appropriate logging and user feedback
   * @param {Error} error - Error object
   * @param {boolean} verbose - Enable verbose error output
   */
  handleError(error, verbose = false) {
    console.error(chalk.red('❌ Error:'), error.message);

    if (verbose && error.stack) {
      console.error(chalk.gray('\nStack trace:'));
      console.error(chalk.gray(error.stack));
    }

    // Provide helpful suggestions based on error type
    if (error.message.includes('Synthea path not found')) {
      console.error(chalk.yellow('\n💡 Suggestion:'));
      console.error('   Run "synthea-cli config set-path <path>" to set your Synthea installation path');
    } else if (error.message.includes('Permission denied')) {
      console.error(chalk.yellow('\n💡 Suggestion:'));
      console.error('   Check file permissions or try running with appropriate privileges');
    } else if (error.message.includes('Out of memory')) {
      console.error(chalk.yellow('\n💡 Suggestion:'));
      console.error('   Try reducing the population size or increase Java heap memory');
    } else if (error.message.includes('validation failed')) {
      console.error(chalk.yellow('\n💡 Suggestion:'));
      console.error('   Check your parameter values and ensure Synthea is properly installed');
    }
  }
}

module.exports = { SyntheaRunner };