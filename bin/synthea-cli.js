#!/usr/bin/env node

/**
 * Synthea CLI - Node.js wrapper for Synthea synthetic patient generator
 * 
 * This CLI tool provides a convenient interface to run Synthea with proper
 * output directory management and parameter handling.
 */

const { Command } = require('commander');
const chalk = require('chalk');
const path = require('path');
const os = require('os');
const { SyntheaRunner } = require('../src/SyntheaRunner');
const { ConfigManager } = require('../src/ConfigManager');
const { HelpManager } = require('../src/HelpManager');
const { RichHelpManager } = require('../src/RichHelpManager');
const { ParameterDiscovery } = require('../src/ParameterDiscovery');
const { AutoCompletionManager } = require('../src/AutoCompletionManager');
const { DefaultsManager } = require('../src/DefaultsManager');
const { RichDisplayEngine } = require('../src/RichDisplayEngine');
const { ParameterStateTracker } = require('../src/ParameterStateTracker');
const { PresetManager } = require('../src/PresetManager');
const { ParameterMerger } = require('../src/ParameterMerger');
const { SyntheaDetector } = require('../src/SyntheaDetector');
const { SyntheaInstaller } = require('../src/SyntheaInstaller');
const { SystemValidator } = require('../src/SystemValidator');
const { version } = require('../package.json');

const program = new Command();

// Global configuration
const config = new ConfigManager();
const helpManager = new HelpManager(config);
const richHelpManager = new RichHelpManager();
const parameterDiscovery = new ParameterDiscovery();
const completionManager = new AutoCompletionManager();

// Advanced parameter management
const defaultsManager = new DefaultsManager(config);
const displayEngine = new RichDisplayEngine();
const stateTracker = new ParameterStateTracker(defaultsManager);
const presetManager = new PresetManager(config, defaultsManager);
const parameterMerger = new ParameterMerger(defaultsManager);

program
  .name('synthea-cli')
  .description('Node.js CLI wrapper for Synthea synthetic patient generator')
  .version(version)
  .configureHelp({
    afterAll: (str) => {
      return str + '\n' + 
        chalk.blue('💡 Enhanced Help Options:\n') +
        chalk.gray('  synthea-cli help            # Basic CLI help\n') +
        chalk.gray('  synthea-cli help --synthea  # Include Synthea native options\n') +
        chalk.gray('  synthea-cli help --full     # Complete documentation\n') +
        chalk.gray('  synthea-cli help --examples # Detailed usage examples\n');
    }
  });

// Enhanced generate command with rich parameter display
program
  .command('generate [population]')
  .alias('gen')
  .description('Generate synthetic patient data using Synthea')
  .option('-p, --population <number>', 'Population size to generate (overrides positional argument)', null)
  .option('-s, --state <state>', 'State to simulate', 'Massachusetts')
  .option('-c, --city <city>', 'City to simulate')
  .option('-o, --output-dir <directory>', 'Output directory for generated files', process.cwd())
  .option('--seed <number>', 'Random seed for reproducible generation')
  .option('--gender <gender>', 'Generate patients of specific gender (M/F)')
  .option('--age <range>', 'Age range (e.g., "25-65")')
  .option('--modules <modules>', 'Comma-separated list of modules to enable')
  .option('--keep-patients <file>', 'File with patient IDs to keep')
  .option('--exporter <exporters>', 'Comma-separated list of exporters (fhir,csv,text)', 'fhir')
  .option('--preset <name>', 'Use named preset configuration')
  .option('--show-params', 'Show all parameters with current values')
  .option('--show-changed', 'Show only changed parameters')
  .option('--show-defaults', 'Include all default parameters in display')
  .option('--verbose', 'Enable verbose output')
  .option('--dry-run', 'Show command without executing')
  .allowUnknownOption(true)
  .action(async (populationArg, options, command) => {
    try {
      console.log(chalk.blue('🏥 Synthea CLI - Enhanced Parameter Management\n'));
      
      // Initialize advanced parameter management
      await defaultsManager.initialize();
      await stateTracker.initialize();
      await presetManager.initialize();
      
      // Handle population argument precedence: explicit flag overrides positional
      if (populationArg && !options.population) {
        options.population = populationArg;
      } else if (!options.population) {
        options.population = '1'; // Default if neither provided
      }
      
      // Parse any additional unknown options for pass-through
      const unknownArgs = command.parent.rawArgs.slice(3); // Skip 'node', 'script', 'generate'
      const additionalArgs = parseUnknownArgs(unknownArgs, command.options);
      
      // Process preset if specified
      let finalOptions = { ...options };
      if (options.preset) {
        displayEngine.displayProgress(`Loading preset: ${options.preset}`);
        const presetResult = await presetManager.applyPreset(options.preset, options);
        
        if (!presetResult.success) {
          displayEngine.displayError(presetResult.error);
          process.exit(1);
        }
        
        // Merge preset parameters with CLI options (CLI takes precedence)
        const mergeResult = parameterMerger.mergeParameters([
          {
            name: 'preset',
            parameters: presetResult.parameters,
            priority: 1,
            metadata: { source: 'preset', preset: options.preset }
          },
          {
            name: 'cli',
            parameters: options,
            priority: 2,
            metadata: { source: 'command_line' }
          }
        ], { strategy: 'priority_override' });
        
        finalOptions = mergeResult.parameters;
        
        if (mergeResult.conflicts.length > 0) {
          displayEngine.displayWarning(`Found ${mergeResult.conflicts.length} parameter conflicts, using CLI values`);
        }
        
        displayEngine.displaySuccess(`Applied preset '${options.preset}' with ${presetResult.overrides ? Object.keys(presetResult.overrides).length : 0} overrides`);
      }
      
      // Build Gradle command with rich parameter tracking
      const gradleCommand = defaultsManager.buildGradleCommand(finalOptions);
      
      // Update state tracker with current parameters
      for (const [paramKey, value] of Object.entries(finalOptions)) {
        if (value !== undefined && value !== null) {
          stateTracker.setParameter(paramKey, value, options.preset ? 'preset_with_overrides' : 'user');
        }
      }
      
      // Display parameter overview if requested
      if (options.showParams || options.showChanged || options.dryRun) {
        displayEngine.displayParameterOverview(gradleCommand, {
          showAllDefaults: options.showDefaults,
          showOnlyChanged: options.showChanged,
          groupByCategory: true,
          includeDescription: true
        });
      }
      
      // Check for validation errors
      const validationErrors = stateTracker.getValidationErrors();
      if (Object.keys(validationErrors).length > 0) {
        displayEngine.displayError('Parameter validation failed:');
        for (const [param, errors] of Object.entries(validationErrors)) {
          console.log(chalk.red(`  ${param}: ${errors.join(', ')}`));
        }
        process.exit(1);
      }
      
      // Check for conflicts
      const conflicts = stateTracker.getConflicts();
      if (Object.keys(conflicts).length > 0) {
        displayEngine.displayWarning('Parameter conflicts detected:');
        for (const [param, conflictList] of Object.entries(conflicts)) {
          console.log(chalk.yellow(`  ${param}: ${conflictList.join(', ')}`));
        }
      }
      
      // Show summary if not in quiet mode
      if (!options.quiet && !options.dryRun) {
        const changedParams = stateTracker.getChangedParameters();
        if (changedParams.length > 0) {
          console.log(chalk.cyan(`📝 Using ${changedParams.length} custom parameter(s)`));
        }
      }
      
      // Dry run mode - show command and exit
      if (options.dryRun) {
        displayEngine.displaySuccess('Dry run completed - no generation performed');
        return;
      }
      
      // Check for Synthea installation and offer auto-install if needed
      const detector = new SyntheaDetector();
      const installer = new SyntheaInstaller(config);
      const installStatus = await installer.checkInstallationStatus();
      
      if (installStatus.needsInstallation) {
        console.log(chalk.yellow('⚠️  Synthea installation not found.'));
        console.log(chalk.gray('Synthea is required to generate synthetic patient data.'));
        console.log(chalk.blue('\n🔧 Auto-Installation Available:'));
        console.log(chalk.gray(`Installation path: ${installStatus.managedPath}`));
        console.log(chalk.gray('This will automatically clone and build Synthea from GitHub.'));
        
        // For now, proceed with automatic installation
        // In a full implementation, you might want to add user prompting
        console.log(chalk.blue('\nProceeding with automatic installation...'));
        
        // Set up progress reporting
        installer.setProgressCallback((progress) => {
          if (options.verbose) {
            console.log(chalk.cyan(`[${progress.stage}] ${progress.message}`));
          } else {
            process.stdout.write(chalk.cyan('.'));
          }
        });
        
        console.log(chalk.blue('Installing Synthea...'));
        if (!options.verbose) {
          process.stdout.write(chalk.cyan('Progress: '));
        }
        
        const installResult = await installer.installSynthea({
          verbose: options.verbose
        });
        
        if (!options.verbose) {
          process.stdout.write('\n');
        }
        
        if (!installResult.success) {
          displayEngine.displayError(`Auto-installation failed: ${installResult.error}`);
          console.log(chalk.gray('You can try manual installation with: synthea-cli install'));
          process.exit(1);
        }
        
        console.log(chalk.green('✅ Synthea installed successfully!'));
        console.log(chalk.gray('Proceeding with patient generation...\n'));
      } else if (!installStatus.hasManagedInstallation && installStatus.hasOtherInstallations) {
        console.log(chalk.blue('📍 Using detected Synthea installation:'));
        console.log(chalk.gray(`Path: ${installStatus.bestInstallation.path}`));
        console.log(chalk.gray(`Type: ${installStatus.bestInstallation.type}`));
        console.log(chalk.gray(`Version: ${installStatus.bestInstallation.version || 'Unknown'}\n`));
      }
      
      // Initialize runner with configuration
      const runner = new SyntheaRunner(config);
      
      // Run Synthea with all options
      await runner.generate({
        ...finalOptions,
        additionalArgs
      });
      
      displayEngine.displaySuccess('Patient generation completed successfully!');
      
    } catch (error) {
      displayEngine.displayError(`Error generating patients: ${error.message}`);
      if (options.verbose) {
        console.error(chalk.gray(error.stack));
      }
      process.exit(1);
    }
  });

// Configuration commands
program
  .command('config')
  .description('Manage Synthea CLI configuration')
  .addCommand(
    new Command('show')
      .description('Show current configuration')
      .action(() => {
        const currentConfig = config.getConfig();
        console.log(chalk.blue('📋 Current Synthea CLI Configuration:\n'));
        console.log(chalk.yellow('Synthea Path:'), currentConfig.syntheaPath || chalk.red('Not found'));
        console.log(chalk.yellow('Default Output:'), currentConfig.defaultOutputDir);
        console.log(chalk.yellow('Java Path:'), currentConfig.javaPath || chalk.gray('auto-detect'));
        console.log(chalk.yellow('Default Exporters:'), currentConfig.defaultExporters.join(', '));
      })
  )
  .addCommand(
    new Command('set-path')
      .description('Set custom Synthea installation path')
      .argument('<path>', 'Path to Synthea installation directory')
      .action((syntheaPath) => {
        try {
          config.setSyntheaPath(syntheaPath);
          console.log(chalk.green('✅ Synthea path updated:'), syntheaPath);
        } catch (error) {
          console.error(chalk.red('❌ Error setting path:'), error.message);
          process.exit(1);
        }
      })
  )
  .addCommand(
    new Command('validate')
      .description('Validate Synthea installation')
      .action(async () => {
        try {
          const isValid = await config.validateSyntheaInstallation();
          if (isValid) {
            console.log(chalk.green('✅ Synthea installation is valid'));
          } else {
            console.log(chalk.red('❌ Synthea installation validation failed'));
            process.exit(1);
          }
        } catch (error) {
          console.error(chalk.red('❌ Validation error:'), error.message);
          process.exit(1);
        }
      })
  );

// Preset management commands
program
  .command('preset')
  .description('Manage parameter presets')
  .addCommand(
    new Command('create')
      .description('Create a new preset from current parameters')
      .argument('<name>', 'Preset name')
      .option('--description <desc>', 'Preset description')
      .option('--tags <tags>', 'Comma-separated tags')
      .option('--from-run', 'Create preset from last successful run')
      .action(async (name, options) => {
        try {
          await presetManager.initialize();
          
          // For this implementation, we'll create a simple research preset
          // In a full implementation, you'd capture parameters from state tracker
          const parameters = {
            population: '1000',
            state: 'Massachusetts',
            fhirExport: 'true',
            csvExport: 'true',
            yearsOfHistory: '10'
          };
          
          const result = await presetManager.createPreset(name, parameters, {
            description: options.description || `Preset: ${name}`,
            tags: options.tags ? options.tags.split(',') : []
          });
          
          if (result.success) {
            displayEngine.displaySuccess(`Created preset '${name}'`);
            console.log(chalk.gray(`Saved to: ${result.path}`));
          } else {
            displayEngine.displayError(result.error);
            process.exit(1);
          }
        } catch (error) {
          displayEngine.displayError(`Error creating preset: ${error.message}`);
          process.exit(1);
        }
      })
  )
  .addCommand(
    new Command('list')
      .description('List all available presets')
      .option('--tag <tag>', 'Filter by tag')
      .option('--author <author>', 'Filter by author')
      .option('--sort <field>', 'Sort by field (name, created, updated)', 'name')
      .action(async (options) => {
        try {
          await presetManager.initialize();
          
          const presets = presetManager.listPresets({
            tag: options.tag,
            author: options.author,
            sortBy: options.sort
          });
          
          if (presets.length === 0) {
            console.log(chalk.gray('No presets found.'));
            return;
          }
          
          console.log(chalk.blue(`\n🎯 Available Presets (${presets.length})\n`));
          
          for (const preset of presets) {
            console.log(chalk.yellow(`📦 ${preset.name}`) + chalk.gray(` (v${preset.version})`));
            console.log(chalk.gray(`   ${preset.description}`));
            console.log(chalk.gray(`   ${preset.parameterCount} parameters, created ${new Date(preset.created).toLocaleDateString()}`));
            if (preset.tags.length > 0) {
              console.log(chalk.gray(`   Tags: ${preset.tags.join(', ')}`));
            }
            console.log();
          }
        } catch (error) {
          displayEngine.displayError(`Error listing presets: ${error.message}`);
          process.exit(1);
        }
      })
  )
  .addCommand(
    new Command('show')
      .description('Show preset details')
      .argument('<name>', 'Preset name')
      .action(async (name) => {
        try {
          await presetManager.initialize();
          
          const preset = presetManager.getPreset(name);
          if (!preset) {
            displayEngine.displayError(`Preset '${name}' not found`);
            process.exit(1);
          }
          
          console.log(chalk.blue(`\n📦 Preset: ${preset.name}\n`));
          console.log(chalk.yellow('Description:'), preset.description);
          console.log(chalk.yellow('Version:'), preset.version);
          console.log(chalk.yellow('Author:'), preset.author);
          console.log(chalk.yellow('Created:'), new Date(preset.created).toLocaleString());
          console.log(chalk.yellow('Updated:'), new Date(preset.updated).toLocaleString());
          
          if (preset.tags.length > 0) {
            console.log(chalk.yellow('Tags:'), preset.tags.join(', '));
          }
          
          console.log(chalk.yellow('Parameters:'));
          for (const [key, value] of Object.entries(preset.parameters)) {
            console.log(chalk.gray(`  ${key}: ${value}`));
          }
        } catch (error) {
          displayEngine.displayError(`Error showing preset: ${error.message}`);
          process.exit(1);
        }
      })
  )
  .addCommand(
    new Command('delete')
      .description('Delete a preset')
      .argument('<name>', 'Preset name')
      .option('--force', 'Skip confirmation')
      .action(async (name, options) => {
        try {
          await presetManager.initialize();
          
          const preset = presetManager.getPreset(name);
          if (!preset) {
            displayEngine.displayError(`Preset '${name}' not found`);
            process.exit(1);
          }
          
          // In a full implementation, you'd add confirmation prompts here
          const result = await presetManager.deletePreset(name);
          
          if (result.success) {
            displayEngine.displaySuccess(`Deleted preset '${name}'`);
          } else {
            displayEngine.displayError(result.error);
            process.exit(1);
          }
        } catch (error) {
          displayEngine.displayError(`Error deleting preset: ${error.message}`);
          process.exit(1);
        }
      })
  )
  .addCommand(
    new Command('export')
      .description('Export preset to file')
      .argument('<name>', 'Preset name')
      .argument('<file>', 'Output file path')
      .action(async (name, file) => {
        try {
          await presetManager.initialize();
          
          const result = await presetManager.exportPreset(name, file);
          
          if (result.success) {
            displayEngine.displaySuccess(`Exported preset '${name}' to ${result.exportPath}`);
            console.log(chalk.gray(`File size: ${result.size} bytes`));
          } else {
            displayEngine.displayError(result.error);
            process.exit(1);
          }
        } catch (error) {
          displayEngine.displayError(`Error exporting preset: ${error.message}`);
          process.exit(1);
        }
      })
  )
  .addCommand(
    new Command('import')
      .description('Import preset from file')
      .argument('<file>', 'Preset file path')
      .option('--name <name>', 'Override preset name')
      .option('--overwrite', 'Overwrite existing preset')
      .action(async (file, options) => {
        try {
          await presetManager.initialize();
          
          const result = await presetManager.importPreset(file, {
            rename: options.name,
            overwrite: options.overwrite
          });
          
          if (result.success) {
            displayEngine.displaySuccess(`Imported preset '${result.preset}'`);
            if (result.renamed) {
              console.log(chalk.gray(`Renamed from '${result.originalName}' to '${result.preset}'`));
            }
          } else {
            displayEngine.displayError(result.error);
            process.exit(1);
          }
        } catch (error) {
          displayEngine.displayError(`Error importing preset: ${error.message}`);
          process.exit(1);
        }
      })
  );

// Info command
program
  .command('info')
  .description('Show information about Synthea installation and available modules')
  .action(async () => {
    try {
      const runner = new SyntheaRunner(config);
      const info = await runner.getInfo();
      
      console.log(chalk.blue('📊 Synthea Installation Information:\n'));
      console.log(chalk.yellow('Installation Path:'), info.syntheaPath);
      console.log(chalk.yellow('Version:'), info.version || chalk.gray('Unknown'));
      console.log(chalk.yellow('Available Modules:'), info.modules.length);
      
      if (info.modules.length > 0) {
        console.log(chalk.blue('\n📦 Available Modules:'));
        info.modules.slice(0, 10).forEach(module => {
          console.log(chalk.gray('  -'), module);
        });
        if (info.modules.length > 10) {
          console.log(chalk.gray(`  ... and ${info.modules.length - 10} more`));
        }
      }
      
    } catch (error) {
      console.error(chalk.red('❌ Error getting info:'), error.message);
      process.exit(1);
    }
  });

// Synthea installation management commands
program
  .command('install')
  .description('Install Synthea automatically from GitHub')
  .option('--path <path>', 'Custom installation path', path.join(os.homedir(), '.synthea-cli', 'synthea'))
  .option('--branch <branch>', 'Git branch to install', 'master')
  .option('--clean', 'Remove existing installation before installing')
  .option('--skip-build', 'Skip the build step (clone only)')
  .option('--verbose', 'Show detailed installation progress')
  .action(async (options) => {
    try {
      const installer = new SyntheaInstaller(config);
      const detector = new SyntheaDetector();
      
      console.log(chalk.blue('🔧 Synthea Installation Manager\n'));
      
      // Check current installation status
      const status = await installer.checkInstallationStatus();
      
      if (status.hasManagedInstallation && !options.clean) {
        console.log(chalk.yellow('⚠️  Managed Synthea installation already exists.'));
        console.log(chalk.gray(`Location: ${status.managedPath}`));
        console.log(chalk.gray('Use --clean flag to reinstall or "synthea-cli update" to update.'));
        return;
      }
      
      if (status.hasOtherInstallations && !options.clean) {
        console.log(chalk.blue('📍 Existing Synthea installations found:'));
        const installations = await detector.detectAllInstallations();
        installations.forEach(install => {
          console.log(chalk.gray(`  ${install.type}: ${install.path} (${install.version || 'unknown version'})`));
        });
        console.log(chalk.gray('\nProceeding with managed installation...'));
      }
      
      // Set up progress reporting
      installer.setProgressCallback((progress) => {
        if (options.verbose) {
          console.log(chalk.cyan(`[${progress.stage}] ${progress.message}`));
        } else {
          process.stdout.write(chalk.cyan('.'));
        }
      });
      
      console.log(chalk.blue('Installing Synthea...'));
      if (!options.verbose) {
        process.stdout.write(chalk.cyan('Progress: '));
      }
      
      const result = await installer.installSynthea(options);
      
      if (!options.verbose) {
        process.stdout.write('\n');
      }
      
      if (result.success) {
        console.log(chalk.green('✅ Installation completed successfully!'));
        console.log(chalk.yellow('Installation Path:'), result.installPath);
        console.log(chalk.yellow('Version:'), result.version || 'Unknown');
        console.log(chalk.yellow('Build Status:'), result.buildStatus);
        console.log(chalk.gray('\nYou can now use "synthea-cli generate" to create synthetic patient data.'));
      } else {
        console.error(chalk.red('❌ Installation failed:'), result.error);
        process.exit(1);
      }
      
    } catch (error) {
      console.error(chalk.red('❌ Installation error:'), error.message);
      process.exit(1);
    }
  });

// System requirements validation command
program
  .command('doctor')
  .description('Check system requirements and installation health')
  .option('--verbose', 'Show detailed system information')
  .option('--fix', 'Attempt to fix common issues automatically')
  .action(async (options) => {
    try {
      const validator = new SystemValidator();
      const detector = new SyntheaDetector();
      
      console.log(chalk.blue('🩺 Synthea CLI System Doctor\n'));
      
      // Run system validation
      console.log(chalk.cyan('Checking system requirements...'));
      const validation = await validator.validateSystem();
      
      // Check Synthea installations
      console.log(chalk.cyan('Scanning for Synthea installations...'));
      const installSummary = await detector.getInstallationSummary();
      
      // Display results
      console.log(chalk.blue('\n📋 System Validation Results:'));
      console.log(chalk.gray('=' .repeat(50)));
      
      // Overall status
      const statusIcon = validation.overall === 'valid' ? '✅' : 
                        validation.overall === 'warning' ? '⚠️' : '❌';
      console.log(chalk.yellow('Overall Status:'), `${statusIcon} ${validation.overall.toUpperCase()}`);
      
      // Platform info
      console.log(chalk.yellow('Platform:'), `${validation.platform.platform} (${validation.platform.arch})`);
      
      // Requirements details
      if (options.verbose) {
        console.log(chalk.blue('\n🔍 Detailed Requirements:'));
        Object.entries(validation.requirements).forEach(([name, req]) => {
          const icon = req.status === 'valid' ? '✅' : 
                      req.status === 'warning' ? '⚠️' : 
                      req.status === 'error' ? '❌' : 'ℹ️';
          console.log(`${icon} ${name.padEnd(12)}: ${req.message}`);
          if (req.version) {
            console.log(chalk.gray(`   Version: ${req.version}`));
          }
          if (req.path) {
            console.log(chalk.gray(`   Path: ${req.path}`));
          }
        });
      }
      
      // Synthea installations
      console.log(chalk.blue('\n📦 Synthea Installations:'));
      if (installSummary.total === 0) {
        console.log(chalk.gray('No Synthea installations found.'));
        console.log(chalk.gray('Run "synthea-cli install" to install Synthea automatically.'));
      } else {
        console.log(chalk.yellow('Total found:'), installSummary.total);
        console.log(chalk.yellow('Managed installation:'), installSummary.managed ? '✅ Yes' : '❌ No');
        
        if (installSummary.best) {
          console.log(chalk.yellow('Primary installation:'), installSummary.best.path);
          console.log(chalk.yellow('Type:'), installSummary.best.type);
          console.log(chalk.yellow('Version:'), installSummary.best.version || 'Unknown');
        }
        
        if (options.verbose && installSummary.total > 1) {
          console.log(chalk.blue('\n📍 All Installations:'));
          Object.entries(installSummary.byType).forEach(([type, installations]) => {
            console.log(chalk.yellow(`${type}:`));
            installations.forEach(install => {
              console.log(chalk.gray(`  ${install.path} (${install.version || 'unknown'})`));
            });
          });
        }
      }
      
      // Errors and warnings
      if (validation.errors.length > 0) {
        console.log(chalk.red('\n❌ Errors:'));
        validation.errors.forEach(error => console.log(chalk.red(`  • ${error}`)));
      }
      
      if (validation.warnings.length > 0) {
        console.log(chalk.yellow('\n⚠️  Warnings:'));
        validation.warnings.forEach(warning => console.log(chalk.yellow(`  • ${warning}`)));
      }
      
      // Recommendations
      if (validation.recommendations.length > 0) {
        console.log(chalk.blue('\n💡 Recommendations:'));
        validation.recommendations.forEach(rec => console.log(chalk.blue(`  • ${rec}`)));
      }
      
      // Exit with appropriate code
      if (validation.overall === 'error') {
        console.log(chalk.red('\n🚨 System is not ready for Synthea installation.'));
        process.exit(1);
      } else if (validation.overall === 'warning') {
        console.log(chalk.yellow('\n⚠️  System has some issues but can proceed with caution.'));
      } else {
        console.log(chalk.green('\n✅ System is ready for Synthea installation and operation.'));
      }
      
    } catch (error) {
      console.error(chalk.red('❌ Doctor check failed:'), error.message);
      process.exit(1);
    }
  });

// Synthea update command
program
  .command('update')
  .description('Update existing Synthea installation')
  .option('--path <path>', 'Path to Synthea installation to update')
  .option('--branch <branch>', 'Git branch to update to', 'master')
  .option('--skip-build', 'Skip the build step after update')
  .option('--verbose', 'Show detailed update progress')
  .action(async (options) => {
    try {
      const installer = new SyntheaInstaller(config);
      const detector = new SyntheaDetector();
      
      console.log(chalk.blue('🔄 Synthea Update Manager\n'));
      
      // Determine installation path
      let updatePath = options.path;
      if (!updatePath) {
        const status = await installer.checkInstallationStatus();
        if (status.hasManagedInstallation) {
          updatePath = status.managedPath;
        } else if (status.bestInstallation) {
          updatePath = status.bestInstallation.path;
          console.log(chalk.yellow('Using detected installation:'), updatePath);
        } else {
          console.error(chalk.red('❌ No Synthea installation found to update.'));
          console.log(chalk.gray('Run "synthea-cli install" to install Synthea first.'));
          process.exit(1);
        }
      }
      
      // Validate existing installation
      console.log(chalk.cyan('Validating existing installation...'));
      const validation = await detector.validateInstallation(updatePath);
      
      if (!validation.isValid) {
        console.error(chalk.red('❌ Invalid Synthea installation:'), validation.errors.join(', '));
        console.log(chalk.gray('Consider reinstalling with "synthea-cli install --clean".'));
        process.exit(1);
      }
      
      console.log(chalk.gray(`Current version: ${validation.version || 'Unknown'}`));
      
      // Set up progress reporting
      installer.setProgressCallback((progress) => {
        if (options.verbose) {
          console.log(chalk.cyan(`[${progress.stage}] ${progress.message}`));
        } else {
          process.stdout.write(chalk.cyan('.'));
        }
      });
      
      console.log(chalk.blue('Updating Synthea...'));
      if (!options.verbose) {
        process.stdout.write(chalk.cyan('Progress: '));
      }
      
      const result = await installer.updateSynthea({ 
        installPath: updatePath,
        ...options 
      });
      
      if (!options.verbose) {
        process.stdout.write('\n');
      }
      
      if (result.success) {
        console.log(chalk.green('✅ Update completed successfully!'));
        console.log(chalk.yellow('Installation Path:'), result.installPath);
        console.log(chalk.yellow('Previous Version:'), result.oldVersion || 'Unknown');
        console.log(chalk.yellow('Current Version:'), result.newVersion || 'Unknown');
      } else {
        console.error(chalk.red('❌ Update failed:'), result.error);
        process.exit(1);
      }
      
    } catch (error) {
      console.error(chalk.red('❌ Update error:'), error.message);
      process.exit(1);
    }
  });

// Quick commands for common use cases
program
  .command('quick')
  .description('Quick generation presets')
  .addCommand(
    new Command('demo')
      .description('Generate demo data (10 patients, all exporters)')
      .option('-o, --output-dir <directory>', 'Output directory', process.cwd())
      .action(async (options) => {
        const runner = new SyntheaRunner(config);
        await runner.generate({
          population: '10',
          state: 'Massachusetts',
          outputDir: options.outputDir,
          exporter: 'fhir,csv,text'
        });
      })
  )
  .addCommand(
    new Command('single')
      .description('Generate a single patient')
      .option('-o, --output-dir <directory>', 'Output directory', process.cwd())
      .action(async (options) => {
        const runner = new SyntheaRunner(config);
        await runner.generate({
          population: '1',
          state: 'Massachusetts',
          outputDir: options.outputDir
        });
      })
  );

// Enhanced help command with rich functionality
program
  .command('help')
  .description('Show comprehensive help documentation')
  .option('--synthea', 'Include Synthea native help documentation')
  .option('--full', 'Show complete integrated documentation')
  .option('--examples', 'Show detailed usage examples')
  .option('--mapping', 'Show parameter mapping between CLI and Synthea')
  .option('--category <category>', 'Show help for specific parameter category')
  .option('--search <keyword>', 'Search parameters by keyword')
  .option('--validation', 'Show parameter validation rules')
  .option('--config', 'Show all configuration file options')
  .option('--export', 'Show all export format options')
  .option('--advanced', 'Show advanced and hidden parameters')
  .action(async (options) => {
    try {
      // Use rich help manager for new options
      if (options.category || options.search || options.validation || options.config || options.export || options.advanced) {
        richHelpManager.displayHelp({
          category: options.category,
          search: options.search,
          validation: options.validation,
          detailed: options.advanced,
          examples: options.examples
        });
        
        if (options.config) {
          richHelpManager.displayConfigHelp();
        }
        
        if (options.export) {
          richHelpManager.displayExportHelp();
        }
        
        if (options.validation) {
          richHelpManager.displayValidationHelp();
        }
        
        if (options.examples && !options.category && !options.search) {
          richHelpManager.displayExamplesHelp();
        }
      } else {
        // Fall back to original help manager for legacy options
        await helpManager.showHelp(options);
      }
    } catch (error) {
      console.error(chalk.red('❌ Error displaying help:'), error.message);
      process.exit(1);
    }
  });

// Parameter discovery command
program
  .command('params')
  .description('Comprehensive parameter discovery and analysis')
  .option('--list', 'List all available parameters')
  .option('--category <category>', 'Show parameters for specific category')
  .option('--search <keyword>', 'Search parameters by keyword')
  .option('--validate <param=value>', 'Validate a specific parameter value')
  .option('--examples <param>', 'Show examples for specific parameter')
  .option('--export-config', 'Export complete configuration template')
  .action(async (options) => {
    try {
      if (options.list) {
        richHelpManager.displayHelp({ detailed: true });
      } else if (options.category) {
        richHelpManager.displayCategoryHelp(options.category, { detailed: true, examples: true, validation: true });
      } else if (options.search) {
        richHelpManager.displaySearchResults(options.search);
      } else if (options.validate) {
        const [param, value] = options.validate.split('=');
        const result = parameterDiscovery.validateParameter(param, value);
        if (result.valid) {
          console.log(chalk.green(`✅ Parameter ${param} = ${value} is valid`));
        } else {
          console.log(chalk.red(`❌ Parameter ${param} = ${value} is invalid:`));
          result.errors.forEach(error => console.log(chalk.red(`  - ${error}`)));
        }
      } else if (options.examples) {
        const examples = parameterDiscovery.getParameterExamples(options.examples);
        console.log(chalk.cyan.bold(`Examples for ${options.examples}:`));
        examples.forEach(example => console.log(chalk.white(`  ${example}`)));
      } else if (options.exportConfig) {
        const configKeys = parameterDiscovery.getAllConfigKeys();
        console.log(chalk.cyan.bold('# Complete Synthea Configuration Template'));
        console.log(chalk.gray('# All available configuration options with default values\n'));
        configKeys.forEach(key => {
          const defaultValue = parameterDiscovery.getParameterDefault(key) || 'value';
          console.log(`${key} = ${defaultValue}`);
        });
      } else {
        richHelpManager.displayHelp();
      }
    } catch (error) {
      console.error(chalk.red('❌ Error in parameter discovery:'), error.message);
      process.exit(1);
    }
  });

// Shell completion command
program
  .command('completion <shell>')
  .description('Generate shell completion scripts (bash, zsh, or fish)')
  .option('--install', 'Show installation instructions')
  .action(async (shell, options) => {
    try {
      if (options.install) {
        const instructions = completionManager.generateInstallationInstructions();
        console.log(chalk.cyan.bold(`Shell Completion Installation for ${shell.toUpperCase()}`));
        console.log(chalk.gray('─'.repeat(50)));
        console.log(chalk.white('Global Installation:'));
        console.log(chalk.green(instructions[shell.toLowerCase()].global));
        console.log();
        console.log(chalk.white('Local Installation:'));
        console.log(chalk.green(instructions[shell.toLowerCase()].local));
        console.log();
        console.log(chalk.gray('After installation, restart your shell or source your profile.'));
      } else {
        const script = completionManager.getCompletionScript(shell);
        console.log(script);
      }
    } catch (error) {
      console.error(chalk.red('❌ Error generating completion:'), error.message);
      process.exit(1);
    }
  });

// Helper function to parse unknown arguments for pass-through
function parseUnknownArgs(args, knownOptions) {
  const additional = [];
  
  // Build comprehensive list of known flags from Commander.js options
  const knownLongFlags = new Set();
  const knownShortFlags = new Set();
  
  knownOptions.forEach(opt => {
    if (opt.long) knownLongFlags.add(opt.long);
    if (opt.short) knownShortFlags.add(opt.short);
  });
  
  // All CLI-defined options that should NEVER be passed to Synthea
  const allKnownFlags = new Set([
    'population', 'p',           // Handled by -p
    'state', 's',               // Handled by positional arg + -s for other cases
    'city', 'c',                // Handled by positional arg
    'output-dir', 'o',          // CLI-only, handled via --exporter.baseDirectory
    'seed',                     // Handled by -s  
    'gender',                   // Handled by -g
    'age',                      // Handled by -a
    'modules',                  // Handled by --module
    'keep-patients',            // Handled by -k
    'exporter',                 // Handled by --exporter.TYPE.export
    'verbose',                  // CLI-only
    'dry-run',                  // CLI-only
    'help',                     // CLI-only
    'version'                   // CLI-only
  ]);
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    if (arg.startsWith('--')) {
      const flagName = arg.substring(2);
      if (!allKnownFlags.has(flagName)) {
        additional.push(arg);
        // If next arg doesn't start with -, it's likely a value for this flag
        if (i + 1 < args.length && !args[i + 1].startsWith('-')) {
          additional.push(args[++i]);
        }
      } else {
        // Skip known flag and its value if present
        if (i + 1 < args.length && !args[i + 1].startsWith('-')) {
          i++; // Skip the value
        }
      }
    } else if (arg.startsWith('-') && arg.length === 2) {
      const flagName = arg.substring(1);
      if (!allKnownFlags.has(flagName)) {
        additional.push(arg);
        // If next arg doesn't start with -, it's likely a value for this flag
        if (i + 1 < args.length && !args[i + 1].startsWith('-')) {
          additional.push(args[++i]);
        }
      } else {
        // Skip known flag and its value if present
        if (i + 1 < args.length && !args[i + 1].startsWith('-')) {
          i++; // Skip the value
        }
      }
    } else {
      // For non-flag arguments, only include genuine Synthea-specific options
      // that have the format of config overrides (contain =)
      if (arg.includes('=') && arg.startsWith('--')) {
        additional.push(arg);
      }
      // Note: We don't include positional arguments like state names here
      // as they're handled by ParameterBuilder
    }
  }
  
  return additional;
}

// Global error handling
process.on('uncaughtException', (error) => {
  console.error(chalk.red('💥 Uncaught Exception:'), error.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error(chalk.red('💥 Unhandled Rejection at:'), promise, chalk.red('reason:'), reason);
  process.exit(1);
});

// Parse and execute
program.parse(process.argv);

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
  console.log(chalk.blue('\n💡 Enhanced Help Options:'));
  console.log(chalk.gray('  synthea-cli help            # Basic CLI help'));
  console.log(chalk.gray('  synthea-cli help --synthea  # Include Synthea native options'));
  console.log(chalk.gray('  synthea-cli help --full     # Complete documentation'));
  console.log(chalk.gray('  synthea-cli help --examples # Detailed usage examples'));
}