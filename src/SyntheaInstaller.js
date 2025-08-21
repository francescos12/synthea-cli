const { spawn } = require('child_process');
const fs = require('fs-extra');
const path = require('path');
const os = require('os');
const chalk = require('chalk');
const { SyntheaDetector } = require('./SyntheaDetector');

/**
 * SyntheaInstaller handles the automatic installation, update, and management
 * of Synthea installations from the official GitHub repository.
 */
class SyntheaInstaller {
  constructor(configManager) {
    this.config = configManager;
    this.detector = new SyntheaDetector();
    this.platform = process.platform;
    this.homeDir = os.homedir();
    
    // Installation configuration
    this.repoUrl = 'https://github.com/synthetichealth/synthea.git';
    this.defaultInstallPath = path.join(this.homeDir, '.synthea-cli', 'synthea');
    this.maxInstallTime = 10 * 60 * 1000; // 10 minutes timeout
    
    // Progress tracking
    this.currentOperation = null;
    this.progressCallback = null;
  }

  /**
   * Sets a progress callback for installation updates
   * @param {Function} callback - Progress callback function
   */
  setProgressCallback(callback) {
    this.progressCallback = callback;
  }

  /**
   * Reports progress to the callback if available
   * @param {string} stage - Current installation stage
   * @param {string} message - Progress message
   * @param {number} percentage - Progress percentage (0-100)
   */
  reportProgress(stage, message, percentage = null) {
    if (this.progressCallback) {
      this.progressCallback({
        stage,
        message,
        percentage,
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Installs Synthea to the managed location
   * @param {Object} options - Installation options
   * @returns {Promise<Object>} Installation result
   */
  async installSynthea(options = {}) {
    const installOptions = {
      installPath: options.installPath || this.defaultInstallPath,
      branch: options.branch || 'master',
      clean: options.clean || false,
      skipBuild: options.skipBuild || false,
      verbose: options.verbose || false,
      ...options
    };

    this.currentOperation = 'install';
    
    try {
      this.reportProgress('init', 'Initializing Synthea installation...');
      
      // Validate system requirements
      await this.validateSystemRequirements();
      
      // Check if installation already exists
      if (await fs.pathExists(installOptions.installPath)) {
        if (!installOptions.clean) {
          throw new Error(`Installation directory already exists: ${installOptions.installPath}. Use --clean to overwrite.`);
        }
        
        this.reportProgress('cleanup', 'Removing existing installation...');
        await fs.remove(installOptions.installPath);
      }

      // Ensure parent directory exists
      await fs.ensureDir(path.dirname(installOptions.installPath));

      // Clone repository
      await this.cloneRepository(installOptions);

      // Build Synthea
      if (!installOptions.skipBuild) {
        await this.buildSynthea(installOptions);
      }

      // Validate installation
      const validation = await this.detector.validateInstallation(installOptions.installPath);
      if (!validation.isValid) {
        throw new Error(`Installation validation failed: ${validation.errors.join(', ')}`);
      }

      // Update configuration
      this.config.config.syntheaPath = installOptions.installPath;
      this.config.saveConfig();

      this.reportProgress('complete', 'Synthea installation completed successfully!', 100);

      return {
        success: true,
        installPath: installOptions.installPath,
        version: validation.version,
        buildStatus: validation.buildStatus,
        message: 'Synthea installed successfully'
      };

    } catch (error) {
      this.reportProgress('error', `Installation failed: ${error.message}`, null);
      
      // Cleanup on failure
      if (await fs.pathExists(installOptions.installPath)) {
        try {
          await fs.remove(installOptions.installPath);
        } catch (cleanupError) {
          // Ignore cleanup errors
        }
      }

      return {
        success: false,
        error: error.message,
        installPath: installOptions.installPath
      };
    } finally {
      this.currentOperation = null;
    }
  }

  /**
   * Updates an existing Synthea installation
   * @param {Object} options - Update options
   * @returns {Promise<Object>} Update result
   */
  async updateSynthea(options = {}) {
    const installPath = options.installPath || this.defaultInstallPath;
    
    this.currentOperation = 'update';
    
    try {
      this.reportProgress('init', 'Checking existing installation...');
      
      // Validate existing installation
      const validation = await this.detector.validateInstallation(installPath);
      if (!validation.isValid) {
        throw new Error(`Invalid Synthea installation at: ${installPath}`);
      }

      // Check if it's a git repository
      const gitDir = path.join(installPath, '.git');
      if (!await fs.pathExists(gitDir)) {
        throw new Error('Installation is not a git repository. Cannot update automatically.');
      }

      // Pull latest changes
      await this.pullLatestChanges(installPath, options);

      // Rebuild if necessary
      if (!options.skipBuild) {
        await this.buildSynthea({ ...options, installPath });
      }

      // Validate updated installation
      const newValidation = await this.detector.validateInstallation(installPath);
      
      this.reportProgress('complete', 'Synthea update completed successfully!', 100);

      return {
        success: true,
        installPath: installPath,
        oldVersion: validation.version,
        newVersion: newValidation.version,
        message: 'Synthea updated successfully'
      };

    } catch (error) {
      this.reportProgress('error', `Update failed: ${error.message}`, null);
      
      return {
        success: false,
        error: error.message,
        installPath: installPath
      };
    } finally {
      this.currentOperation = null;
    }
  }

  /**
   * Validates system requirements for Synthea installation
   * @returns {Promise<void>} Throws if requirements not met
   */
  async validateSystemRequirements() {
    this.reportProgress('validation', 'Validating system requirements...');
    
    const requirements = [];

    // Check Git
    try {
      await this.executeCommand('git', ['--version'], { timeout: 5000 });
    } catch (error) {
      requirements.push('Git is required but not found in PATH');
    }

    // Check Java
    try {
      await this.executeCommand('java', ['-version'], { timeout: 5000 });
    } catch (error) {
      requirements.push('Java is required but not found in PATH');
    }

    // Check if we have write access to install directory
    const installDir = path.dirname(this.defaultInstallPath);
    try {
      await fs.ensureDir(installDir);
      await fs.access(installDir, fs.constants.W_OK);
    } catch (error) {
      requirements.push(`No write access to installation directory: ${installDir}`);
    }

    if (requirements.length > 0) {
      throw new Error(`System requirements not met:\n${requirements.join('\n')}`);
    }
  }

  /**
   * Clones the Synthea repository
   * @param {Object} options - Clone options
   * @returns {Promise<void>}
   */
  async cloneRepository(options) {
    this.reportProgress('clone', `Cloning Synthea repository from ${this.repoUrl}...`, 20);
    
    const cloneArgs = [
      'clone',
      '--depth', '1', // Shallow clone for faster download
      '--branch', options.branch,
      this.repoUrl,
      options.installPath
    ];

    if (options.verbose) {
      cloneArgs.push('--verbose');
    }

    try {
      await this.executeCommand('git', cloneArgs, {
        timeout: this.maxInstallTime,
        stdio: options.verbose ? 'inherit' : 'pipe'
      });
      
      this.reportProgress('clone', 'Repository cloned successfully', 40);
    } catch (error) {
      throw new Error(`Failed to clone repository: ${error.message}`);
    }
  }

  /**
   * Builds Synthea using Gradle
   * @param {Object} options - Build options
   * @returns {Promise<void>}
   */
  async buildSynthea(options) {
    this.reportProgress('build', 'Building Synthea with Gradle...', 60);
    
    const gradlewPath = path.join(options.installPath, this.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
    
    // Make gradlew executable on Unix systems
    if (this.platform !== 'win32') {
      try {
        await fs.chmod(gradlewPath, '755');
      } catch (error) {
        // Ignore chmod errors
      }
    }

    const buildArgs = ['build', '--no-daemon'];
    
    if (!options.verbose) {
      buildArgs.push('--quiet');
    }

    try {
      await this.executeCommand(gradlewPath, buildArgs, {
        cwd: options.installPath,
        timeout: this.maxInstallTime,
        stdio: options.verbose ? 'inherit' : 'pipe'
      });
      
      this.reportProgress('build', 'Synthea built successfully', 80);
    } catch (error) {
      throw new Error(`Failed to build Synthea: ${error.message}`);
    }
  }

  /**
   * Pulls latest changes from git repository
   * @param {string} installPath - Installation path
   * @param {Object} options - Pull options
   * @returns {Promise<void>}
   */
  async pullLatestChanges(installPath, options) {
    this.reportProgress('update', 'Pulling latest changes from repository...', 30);
    
    try {
      // Fetch latest changes
      await this.executeCommand('git', ['fetch', 'origin'], {
        cwd: installPath,
        timeout: 60000
      });

      // Reset to latest commit (hard reset to avoid merge conflicts)
      const branch = options.branch || 'master';
      await this.executeCommand('git', ['reset', '--hard', `origin/${branch}`], {
        cwd: installPath,
        timeout: 30000
      });

      this.reportProgress('update', 'Repository updated successfully', 50);
    } catch (error) {
      throw new Error(`Failed to update repository: ${error.message}`);
    }
  }

  /**
   * Executes a command with proper error handling and timeout
   * @param {string} command - Command to execute
   * @param {Array} args - Command arguments
   * @param {Object} options - Execution options
   * @returns {Promise<string>} Command output
   */
  async executeCommand(command, args = [], options = {}) {
    return new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        stdio: options.stdio || 'pipe',
        cwd: options.cwd || process.cwd(),
        shell: this.platform === 'win32',
        ...options
      });

      let stdout = '';
      let stderr = '';

      if (child.stdout) {
        child.stdout.on('data', (data) => {
          stdout += data.toString();
        });
      }

      if (child.stderr) {
        child.stderr.on('data', (data) => {
          stderr += data.toString();
        });
      }

      // Set timeout if specified
      let timeoutId;
      if (options.timeout) {
        timeoutId = setTimeout(() => {
          child.kill('SIGTERM');
          reject(new Error(`Command timed out after ${options.timeout}ms`));
        }, options.timeout);
      }

      child.on('close', (code) => {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }

        if (code === 0) {
          resolve(stdout);
        } else {
          reject(new Error(`Command failed with code ${code}: ${stderr || stdout}`));
        }
      });

      child.on('error', (error) => {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
        reject(error);
      });
    });
  }

  /**
   * Checks if Synthea installation is needed
   * @returns {Promise<Object>} Status object indicating if installation is needed
   */
  async checkInstallationStatus() {
    const summary = await this.detector.getInstallationSummary();
    
    return {
      needsInstallation: !summary.managed && summary.total === 0,
      hasManagedInstallation: summary.managed,
      hasOtherInstallations: summary.total > 0 && !summary.managed,
      bestInstallation: summary.best,
      totalInstallations: summary.total,
      managedPath: summary.managedPath
    };
  }

  /**
   * Prompts user for installation (for interactive use)
   * @param {Object} options - Prompt options
   * @returns {Promise<boolean>} True if user wants to install
   */
  async promptForInstallation(options = {}) {
    const { message = 'Synthea not found. Would you like to install it automatically?' } = options;
    
    // This is a simplified prompt - in a real CLI, you'd use a library like inquirer
    console.log(chalk.yellow(message));
    console.log(chalk.gray(`Installation path: ${this.defaultInstallPath}`));
    console.log(chalk.gray('This will clone and build Synthea from GitHub.'));
    
    // For now, return true for automatic installation
    // In a full implementation, you'd add proper prompting
    return true;
  }

  /**
   * Removes Synthea installation
   * @param {string} installPath - Path to remove
   * @returns {Promise<Object>} Removal result
   */
  async removeSynthea(installPath = null) {
    const targetPath = installPath || this.defaultInstallPath;
    
    try {
      this.reportProgress('remove', `Removing Synthea installation at ${targetPath}...`);
      
      if (await fs.pathExists(targetPath)) {
        await fs.remove(targetPath);
        
        // Update config if this was the configured path
        if (this.config.config.syntheaPath === targetPath) {
          this.config.config.syntheaPath = null;
          this.config.saveConfig();
        }
        
        this.reportProgress('complete', 'Synthea installation removed successfully', 100);
        
        return {
          success: true,
          message: 'Synthea installation removed successfully',
          removedPath: targetPath
        };
      } else {
        return {
          success: false,
          error: 'Installation not found',
          path: targetPath
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        path: targetPath
      };
    }
  }

  /**
   * Gets installation information and status
   * @returns {Promise<Object>} Installation information
   */
  async getInstallationInfo() {
    const status = await this.checkInstallationStatus();
    const detector = new SyntheaDetector();
    const summary = await detector.getInstallationSummary();

    return {
      ...status,
      defaultInstallPath: this.defaultInstallPath,
      repoUrl: this.repoUrl,
      platform: this.platform,
      installationSummary: summary,
      currentOperation: this.currentOperation
    };
  }

  /**
   * Repairs an existing installation
   * @param {string} installPath - Path to repair
   * @returns {Promise<Object>} Repair result
   */
  async repairInstallation(installPath = null) {
    const targetPath = installPath || this.defaultInstallPath;
    
    try {
      this.reportProgress('repair', 'Diagnosing installation issues...');
      
      const validation = await this.detector.validateInstallation(targetPath);
      
      if (validation.isValid) {
        return {
          success: true,
          message: 'Installation is already valid, no repair needed',
          path: targetPath
        };
      }

      // Attempt to rebuild if the source exists
      if (await fs.pathExists(path.join(targetPath, 'build.gradle'))) {
        this.reportProgress('repair', 'Rebuilding Synthea...');
        await this.buildSynthea({ installPath: targetPath, verbose: false });
        
        const newValidation = await this.detector.validateInstallation(targetPath);
        if (newValidation.isValid) {
          return {
            success: true,
            message: 'Installation repaired successfully',
            path: targetPath
          };
        }
      }

      // If repair fails, suggest reinstallation
      return {
        success: false,
        error: 'Cannot repair installation. Consider reinstalling.',
        path: targetPath,
        suggestion: 'reinstall'
      };

    } catch (error) {
      return {
        success: false,
        error: error.message,
        path: targetPath
      };
    }
  }
}

module.exports = { SyntheaInstaller };