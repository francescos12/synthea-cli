/**
 * Synthea CLI - Main module exports
 * 
 * This module provides a Node.js CLI wrapper for the Synthea synthetic patient
 * data generator with enhanced output directory management and user experience.
 */

const { SyntheaRunner } = require('./SyntheaRunner');
const { ConfigManager } = require('./ConfigManager');
const { PathResolver } = require('./PathResolver');
const { ParameterBuilder } = require('./ParameterBuilder');
const { RichHelpManager } = require('./RichHelpManager');
const { ParameterDiscovery } = require('./ParameterDiscovery');
const { AutoCompletionManager } = require('./AutoCompletionManager');
const { DefaultsManager } = require('./DefaultsManager');
const { RichDisplayEngine } = require('./RichDisplayEngine');
const { ParameterStateTracker } = require('./ParameterStateTracker');
const { PresetManager } = require('./PresetManager');
const { ParameterMerger } = require('./ParameterMerger');
const { SyntheaDetector } = require('./SyntheaDetector');
const { SyntheaInstaller } = require('./SyntheaInstaller');
const { SystemValidator } = require('./SystemValidator');
const { PlatformUtils } = require('./PlatformUtils');
const { ProgressReporter } = require('./ProgressReporter');

module.exports = {
  SyntheaRunner,
  ConfigManager,
  PathResolver,
  ParameterBuilder,
  RichHelpManager,
  ParameterDiscovery,
  AutoCompletionManager,
  DefaultsManager,
  RichDisplayEngine,
  ParameterStateTracker,
  PresetManager,
  ParameterMerger,
  SyntheaDetector,
  SyntheaInstaller,
  SystemValidator,
  PlatformUtils,
  ProgressReporter
};