const { spawn } = require('child_process');
const fs = require('fs-extra');
const path = require('path');
const os = require('os');

/**
 * PlatformUtils provides platform-specific utilities for installation,
 * system detection, and cross-platform compatibility.
 */
class PlatformUtils {
  constructor() {
    this.platform = process.platform;
    this.arch = process.arch;
    this.isWindows = this.platform === 'win32';
    this.isMac = this.platform === 'darwin';
    this.isLinux = this.platform === 'linux';
  }

  /**
   * Gets platform-specific installation recommendations
   * @returns {Object} Platform-specific installation info
   */
  getPlatformInfo() {
    const baseInfo = {
      platform: this.platform,
      arch: this.arch,
      homeDir: os.homedir(),
      tempDir: os.tmpdir(),
      pathSeparator: path.sep,
      isWindows: this.isWindows,
      isMac: this.isMac,
      isLinux: this.isLinux
    };

    switch (this.platform) {
      case 'win32':
        return {
          ...baseInfo,
          name: 'Windows',
          shell: 'cmd.exe',
          shellArgs: ['/c'],
          executableExtension: '.exe',
          scriptExtension: '.bat',
          pathVariable: 'PATH',
          homeVariable: 'USERPROFILE',
          packageManager: this.detectWindowsPackageManager(),
          javaInstallCommand: 'winget install Microsoft.OpenJDK.11',
          gitInstallCommand: 'winget install Git.Git',
          recommendations: {
            java: 'Install Java 11+ from Microsoft OpenJDK or Oracle',
            git: 'Install Git for Windows from git-scm.com',
            terminal: 'Use PowerShell or Command Prompt as Administrator for installation'
          }
        };

      case 'darwin':
        return {
          ...baseInfo,
          name: 'macOS',
          shell: '/bin/bash',
          shellArgs: ['-c'],
          executableExtension: '',
          scriptExtension: '.sh',
          pathVariable: 'PATH',
          homeVariable: 'HOME',
          packageManager: this.detectMacPackageManager(),
          javaInstallCommand: 'brew install openjdk@11',
          gitInstallCommand: 'brew install git',
          recommendations: {
            java: 'Install Java 11+ via Homebrew: brew install openjdk@11',
            git: 'Install Git via Homebrew: brew install git',
            terminal: 'Use Terminal.app or iTerm2 for installation'
          }
        };

      case 'linux':
        return {
          ...baseInfo,
          name: 'Linux',
          shell: '/bin/bash',
          shellArgs: ['-c'],
          executableExtension: '',
          scriptExtension: '.sh',
          pathVariable: 'PATH',
          homeVariable: 'HOME',
          packageManager: this.detectLinuxPackageManager(),
          javaInstallCommand: this.getLinuxJavaInstallCommand(),
          gitInstallCommand: this.getLinuxGitInstallCommand(),
          recommendations: {
            java: 'Install Java 11+ via your package manager',
            git: 'Install Git via your package manager',
            terminal: 'Use your default terminal for installation'
          }
        };

      default:
        return {
          ...baseInfo,
          name: 'Unknown',
          shell: '/bin/sh',
          shellArgs: ['-c'],
          executableExtension: '',
          scriptExtension: '.sh',
          pathVariable: 'PATH',
          homeVariable: 'HOME',
          packageManager: 'unknown',
          javaInstallCommand: 'Please install Java 11+ manually',
          gitInstallCommand: 'Please install Git manually',
          recommendations: {
            java: 'Install Java 11+ from your system package manager',
            git: 'Install Git from your system package manager',
            terminal: 'Use your system terminal for installation'
          }
        };
    }
  }

  /**
   * Detects available package manager on Windows
   * @returns {string} Package manager name
   */
  detectWindowsPackageManager() {
    // Check for winget (Windows 10 1709+)
    try {
      require('child_process').execSync('winget --version', { stdio: 'ignore' });
      return 'winget';
    } catch {
      // Check for chocolatey
      try {
        require('child_process').execSync('choco --version', { stdio: 'ignore' });
        return 'chocolatey';
      } catch {
        // Check for scoop
        try {
          require('child_process').execSync('scoop --version', { stdio: 'ignore' });
          return 'scoop';
        } catch {
          return 'manual';
        }
      }
    }
  }

  /**
   * Detects available package manager on macOS
   * @returns {string} Package manager name
   */
  detectMacPackageManager() {
    // Check for Homebrew
    try {
      require('child_process').execSync('brew --version', { stdio: 'ignore' });
      return 'homebrew';
    } catch {
      // Check for MacPorts
      try {
        require('child_process').execSync('port version', { stdio: 'ignore' });
        return 'macports';
      } catch {
        return 'manual';
      }
    }
  }

  /**
   * Detects available package manager on Linux
   * @returns {string} Package manager name
   */
  detectLinuxPackageManager() {
    const packageManagers = [
      { name: 'apt', command: 'apt --version' },
      { name: 'yum', command: 'yum --version' },
      { name: 'dnf', command: 'dnf --version' },
      { name: 'pacman', command: 'pacman --version' },
      { name: 'zypper', command: 'zypper --version' },
      { name: 'apk', command: 'apk --version' },
      { name: 'snap', command: 'snap --version' },
      { name: 'flatpak', command: 'flatpak --version' }
    ];

    for (const pm of packageManagers) {
      try {
        require('child_process').execSync(pm.command, { stdio: 'ignore' });
        return pm.name;
      } catch {
        continue;
      }
    }

    return 'manual';
  }

  /**
   * Gets Linux-specific Java installation command
   * @returns {string} Java install command
   */
  getLinuxJavaInstallCommand() {
    const packageManager = this.detectLinuxPackageManager();
    
    switch (packageManager) {
      case 'apt':
        return 'sudo apt update && sudo apt install openjdk-11-jdk';
      case 'yum':
        return 'sudo yum install java-11-openjdk-devel';
      case 'dnf':
        return 'sudo dnf install java-11-openjdk-devel';
      case 'pacman':
        return 'sudo pacman -S jdk11-openjdk';
      case 'zypper':
        return 'sudo zypper install java-11-openjdk-devel';
      case 'apk':
        return 'sudo apk add openjdk11-jdk';
      case 'snap':
        return 'sudo snap install openjdk';
      default:
        return 'Please install Java 11+ using your distribution\'s package manager';
    }
  }

  /**
   * Gets Linux-specific Git installation command
   * @returns {string} Git install command
   */
  getLinuxGitInstallCommand() {
    const packageManager = this.detectLinuxPackageManager();
    
    switch (packageManager) {
      case 'apt':
        return 'sudo apt update && sudo apt install git';
      case 'yum':
        return 'sudo yum install git';
      case 'dnf':
        return 'sudo dnf install git';
      case 'pacman':
        return 'sudo pacman -S git';
      case 'zypper':
        return 'sudo zypper install git';
      case 'apk':
        return 'sudo apk add git';
      case 'snap':
        return 'sudo snap install git';
      default:
        return 'Please install Git using your distribution\'s package manager';
    }
  }

  /**
   * Gets platform-specific command execution options
   * @returns {Object} Command execution options
   */
  getCommandOptions() {
    const platformInfo = this.getPlatformInfo();
    
    return {
      shell: platformInfo.shell,
      shellArgs: platformInfo.shellArgs,
      env: process.env,
      windowsHide: this.isWindows,
      stdio: 'pipe'
    };
  }

  /**
   * Normalizes a file path for the current platform
   * @param {string} filePath - Path to normalize
   * @returns {string} Normalized path
   */
  normalizePath(filePath) {
    return path.resolve(path.normalize(filePath));
  }

  /**
   * Gets platform-specific executable name
   * @param {string} baseName - Base executable name
   * @returns {string} Platform-specific executable name
   */
  getExecutableName(baseName) {
    return this.isWindows ? `${baseName}.exe` : baseName;
  }

  /**
   * Gets platform-specific script name
   * @param {string} baseName - Base script name
   * @returns {string} Platform-specific script name
   */
  getScriptName(baseName) {
    const platformInfo = this.getPlatformInfo();
    return `${baseName}${platformInfo.scriptExtension}`;
  }

  /**
   * Checks if a command is available in PATH
   * @param {string} command - Command to check
   * @returns {Promise<boolean>} True if command is available
   */
  async isCommandAvailable(command) {
    try {
      const which = require('which');
      await which(command);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Gets system memory information
   * @returns {Object} Memory information
   */
  getMemoryInfo() {
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();
    const usedMemory = totalMemory - freeMemory;

    return {
      total: totalMemory,
      free: freeMemory,
      used: usedMemory,
      totalGB: Math.round(totalMemory / (1024 ** 3) * 10) / 10,
      freeGB: Math.round(freeMemory / (1024 ** 3) * 10) / 10,
      usedGB: Math.round(usedMemory / (1024 ** 3) * 10) / 10,
      usagePercent: Math.round((usedMemory / totalMemory) * 100)
    };
  }

  /**
   * Gets CPU information
   * @returns {Object} CPU information
   */
  getCpuInfo() {
    const cpus = os.cpus();
    
    return {
      count: cpus.length,
      model: cpus[0]?.model || 'Unknown',
      speed: cpus[0]?.speed || 0,
      arch: this.arch,
      platform: this.platform
    };
  }

  /**
   * Creates platform-specific installation script
   * @param {Object} options - Installation options
   * @returns {string} Installation script content
   */
  createInstallationScript(options = {}) {
    const platformInfo = this.getPlatformInfo();
    const {
      installPath = path.join(os.homedir(), '.synthea-cli', 'synthea'),
      branch = 'master',
      repoUrl = 'https://github.com/synthetichealth/synthea.git'
    } = options;

    if (this.isWindows) {
      return this.createWindowsInstallScript(installPath, branch, repoUrl);
    } else {
      return this.createUnixInstallScript(installPath, branch, repoUrl);
    }
  }

  /**
   * Creates Windows installation script
   * @param {string} installPath - Installation path
   * @param {string} branch - Git branch
   * @param {string} repoUrl - Repository URL
   * @returns {string} Windows batch script
   */
  createWindowsInstallScript(installPath, branch, repoUrl) {
    return `@echo off
REM Synthea Installation Script for Windows
echo Installing Synthea to: ${installPath}

REM Create installation directory
if not exist "${path.dirname(installPath)}" mkdir "${path.dirname(installPath)}"

REM Clone repository
echo Cloning Synthea repository...
git clone --depth 1 --branch ${branch} ${repoUrl} "${installPath}"
if %ERRORLEVEL% neq 0 (
    echo Error: Failed to clone repository
    exit /b 1
)

REM Change to installation directory
cd /d "${installPath}"

REM Make gradlew executable (not needed on Windows)
REM Build Synthea
echo Building Synthea...
call gradlew.bat build --no-daemon --quiet
if %ERRORLEVEL% neq 0 (
    echo Error: Failed to build Synthea
    exit /b 1
)

echo Synthea installation completed successfully!
echo Installation path: ${installPath}
`;
  }

  /**
   * Creates Unix installation script
   * @param {string} installPath - Installation path
   * @param {string} branch - Git branch
   * @param {string} repoUrl - Repository URL
   * @returns {string} Unix shell script
   */
  createUnixInstallScript(installPath, branch, repoUrl) {
    return `#!/bin/bash
# Synthea Installation Script for Unix/Linux/macOS
set -e

echo "Installing Synthea to: ${installPath}"

# Create installation directory
mkdir -p "${path.dirname(installPath)}"

# Clone repository
echo "Cloning Synthea repository..."
git clone --depth 1 --branch ${branch} ${repoUrl} "${installPath}"

# Change to installation directory
cd "${installPath}"

# Make gradlew executable
chmod +x gradlew

# Build Synthea
echo "Building Synthea..."
./gradlew build --no-daemon --quiet

echo "Synthea installation completed successfully!"
echo "Installation path: ${installPath}"
`;
  }

  /**
   * Gets platform-specific environment setup instructions
   * @returns {Object} Environment setup instructions
   */
  getEnvironmentSetup() {
    const platformInfo = this.getPlatformInfo();

    return {
      platform: platformInfo.name,
      javaSetup: {
        command: platformInfo.javaInstallCommand,
        verification: 'java -version',
        notes: platformInfo.recommendations.java
      },
      gitSetup: {
        command: platformInfo.gitInstallCommand,
        verification: 'git --version',
        notes: platformInfo.recommendations.git
      },
      pathSetup: {
        variable: platformInfo.pathVariable,
        instructions: this.getPathSetupInstructions(),
        notes: 'Add installation directory to PATH for global access'
      },
      terminalNotes: platformInfo.recommendations.terminal
    };
  }

  /**
   * Gets platform-specific PATH setup instructions
   * @returns {Array} PATH setup instructions
   */
  getPathSetupInstructions() {
    if (this.isWindows) {
      return [
        'Open System Properties → Advanced → Environment Variables',
        'Edit the PATH variable for your user or system',
        'Add the Synthea installation directory',
        'Restart your terminal/command prompt'
      ];
    } else if (this.isMac) {
      return [
        'Open Terminal',
        'Edit ~/.zshrc (or ~/.bash_profile for older macOS)',
        'Add: export PATH="$PATH:/path/to/synthea"',
        'Run: source ~/.zshrc (or source ~/.bash_profile)',
        'Restart your terminal'
      ];
    } else {
      return [
        'Open Terminal',
        'Edit ~/.bashrc or ~/.profile',
        'Add: export PATH="$PATH:/path/to/synthea"',
        'Run: source ~/.bashrc',
        'Restart your terminal'
      ];
    }
  }

  /**
   * Validates platform compatibility
   * @returns {Object} Platform compatibility result
   */
  validatePlatformCompatibility() {
    const supported = ['win32', 'darwin', 'linux'];
    const isSupported = supported.includes(this.platform);

    return {
      isSupported,
      platform: this.platform,
      arch: this.arch,
      message: isSupported 
        ? `Platform ${this.platform} (${this.arch}) is supported`
        : `Platform ${this.platform} (${this.arch}) is not officially supported`,
      recommendations: isSupported 
        ? []
        : [
            'Manual installation may be required',
            'Check if Java and Git are available',
            'Use Unix-like commands if available'
          ]
    };
  }
}

module.exports = { PlatformUtils };