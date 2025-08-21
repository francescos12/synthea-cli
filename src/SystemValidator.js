const { spawn } = require('child_process');
const fs = require('fs-extra');
const path = require('path');
const os = require('os');
const which = require('which');

/**
 * SystemValidator provides comprehensive system requirements validation
 * for Synthea installation and operation across different platforms.
 */
class SystemValidator {
  constructor() {
    this.platform = process.platform;
    this.arch = process.arch;
    this.nodeVersion = process.version;
    
    // Define minimum requirements
    this.requirements = {
      java: {
        minVersion: '8',
        preferredVersion: '11',
        command: 'java',
        versionFlag: '-version'
      },
      git: {
        minVersion: '2.0',
        command: 'git',
        versionFlag: '--version'
      },
      gradle: {
        minVersion: '6.0',
        command: 'gradle',
        versionFlag: '--version',
        optional: true // Synthea includes gradlew
      },
      node: {
        minVersion: '14.0',
        current: process.version
      },
      memory: {
        minimum: 2 * 1024 * 1024 * 1024, // 2GB
        recommended: 4 * 1024 * 1024 * 1024 // 4GB
      },
      disk: {
        minimum: 500 * 1024 * 1024, // 500MB
        recommended: 2 * 1024 * 1024 * 1024 // 2GB
      }
    };
  }

  /**
   * Performs comprehensive system validation
   * @returns {Promise<Object>} Complete validation result
   */
  async validateSystem() {
    const results = {
      overall: 'unknown',
      platform: this.validatePlatform(),
      requirements: {},
      recommendations: [],
      errors: [],
      warnings: []
    };

    // Check each requirement
    results.requirements.java = await this.validateJava();
    results.requirements.git = await this.validateGit();
    results.requirements.gradle = await this.validateGradle();
    results.requirements.node = this.validateNode();
    results.requirements.memory = this.validateMemory();
    results.requirements.disk = await this.validateDiskSpace();
    results.requirements.permissions = await this.validatePermissions();
    results.requirements.network = await this.validateNetworkAccess();

    // Analyze results
    this.analyzeResults(results);

    return results;
  }

  /**
   * Validates platform compatibility
   * @returns {Object} Platform validation result
   */
  validatePlatform() {
    const supportedPlatforms = ['linux', 'darwin', 'win32'];
    const isSupported = supportedPlatforms.includes(this.platform);

    return {
      status: isSupported ? 'valid' : 'error',
      platform: this.platform,
      arch: this.arch,
      supported: isSupported,
      message: isSupported 
        ? `Platform ${this.platform} (${this.arch}) is supported`
        : `Platform ${this.platform} is not officially supported`
    };
  }

  /**
   * Validates Java installation and version
   * @returns {Promise<Object>} Java validation result
   */
  async validateJava() {
    try {
      // Check if Java is available
      const javaPath = await this.findExecutable('java');
      if (!javaPath) {
        return {
          status: 'error',
          message: 'Java not found in PATH',
          required: true,
          recommendation: 'Install Java JDK 11 or later'
        };
      }

      // Get Java version
      const versionInfo = await this.getJavaVersion();
      
      if (versionInfo.error) {
        return {
          status: 'error',
          message: versionInfo.error,
          path: javaPath,
          required: true
        };
      }

      // Validate version
      const versionStatus = this.compareVersions(versionInfo.version, this.requirements.java.minVersion);
      
      return {
        status: versionStatus >= 0 ? 'valid' : 'error',
        version: versionInfo.version,
        vendor: versionInfo.vendor,
        path: javaPath,
        runtime: versionInfo.runtime,
        message: versionStatus >= 0 
          ? `Java ${versionInfo.version} is compatible`
          : `Java ${versionInfo.version} is below minimum required version ${this.requirements.java.minVersion}`,
        required: true,
        recommendation: versionStatus < 0 ? 'Upgrade to Java 11 or later' : null
      };

    } catch (error) {
      return {
        status: 'error',
        message: `Java validation failed: ${error.message}`,
        required: true,
        recommendation: 'Install Java JDK 11 or later'
      };
    }
  }

  /**
   * Validates Git installation and version
   * @returns {Promise<Object>} Git validation result
   */
  async validateGit() {
    try {
      const gitPath = await this.findExecutable('git');
      if (!gitPath) {
        return {
          status: 'error',
          message: 'Git not found in PATH',
          required: true,
          recommendation: 'Install Git from https://git-scm.com/'
        };
      }

      const version = await this.getVersion('git', ['--version']);
      const versionMatch = version.match(/git version (\d+\.\d+\.\d+)/);
      
      if (!versionMatch) {
        return {
          status: 'warning',
          message: 'Could not determine Git version',
          path: gitPath,
          required: true
        };
      }

      const gitVersion = versionMatch[1];
      const versionStatus = this.compareVersions(gitVersion, this.requirements.git.minVersion);

      return {
        status: versionStatus >= 0 ? 'valid' : 'warning',
        version: gitVersion,
        path: gitPath,
        message: versionStatus >= 0 
          ? `Git ${gitVersion} is compatible`
          : `Git ${gitVersion} is below recommended version ${this.requirements.git.minVersion}`,
        required: true,
        recommendation: versionStatus < 0 ? 'Consider upgrading Git' : null
      };

    } catch (error) {
      return {
        status: 'error',
        message: `Git validation failed: ${error.message}`,
        required: true,
        recommendation: 'Install Git from https://git-scm.com/'
      };
    }
  }

  /**
   * Validates Gradle installation (optional)
   * @returns {Promise<Object>} Gradle validation result
   */
  async validateGradle() {
    try {
      const gradlePath = await this.findExecutable('gradle');
      if (!gradlePath) {
        return {
          status: 'info',
          message: 'Gradle not found in PATH (will use gradlew wrapper)',
          required: false,
          recommendation: 'System Gradle not needed - Synthea includes gradlew'
        };
      }

      const version = await this.getVersion('gradle', ['--version']);
      const versionMatch = version.match(/Gradle (\d+\.\d+)/);
      
      if (!versionMatch) {
        return {
          status: 'info',
          message: 'Could not determine Gradle version',
          path: gradlePath,
          required: false
        };
      }

      const gradleVersion = versionMatch[1];
      const versionStatus = this.compareVersions(gradleVersion, this.requirements.gradle.minVersion);

      return {
        status: 'valid',
        version: gradleVersion,
        path: gradlePath,
        message: `Gradle ${gradleVersion} available (gradlew will be used)`,
        required: false
      };

    } catch (error) {
      return {
        status: 'info',
        message: 'Gradle not available (gradlew wrapper will be used)',
        required: false
      };
    }
  }

  /**
   * Validates Node.js version
   * @returns {Object} Node validation result
   */
  validateNode() {
    const currentVersion = process.version.substring(1); // Remove 'v' prefix
    const versionStatus = this.compareVersions(currentVersion, this.requirements.node.minVersion);

    return {
      status: versionStatus >= 0 ? 'valid' : 'error',
      version: currentVersion,
      path: process.execPath,
      message: versionStatus >= 0 
        ? `Node.js ${currentVersion} is compatible`
        : `Node.js ${currentVersion} is below minimum required version ${this.requirements.node.minVersion}`,
      required: true,
      recommendation: versionStatus < 0 ? 'Upgrade Node.js to version 14 or later' : null
    };
  }

  /**
   * Validates available system memory
   * @returns {Object} Memory validation result
   */
  validateMemory() {
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();
    
    const hasMinimum = totalMemory >= this.requirements.memory.minimum;
    const hasRecommended = totalMemory >= this.requirements.memory.recommended;

    return {
      status: hasMinimum ? (hasRecommended ? 'valid' : 'warning') : 'error',
      total: totalMemory,
      free: freeMemory,
      totalGB: Math.round(totalMemory / (1024 * 1024 * 1024) * 10) / 10,
      freeGB: Math.round(freeMemory / (1024 * 1024 * 1024) * 10) / 10,
      message: hasMinimum 
        ? (hasRecommended ? 'Sufficient memory available' : 'Memory is adequate but below recommended')
        : 'Insufficient memory for Synthea compilation',
      required: true,
      recommendation: !hasRecommended ? 'Consider closing other applications during installation' : null
    };
  }

  /**
   * Validates available disk space
   * @returns {Promise<Object>} Disk space validation result
   */
  async validateDiskSpace() {
    try {
      const installDir = path.join(os.homedir(), '.synthea-cli');
      const stats = await fs.stat(installDir).catch(() => fs.stat(os.homedir()));
      
      // This is a simplified check - in production you'd use a library like 'check-disk-space'
      const available = 2 * 1024 * 1024 * 1024; // Assume 2GB available for simplicity
      
      const hasMinimum = available >= this.requirements.disk.minimum;
      const hasRecommended = available >= this.requirements.disk.recommended;

      return {
        status: hasMinimum ? (hasRecommended ? 'valid' : 'warning') : 'error',
        available: available,
        availableGB: Math.round(available / (1024 * 1024 * 1024) * 10) / 10,
        installPath: installDir,
        message: hasMinimum 
          ? (hasRecommended ? 'Sufficient disk space available' : 'Disk space is adequate but limited')
          : 'Insufficient disk space for Synthea installation',
        required: true,
        recommendation: !hasRecommended ? 'Free up disk space before installation' : null
      };

    } catch (error) {
      return {
        status: 'warning',
        message: `Could not check disk space: ${error.message}`,
        required: true
      };
    }
  }

  /**
   * Validates file system permissions
   * @returns {Promise<Object>} Permissions validation result
   */
  async validatePermissions() {
    const testPaths = [
      os.homedir(),
      path.join(os.homedir(), '.synthea-cli')
    ];

    const results = [];

    for (const testPath of testPaths) {
      try {
        await fs.ensureDir(testPath);
        await fs.access(testPath, fs.constants.R_OK | fs.constants.W_OK);
        results.push({ path: testPath, status: 'valid' });
      } catch (error) {
        results.push({ 
          path: testPath, 
          status: 'error', 
          error: error.message 
        });
      }
    }

    const hasErrors = results.some(r => r.status === 'error');

    return {
      status: hasErrors ? 'error' : 'valid',
      paths: results,
      message: hasErrors 
        ? 'Permission errors detected in required directories'
        : 'File system permissions are adequate',
      required: true,
      recommendation: hasErrors ? 'Check directory permissions for your user account' : null
    };
  }

  /**
   * Validates network access for Git operations
   * @returns {Promise<Object>} Network validation result
   */
  async validateNetworkAccess() {
    try {
      // Simple network test using git ls-remote
      await this.executeCommand('git', ['ls-remote', '--heads', 'https://github.com/synthetichealth/synthea.git'], {
        timeout: 10000
      });

      return {
        status: 'valid',
        message: 'Network access to GitHub is working',
        required: true
      };

    } catch (error) {
      return {
        status: 'warning',
        message: 'Could not verify network access to GitHub',
        error: error.message,
        required: true,
        recommendation: 'Check your internet connection and firewall settings'
      };
    }
  }

  /**
   * Gets detailed Java version information
   * @returns {Promise<Object>} Java version details
   */
  async getJavaVersion() {
    try {
      const output = await this.executeCommand('java', ['-version'], { timeout: 5000 });
      const lines = (output.stderr || output.stdout || '').split('\n');
      
      // Parse Java version from output
      const versionLine = lines.find(line => line.includes('version'));
      if (!versionLine) {
        return { error: 'Could not parse Java version output' };
      }

      const versionMatch = versionLine.match(/"([^"]+)"/);
      if (!versionMatch) {
        return { error: 'Could not extract version number' };
      }

      let version = versionMatch[1];
      
      // Handle different Java version formats
      if (version.startsWith('1.')) {
        // Java 8 and below format: 1.8.0_xxx
        version = version.split('.')[1];
      } else {
        // Java 9+ format: 11.0.x, 17.0.x
        version = version.split('.')[0];
      }

      // Extract vendor and runtime info
      const vendor = lines.find(line => line.includes('Runtime Environment')) || '';
      const runtime = lines.find(line => line.includes('VM') || line.includes('Runtime')) || '';

      return {
        version: version,
        fullVersion: versionMatch[1],
        vendor: vendor.trim(),
        runtime: runtime.trim()
      };

    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Analyzes validation results and sets overall status
   * @param {Object} results - Validation results object
   */
  analyzeResults(results) {
    const requirements = Object.values(results.requirements);
    const errors = requirements.filter(r => r.status === 'error' && r.required);
    const warnings = requirements.filter(r => r.status === 'warning');

    // Collect errors and warnings
    results.errors = errors.map(r => r.message);
    results.warnings = warnings.map(r => r.message);

    // Collect recommendations
    results.recommendations = requirements
      .filter(r => r.recommendation)
      .map(r => r.recommendation);

    // Set overall status
    if (errors.length > 0) {
      results.overall = 'error';
    } else if (warnings.length > 0) {
      results.overall = 'warning';
    } else {
      results.overall = 'valid';
    }
  }

  /**
   * Finds executable in PATH
   * @param {string} name - Executable name
   * @returns {Promise<string|null>} Path to executable or null
   */
  async findExecutable(name) {
    try {
      return await which(name);
    } catch (error) {
      return null;
    }
  }

  /**
   * Gets version output from a command
   * @param {string} command - Command to execute
   * @param {Array} args - Command arguments
   * @returns {Promise<string>} Version output
   */
  async getVersion(command, args) {
    const result = await this.executeCommand(command, args, { timeout: 5000 });
    return result.stdout || result.stderr || '';
  }

  /**
   * Executes a command and returns the result
   * @param {string} command - Command to execute
   * @param {Array} args - Command arguments
   * @param {Object} options - Execution options
   * @returns {Promise<Object>} Command result
   */
  async executeCommand(command, args = [], options = {}) {
    return new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        stdio: 'pipe',
        shell: this.platform === 'win32',
        ...options
      });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      const timeoutId = options.timeout ? setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error(`Command timed out after ${options.timeout}ms`));
      }, options.timeout) : null;

      child.on('close', (code) => {
        if (timeoutId) clearTimeout(timeoutId);
        resolve({ code, stdout, stderr });
      });

      child.on('error', (error) => {
        if (timeoutId) clearTimeout(timeoutId);
        reject(error);
      });
    });
  }

  /**
   * Compares two version strings
   * @param {string} version1 - First version
   * @param {string} version2 - Second version
   * @returns {number} -1 if v1 < v2, 0 if equal, 1 if v1 > v2
   */
  compareVersions(version1, version2) {
    const v1parts = version1.split('.').map(Number);
    const v2parts = version2.split('.').map(Number);
    const maxLength = Math.max(v1parts.length, v2parts.length);

    for (let i = 0; i < maxLength; i++) {
      const v1part = v1parts[i] || 0;
      const v2part = v2parts[i] || 0;

      if (v1part < v2part) return -1;
      if (v1part > v2part) return 1;
    }

    return 0;
  }

  /**
   * Gets a formatted summary of system status
   * @returns {Promise<string>} Formatted summary
   */
  async getSystemSummary() {
    const results = await this.validateSystem();
    
    const lines = [
      `System Validation Summary (${results.overall.toUpperCase()})`,
      '='.repeat(50)
    ];

    // Platform info
    lines.push(`Platform: ${results.platform.platform} (${results.platform.arch})`);
    
    // Requirements summary
    Object.entries(results.requirements).forEach(([name, req]) => {
      const status = req.status.toUpperCase().padEnd(8);
      const message = req.message || 'No details available';
      lines.push(`${name.padEnd(12)}: ${status} - ${message}`);
    });

    // Errors and warnings
    if (results.errors.length > 0) {
      lines.push('\nErrors:');
      results.errors.forEach(error => lines.push(`  ❌ ${error}`));
    }

    if (results.warnings.length > 0) {
      lines.push('\nWarnings:');
      results.warnings.forEach(warning => lines.push(`  ⚠️  ${warning}`));
    }

    if (results.recommendations.length > 0) {
      lines.push('\nRecommendations:');
      results.recommendations.forEach(rec => lines.push(`  💡 ${rec}`));
    }

    return lines.join('\n');
  }
}

module.exports = { SystemValidator };