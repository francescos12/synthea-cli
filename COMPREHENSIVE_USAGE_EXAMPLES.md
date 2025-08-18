# Comprehensive Synthea CLI Usage Examples

This document provides comprehensive usage examples for ALL discovered Synthea parameters, organized by category and use case.

## Table of Contents

1. [Basic Examples](#basic-examples)
2. [Core Simulation Parameters](#core-simulation-parameters)
3. [Demographics & Population Control](#demographics--population-control)
4. [Geography & Location](#geography--location)
5. [Export Format Control](#export-format-control)
6. [FHIR Export Options](#fhir-export-options)
7. [Advanced Export Formats](#advanced-export-formats)
8. [Provider & Hospital Data](#provider--hospital-data)
9. [Module & Medical Logic](#module--medical-logic)
10. [Population Snapshots](#population-snapshots)
11. [Patient Filtering](#patient-filtering)
12. [Performance & Threading](#performance--threading)
13. [Lifecycle & Behavior](#lifecycle--behavior)
14. [Physiology Simulation](#physiology-simulation)
15. [Flexporter & Advanced Mapping](#flexporter--advanced-mapping)
16. [Complex Multi-Parameter Examples](#complex-multi-parameter-examples)
17. [Real-World Scenarios](#real-world-scenarios)

---

## Basic Examples

### Simple Generation
```bash
# Generate 1 patient (default)
synthea-cli generate

# Generate 10 patients
synthea-cli generate 10

# Generate 100 patients in Massachusetts
synthea-cli generate 100 Massachusetts

# Generate 50 patients in Los Angeles, California
synthea-cli generate 50 California "Los Angeles"
```

### Output Directory Control
```bash
# Generate with custom output directory
synthea-cli generate 10 --output ./my-patients/

# Generate with absolute path
synthea-cli generate 10 --output /home/user/synthea-data/
```

---

## Core Simulation Parameters

### Random Seed Control
```bash
# Reproducible generation with fixed seed
synthea-cli generate 100 --seed 12345

# Separate clinician seed
synthea-cli generate 100 --seed 12345 -cs 67890

# Single person seed for individual patient control
synthea-cli generate 1 --seed 12345 -ps 11111
```

### Date and Time Control
```bash
# Set reference date (start of simulation)
synthea-cli generate 100 -r 20240101

# Set both reference and end date
synthea-cli generate 100 -r 20240101 -e 20241231

# Time travel simulation (continue from snapshot)
synthea-cli generate 100 -t 365  # Travel 365 days forward
```

### Timestep Control
```bash
# Smaller timestep for more detailed simulation (1 day)
synthea-cli generate 10 --generate.timestep=86400000

# Weekly timestep (default - 7 days)
synthea-cli generate 10 --generate.timestep=604800000

# Monthly timestep (30 days)
synthea-cli generate 10 --generate.timestep=2592000000
```

---

## Demographics & Population Control

### Gender Filtering
```bash
# Generate only male patients
synthea-cli generate 100 -g M

# Generate only female patients
synthea-cli generate 100 -g F
```

### Age Range Control
```bash
# Generate pediatric patients (0-18)
synthea-cli generate 50 -a 0-18

# Generate adult patients (18-65)
synthea-cli generate 100 -a 18-65

# Generate elderly patients (65-100)
synthea-cli generate 75 -a 65-100

# Generate specific age range (25-45)
synthea-cli generate 200 -a 25-45
```

### Special Population Controls
```bash
# Generate only deceased patients
synthea-cli generate 100 --generate.only_dead_patients=true

# Generate only living patients  
synthea-cli generate 100 --generate.only_alive_patients=true

# Veteran population simulation
synthea-cli generate 1000 --generate.veteran_population_override=true

# Disable number appendage to names
synthea-cli generate 100 --generate.append_numbers_to_person_names=false

# Control middle name probability (80% default)
synthea-cli generate 100 --generate.middle_names=0.5  # 50% chance
```

---

## Geography & Location

### State and City Selection
```bash
# All of Massachusetts
synthea-cli generate 1000 Massachusetts

# Specific city
synthea-cli generate 500 California "San Francisco"

# Multiple examples
synthea-cli generate 100 Texas Houston
synthea-cli generate 200 Florida Miami
synthea-cli generate 150 "New York" "New York City"
```

### Custom Geography Files
```bash
# Custom demographics file
synthea-cli generate 100 --generate.demographics.default_file=./custom-demographics.csv

# Custom ZIP codes
synthea-cli generate 100 --generate.geography.zipcodes.default_file=./custom-zipcodes.csv

# International simulation
synthea-cli generate 100 --generate.geography.country_code=CA  # Canada

# Custom timezone data
synthea-cli generate 100 --generate.geography.timezones.default_file=./custom-timezones.csv
```

---

## Export Format Control

### Basic Export Formats
```bash
# FHIR only (default)
synthea-cli generate 100 --exporter.fhir.export=true

# CSV only
synthea-cli generate 100 --exporter.csv.export=true --exporter.fhir.export=false

# Multiple formats
synthea-cli generate 100 --exporter.fhir.export=true --exporter.csv.export=true --exporter.json.export=true

# All text-based formats
synthea-cli generate 50 --exporter.fhir.export=true --exporter.csv.export=true --exporter.text.export=true
```

### Export Configuration
```bash
# Custom output directory with pretty printing
synthea-cli generate 100 --exporter.baseDirectory=./output/ --exporter.pretty_print=true

# UUID-based filenames
synthea-cli generate 100 --exporter.use_uuid_filenames=true

# Subfolder organization by ID
synthea-cli generate 100 --exporter.subfolders_by_id_substring=true

# Limit history to 5 years
synthea-cli generate 100 --exporter.years_of_history=5

# Split records by provider
synthea-cli generate 100 --exporter.split_records=true
```

---

## FHIR Export Options

### FHIR Version Control
```bash
# FHIR R4 (default)
synthea-cli generate 100 --exporter.fhir.export=true

# FHIR STU3
synthea-cli generate 100 --exporter.fhir_stu3.export=true

# FHIR DSTU2
synthea-cli generate 100 --exporter.fhir_dstu2.export=true

# Multiple FHIR versions
synthea-cli generate 100 --exporter.fhir.export=true --exporter.fhir_stu3.export=true
```

### US Core Implementation Guide
```bash
# Enable US Core IG (default)
synthea-cli generate 100 --exporter.fhir.use_us_core_ig=true

# Specific US Core version
synthea-cli generate 100 --exporter.fhir.us_core_version=5.0.1

# Disable US Core
synthea-cli generate 100 --exporter.fhir.use_us_core_ig=false
```

### FHIR Bundle Options
```bash
# Transaction bundles (default)
synthea-cli generate 100 --exporter.fhir.transaction_bundle=true

# Collection bundles
synthea-cli generate 100 --exporter.fhir.transaction_bundle=false

# Bulk data format
synthea-cli generate 1000 --exporter.fhir.bulk_data=true

# Custom bulk data hostname
synthea-cli generate 1000 --exporter.fhir.bulk_data=true --exporter.fhir.bulk_data.parameter_hostname=http://example.org/
```

### FHIR Resource Filtering
```bash
# Include only specific resource types
synthea-cli generate 100 --exporter.fhir.included_resources=Patient,Encounter,Observation

# Exclude specific resource types
synthea-cli generate 100 --exporter.fhir.excluded_resources=Provenance,AuditEvent

# Core resources only
synthea-cli generate 100 --exporter.fhir.included_resources=Patient,Encounter,Condition,Medication,Procedure
```

---

## Advanced Export Formats

### CSV Export with Control
```bash
# Basic CSV export
synthea-cli generate 100 --exporter.csv.export=true

# CSV with append mode (add to existing files)
synthea-cli generate 50 --exporter.csv.export=true --exporter.csv.append_mode=true

# CSV with folder per run
synthea-cli generate 100 --exporter.csv.export=true --exporter.csv.folder_per_run=true

# Include specific CSV files
synthea-cli generate 100 --exporter.csv.export=true --exporter.csv.included_files=patients.csv,procedures.csv,medications.csv

# Exclude patient expenses
synthea-cli generate 100 --exporter.csv.export=true --exporter.csv.excluded_files=patient_expenses.csv,supplies.csv
```

### Specialized Exports
```bash
# C-CDA export
synthea-cli generate 100 --exporter.ccda.export=true

# Clinical notes
synthea-cli generate 100 --exporter.clinical_note.export=true

# Text export with per-encounter files
synthea-cli generate 50 --exporter.text.export=true --exporter.text.per_encounter_export=true

# JSON export with module history
synthea-cli generate 100 --exporter.json.export=true --exporter.json.include_module_history=true
```

### Claims and Payment Data
```bash
# CPCDS (Claims and Payment Claims Data Standard)
synthea-cli generate 100 --exporter.cpcds.export=true

# CPCDS with single payer
synthea-cli generate 100 --exporter.cpcds.export=true --exporter.cpcds.single_payer=true

# BFD (Blue Button on FHIR Data)
synthea-cli generate 100 --exporter.bfd.export=true

# CDW (Clinical Data Warehouse)
synthea-cli generate 100 --exporter.cdw.export=true
```

---

## Provider & Hospital Data

### Provider Information Export
```bash
# Export hospital information
synthea-cli generate 100 --exporter.hospital.fhir.export=true

# Export practitioner information
synthea-cli generate 100 --exporter.practitioner.fhir.export=true

# Export both with multiple FHIR versions
synthea-cli generate 100 \
  --exporter.hospital.fhir.export=true \
  --exporter.hospital.fhir_stu3.export=true \
  --exporter.practitioner.fhir.export=true \
  --exporter.practitioner.fhir_stu3.export=true

# Groups export
synthea-cli generate 100 --exporter.groups.fhir.export=true
```

---

## Module & Medical Logic

### Module Control
```bash
# Enable specific modules
synthea-cli generate 100 -m diabetes

# Multiple modules (colon-separated)
synthea-cli generate 100 -m diabetes:hypertension:heart_disease

# Custom modules directory
synthea-cli generate 100 -d ./my-custom-modules/

# Combination of custom directory and specific modules
synthea-cli generate 100 -d ./my-modules/ -m custom_diabetes:custom_cancer
```

### Lookup Tables and Resources
```bash
# Custom lookup tables directory
synthea-cli generate 100 --generate.lookup_tables=./custom-lookup-tables/

# Enable detailed transition metrics (debugging)
synthea-cli generate 10 --generate.track_detailed_transition_metrics=true
```

---

## Population Snapshots

### Snapshot Management
```bash
# Load initial population snapshot
synthea-cli generate 100 -i ./snapshots/baseline-population.json

# Create updated snapshot after generation
synthea-cli generate 100 -u ./snapshots/updated-population.json

# Continue simulation from snapshot
synthea-cli generate 0 -i ./snapshots/baseline.json -u ./snapshots/continued.json -t 365

# Snapshot with time progression
synthea-cli generate 50 -i ./snapshots/year1.json -u ./snapshots/year2.json -t 365
```

---

## Patient Filtering

### Advanced Patient Selection
```bash
# Keep only patients matching criteria
synthea-cli generate 1000 -k ./keep-modules/diabetes-patients.json

# Fixed record for consistent patient data
synthea-cli generate 100 -f ./fixed-records/baseline-patient.json

# Increase attempts for rare conditions
synthea-cli generate 100 -k ./keep-modules/rare-disease.json --generate.max_attempts_to_keep_patient=5000

# Complex filtering with demographics
synthea-cli generate 1000 -g F -a 40-60 -k ./keep-modules/breast-cancer.json
```

---

## Performance & Threading

### Threading Control
```bash
# Auto-detect CPU cores (default)
synthea-cli generate 1000 --generate.thread_pool_size=-1

# Use 4 threads
synthea-cli generate 1000 --generate.thread_pool_size=4

# Single-threaded (debugging)
synthea-cli generate 100 --generate.thread_pool_size=1

# Maximum threads (8)
synthea-cli generate 5000 --generate.thread_pool_size=8
```

### Logging Control
```bash
# Minimal logging
synthea-cli generate 1000 --generate.log_patients.detail=none

# Basic patient names (default)
synthea-cli generate 1000 --generate.log_patients.detail=simple

# Detailed logging with vitals
synthea-cli generate 100 --generate.log_patients.detail=detailed
```

---

## Lifecycle & Behavior

### Smoking Cessation Modeling
```bash
# Custom smoking cessation rates
synthea-cli generate 1000 \
  --lifecycle.quit_smoking.baseline=0.02 \
  --lifecycle.quit_smoking.timestep_delta=-0.005 \
  --lifecycle.quit_smoking.smoking_duration_factor_per_year=1.2
```

### Alcohol Use Modeling
```bash
# Custom alcoholism cessation rates
synthea-cli generate 1000 \
  --lifecycle.quit_alcoholism.baseline=0.005 \
  --lifecycle.quit_alcoholism.timestep_delta=-0.002 \
  --lifecycle.quit_alcoholism.alcoholism_duration_factor_per_year=1.1
```

### Medication Adherence
```bash
# Higher adherence rate
synthea-cli generate 1000 --lifecycle.adherence.baseline=0.15

# Lower adherence rate
synthea-cli generate 1000 --lifecycle.adherence.baseline=0.02
```

### Mortality Modeling
```bash
# Enable natural death
synthea-cli generate 1000 --lifecycle.death_by_natural_causes=true

# Enable death by loss of care
synthea-cli generate 1000 --lifecycle.death_by_loss_of_care=true --generate.payers.loss_of_care=true

# Combined mortality factors
synthea-cli generate 1000 \
  --lifecycle.death_by_natural_causes=true \
  --lifecycle.death_by_loss_of_care=true \
  --generate.payers.loss_of_care=true
```

---

## Physiology Simulation

### Advanced Physiology
```bash
# Enable physiology generators
synthea-cli generate 100 --physiology.generators.enabled=true

# Enable physiology states
synthea-cli generate 100 \
  --physiology.generators.enabled=true \
  --physiology.state.enabled=true

# Physiology with custom vital signs
synthea-cli generate 100 \
  --physiology.generators.enabled=true \
  --physiology.state.enabled=true \
  --generate.log_patients.detail=detailed
```

### Growth and Development Errors
```bash
# Introduce growth errors for pediatric patients
synthea-cli generate 200 -a 0-20 --growtherrors=true

# Birth weight logging
synthea-cli generate 100 --generate.birthweights.logging=true

# Custom birth weights file
synthea-cli generate 100 --generate.birthweights.default_file=./custom-birthweights.csv
```

---

## Flexporter & Advanced Mapping

### Basic Flexporter Usage
```bash
# Apply custom mapping
synthea-cli generate 100 -fm ./mappings/us-core-mapping.json

# Mapping with implementation guide
synthea-cli generate 100 -fm ./mappings/custom.json -ig ./ig/us-core/

# Multiple mappings (run separately)
synthea-cli generate 50 -fm ./mappings/cardiology.json
synthea-cli generate 50 -fm ./mappings/oncology.json
```

### Advanced Flexporter
```bash
# Complex mapping with IG and custom config
synthea-cli generate 100 \
  -fm ./mappings/hospital-specific.json \
  -ig ./ig/hospital-ig/ \
  -c ./configs/hospital-config.properties

# Research-specific mapping
synthea-cli generate 1000 \
  -fm ./mappings/research-cohort.json \
  -ig ./ig/research-profiles/ \
  --exporter.fhir.use_us_core_ig=false
```

---

## Complex Multi-Parameter Examples

### Large Scale Research Dataset
```bash
synthea-cli generate 10000 \
  --seed 123456 \
  --exporter.fhir.export=true \
  --exporter.csv.export=true \
  --exporter.fhir.bulk_data=true \
  --exporter.baseDirectory=./research-dataset/ \
  --exporter.years_of_history=15 \
  --generate.thread_pool_size=8 \
  --generate.log_patients.detail=none \
  Massachusetts
```

### Clinical Trial Simulation
```bash
synthea-cli generate 500 \
  -g F \
  -a 40-70 \
  --seed 789012 \
  -k ./keep-modules/breast-cancer.json \
  --generate.max_attempts_to_keep_patient=2000 \
  --exporter.fhir.export=true \
  --exporter.fhir.use_us_core_ig=true \
  --exporter.clinical_note.export=true \
  --exporter.baseDirectory=./clinical-trial/ \
  California
```

### Hospital System Integration
```bash
synthea-cli generate 2000 \
  --seed 345678 \
  --exporter.fhir.export=true \
  --exporter.fhir.transaction_bundle=true \
  --exporter.hospital.fhir.export=true \
  --exporter.practitioner.fhir.export=true \
  --exporter.groups.fhir.export=true \
  -fm ./mappings/hospital-ehr.json \
  --exporter.baseDirectory=./hospital-data/ \
  --exporter.split_records=true \
  --generate.thread_pool_size=4 \
  "New York" "New York City"
```

### Longitudinal Study with Snapshots
```bash
# Year 1 baseline
synthea-cli generate 1000 \
  --seed 111111 \
  -r 20200101 \
  -e 20201231 \
  -u ./snapshots/cohort-year1.json \
  --exporter.baseDirectory=./longitudinal/year1/ \
  Massachusetts

# Year 2 follow-up
synthea-cli generate 0 \
  -i ./snapshots/cohort-year1.json \
  -u ./snapshots/cohort-year2.json \
  -t 365 \
  --exporter.baseDirectory=./longitudinal/year2/ \
  Massachusetts

# Year 3 follow-up
synthea-cli generate 0 \
  -i ./snapshots/cohort-year2.json \
  -u ./snapshots/cohort-year3.json \
  -t 365 \
  --exporter.baseDirectory=./longitudinal/year3/ \
  Massachusetts
```

---

## Real-World Scenarios

### COVID-19 Pandemic Simulation
```bash
synthea-cli generate 5000 \
  --seed 202003 \
  -r 20200301 \
  -e 20221231 \
  -d ./modules/covid19/ \
  --exporter.fhir.export=true \
  --exporter.csv.export=true \
  --exporter.symptoms.csv.export=true \
  --exporter.baseDirectory=./covid19-study/ \
  --generate.thread_pool_size=6 \
  "New York"
```

### Rural Health Study
```bash
synthea-cli generate 1500 \
  --seed 456789 \
  --generate.demographics.default_file=./data/rural-demographics.csv \
  --generate.geography.zipcodes.default_file=./data/rural-zipcodes.csv \
  --exporter.fhir.export=true \
  --exporter.csv.export=true \
  --exporter.baseDirectory=./rural-health/ \
  Montana
```

### Pediatric Oncology Registry
```bash
synthea-cli generate 800 \
  -a 0-18 \
  --seed 654321 \
  -k ./keep-modules/pediatric-cancer.json \
  --generate.max_attempts_to_keep_patient=3000 \
  -m pediatric_cancer:chemotherapy \
  --exporter.fhir.export=true \
  --exporter.clinical_note.export=true \
  --exporter.baseDirectory=./pediatric-oncology/ \
  --exporter.years_of_history=20 \
  Texas
```

### Health Disparities Research
```bash
synthea-cli generate 2500 \
  --seed 987654 \
  --generate.demographics.default_file=./data/diverse-demographics.csv \
  --generate.geography.sdoh.default_file=./data/social-determinants.csv \
  --exporter.fhir.export=true \
  --exporter.csv.export=true \
  --exporter.symptoms.csv.export=true \
  --exporter.baseDirectory=./health-disparities/ \
  --lifecycle.death_by_loss_of_care=true \
  --generate.payers.loss_of_care=true \
  California
```

### Veterans Health Administration Study
```bash
synthea-cli generate 3000 \
  --seed 111222 \
  -g M \
  -a 25-75 \
  --generate.veteran_population_override=true \
  --generate.providers.veterans.default_file=./data/va-facilities.csv \
  --exporter.fhir.export=true \
  --exporter.csv.export=true \
  --exporter.baseDirectory=./va-study/ \
  --exporter.years_of_history=25 \
  Texas
```

---

## Configuration File Examples

### Complete Configuration Template
```properties
# Generate comprehensive config
synthea-cli params --export-config > complete-synthea.properties

# Use custom configuration
synthea-cli generate 1000 -c ./complete-synthea.properties
```

### Research Configuration
```properties
# Create research-specific config
cat > research-config.properties << EOF
generate.default_population = 1000
generate.thread_pool_size = 8
generate.log_patients.detail = none
generate.only_dead_patients = false
generate.only_alive_patients = true
exporter.fhir.export = true
exporter.csv.export = true
exporter.years_of_history = 20
exporter.baseDirectory = ./research-output/
exporter.pretty_print = true
exporter.fhir.use_us_core_ig = true
exporter.fhir.transaction_bundle = true
EOF

synthea-cli generate -c ./research-config.properties Massachusetts
```

---

## Help and Discovery Commands

### Parameter Discovery
```bash
# List all parameters
synthea-cli params --list

# Search for specific parameters
synthea-cli params --search fhir
synthea-cli params --search export
synthea-cli params --search demographics

# Get category-specific help
synthea-cli help --category simulation
synthea-cli help --category fhir
synthea-cli help --category export

# Validate parameter values
synthea-cli params --validate population=1000
synthea-cli params --validate gender=M

# Get examples for specific parameters
synthea-cli params --examples population
synthea-cli params --examples age
```

### Advanced Help Options
```bash
# Complete configuration options
synthea-cli help --config

# All export format options
synthea-cli help --export

# Parameter validation rules
synthea-cli help --validation

# Comprehensive examples
synthea-cli help --examples

# Advanced parameters
synthea-cli help --advanced
```

---

This comprehensive guide covers ALL discovered Synthea parameters and provides practical examples for every major use case. The examples range from simple single-parameter usage to complex multi-parameter real-world scenarios suitable for research, clinical trials, and health system integration.