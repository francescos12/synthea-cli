const fs = require('fs-extra');
const path = require('path');
const os = require('os');

/**
 * SyntheaDetector provides comprehensive detection capabilities for existing
 * Synthea installations across different platforms and installation patterns.
 */
class SyntheaDetector {
  constructor() {
    this.platform = process.platform;
    this.homeDir = os.homedir();
    
    // Define detection patterns for different installation types
    this.detectionPatterns = this.buildDetectionPatterns();
  }

  /**
   * Builds comprehensive detection patterns for different platforms and installation types
   */
  buildDetectionPatterns() {
    const patterns = {
      // Official synthea-cli managed installation
      managed: [
        path.join(this.homeDir, '.synthea-cli', 'synthea')
      ],
      
      // User project directories
      project: [
        path.resolve(process.cwd(), 'synthea'),
        path.resolve(process.cwd(), '../synthea'),
        path.resolve(process.cwd(), './synthea'),
        path.resolve(process.cwd(), 'libs', 'synthea'),
        path.resolve(process.cwd(), 'vendor', 'synthea'),
        path.resolve(process.cwd(), 'external', 'synthea')
      ],
      
      // Common development directories
      development: [
        path.join(this.homeDir, 'synthea'),
        path.join(this.homeDir, 'Documents', 'synthea'),
        path.join(this.homeDir, 'Desktop', 'synthea'),
        path.join(this.homeDir, 'Downloads', 'synthea'),
        path.join(this.homeDir, 'git', 'synthea'),
        path.join(this.homeDir, 'projects', 'synthea'),
        path.join(this.homeDir, 'code', 'synthea'),
        path.join(this.homeDir, 'workspace', 'synthea'),
        path.join(this.homeDir, 'src', 'synthea'),
        path.join(this.homeDir, 'dev', 'synthea'),
        path.join(this.homeDir, 'repos', 'synthea'),
        path.join(this.homeDir, 'github', 'synthea'),
        path.join(this.homeDir, 'github', 'synthetichealth', 'synthea')
      ],
      
      // System-wide installations
      system: [
        '/usr/local/synthea',
        '/usr/local/bin/synthea',
        '/usr/local/share/synthea',
        '/opt/synthea',
        '/opt/synthetichealth/synthea',
        '/usr/share/synthea'
      ],
      
      // Platform-specific paths
      platform: this.buildPlatformSpecificPaths()
    };

    return patterns;
  }

  /**
   * Builds platform-specific detection paths
   */
  buildPlatformSpecificPaths() {
    switch (this.platform) {
      case 'win32':
        return [
          'C:\\synthea',
          'C:\\Program Files\\synthea',
          'C:\\Program Files (x86)\\synthea',
          'C:\\ProgramData\\synthea',
          path.join(this.homeDir, 'AppData', 'Local', 'synthea'),
          path.join(this.homeDir, 'AppData', 'Roaming', 'synthea'),
          'D:\\synthea',
          'E:\\synthea'
        ];
      
      case 'darwin':
        return [
          '/Applications/synthea',
          '/usr/local/Cellar/synthea',
          path.join(this.homeDir, 'Applications', 'synthea'),
          path.join(this.homeDir, 'Library', 'Application Support', 'synthea'),
          '/Library/Application Support/synthea'
        ];
      
      default: // Linux and other Unix-like systems
        return [
          '/snap/synthea',
          path.join(this.homeDir, '.local', 'share', 'synthea'),
          path.join(this.homeDir, '.local', 'bin', 'synthea'),
          '/var/lib/synthea'
        ];
    }
  }

  /**
   * Detects all Synthea installations on the system
   * @returns {Promise<Array>} Array of detected installation objects
   */
  async detectAllInstallations() {
    const installations = [];
    const allPaths = this.getAllDetectionPaths();
    const validationPromises = allPaths.map(async (searchPath) => {
      try {
        const installation = await this.validateInstallation(searchPath);
        if (installation.isValid) {
          return {
            ...installation,
            path: searchPath,
            type: this.getInstallationType(searchPath),
            priority: this.getInstallationPriority(searchPath)
          };
        }
      } catch (error) {
        // Silently continue - path doesn't exist or is inaccessible
      }
      return null;
    });

    const results = await Promise.all(validationPromises);
    return results
      .filter(result => result !== null)
      .sort((a, b) => b.priority - a.priority); // Higher priority first
  }

  /**
   * Gets all detection paths from all categories
   */
  getAllDetectionPaths() {
    const allPaths = [];
    
    // Add paths from all categories
    Object.values(this.detectionPatterns).forEach(category => {
      if (Array.isArray(category)) {
        allPaths.push(...category);
      }
    });

    // Remove duplicates and normalize paths
    return [...new Set(allPaths.map(p => path.resolve(p)))];
  }

  /**
   * Finds the best Synthea installation based on priority and validity
   * @returns {Promise<Object|null>} Best installation or null if none found
   */
  async findBestInstallation() {
    const installations = await this.detectAllInstallations();
    
    if (installations.length === 0) {
      return null;
    }

    // Return the highest priority valid installation
    return installations[0];
  }

  /**
   * Validates a specific path as a Synthea installation
   * @param {string} syntheaPath - Path to validate
   * @returns {Promise<Object>} Validation result object
   */
  async validateInstallation(syntheaPath) {
    const result = {
      isValid: false,
      path: syntheaPath,
      version: null,
      buildStatus: 'unknown',
      lastModified: null,
      size: null,
      errors: []
    };

    try {
      // Check if path exists
      if (!await fs.pathExists(syntheaPath)) {
        result.errors.push('Path does not exist');
        return result;
      }

      // Get basic path information
      const stats = await fs.stat(syntheaPath);
      result.lastModified = stats.mtime;
      result.size = this.calculateDirectorySize(syntheaPath);

      // Check for essential Synthea files
      const validationChecks = await this.performValidationChecks(syntheaPath);
      result.errors = validationChecks.errors;
      result.isValid = validationChecks.isValid;
      result.buildStatus = validationChecks.buildStatus;

      // Try to extract version information
      if (result.isValid) {
        result.version = await this.extractVersion(syntheaPath);
      }

    } catch (error) {
      result.errors.push(`Validation error: ${error.message}`);
    }

    return result;
  }

  /**
   * Performs comprehensive validation checks on a Synthea installation
   * @param {string} syntheaPath - Path to validate
   * @returns {Promise<Object>} Validation results
   */
  async performValidationChecks(syntheaPath) {
    const checks = {
      isValid: false,
      errors: [],
      buildStatus: 'unknown'
    };

    // Essential files that must exist
    const requiredFiles = [
      'build.gradle',
      'gradlew',
      'src/main/java/App.java'
    ];

    // Essential directories that must exist
    const requiredDirectories = [
      'src/main/resources/modules',
      'src/main/resources',
      'src/main/java'
    ];

    // Check required files
    for (const file of requiredFiles) {
      const filePath = path.join(syntheaPath, file);
      if (!await fs.pathExists(filePath)) {
        checks.errors.push(`Missing required file: ${file}`);
      }
    }

    // Check required directories
    for (const dir of requiredDirectories) {
      const dirPath = path.join(syntheaPath, dir);
      if (!await fs.pathExists(dirPath)) {
        checks.errors.push(`Missing required directory: ${dir}`);
      }
    }

    // Check if it's been built (optional but informative)
    const buildDir = path.join(syntheaPath, 'build');
    const classesDir = path.join(buildDir, 'classes');
    
    if (await fs.pathExists(classesDir)) {
      checks.buildStatus = 'built';
    } else if (await fs.pathExists(buildDir)) {
      checks.buildStatus = 'partial';
    } else {
      checks.buildStatus = 'not_built';
    }

    // If no errors, it's valid
    checks.isValid = checks.errors.length === 0;

    return checks;
  }

  /**
   * Extracts version information from Synthea installation
   * @param {string} syntheaPath - Path to Synthea installation
   * @returns {Promise<string|null>} Version string or null
   */
  async extractVersion(syntheaPath) {
    try {
      // Try to read version from build.gradle
      const buildGradlePath = path.join(syntheaPath, 'build.gradle');
      if (await fs.pathExists(buildGradlePath)) {
        const buildGradleContent = await fs.readFile(buildGradlePath, 'utf8');
        
        // Look for version in build.gradle
        const versionMatch = buildGradleContent.match(/version\s*[=:]\s*['"]([^'"]+)['"]/);
        if (versionMatch) {
          return versionMatch[1];
        }
      }

      // Try to read from git if it's a git repository
      const gitDir = path.join(syntheaPath, '.git');
      if (await fs.pathExists(gitDir)) {
        return await this.getGitVersion(syntheaPath);
      }

      // Fallback: check README or other version files
      const versionFiles = ['README.md', 'VERSION', 'version.txt'];
      for (const versionFile of versionFiles) {
        const versionPath = path.join(syntheaPath, versionFile);
        if (await fs.pathExists(versionPath)) {
          const content = await fs.readFile(versionPath, 'utf8');
          const versionMatch = content.match(/v?(\d+\.\d+\.\d+)/);
          if (versionMatch) {
            return versionMatch[1];
          }
        }
      }

    } catch (error) {
      // Ignore version extraction errors
    }

    return null;
  }

  /**
   * Gets version information from git repository
   * @param {string} syntheaPath - Path to Synthea git repository
   * @returns {Promise<string|null>} Git version or null
   */
  async getGitVersion(syntheaPath) {
    try {
      const { spawn } = require('child_process');
      
      return new Promise((resolve) => {
        const git = spawn('git', ['describe', '--tags', '--abbrev=0'], {
          cwd: syntheaPath,
          stdio: ['ignore', 'pipe', 'ignore']
        });

        let output = '';
        git.stdout.on('data', (data) => {
          output += data.toString();
        });

        git.on('close', (code) => {
          if (code === 0 && output.trim()) {
            resolve(output.trim());
          } else {
            // Fallback to branch name or commit hash
            const gitBranch = spawn('git', ['rev-parse', '--short', 'HEAD'], {
              cwd: syntheaPath,
              stdio: ['ignore', 'pipe', 'ignore']
            });

            let branchOutput = '';
            gitBranch.stdout.on('data', (data) => {
              branchOutput += data.toString();
            });

            gitBranch.on('close', () => {
              resolve(branchOutput.trim() || null);
            });
          }
        });

        git.on('error', () => resolve(null));
      });
    } catch (error) {
      return null;
    }
  }

  /**
   * Determines the installation type based on path
   * @param {string} installPath - Installation path
   * @returns {string} Installation type
   */
  getInstallationType(installPath) {
    const normalizedPath = path.resolve(installPath);
    
    // Check if it's managed by synthea-cli
    if (normalizedPath.includes(path.join('.synthea-cli', 'synthea'))) {
      return 'managed';
    }
    
    // Check if it's in project directory
    if (normalizedPath.startsWith(process.cwd())) {
      return 'project';
    }
    
    // Check if it's in user home directory
    if (normalizedPath.startsWith(this.homeDir)) {
      return 'user';
    }
    
    // Check if it's a system installation
    if (normalizedPath.startsWith('/usr') || normalizedPath.startsWith('/opt') || 
        normalizedPath.startsWith('C:\\Program Files')) {
      return 'system';
    }
    
    return 'unknown';
  }

  /**
   * Gets installation priority (higher number = higher priority)
   * @param {string} installPath - Installation path
   * @returns {number} Priority score
   */
  getInstallationPriority(installPath) {
    const type = this.getInstallationType(installPath);
    
    // Priority order: managed > project > user > system > unknown
    const priorities = {
      managed: 100,  // Highest priority - managed by this tool
      project: 80,   // High priority - in current project
      user: 60,      // Medium priority - user installation
      system: 40,    // Lower priority - system-wide
      unknown: 20    // Lowest priority - unknown location
    };
    
    return priorities[type] || 0;
  }

  /**
   * Calculates directory size (simplified version)
   * @param {string} dirPath - Directory path
   * @returns {number} Size in bytes (estimated)
   */
  calculateDirectorySize(dirPath) {
    try {
      // This is a simplified calculation for performance
      // In a real implementation, you might want to walk the directory tree
      const stats = fs.statSync(dirPath);
      return stats.size || 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Checks if a path represents a managed installation
   * @param {string} installPath - Installation path to check
   * @returns {boolean} True if it's a managed installation
   */
  isManagedInstallation(installPath) {
    const managedPath = path.join(this.homeDir, '.synthea-cli', 'synthea');
    return path.resolve(installPath) === path.resolve(managedPath);
  }

  /**
   * Gets the expected managed installation path
   * @returns {string} Path where managed installation should be
   */
  getManagedInstallationPath() {
    return path.join(this.homeDir, '.synthea-cli', 'synthea');
  }

  /**
   * Checks if managed installation exists
   * @returns {Promise<boolean>} True if managed installation exists and is valid
   */
  async hasManagedInstallation() {
    const managedPath = this.getManagedInstallationPath();
    const validation = await this.validateInstallation(managedPath);
    return validation.isValid;
  }

  /**
   * Gets summary of all detected installations
   * @returns {Promise<Object>} Summary object with installation details
   */
  async getInstallationSummary() {
    const installations = await this.detectAllInstallations();
    const best = installations.length > 0 ? installations[0] : null;
    
    return {
      total: installations.length,
      best: best,
      byType: this.groupInstallationsByType(installations),
      managed: await this.hasManagedInstallation(),
      managedPath: this.getManagedInstallationPath()
    };
  }

  /**
   * Groups installations by type
   * @param {Array} installations - Array of installation objects
   * @returns {Object} Installations grouped by type
   */
  groupInstallationsByType(installations) {
    return installations.reduce((groups, installation) => {
      const type = installation.type;
      if (!groups[type]) {
        groups[type] = [];
      }
      groups[type].push(installation);
      return groups;
    }, {});
  }
}

module.exports = { SyntheaDetector };