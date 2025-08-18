# Synthea CLI - Usage Examples

This document demonstrates the various ways to use the Synthea CLI wrapper.

## Installation

The CLI is already set up and linked. You can run it from any directory using:

```bash
synthea-cli [command] [options]
```

## Basic Usage Examples

### 1. Generate patients to current directory
```bash
# From /home/user/project1/
synthea-cli generate 100
# → Output goes to /home/user/project1/
```

### 2. Generate patients to a subdirectory
```bash
# From /home/user/project2/  
synthea-cli generate 50 --output-dir data/patients
# → Output goes to /home/user/project2/data/patients/
```

### 3. Generate patients to absolute path
```bash
# From any directory
synthea-cli generate 200 --output-dir /absolute/path/to/output
# → Output goes to /absolute/path/to/output/
```

## Alternative Syntax Options

### Using explicit population flag
```bash
synthea-cli generate -p 100 --output-dir patients
synthea-cli generate --population 100 --output-dir patients
```

### Using positional argument (new feature)
```bash
synthea-cli generate 100 --output-dir patients
```

## Advanced Usage

### Multiple exporters
```bash
synthea-cli generate 10 --exporter fhir,csv,text --output-dir multi-format-data
```

### With seed for reproducible results
```bash
synthea-cli generate 25 --seed 12345 --output-dir reproducible-data
```

### Specific location and demographics
```bash
synthea-cli generate 15 \
  --state California \
  --city "Los Angeles" \
  --gender F \
  --age "25-65" \
  --output-dir ca-female-adults
```

### Custom modules
```bash
synthea-cli generate 5 \
  --modules "diabetes,heart_disease" \
  --output-dir disease-focused
```

## Configuration Commands

### Check current configuration
```bash
synthea-cli config show
```

### Set custom Synthea path
```bash
synthea-cli config set-path /path/to/synthea
```

### Validate installation
```bash
synthea-cli config validate
```

## Information Commands

### Show Synthea info and available modules
```bash
synthea-cli info
```

## Quick Commands

### Generate demo data (10 patients, all exporters)
```bash
synthea-cli quick demo --output-dir demo-data
```

### Generate single patient
```bash
synthea-cli quick single --output-dir single-patient
```

## Dry Run Mode

Test commands without executing:

```bash
synthea-cli generate 100 --output-dir test --dry-run
```

This shows exactly what command would be executed, including:
- Working directory for Synthea execution
- Complete Gradle command with parameters
- Resolved output paths

## Path Resolution Logic

The CLI intelligently handles path resolution:

1. **Current directory detection**: Uses `process.cwd()` to determine where you are
2. **Relative paths**: `--output-dir data/patients` resolves relative to current directory
3. **Absolute paths**: `--output-dir /tmp/output` uses the exact path provided
4. **Directory creation**: Automatically creates output directories if they don't exist
5. **Cross-platform**: Works on Linux, macOS, and Windows

## Error Handling

The CLI provides helpful error messages and suggestions:

- Configuration issues: Guides you to set Synthea path
- Permission problems: Suggests checking file permissions
- Invalid parameters: Shows valid options and formats
- Memory issues: Recommends reducing population size

## Integration with FHIRspeak

After generating data, you can process it with FHIRspeak tools:

```bash
# Generate FHIR data
synthea-cli generate 50 --output-dir ./patients

# Process with FHIRspeak
python processing/tools/flattenbundle.py --input "./patients/*.json" --output ./processed
```

## Tips

1. **Large populations**: For 1000+ patients, consider using `--verbose` to monitor progress
2. **Memory management**: Large populations may require increasing Java heap size
3. **Reproducibility**: Always use `--seed` for consistent test data
4. **Multiple formats**: Use `--exporter fhir,csv,text` for comprehensive output
5. **Module exploration**: Use `synthea-cli info` to discover available disease modules