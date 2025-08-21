# Synthea CLI

A powerful Node.js CLI wrapper for the Synthea synthetic patient generator with advanced parameter management, presets, and rich help documentation.

[![npm version](https://badge.fury.io/js/synthea-cli.svg)](https://badge.fury.io/js/synthea-cli)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D14.0.0-brightgreen.svg)](https://nodejs.org/)

## Features

- **🚀 Automatic Synthea Installation**: One-command setup with auto-detection and installation
- **🩺 System Doctor**: Comprehensive system requirements validation and health checks
- **🎯 Advanced Parameter Management**: Rich parameter discovery, validation, and display
- **📋 Preset System**: Create, manage, and share parameter configurations
- **🎨 Rich Help Documentation**: Comprehensive help with examples and validation rules
- **🔧 Shell Completion**: Auto-completion for bash, zsh, and fish
- **📊 Parameter Tracking**: Track changed parameters and conflicts
- **⚡ Quick Commands**: Convenient shortcuts for common use cases
- **🔍 Parameter Discovery**: Search and explore all available Synthea parameters
- **🔄 Update Management**: Keep Synthea installations up-to-date with automatic updates
- **🌐 Cross-Platform**: Full support for Windows, macOS, and Linux

## Installation

### Global Installation (Recommended)

```bash
npm install -g synthea-cli
```

### Local Installation

```bash
npm install synthea-cli
npx synthea-cli --help
```

### From Source

```bash
git clone https://github.com/gyasis/synthea-cli.git
cd synthea-cli
npm install
npm link  # Makes synthea-cli available globally
```

## Prerequisites

- **Node.js**: Version 14.0.0 or higher
- **Java**: Version 8 or higher (required for Synthea)
- **Git**: Required for automatic Synthea installation

**Note**: Synthea installation is now **automatic**! The CLI will detect if Synthea is missing and offer to install it automatically. You no longer need to manually install Synthea.

## Quick Start

### Basic Usage

```bash
# Generate 10 patients in Massachusetts
synthea-cli generate 10 --state Massachusetts

# Generate a single patient with specific output directory
synthea-cli generate 1 --output-dir ./patients

# Generate demo data (10 patients, all exporters)
synthea-cli quick demo
```

### Parameter Management

```bash
# Show all parameters with current values
synthea-cli generate 5 --show-params

# Show only changed parameters
synthea-cli generate 5 --show-changed

# Dry run to see command without executing
synthea-cli generate 5 --dry-run
```

### Preset System

```bash
# Create a preset from current parameters
synthea-cli preset create research --description "Research configuration"

# List all available presets
synthea-cli preset list

# Use a preset
synthea-cli generate 100 --preset research

# Show preset details
synthea-cli preset show research
```

## Automatic Synthea Installation

### First-Time Setup

When you first run `synthea-cli generate`, the CLI will automatically detect if Synthea is installed:

```bash
# First-time generation - will automatically install Synthea if needed
synthea-cli generate 5

# Output example:
# ⚠️  Synthea installation not found.
# 🔧 Auto-Installation Available:
# Installation path: ~/.synthea-cli/synthea
# Proceeding with automatic installation...
# Progress: ....................
# ✅ Synthea installed successfully!
# Proceeding with patient generation...
```

### Manual Installation Commands

```bash
# Install Synthea manually
synthea-cli install

# Install to custom location
synthea-cli install --path /custom/path

# Install specific branch
synthea-cli install --branch development

# Clean install (remove existing first)
synthea-cli install --clean

# Verbose installation with detailed progress
synthea-cli install --verbose
```

### System Health Check

Use the `doctor` command to validate your system and check installation status:

```bash
# Check system requirements and installation status
synthea-cli doctor

# Detailed system information
synthea-cli doctor --verbose

# Output example:
# 🩺 Synthea CLI System Doctor
# 
# 📋 System Validation Results:
# Overall Status: ✅ VALID
# Platform: linux (x64)
# 
# 📦 Synthea Installations:
# Total found: 1
# Managed installation: ✅ Yes
# Primary installation: ~/.synthea-cli/synthea
# Type: managed
# Version: master
```

### Update Management

Keep your Synthea installation up-to-date:

```bash
# Update existing installation
synthea-cli update

# Update specific installation
synthea-cli update --path /custom/path

# Update to specific branch
synthea-cli update --branch latest

# Verbose update with progress details
synthea-cli update --verbose
```

### Installation Management

```bash
# Check installation status without installing
synthea-cli doctor

# Repair corrupted installation
synthea-cli install --clean

# Remove managed installation
rm -rf ~/.synthea-cli/synthea
```

## Configuration

### Set Synthea Path

```bash
# Set custom Synthea installation path
synthea-cli config set-path /path/to/synthea

# Validate Synthea installation
synthea-cli config validate

# Show current configuration
synthea-cli config show
```

### Auto-Discovery

Synthea CLI automatically detects existing installations in order of priority:

1. **Managed Installation**: `~/.synthea-cli/synthea/` (highest priority)
2. **Project Directory**: `./synthea/`, `../synthea/`
3. **User Directories**: `~/synthea/`, `~/Documents/synthea/`, `~/code/synthea/`
4. **System Installations**: `/usr/local/synthea/`, `/opt/synthea/`
5. **Platform-Specific Paths**: Windows Program Files, macOS Applications, etc.

The CLI will automatically use the highest priority valid installation found.

## Advanced Features

### Rich Help System

```bash
# Basic help
synthea-cli help

# Include Synthea native options
synthea-cli help --synthea

# Complete documentation
synthea-cli help --full

# Detailed usage examples
synthea-cli help --examples

# Search parameters by keyword
synthea-cli help --search population

# Show parameter validation rules
synthea-cli help --validation
```

### Parameter Discovery

```bash
# List all available parameters
synthea-cli params --list

# Search parameters by category
synthea-cli params --category export

# Search by keyword
synthea-cli params --search fhir

# Validate specific parameter
synthea-cli params --validate population=100

# Show examples for parameter
synthea-cli params --examples state
```

### Shell Completion

```bash
# Generate completion script for bash
synthea-cli completion bash > ~/.synthea-completion.bash
source ~/.synthea-completion.bash

# Show installation instructions
synthea-cli completion bash --install
```

## Command Reference

### Core Commands

| Command | Description |
|---------|-------------|
| `generate [population]` | Generate synthetic patient data |
| `install` | Install Synthea automatically from GitHub |
| `doctor` | Check system requirements and installation health |
| `update` | Update existing Synthea installation |
| `config` | Manage Synthea CLI configuration |
| `preset` | Manage parameter presets |
| `info` | Show Synthea installation information |
| `help` | Show comprehensive help documentation |
| `params` | Parameter discovery and analysis |
| `quick` | Quick generation presets |

### Generate Options

| Option | Description | Default |
|--------|-------------|---------|
| `-p, --population <number>` | Population size to generate | 1 |
| `-s, --state <state>` | State to simulate | Massachusetts |
| `-c, --city <city>` | City to simulate | - |
| `-o, --output-dir <directory>` | Output directory | Current directory |
| `--seed <number>` | Random seed for reproducible generation | - |
| `--gender <gender>` | Generate patients of specific gender (M/F) | - |
| `--age <range>` | Age range (e.g., "25-65") | - |
| `--modules <modules>` | Comma-separated list of modules | - |
| `--exporter <exporters>` | Comma-separated list of exporters | fhir |
| `--preset <name>` | Use named preset configuration | - |
| `--show-params` | Show all parameters with current values | - |
| `--show-changed` | Show only changed parameters | - |
| `--dry-run` | Show command without executing | - |
| `--verbose` | Enable verbose output | - |

## Examples

### Basic Generation

```bash
# Generate 50 patients in California
synthea-cli generate 50 --state California --city "Los Angeles"

# Generate patients with specific age range and gender
synthea-cli generate 25 --age "30-50" --gender F

# Generate with multiple exporters
synthea-cli generate 10 --exporter fhir,csv,text
```

### Advanced Usage

```bash
# Generate with custom seed for reproducibility
synthea-cli generate 100 --seed 12345 --state Texas

# Generate with specific modules enabled
synthea-cli generate 20 --modules "cardiovascular,diabetes"

# Generate with preset and overrides
synthea-cli generate --preset research --population 500 --state "New York"
```

### Development Workflow

```bash
# Create development preset
synthea-cli preset create dev \
  --description "Development testing configuration"

# Generate test data
synthea-cli generate --preset dev --dry-run

# Validate configuration
synthea-cli config validate

# Check parameter conflicts
synthea-cli generate --preset dev --show-changed
```

## Integration

### npm Scripts

Add to your `package.json`:

```json
{
  "scripts": {
    "generate-patients": "synthea-cli generate 10",
    "generate-demo": "synthea-cli quick demo --output-dir ./demo-data"
  }
}
```

### Programmatic Usage

```javascript
const { exec } = require('child_process');

// Generate patients programmatically
exec('synthea-cli generate 10 --state California', (error, stdout, stderr) => {
  if (error) {
    console.error(`Error: ${error}`);
    return;
  }
  console.log(`Output: ${stdout}`);
});
```

## Project Origins

This CLI tool was originally developed as part of the [FHIRspeak](https://github.com/gyasis/FHIRspeak) project, a healthcare data pipeline implementing knowledge graph construction and vector semantic search on FHIR patient documents. It has been extracted as a standalone tool due to its utility for the broader Synthea community.

## Troubleshooting

### Installation Issues

1. **System Requirements Not Met**
   ```bash
   # Check system compatibility and requirements
   synthea-cli doctor
   
   # View detailed system information
   synthea-cli doctor --verbose
   ```

2. **Java Not Available**
   ```bash
   # Check Java installation
   java -version
   
   # Install Java (platform-specific)
   # Ubuntu/Debian: sudo apt install openjdk-11-jdk
   # CentOS/RHEL: sudo yum install java-11-openjdk-devel
   # macOS: brew install openjdk@11
   # Windows: winget install Microsoft.OpenJDK.11
   ```

3. **Git Not Available**
   ```bash
   # Check Git installation
   git --version
   
   # Install Git (platform-specific)
   # Ubuntu/Debian: sudo apt install git
   # CentOS/RHEL: sudo yum install git
   # macOS: brew install git
   # Windows: winget install Git.Git
   ```

4. **Installation Fails**
   ```bash
   # Clean install
   synthea-cli install --clean --verbose
   
   # Manual installation to custom path
   synthea-cli install --path ~/my-synthea --verbose
   
   # Check for detailed error information
   synthea-cli doctor --verbose
   ```

5. **Permission Errors During Installation**
   ```bash
   # Ensure write access to installation directory
   ls -la ~/.synthea-cli/
   
   # If permission issues, fix directory permissions
   sudo chown -R $USER:$USER ~/.synthea-cli/
   ```

### Runtime Issues

1. **Synthea Not Found**
   ```bash
   # Check installation status
   synthea-cli doctor
   
   # Manually set Synthea path
   synthea-cli config set-path /path/to/synthea
   synthea-cli config validate
   
   # Or trigger auto-installation
   synthea-cli install
   ```

2. **Build Failures**
   ```bash
   # Rebuild Synthea
   synthea-cli install --clean
   
   # Update to latest version
   synthea-cli update --verbose
   ```

3. **Module Not Found Errors**
   ```bash
   npm install
   # Or reinstall globally
   npm install -g synthea-cli
   ```

### Debug Mode

Enable verbose logging and diagnostics:

```bash
# Generate with full debugging
synthea-cli generate 1 --verbose --dry-run

# System health check with details
synthea-cli doctor --verbose

# Installation with full progress details
synthea-cli install --verbose
```

### Getting Help

If you encounter issues not covered here:

1. **Check System Status**: Run `synthea-cli doctor --verbose`
2. **Check GitHub Issues**: [Report issues](https://github.com/gyasis/synthea-cli/issues)
3. **Provide Debug Info**: Include output from `synthea-cli doctor --verbose`

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Setup

```bash
git clone https://github.com/gyasis/synthea-cli.git
cd synthea-cli
npm install
npm link  # For global development access
```

### Running Tests

```bash
npm test
npm run lint
```

## License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.

## Related Projects

- **[Synthea](https://github.com/synthetichealth/synthea)**: The core synthetic patient generator
- **[FHIRspeak](https://github.com/gyasis/FHIRspeak)**: Healthcare data pipeline with FHIR processing and knowledge graphs

## Support

- **Issues**: [GitHub Issues](https://github.com/gyasis/synthea-cli/issues)
- **Documentation**: [Additional Examples](COMPREHENSIVE_USAGE_EXAMPLES.md)
- **Community**: Synthea community discussions

---

**Made with ❤️ for the healthcare data community**