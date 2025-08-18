const { spawn } = require('child_process');
const chalk = require('chalk');
const path = require('path');

/**
 * HelpManager provides comprehensive help integration for both CLI and Synthea native options
 */
class HelpManager {
  constructor(configManager) {
    this.config = configManager;
  }

  /**
   * Displays basic CLI help
   */
  showBasicHelp() {
    console.log(chalk.blue.bold('🏥 Synthea CLI - Enhanced Help\n'));
    
    console.log(chalk.yellow('BASIC USAGE:'));
    console.log('  synthea-cli generate [population] [options]');
    console.log('  synthea-cli help [--synthea|--full|--examples]\n');
    
    console.log(chalk.yellow('COMMON OPTIONS:'));
    console.log('  -p, --population <number>     Population size to generate');
    console.log('  -s, --state <state>           State to simulate (default: Massachusetts)');
    console.log('  -c, --city <city>             City to simulate');
    console.log('  -o, --output-dir <directory>  Output directory for generated files');
    console.log('  --seed <number>               Random seed for reproducible generation');
    console.log('  --exporter <exporters>        Comma-separated list (fhir,csv,text)');
    console.log('  --verbose                     Enable verbose output');
    console.log('  --dry-run                     Show command without executing\n');
    
    console.log(chalk.yellow('EXAMPLES:'));
    console.log('  synthea-cli generate 10                    # Generate 10 patients');
    console.log('  synthea-cli generate 5 -s California       # 5 patients in California');
    console.log('  synthea-cli generate 1 --seed 12345        # Reproducible single patient\n');
    
    console.log(chalk.yellow('MORE HELP:'));
    console.log('  synthea-cli help --synthea     Show Synthea native options');
    console.log('  synthea-cli help --full        Complete integrated documentation');
    console.log('  synthea-cli help --examples    Detailed usage examples');
    console.log('  synthea-cli help --mapping     Parameter mapping guide\n');
  }

  /**
   * Fetches and displays Synthea's native help
   */
  async showSyntheaHelp() {
    try {
      console.log(chalk.blue.bold('🔧 Synthea Native Help\n'));
      console.log(chalk.gray('Fetching help from Synthea installation...\n'));
      
      const syntheaHelp = await this.getSyntheaHelp();
      
      if (syntheaHelp) {
        console.log(chalk.yellow('SYNTHEA COMMAND-LINE OPTIONS:'));
        console.log(syntheaHelp);
      } else {
        console.log(chalk.red('❌ Could not fetch Synthea help. Make sure Synthea is properly installed.'));
        console.log(chalk.gray('Try: synthea-cli config validate\n'));
      }
      
    } catch (error) {
      console.error(chalk.red('❌ Error fetching Synthea help:'), error.message);
    }
  }

  /**
   * Shows complete integrated help with both CLI and Synthea options
   */
  async showFullHelp() {
    console.log(chalk.blue.bold('🏥 Synthea CLI - Complete Documentation\n'));
    
    // Basic CLI Help
    this.showParameterMapping();
    console.log();
    
    // Synthea Help
    await this.showSyntheaHelp();
    console.log();
    
    // Advanced Examples
    this.showAdvancedExamples();
    console.log();
    
    // Troubleshooting
    this.showTroubleshooting();
  }

  /**
   * Shows detailed usage examples
   */
  showDetailedExamples() {
    console.log(chalk.blue.bold('📚 Synthea CLI - Detailed Examples\n'));
    
    console.log(chalk.yellow('BASIC GENERATION:'));
    console.log('  # Generate 10 patients with default settings');
    console.log('  synthea-cli generate 10\n');
    
    console.log('  # Generate 5 patients in a specific state and city');
    console.log('  synthea-cli generate 5 --state Texas --city Austin\n');
    
    console.log(chalk.yellow('OUTPUT CONTROL:'));
    console.log('  # Generate with custom output directory');
    console.log('  synthea-cli generate 10 --output-dir ./patient-data\n');
    
    console.log('  # Generate with multiple export formats');
    console.log('  synthea-cli generate 10 --exporter fhir,csv,text\n');
    
    console.log(chalk.yellow('REPRODUCIBLE GENERATION:'));
    console.log('  # Use seed for reproducible results');
    console.log('  synthea-cli generate 10 --seed 12345\n');
    
    console.log('  # Generate specific demographics');
    console.log('  synthea-cli generate 10 --gender M --age 25-65\n');
    
    console.log(chalk.yellow('ADVANCED OPTIONS:'));
    console.log('  # Enable specific modules');
    console.log('  synthea-cli generate 10 --modules cardiovascular,covid19\n');
    
    console.log('  # Pass-through Synthea options');
    console.log('  synthea-cli generate 10 --exporter.fhir.export=true --exporter.csv.export=false\n');
    
    console.log(chalk.yellow('TESTING AND DEBUGGING:'));
    console.log('  # Dry run to see command without execution');
    console.log('  synthea-cli generate 10 --dry-run\n');
    
    console.log('  # Verbose output for debugging');
    console.log('  synthea-cli generate 10 --verbose\n');
    
    console.log(chalk.yellow('QUICK PRESETS:'));
    console.log('  # Demo data (10 patients, all exporters)');
    console.log('  synthea-cli quick demo\n');
    
    console.log('  # Single patient for testing');
    console.log('  synthea-cli quick single\n');
    
    console.log(chalk.yellow('REAL-WORLD SCENARIOS:'));
    console.log('  # Large dataset for research');
    console.log('  synthea-cli generate 1000 --state California --seed 2024 --output-dir ./research-data\n');
    
    console.log('  # Focused clinical study');
    console.log('  synthea-cli generate 100 --modules diabetes,hypertension --age 45-75\n');
    
    console.log('  # Multi-state population study');
    console.log('  synthea-cli generate 50 --state Texas');
    console.log('  synthea-cli generate 50 --state California --output-dir ./multi-state\n');
  }

  /**
   * Shows parameter mapping between CLI and Synthea
   */
  showParameterMapping() {
    console.log(chalk.yellow.bold('PARAMETER MAPPING (CLI → Synthea):\n'));
    
    console.log(chalk.cyan('Population Control:'));
    console.log('  --population <n>              → -p <n>');
    console.log('  generate <n>                  → -p <n> (positional argument)\n');
    
    console.log(chalk.cyan('Location:'));
    console.log('  --state <state>               → <state> (positional argument)');
    console.log('  --city <city>                 → <city> (positional argument)\n');
    
    console.log(chalk.cyan('Demographics:'));
    console.log('  --gender <M|F>                → -g <M|F>');
    console.log('  --age <range>                 → -a <range> (e.g., "25-65")\n');
    
    console.log(chalk.cyan('Generation Control:'));
    console.log('  --seed <number>               → -s <number>');
    console.log('  --modules <list>              → --module <module> (repeated)');
    console.log('  --keep-patients <file>        → -k <file>\n');
    
    console.log(chalk.cyan('Export Configuration:'));
    console.log('  --exporter <list>             → --exporter.<type>.export=true');
    console.log('  --output-dir <dir>            → --exporter.baseDirectory=<dir>\n');
    
    console.log(chalk.cyan('CLI-Only Options:'));
    console.log('  --verbose                     → Enhanced CLI output');
    console.log('  --dry-run                     → Show command without execution');
    console.log('  --help                        → CLI help system\n');
    
    console.log(chalk.cyan('Pass-through Options:'));
    console.log('  Any --option=value            → Passed directly to Synthea');
    console.log('  Unknown flags                 → Forwarded to Synthea\n');
  }

  /**
   * Shows advanced examples
   */
  showAdvancedExamples() {
    console.log(chalk.yellow.bold('ADVANCED USAGE PATTERNS:\n'));
    
    console.log(chalk.cyan('Configuration Override:'));
    console.log('  # Override specific Synthea configuration');
    console.log('  synthea-cli generate 10 --exporter.fhir.export=true --exporter.csv.export=false\n');
    
    console.log(chalk.cyan('Module Combinations:'));
    console.log('  # Enable multiple modules for complex scenarios');
    console.log('  synthea-cli generate 50 --modules cardiovascular,diabetes,covid19\n');
    
    console.log(chalk.cyan('Batch Processing:'));
    console.log('  # Process multiple states sequentially');
    console.log('  for state in Texas California Florida; do');
    console.log('    synthea-cli generate 100 --state $state --output-dir ./data/$state');
    console.log('  done\n');
    
    console.log(chalk.cyan('Integration with FHIRspeak:'));
    console.log('  # Generate and immediately process with FHIRspeak pipeline');
    console.log('  synthea-cli generate 10 --output-dir ./temp-data');
    console.log('  python processing/tools/flattenbundle.py --input "./temp-data/*.json"\n');
  }

  /**
   * Shows troubleshooting information
   */
  showTroubleshooting() {
    console.log(chalk.yellow.bold('TROUBLESHOOTING:\n'));
    
    console.log(chalk.cyan('Installation Issues:'));
    console.log('  synthea-cli config validate       # Validate Synthea installation');
    console.log('  synthea-cli config show           # Show current configuration');
    console.log('  synthea-cli config set-path <dir> # Set custom Synthea path\n');
    
    console.log(chalk.cyan('Common Errors:'));
    console.log('  • "Synthea path not found"       → Run config set-path');
    console.log('  • "Permission denied"            → Check file permissions');
    console.log('  • "Out of memory"                → Reduce population size');
    console.log('  • "Module not found"             → Check available modules with info command\n');
    
    console.log(chalk.cyan('Debug Commands:'));
    console.log('  synthea-cli generate 1 --dry-run --verbose  # See exact command');
    console.log('  synthea-cli info                            # Show installation info');
    console.log('  synthea-cli generate 1 --verbose            # Full execution logging\n');
    
    console.log(chalk.cyan('Getting Help:'));
    console.log('  synthea-cli help --synthea        # Native Synthea options');
    console.log('  synthea-cli help --examples       # Usage examples');
    console.log('  synthea-cli help --mapping        # Parameter mapping guide\n');
  }

  /**
   * Fetches Synthea's native help output
   * @returns {Promise<string|null>} Help text or null if unavailable
   */
  async getSyntheaHelp() {
    try {
      const cmdInfo = this.config.getSyntheaCommand();
      
      // Try to get help using the run_synthea script with -h flag
      return new Promise((resolve, reject) => {
        const helpProcess = spawn('./run_synthea', ['-h'], {
          cwd: cmdInfo.cwd,
          stdio: ['ignore', 'pipe', 'pipe']
        });

        let stdout = '';
        let stderr = '';

        helpProcess.stdout?.on('data', (data) => {
          stdout += data.toString();
        });

        helpProcess.stderr?.on('data', (data) => {
          stderr += data.toString();
        });

        helpProcess.on('error', (error) => {
          // If run_synthea doesn't exist, try gradle directly
          this.tryGradleHelp().then(resolve).catch(() => resolve(null));
        });

        helpProcess.on('close', (code) => {
          if (code === 0 || stdout.trim()) {
            // Clean up the output - remove ANSI codes and format nicely
            const cleanOutput = this.cleanHelpOutput(stdout || stderr);
            resolve(cleanOutput);
          } else {
            // Fallback to gradle help
            this.tryGradleHelp().then(resolve).catch(() => resolve(null));
          }
        });

        // Timeout after 10 seconds
        setTimeout(() => {
          helpProcess.kill('SIGTERM');
          resolve(null);
        }, 10000);
      });
      
    } catch (error) {
      return null;
    }
  }

  /**
   * Tries to get help using gradle directly
   * @returns {Promise<string|null>}
   */
  async tryGradleHelp() {
    try {
      const cmdInfo = this.config.getSyntheaCommand();
      
      return new Promise((resolve, reject) => {
        // Try gradle run with help parameter
        const helpCommand = `${cmdInfo.command} ${cmdInfo.args.join(' ')} -Params="['-h']"`;
        
        const helpProcess = spawn(helpCommand, [], {
          cwd: cmdInfo.cwd,
          stdio: ['ignore', 'pipe', 'pipe'],
          shell: true
        });

        let stdout = '';
        let stderr = '';

        helpProcess.stdout?.on('data', (data) => {
          stdout += data.toString();
        });

        helpProcess.stderr?.on('data', (data) => {
          stderr += data.toString();
        });

        helpProcess.on('close', (code) => {
          const output = stdout || stderr;
          if (output.includes('usage:') || output.includes('Options:')) {
            resolve(this.cleanHelpOutput(output));
          } else {
            reject(new Error('No help output found'));
          }
        });

        // Timeout after 15 seconds
        setTimeout(() => {
          helpProcess.kill('SIGTERM');
          reject(new Error('Help command timed out'));
        }, 15000);
      });
      
    } catch (error) {
      return null;
    }
  }

  /**
   * Cleans and formats help output
   * @param {string} output - Raw help output
   * @returns {string} Cleaned and formatted output
   */
  cleanHelpOutput(output) {
    return output
      // Remove ANSI escape codes
      .replace(/\x1b\[[0-9;]*m/g, '')
      // Remove gradle-specific output
      .replace(/^.*?(?=usage:|Usage:|Options:)/is, '')
      // Clean up extra whitespace
      .replace(/\n\s*\n\s*\n/g, '\n\n')
      // Trim edges
      .trim();
  }

  /**
   * Shows help based on flags
   * @param {object} options - Help options
   */
  async showHelp(options = {}) {
    if (options.synthea) {
      await this.showSyntheaHelp();
    } else if (options.full) {
      await this.showFullHelp();
    } else if (options.examples) {
      this.showDetailedExamples();
    } else if (options.mapping) {
      this.showParameterMapping();
    } else {
      this.showBasicHelp();
    }
  }
}

module.exports = { HelpManager };