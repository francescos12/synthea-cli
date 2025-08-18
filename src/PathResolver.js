const fs = require('fs-extra');
const path = require('path');

/**
 * PathResolver handles output directory resolution and management
 * for Synthea CLI, ensuring proper path handling across different platforms.
 */
class PathResolver {
  constructor() {
    this.userCwd = process.cwd();
  }

  /**
   * Resolves the output directory based on user input and current context
   * @param {string} outputDir - User-specified output directory or null for default
   * @returns {string} Resolved absolute output path
   */
  resolveOutputDirectory(outputDir = null) {
    let resolvedPath;
    
    if (outputDir) {
      // User specified a custom output directory
      resolvedPath = path.isAbsolute(outputDir) 
        ? outputDir 
        : path.resolve(this.userCwd, outputDir);
    } else {
      // Default to current working directory
      resolvedPath = this.userCwd;
    }
    
    return this.normalizeOutputPath(resolvedPath);
  }

  /**
   * Normalizes and validates the output path
   * @param {string} outputPath - Path to normalize
   * @returns {string} Normalized path
   */
  normalizeOutputPath(outputPath) {
    // Resolve any relative components and normalize
    const normalized = path.resolve(outputPath);
    
    // Ensure the path uses forward slashes for Synthea compatibility
    return this.toUnixPath(normalized);
  }

  /**
   * Converts Windows-style paths to Unix-style for cross-platform compatibility
   * @param {string} inputPath - Path to convert
   * @returns {string} Unix-style path
   */
  toUnixPath(inputPath) {
    return inputPath.replace(/\\/g, '/');
  }

  /**
   * Creates the output directory if it doesn't exist
   * @param {string} outputDir - Directory to create
   * @returns {Promise<boolean>} True if directory exists or was created successfully
   */
  async ensureOutputDirectory(outputDir) {
    try {
      const resolvedDir = this.resolveOutputDirectory(outputDir);
      await fs.ensureDir(resolvedDir);
      return true;
    } catch (error) {
      throw new Error(`Failed to create output directory: ${error.message}`);
    }
  }

  /**
   * Validates if the output directory is writable
   * @param {string} outputDir - Directory to validate
   * @returns {Promise<boolean>} True if directory is writable
   */
  async validateOutputDirectory(outputDir) {
    try {
      const resolvedDir = this.resolveOutputDirectory(outputDir);
      
      // Check if directory exists
      const exists = await fs.pathExists(resolvedDir);
      if (!exists) {
        // Try to create it
        await this.ensureOutputDirectory(outputDir);
      }
      
      // Test write permissions by creating a temporary file
      const testFile = path.join(resolvedDir, '.synthea-cli-test');
      await fs.writeFile(testFile, 'test');
      await fs.remove(testFile);
      
      return true;
    } catch (error) {
      throw new Error(`Output directory is not writable: ${error.message}`);
    }
  }

  /**
   * Gets the Synthea output subdirectory structure
   * @param {string} baseDir - Base output directory
   * @returns {object} Object with paths to different output formats
   */
  getSyntheaOutputPaths(baseDir) {
    const resolvedBase = this.resolveOutputDirectory(baseDir);
    
    return {
      base: resolvedBase,
      fhir: path.join(resolvedBase, 'fhir'),
      csv: path.join(resolvedBase, 'csv'),
      text: path.join(resolvedBase, 'text'),
      metadata: path.join(resolvedBase, 'metadata')
    };
  }

  /**
   * Builds the exporter.baseDirectory parameter for Synthea
   * @param {string} outputDir - User-specified output directory
   * @returns {string} Properly formatted path for Synthea's --exporter.baseDirectory
   */
  buildExporterBaseDirectory(outputDir = null) {
    const resolvedDir = this.resolveOutputDirectory(outputDir);
    
    // Synthea expects Unix-style paths even on Windows
    return this.toUnixPath(resolvedDir);
  }

  /**
   * Cleans up empty output directories
   * @param {string} outputDir - Directory to clean
   * @returns {Promise<void>}
   */
  async cleanupEmptyDirectories(outputDir) {
    try {
      const resolvedDir = this.resolveOutputDirectory(outputDir);
      const outputPaths = this.getSyntheaOutputPaths(resolvedDir);
      
      // Check each subdirectory and remove if empty
      for (const [type, dirPath] of Object.entries(outputPaths)) {
        if (type === 'base') continue;
        
        if (await fs.pathExists(dirPath)) {
          const files = await fs.readdir(dirPath);
          if (files.length === 0) {
            await fs.remove(dirPath);
          }
        }
      }
    } catch (error) {
      // Non-critical operation, just log warning
      console.warn(`Warning: Could not cleanup directories: ${error.message}`);
    }
  }

  /**
   * Gets relative path from current working directory for display purposes
   * @param {string} absolutePath - Absolute path to convert
   * @returns {string} Relative path or absolute if outside CWD
   */
  getDisplayPath(absolutePath) {
    try {
      const relativePath = path.relative(this.userCwd, absolutePath);
      
      // If the relative path goes up directories or is longer than absolute, use absolute
      if (relativePath.startsWith('..') || relativePath.length > absolutePath.length) {
        return absolutePath;
      }
      
      return relativePath || '.';
    } catch (error) {
      return absolutePath;
    }
  }

  /**
   * Checks if a path is within the current working directory
   * @param {string} targetPath - Path to check
   * @returns {boolean} True if path is within CWD
   */
  isWithinCwd(targetPath) {
    const resolvedTarget = path.resolve(targetPath);
    const relativePath = path.relative(this.userCwd, resolvedTarget);
    
    return !relativePath.startsWith('..') && !path.isAbsolute(relativePath);
  }

  /**
   * Creates a summary of output locations for user feedback
   * @param {string} outputDir - Base output directory
   * @param {string[]} exporters - List of enabled exporters
   * @returns {object} Summary object with paths and info
   */
  createOutputSummary(outputDir, exporters = ['fhir']) {
    const paths = this.getSyntheaOutputPaths(outputDir);
    const summary = {
      baseDirectory: this.getDisplayPath(paths.base),
      absolutePath: paths.base,
      outputs: {}
    };
    
    // Map exporters to their output directories
    exporters.forEach(exporter => {
      const exporterLower = exporter.toLowerCase();
      if (paths[exporterLower]) {
        summary.outputs[exporter] = {
          directory: this.getDisplayPath(paths[exporterLower]),
          absolutePath: paths[exporterLower]
        };
      }
    });
    
    return summary;
  }
}

module.exports = { PathResolver };