# Enhanced Synthea CLI Features

## 🎯 Overview

The Enhanced Synthea CLI introduces two major advanced features that transform how you interact with Synthea's 107+ parameters:

### ✨ Feature 1: Rich Parameter Display System
- **Comprehensive Visibility**: View ALL 107 Synthea parameters with their current states
- **Smart Indicators**: ✅ DEFAULT, 🔧 CHANGED, 📝 USER_INPUT status for every parameter
- **Gradle Command Preview**: See the exact `./gradlew run -Params=` command before execution
- **Category Organization**: Parameters grouped by logical categories (Demographics, Export, etc.)
- **Real-time Validation**: Instant feedback on parameter values and conflicts

### 🎯 Feature 2: Hash/Preset Command System
- **Named Configurations**: Save complex parameter sets as reusable presets
- **Intelligent Overrides**: Load presets and modify specific parameters
- **Preset Management**: Create, list, show, delete, export, and import presets
- **Version Control**: Track preset versions and changes over time
- **Share & Collaborate**: Export/import presets for team collaboration

## 🚀 Quick Start Examples

### Rich Parameter Display

```bash
# Show all parameters with current values
synthea-cli generate 1000 --show-params --dry-run

# Show only parameters you've changed from defaults
synthea-cli generate 1000 --gender F --age 25-65 --show-changed --dry-run

# Include all default parameters in display
synthea-cli generate 1000 --show-defaults --dry-run
```

### Preset Management

```bash
# Create a research dataset preset
synthea-cli preset create research-dataset \
  --description "1000 patients with full export" \
  --tags "research,complete"

# Use preset with specific overrides
synthea-cli generate --preset research-dataset --gender F --state California

# List all available presets
synthea-cli preset list

# Show detailed preset information
synthea-cli preset show research-dataset

# Export preset for sharing
synthea-cli preset export research-dataset ./my-research-preset.json

# Import preset from colleague
synthea-cli preset import ./shared-preset.json --name colleague-preset
```

## 📋 Rich Parameter Display Features

### Status Indicators

| Indicator | Meaning | Description |
|-----------|---------|-------------|
| ✅ DEFAULT | Using default value | Parameter uses Synthea's built-in default |
| 🔧 CHANGED | Modified from default | Parameter changed from its original default |
| 📝 USER_INPUT | Explicitly set by user | User provided this value via CLI or preset |

### Parameter Categories

The enhanced CLI organizes Synthea's 107+ parameters into logical categories:

- **📊 Core Simulation**: Population, seeds, dates, timesteps
- **👥 Demographics & Population**: Gender, age, overflow handling, death/alive filters
- **🌍 Geography & Location**: States, cities, demographics files, country codes
- **🏥 Modules & Medical Logic**: Disease modules, lookup tables, transition metrics
- **📸 Population Snapshots**: Snapshot loading and saving for continuity
- **🔍 Patient Filtering**: Fixed records, keep-patient modules, attempt limits
- **⚡ Performance & Threading**: Thread pools, logging detail levels
- **📤 Export Configuration**: Base directories, file naming, history retention
- **🔥 FHIR Export Options**: All FHIR variants, extensions, bulk data settings
- **📑 Export Formats**: CSV, JSON, text, clinical notes, C-CDA
- **🎯 Specialized Exports**: CPCDS, BFD, CDW for specific use cases
- **🏨 Provider & Hospital Exports**: Hospital and practitioner information
- **🩺 Symptoms Export**: Symptom tracking and export options
- **🔄 Flexporter & Advanced Mapping**: Custom transformations and implementation guides
- **🔄 Lifecycle & Behavior**: Smoking/alcohol cessation, adherence, death triggers
- **⚙️ Configuration & Files**: Config files, terminology services, birth weights
- **🧬 Physiology Simulation**: Advanced physiology generators and state execution
- **🔧 Advanced System Options**: Help and system-level configurations

### Gradle Command Preview

See exactly what command will be executed:

```bash
Working Directory: /path/to/synthea
Command: ./gradlew
Base Args: run
Synthea Args: -p 1000 -g F -a 25-65 --exporter.fhir.export=true
Full Command: ./gradlew run -Params="['-p','1000','-g','F','-a','25-65','--exporter.fhir.export=true']"
```

## 🎯 Preset Management System

### Creating Presets

Presets capture your complex configurations for reuse:

```bash
# Create from command parameters
synthea-cli preset create my-research-config \
  --description "Research configuration with 1000 patients" \
  --tags "research,1k-patients,multi-export"
```

### Using Presets with Overrides

The power of presets comes from selective overrides:

```bash
# Base preset: 1000 patients, Massachusetts, all exporters
# Override: Change to California females only
synthea-cli generate --preset research-dataset \
  --state California \
  --gender F
```

### Preset Metadata

Each preset includes rich metadata:

- **Name & Description**: Human-readable identification
- **Version**: Automatic versioning on updates
- **Author**: Creator identification
- **Tags**: Categorization and filtering
- **Timestamps**: Creation and modification times
- **Parameter Count**: Number of configured parameters
- **Checksum**: Integrity verification

### Sharing Presets

Export and import for collaboration:

```bash
# Export for sharing
synthea-cli preset export research-dataset ./presets/research.json

# Import on another machine
synthea-cli preset import ./presets/research.json

# Import with rename
synthea-cli preset import ./presets/research.json --name local-research

# Overwrite existing
synthea-cli preset import ./presets/research.json --overwrite
```

## 🔧 Advanced Usage Patterns

### Parameter Validation and Conflicts

The enhanced CLI provides real-time validation:

```bash
# This will show validation errors
synthea-cli generate -5 --gender X --age "invalid" --dry-run

# This will show parameter conflicts (if any)
synthea-cli generate 1000 --only-dead-patients true --only-alive-patients true --dry-run
```

### Complex Research Workflows

```bash
# 1. Create a base research preset
synthea-cli preset create base-research \
  --description "Base research configuration" \
  --tags "research,base"

# 2. Generate different cohorts using the same base
synthea-cli generate --preset base-research --gender M --state Texas
synthea-cli generate --preset base-research --gender F --state California
synthea-cli generate --preset base-research --age 65+ --state Florida

# 3. Create specialized presets
synthea-cli preset create elderly-cohort \
  --description "Elderly population research" \
  --tags "research,elderly"

# 4. Export for team collaboration
synthea-cli preset export base-research ./team-presets/base-research.json
synthea-cli preset export elderly-cohort ./team-presets/elderly-cohort.json
```

### Debugging and Development

```bash
# Show all parameters and their current state
synthea-cli generate 10 --show-params --show-defaults --dry-run

# Validate specific parameter combinations
synthea-cli generate 1000 \
  --exporter fhir,csv,text \
  --years-of-history 20 \
  --bulk-data true \
  --dry-run

# Test preset loading and override behavior
synthea-cli generate --preset my-preset \
  --population 50 \
  --show-changed \
  --dry-run
```

## 🎨 Display Formatting

### Rich Console Output

The enhanced CLI provides beautiful, informative output:

```
┌─────────────────────────────────────────────────────────────┐
│                    Synthea CLI Parameter Overview           │
└─────────────────────────────────────────────────────────────┘

⚙️ Execution Summary:
   📂 Total Parameters: 107
   ✅ Using Defaults: 104
   🔧 Modified: 2
   📝 User Input: 1

┌─ Core Simulation ──────────────────────────────────────────────┐
│ Status │ Parameter    │ Value │ Default │ Description           │
├────────┼──────────────┼───────┼─────────┼──────────────────────┤
│   📝   │ population   │ 1000  │    1    │ Number of patients    │
│   ✅   │ seed         │ random│ random  │ Random seed           │
└────────┴──────────────┴───────┴─────────┴──────────────────────┘

┌─ Gradle Command Preview ────────────────────────────────────────┐
│ Command: ./gradlew run -Params="['-p','1000']"                 │
│ Working Directory: /path/to/synthea                            │
└──────────────────────────────────────────────────────────────────┘
```

## 🛠️ Technical Implementation

### Gradle Integration

All functionality maintains perfect integration with Synthea's Gradle-based execution:

- **No JAR Direct Execution**: Uses only `./gradlew run` approach
- **Parameter Mapping**: Intelligent mapping between CLI flags and Gradle parameters
- **Command Building**: Proper `-Params="[...]"` command construction
- **Working Directory**: Correct Synthea installation path handling

### Default Parameter Discovery

The system discovers defaults from multiple sources:

1. **synthea.properties**: Loads all configuration defaults
2. **Gradle Help**: Extracts parameter information from `./gradlew run -h`
3. **Parameter Discovery**: Comprehensive mapping of all 107+ parameters
4. **Type Validation**: Intelligent type checking and coercion

### State Management

Advanced parameter state tracking:

- **Real-time Tracking**: Parameter changes tracked as they occur
- **Conflict Detection**: Automatic detection of mutually exclusive parameters
- **Validation Engine**: Comprehensive validation with helpful error messages
- **Change History**: Complete audit trail of parameter modifications

## 🔍 Troubleshooting

### Common Issues

**Q: Preset not found**
```bash
# List all available presets
synthea-cli preset list

# Check preset name spelling
synthea-cli preset show exact-preset-name
```

**Q: Parameter validation errors**
```bash
# Check parameter format and constraints
synthea-cli help --search population
synthea-cli help --validation
```

**Q: Gradle command issues**
```bash
# Verify Synthea installation
synthea-cli config validate

# Check Synthea path
synthea-cli config show
```

### Debug Mode

Enable verbose output for detailed information:

```bash
# Show detailed parameter processing
synthea-cli generate 10 --preset my-preset --verbose --dry-run

# Show full command construction
synthea-cli generate 10 --show-params --show-defaults --dry-run
```

## 📚 Additional Resources

- [Parameter Reference](./PARAMETER_REFERENCE.md) - Complete list of all 107+ parameters
- [Preset Examples](./PRESET_EXAMPLES.md) - Common preset configurations
- [Integration Guide](./INTEGRATION_GUIDE.md) - Using with existing workflows
- [API Documentation](./API_DOCUMENTATION.md) - Programmatic usage

## 🔄 Migration from Basic CLI

Existing commands continue to work unchanged:

```bash
# This still works exactly as before
synthea-cli generate 1000 Massachusetts Boston

# Enhanced with new features
synthea-cli generate 1000 Massachusetts Boston --show-params
```

The enhanced features are additive - all existing functionality is preserved while adding powerful new capabilities for parameter management and visualization.