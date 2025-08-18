# Advanced Usage Examples - Enhanced Synthea CLI

## 🎯 Complete Workflow Examples

This guide provides real-world examples of using the enhanced Synthea CLI features for research, development, and production workflows.

## 📋 Table of Contents

- [Research Dataset Generation](#research-dataset-generation)
- [Clinical Trial Simulation](#clinical-trial-simulation)
- [Development and Testing](#development-and-testing)
- [Multi-State Population Studies](#multi-state-population-studies)
- [Export Format Specialization](#export-format-specialization)
- [Parameter Optimization](#parameter-optimization)
- [Team Collaboration](#team-collaboration)
- [Production Workflows](#production-workflows)

## 🔬 Research Dataset Generation

### Large-Scale Research Dataset

Create a comprehensive research dataset with full export capabilities:

```bash
# Step 1: Create the research preset
synthea-cli preset create large-research \
  --description "Large-scale research dataset with comprehensive exports" \
  --tags "research,large-scale,comprehensive"

# Step 2: Generate 10,000 patients with full exports
synthea-cli generate 10000 \
  --preset large-research \
  --state Massachusetts \
  --exporter fhir,csv,text \
  --years-of-history 20 \
  --show-params

# Step 3: Generate specialized cohorts
# Elderly population
synthea-cli generate 5000 \
  --preset large-research \
  --age 65-90 \
  --state Florida \
  --output-dir ./elderly-cohort

# Pediatric population  
synthea-cli generate 3000 \
  --preset large-research \
  --age 0-18 \
  --state California \
  --output-dir ./pediatric-cohort

# Working-age adults
synthea-cli generate 7000 \
  --preset large-research \
  --age 25-65 \
  --state Texas \
  --output-dir ./working-age-cohort
```

### Longitudinal Study Dataset

Create datasets for longitudinal health studies:

```bash
# Create baseline population preset
synthea-cli preset create longitudinal-baseline \
  --description "Baseline population for longitudinal study" \
  --tags "longitudinal,baseline,research"

# Generate baseline population (2020)
synthea-cli generate 2000 \
  --preset longitudinal-baseline \
  --reference-date 20200101 \
  --end-date 20201231 \
  --output-dir ./longitudinal-2020

# Generate follow-up population (2024)
synthea-cli generate 2000 \
  --preset longitudinal-baseline \
  --reference-date 20240101 \
  --end-date 20241231 \
  --output-dir ./longitudinal-2024

# Verify parameter consistency
synthea-cli generate 2000 \
  --preset longitudinal-baseline \
  --show-params \
  --dry-run
```

## 🏥 Clinical Trial Simulation

### Phase II Trial Population

Create a population suitable for clinical trial simulation:

```bash
# Create clinical trial preset
synthea-cli preset create phase2-trial \
  --description "Phase II clinical trial population" \
  --tags "clinical-trial,phase2,controlled"

# Generate trial population with strict criteria
synthea-cli generate 500 \
  --preset phase2-trial \
  --age 18-75 \
  --only-alive-patients true \
  --state Massachusetts \
  --seed 12345 \
  --output-dir ./phase2-trial \
  --show-changed

# Generate control group with same parameters
synthea-cli generate 500 \
  --preset phase2-trial \
  --age 18-75 \
  --only-alive-patients true \
  --state Massachusetts \
  --seed 67890 \
  --output-dir ./phase2-control

# Verify populations are comparable
synthea-cli generate 500 \
  --preset phase2-trial \
  --show-params \
  --show-defaults \
  --dry-run
```

### Multi-Site Trial

Simulate a multi-site clinical trial:

```bash
# Create multi-site preset
synthea-cli preset create multi-site-trial \
  --description "Multi-site clinical trial configuration" \
  --tags "clinical-trial,multi-site,standardized"

# Site 1: East Coast
synthea-cli generate 200 \
  --preset multi-site-trial \
  --state Massachusetts \
  --clinician-seed 1001 \
  --output-dir ./trial-site-1

# Site 2: West Coast
synthea-cli generate 200 \
  --preset multi-site-trial \
  --state California \
  --clinician-seed 1002 \
  --output-dir ./trial-site-2

# Site 3: Central
synthea-cli generate 200 \
  --preset multi-site-trial \
  --state Texas \
  --clinician-seed 1003 \
  --output-dir ./trial-site-3

# Verify consistent parameters across sites
synthea-cli generate 200 \
  --preset multi-site-trial \
  --show-params \
  --dry-run
```

## 🧪 Development and Testing

### Quick Testing Dataset

Create small, fast datasets for development:

```bash
# Create development preset
synthea-cli preset create dev-testing \
  --description "Small dataset for development and testing" \
  --tags "development,testing,small"

# Quick 10-patient test
synthea-cli generate 10 \
  --preset dev-testing \
  --seed 12345 \
  --log-detail detailed \
  --output-dir ./dev-test \
  --show-params

# Specific condition testing
synthea-cli generate 5 \
  --preset dev-testing \
  --modules diabetes \
  --keep-patients ./test-patient-ids.txt \
  --show-changed \
  --dry-run

# Performance testing
synthea-cli generate 100 \
  --preset dev-testing \
  --thread-pool-size 4 \
  --timestep 86400000 \
  --output-dir ./performance-test
```

### Parameter Validation Testing

Test different parameter combinations:

```bash
# Test valid parameter ranges
synthea-cli generate 10 \
  --age 0-100 \
  --gender M \
  --years-of-history 50 \
  --show-params \
  --dry-run

# Test edge cases
synthea-cli generate 1 \
  --age 100 \
  --only-dead-patients true \
  --years-of-history 0 \
  --show-params \
  --dry-run

# Test export combinations
synthea-cli generate 5 \
  --exporter fhir,csv,text,ccda \
  --pretty-print true \
  --bulk-data false \
  --show-params \
  --dry-run
```

## 🌍 Multi-State Population Studies

### National Representative Sample

Create a representative sample across multiple states:

```bash
# Create national sample preset
synthea-cli preset create national-sample \
  --description "National representative sample" \
  --tags "national,representative,multi-state"

# Generate samples from different regions
# Northeast
synthea-cli generate 1000 \
  --preset national-sample \
  --state Massachusetts \
  --output-dir ./national-northeast

# Southeast  
synthea-cli generate 1000 \
  --preset national-sample \
  --state Florida \
  --output-dir ./national-southeast

# Midwest
synthea-cli generate 1000 \
  --preset national-sample \
  --state Illinois \
  --output-dir ./national-midwest

# West
synthea-cli generate 1000 \
  --preset national-sample \
  --state California \
  --output-dir ./national-west

# Southwest
synthea-cli generate 1000 \
  --preset national-sample \
  --state Texas \
  --output-dir ./national-southwest
```

### State-Specific Health Studies

Compare health outcomes across states:

```bash
# Create state comparison preset
synthea-cli preset create state-comparison \
  --description "State health outcome comparison study" \
  --tags "state-comparison,health-outcomes"

# High-income state
synthea-cli generate 2000 \
  --preset state-comparison \
  --state Connecticut \
  --demographics-file geography/high-income-demographics.csv \
  --output-dir ./state-high-income

# Mixed-income state
synthea-cli generate 2000 \
  --preset state-comparison \
  --state Ohio \
  --demographics-file geography/mixed-demographics.csv \
  --output-dir ./state-mixed-income

# Lower-income state
synthea-cli generate 2000 \
  --preset state-comparison \
  --state Mississippi \
  --demographics-file geography/lower-income-demographics.csv \
  --output-dir ./state-lower-income
```

## 📊 Export Format Specialization

### FHIR-Only Research Export

Generate data specifically for FHIR analysis:

```bash
# Create FHIR research preset
synthea-cli preset create fhir-research \
  --description "FHIR-focused research export" \
  --tags "fhir,research,r4"

# Generate with comprehensive FHIR settings
synthea-cli generate 1000 \
  --preset fhir-research \
  --fhir-export true \
  --fhir-stu3-export false \
  --use-us-core-ig true \
  --us-core-version 5.0.1 \
  --transaction-bundle true \
  --bulk-data false \
  --pretty-print true \
  --show-params
```

### CSV Analytics Export

Generate data optimized for statistical analysis:

```bash
# Create CSV analytics preset
synthea-cli preset create csv-analytics \
  --description "CSV export optimized for analytics" \
  --tags "csv,analytics,statistics"

# Generate with comprehensive CSV export
synthea-cli generate 5000 \
  --preset csv-analytics \
  --csv-export true \
  --csv-append-mode false \
  --csv-folder-per-run true \
  --csv-excluded-files patient_expenses.csv \
  --metadata-export true \
  --show-params
```

### Multi-Format Research Export

Generate all formats for comprehensive analysis:

```bash
# Create comprehensive export preset
synthea-cli preset create comprehensive-export \
  --description "All export formats for comprehensive analysis" \
  --tags "comprehensive,all-formats,research"

# Generate with all major export formats
synthea-cli generate 1000 \
  --preset comprehensive-export \
  --fhir-export true \
  --csv-export true \
  --text-export true \
  --ccda-export true \
  --json-export true \
  --clinical-note-export true \
  --pretty-print true \
  --years-of-history 15 \
  --show-params
```

## ⚡ Parameter Optimization

### Performance-Optimized Generation

Optimize for speed and resource usage:

```bash
# Create performance preset
synthea-cli preset create high-performance \
  --description "Optimized for high-performance generation" \
  --tags "performance,optimized,fast"

# Generate with performance optimizations
synthea-cli generate 10000 \
  --preset high-performance \
  --thread-pool-size -1 \
  --log-detail none \
  --timestep 604800000 \
  --track-detailed-metrics false \
  --years-of-history 5 \
  --pretty-print false \
  --show-params

# Monitor performance
time synthea-cli generate 1000 \
  --preset high-performance \
  --verbose
```

### Memory-Optimized Generation

Optimize for memory usage:

```bash
# Create memory-efficient preset
synthea-cli preset create memory-efficient \
  --description "Optimized for memory efficiency" \
  --tags "memory,efficient,low-resource"

# Generate with memory optimizations
synthea-cli generate 1000 \
  --preset memory-efficient \
  --years-of-history 2 \
  --thread-pool-size 1 \
  --bulk-data true \
  --pretty-print false \
  --csv-folder-per-run false \
  --show-params
```

## 👥 Team Collaboration

### Sharing Research Configurations

Share preset configurations across research teams:

```bash
# Team lead creates standard preset
synthea-cli preset create team-standard \
  --description "Standard configuration for research team" \
  --tags "team,standard,research"

# Export for sharing
synthea-cli preset export team-standard ./shared/team-standard.json

# Team members import
synthea-cli preset import ./shared/team-standard.json

# Create specialized versions
synthea-cli preset create team-cardiology \
  --description "Cardiology-focused team configuration" \
  --tags "team,cardiology,specialized"

# Use with modifications
synthea-cli generate 500 \
  --preset team-standard \
  --modules cardiovascular_disease \
  --age 45-75 \
  --output-dir ./cardiology-study
```

### Version Control Integration

Integrate presets with version control:

```bash
# Create presets directory structure
mkdir -p ./presets/{research,clinical,development}

# Export organized presets
synthea-cli preset export research-base ./presets/research/base.json
synthea-cli preset export clinical-trial ./presets/clinical/trial.json
synthea-cli preset export dev-testing ./presets/development/testing.json

# Git version control
git add presets/
git commit -m "Add standard Synthea CLI presets"

# Team synchronization
git pull origin main
synthea-cli preset import ./presets/research/base.json --overwrite
synthea-cli preset import ./presets/clinical/trial.json --overwrite
```

## 🏭 Production Workflows

### Automated Data Generation Pipeline

Create production-ready data generation:

```bash
#!/bin/bash
# production-pipeline.sh

# Set up production environment
export SYNTHEA_CLI_CONFIG="production"

# Create production preset if not exists
synthea-cli preset show production-dataset || \
synthea-cli preset create production-dataset \
  --description "Production data generation configuration" \
  --tags "production,automated,pipeline"

# Generate monthly datasets
YEAR=$(date +%Y)
MONTH=$(date +%m)
OUTPUT_DIR="./production-data/${YEAR}/${MONTH}"

# Main production run
synthea-cli generate 50000 \
  --preset production-dataset \
  --state Texas \
  --reference-date ${YEAR}${MONTH}01 \
  --seed $(date +%s) \
  --output-dir "${OUTPUT_DIR}" \
  --show-changed \
  --verbose

# Validation run
synthea-cli generate 100 \
  --preset production-dataset \
  --state Texas \
  --reference-date ${YEAR}${MONTH}01 \
  --output-dir "${OUTPUT_DIR}/validation" \
  --show-params \
  --dry-run

# Log completion
echo "Production data generation completed: ${OUTPUT_DIR}"
```

### Quality Assurance Pipeline

Implement QA checks for generated data:

```bash
#!/bin/bash
# qa-pipeline.sh

# Create QA preset
synthea-cli preset create qa-validation \
  --description "Quality assurance validation configuration" \
  --tags "qa,validation,quality"

# Small validation dataset
synthea-cli generate 50 \
  --preset qa-validation \
  --seed 12345 \
  --log-detail detailed \
  --output-dir ./qa-validation \
  --show-params

# Parameter validation check
synthea-cli generate 10 \
  --preset qa-validation \
  --show-defaults \
  --dry-run > ./qa-parameter-report.txt

# Export QA preset for auditing
synthea-cli preset export qa-validation ./qa-preset-$(date +%Y%m%d).json

echo "QA validation completed successfully"
```

### Continuous Integration Example

GitHub Actions workflow example:

```yaml
# .github/workflows/synthea-data-generation.yml
name: Synthea Data Generation

on:
  schedule:
    - cron: '0 2 * * 1'  # Weekly on Monday at 2 AM
  workflow_dispatch:

jobs:
  generate-data:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        
    - name: Install Synthea CLI
      run: |
        cd synthea-cli
        npm install
        npm link
        
    - name: Import team presets
      run: |
        synthea-cli preset import ./presets/ci/weekly-generation.json
        
    - name: Generate weekly dataset
      run: |
        synthea-cli generate 1000 \
          --preset weekly-generation \
          --state Massachusetts \
          --output-dir ./weekly-data \
          --show-params
          
    - name: Validate generation
      run: |
        synthea-cli generate 10 \
          --preset weekly-generation \
          --dry-run \
          --show-defaults
          
    - name: Upload artifacts
      uses: actions/upload-artifact@v3
      with:
        name: weekly-synthea-data
        path: ./weekly-data/
```

## 🔧 Advanced Debugging

### Parameter Investigation

Deep dive into parameter behavior:

```bash
# Show all parameters with full details
synthea-cli generate 1 \
  --show-params \
  --show-defaults \
  --verbose \
  --dry-run > parameter-analysis.txt

# Test specific parameter combinations
synthea-cli generate 1 \
  --fhir-export true \
  --bulk-data true \
  --transaction-bundle false \
  --show-changed \
  --dry-run

# Validate parameter dependencies
synthea-cli generate 1 \
  --csv-export true \
  --csv-included-files patients.csv,encounters.csv \
  --csv-excluded-files procedures.csv \
  --show-params \
  --dry-run
```

### Preset Debugging

Debug preset behavior and conflicts:

```bash
# Create debug preset
synthea-cli preset create debug-test \
  --description "Debug preset for testing" \
  --tags "debug,test"

# Show preset details
synthea-cli preset show debug-test

# Test preset with overrides
synthea-cli generate 1 \
  --preset debug-test \
  --population 999 \
  --gender F \
  --show-changed \
  --verbose \
  --dry-run

# Export for analysis
synthea-cli preset export debug-test ./debug-preset.json
cat ./debug-preset.json | jq '.preset.parameters'
```

## 📈 Performance Monitoring

### Benchmarking Different Configurations

Compare performance across configurations:

```bash
# Create benchmark presets
synthea-cli preset create benchmark-small \
  --description "Small benchmark configuration" \
  --tags "benchmark,small"

synthea-cli preset create benchmark-large \
  --description "Large benchmark configuration" \
  --tags "benchmark,large"

# Benchmark small dataset
time synthea-cli generate 100 \
  --preset benchmark-small \
  --output-dir ./benchmark-small

# Benchmark large dataset  
time synthea-cli generate 10000 \
  --preset benchmark-large \
  --output-dir ./benchmark-large

# Compare different thread configurations
time synthea-cli generate 1000 \
  --thread-pool-size 1 \
  --output-dir ./benchmark-single-thread

time synthea-cli generate 1000 \
  --thread-pool-size -1 \
  --output-dir ./benchmark-multi-thread
```

These examples demonstrate the power and flexibility of the enhanced Synthea CLI. The rich parameter display and preset management features enable sophisticated workflows that were previously difficult or impossible to achieve with the basic CLI interface.