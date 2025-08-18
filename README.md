# Synthea CLI

A powerful Node.js CLI wrapper for the Synthea synthetic patient generator with advanced parameter management, presets, and rich help documentation.

[![npm version](https://badge.fury.io/js/synthea-cli.svg)](https://badge.fury.io/js/synthea-cli)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D14.0.0-brightgreen.svg)](https://nodejs.org/)

## Features

- **🎯 Advanced Parameter Management**: Rich parameter discovery, validation, and display
- **📋 Preset System**: Create, manage, and share parameter configurations
- **🎨 Rich Help Documentation**: Comprehensive help with examples and validation rules
- **🔧 Shell Completion**: Auto-completion for bash, zsh, and fish
- **📊 Parameter Tracking**: Track changed parameters and conflicts
- **⚡ Quick Commands**: Convenient shortcuts for common use cases
- **🔍 Parameter Discovery**: Search and explore all available Synthea parameters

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
- **Synthea**: Must be installed and accessible
  - Download from: https://synthetichealth.github.io/synthea/
  - Ensure Java 8+ is installed for Synthea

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

Synthea CLI automatically attempts to find Synthea installations in common locations:
- `./synthea/` (current directory)
- `../synthea/` (parent directory)
- `/usr/local/synthea/`
- System PATH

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

### Common Issues

1. **Synthea not found**
   ```bash
   synthea-cli config set-path /path/to/synthea
   synthea-cli config validate
   ```

2. **Java not available**
   - Ensure Java 8+ is installed and in PATH
   - Check: `java -version`

3. **Permission errors**
   ```bash
   sudo npm install -g synthea-cli
   # Or use npx for local execution
   ```

4. **Module not found errors**
   ```bash
   npm install
   # Or reinstall globally
   npm install -g synthea-cli
   ```

### Debug Mode

Enable verbose logging for troubleshooting:

```bash
synthea-cli generate 1 --verbose --dry-run
```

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