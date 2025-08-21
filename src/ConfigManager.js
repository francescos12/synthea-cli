const fs = require('fs-extra');
const path = require('path');
const os = require('os');
const which = require('which');

/**
 * ConfigManager handles all configuration-related operations for Synthea CLI
 * including auto-detection of Synthea installation and path management.
 */
class ConfigManager {
  constructor() {
    this.configDir = path.join(os.homedir(), '.synthea-cli');
    this.configFile = path.join(this.configDir, 'config.json');
    this.defaultConfig = {
      syntheaPath: null,
      defaultOutputDir: process.cwd(),
      javaPath: null,
      defaultExporters: ['fhir'],
      maxMemory: '4g',
      autoDetect: true
    };
    
    this.ensureConfigDir();
    this.config = this.loadConfig();
  }

  /**
   * Ensures the configuration directory exists
   */
  ensureConfigDir() {
    if (!fs.existsSync(this.configDir)) {
      fs.mkdirSync(this.configDir, { recursive: true });
    }
  }

  /**
   * Loads configuration from file or creates default
   */
  loadConfig() {
    try {
      if (fs.existsSync(this.configFile)) {
        const config = fs.readJsonSync(this.configFile);
        return { ...this.defaultConfig, ...config };
      }
    } catch (error) {
      console.warn('Warning: Could not load config file, using defaults');
    }
    
    return { ...this.defaultConfig };
  }

  /**
   * Saves configuration to file
   */
  saveConfig() {
    try {
      fs.writeJsonSync(this.configFile, this.config, { spaces: 2 });
    } catch (error) {
      throw new Error(`Failed to save configuration: ${error.message}`);
    }
  }

  /**
   * Gets current configuration with auto-detection
   */
  getConfig() {
    if (this.config.autoDetect && !this.config.syntheaPath) {
      this.config.syntheaPath = this.autoDetectSyntheaPath();
    }
    
    if (!this.config.javaPath) {
      this.config.javaPath = this.autoDetectJavaPath();
    }
    
    return { ...this.config };
  }

  /**
   * Auto-detects Synthea installation path
   */
  autoDetectSyntheaPath() {
    const possiblePaths = [
      // HIGHEST PRIORITY: Check managed installation first
      path.join(os.homedir(), '.synthea-cli', 'synthea'),
      
      // Check current project
      path.resolve(process.cwd(), 'synthea'),
      path.resolve(process.cwd(), '../synthea'),
      
      // Check common installation locations
      '/usr/local/synthea',
      '/opt/synthea',
      path.join(os.homedir(), 'synthea'),
      path.join(os.homedir(), 'Documents', 'synthea'),
      path.join(os.homedir(), 'Desktop', 'synthea'),
      
      // Check for git clones in common locations
      path.join(os.homedir(), 'git', 'synthea'),
      path.join(os.homedir(), 'projects', 'synthea'),
      path.join(os.homedir(), 'code', 'synthea'),
      
      // Windows specific paths
      ...(process.platform === 'win32' ? [
        'C:\\synthea',
        'C:\\Program Files\\synthea',
        'C:\\Program Files (x86)\\synthea'
      ] : [])
    ];

    for (const syntheaPath of possiblePaths) {
      if (this.validateSyntheaPath(syntheaPath)) {
        console.log(`Auto-detected Synthea at: ${syntheaPath}`);
        return syntheaPath;
      }
    }

    return null;
  }

  /**
   * Auto-detects Java installation
   */
  autoDetectJavaPath() {
    try {
      return which.sync('java');
    } catch (error) {
      // Try common Java installation paths
      const javaPaths = [
        '/usr/bin/java',
        '/usr/local/bin/java',
        ...(process.platform === 'win32' ? [
          'C:\\Program Files\\Java\\jdk-11\\bin\\java.exe',
          'C:\\Program Files\\Java\\jdk-8\\bin\\java.exe',
          'C:\\Program Files (x86)\\Java\\jdk-11\\bin\\java.exe',
          'C:\\Program Files (x86)\\Java\\jdk-8\\bin\\java.exe'
        ] : [])
      ];

      for (const javaPath of javaPaths) {
        if (fs.existsSync(javaPath)) {
          return javaPath;
        }
      }
    }
    
    return 'java'; // Fallback to PATH lookup
  }

  /**
   * Validates if a path contains a valid Synthea installation
   */
  validateSyntheaPath(syntheaPath) {
    if (!syntheaPath || !fs.existsSync(syntheaPath)) {
      return false;
    }

    // Check for essential Synthea files
    const requiredFiles = [
      'build.gradle',
      'gradlew',
      'src/main/java/App.java'
    ];

    const requiredDirs = [
      'src/main/resources/modules',
      'src/main/resources'
    ];

    // Check required files
    for (const file of requiredFiles) {
      if (!fs.existsSync(path.join(syntheaPath, file))) {
        return false;
      }
    }

    // Check required directories
    for (const dir of requiredDirs) {
      if (!fs.existsSync(path.join(syntheaPath, dir))) {
        return false;
      }
    }

    return true;
  }

  /**
   * Sets a custom Synthea path
   */
  setSyntheaPath(syntheaPath) {
    const resolvedPath = path.resolve(syntheaPath);
    
    if (!this.validateSyntheaPath(resolvedPath)) {
      throw new Error(`Invalid Synthea installation at: ${resolvedPath}`);
    }
    
    this.config.syntheaPath = resolvedPath;
    this.saveConfig();
  }

  /**
   * Validates the current Synthea installation
   */
  async validateSyntheaInstallation() {
    const config = this.getConfig();
    
    if (!config.syntheaPath) {
      throw new Error('Synthea path not found. Use "synthea-cli config set-path <path>" to set it manually.');
    }
    
    if (!this.validateSyntheaPath(config.syntheaPath)) {
      throw new Error(`Invalid Synthea installation at: ${config.syntheaPath}`);
    }
    
    // Test Java installation
    try {
      const { spawn } = require('child_process');
      return new Promise((resolve, reject) => {
        const java = spawn(config.javaPath, ['-version'], { 
          stdio: ['ignore', 'pipe', 'pipe'] 
        });
        
        java.on('error', () => resolve(false));
        java.on('close', (code) => resolve(code === 0));
        
        setTimeout(() => {
          java.kill();
          resolve(false);
        }, 5000);
      });
    } catch (error) {
      return false;
    }
  }

  /**
   * Gets the Synthea executable command
   */
  getSyntheaCommand() {
    const config = this.getConfig();
    
    if (!config.syntheaPath) {
      throw new Error('Synthea path not configured');
    }
    
    const platform = process.platform;
    const isWindows = platform === 'win32';
    
    // Use gradlew wrapper if available, otherwise fall back to gradle
    const gradlewPath = path.join(config.syntheaPath, isWindows ? 'gradlew.bat' : 'gradlew');
    
    if (fs.existsSync(gradlewPath)) {
      return {
        command: gradlewPath,
        args: ['run'],
        cwd: config.syntheaPath
      };
    }
    
    // Fallback to system gradle
    try {
      const gradlePath = which.sync('gradle');
      return {
        command: gradlePath,
        args: ['run'],
        cwd: config.syntheaPath
      };
    } catch (error) {
      throw new Error('Neither gradlew nor gradle found. Please ensure Gradle is installed.');
    }
  }

  /**
   * Gets available Synthea modules
   */
  getAvailableModules() {
    const config = this.getConfig();
    
    if (!config.syntheaPath) {
      return [];
    }
    
    const modulesDir = path.join(config.syntheaPath, 'src', 'main', 'resources', 'modules');
    
    if (!fs.existsSync(modulesDir)) {
      return [];
    }
    
    try {
      const files = fs.readdirSync(modulesDir, { withFileTypes: true });
      const modules = [];
      
      files.forEach(file => {
        if (file.isFile() && file.name.endsWith('.json')) {
          modules.push(file.name.replace('.json', ''));
        } else if (file.isDirectory()) {
          // Handle nested module directories
          const subDir = path.join(modulesDir, file.name);
          const subFiles = fs.readdirSync(subDir);
          subFiles.forEach(subFile => {
            if (subFile.endsWith('.json')) {
              modules.push(`${file.name}/${subFile.replace('.json', '')}`);
            }
          });
        }
      });
      
      return modules.sort();
    } catch (error) {
      console.warn('Warning: Could not read modules directory:', error.message);
      return [];
    }
  }

  /**
   * Gets the managed installation path
   * @returns {string} Path to managed Synthea installation
   */
  getManagedInstallationPath() {
    return path.join(os.homedir(), '.synthea-cli', 'synthea');
  }

  /**
   * Checks if the current configured path is the managed installation
   * @returns {boolean} True if using managed installation
   */
  isUsingManagedInstallation() {
    const managedPath = this.getManagedInstallationPath();
    return this.config.syntheaPath === managedPath;
  }

  /**
   * Sets the configuration to use the managed installation
   */
  useManagedInstallation() {
    this.config.syntheaPath = this.getManagedInstallationPath();
    this.saveConfig();
  }

  /**
   * Resets configuration to defaults
   */
  resetConfig() {
    this.config = { ...this.defaultConfig };
    this.saveConfig();
  }
}

module.exports = { ConfigManager };