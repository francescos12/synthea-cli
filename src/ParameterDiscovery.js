/**
 * ParameterDiscovery - Comprehensive discovery and taxonomy of ALL Synthea parameters
 * 
 * This module provides:
 * 1. Complete parameter audit from all sources (CLI, properties, source code)
 * 2. Rich categorization and organization of parameters
 * 3. Dynamic parameter validation and defaults
 * 4. Advanced parameter discovery from Synthea installation
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class ParameterDiscovery {
  constructor() {
    this.initializeParameterTaxonomy();
  }

  /**
   * Initialize the comprehensive parameter taxonomy
   * Based on exhaustive analysis of:
   * - App.java command line parsing
   * - synthea.properties configuration file
   * - RunFlexporter.java for flexporter options
   * - Generator.java and other source files
   */
  initializeParameterTaxonomy() {
    this.parameters = {
      // CORE SIMULATION PARAMETERS
      simulation: {
        category: 'Core Simulation',
        description: 'Primary simulation control parameters',
        color: 'bright_blue',
        parameters: {
          // Basic simulation
          population: {
            flag: '-p',
            type: 'integer',
            description: 'Number of patients to generate',
            example: '1000',
            default: '1',
            configKey: 'generate.default_population',
            validation: { min: 1, max: 100000 }
          },
          seed: {
            flag: '-s',
            type: 'long',
            description: 'Random seed for reproducible generation',
            example: '12345',
            default: 'random',
            validation: { type: 'long' }
          },
          clinicianSeed: {
            flag: '-cs',
            type: 'long',
            description: 'Separate random seed for clinician generation',
            example: '67890',
            default: 'random',
            validation: { type: 'long' }
          },
          singlePersonSeed: {
            flag: '-ps',
            type: 'long',
            description: 'Random seed for single person generation',
            example: '11111',
            default: 'random',
            validation: { type: 'long' }
          },
          // Date and time control
          referenceDate: {
            flag: '-r',
            type: 'date',
            description: 'Reference date for simulation (YYYYMMDD)',
            example: '20240101',
            default: 'current date',
            validation: { format: 'YYYYMMDD' }
          },
          endDate: {
            flag: '-e',
            type: 'date',
            description: 'End date for simulation (YYYYMMDD)',
            example: '20241231',
            default: 'reference date + years_of_history',
            validation: { format: 'YYYYMMDD' }
          },
          updateTimePeriod: {
            flag: '-t',
            type: 'integer',
            description: 'Time period in days to travel forward',
            example: '365',
            default: '0',
            validation: { min: 1 }
          },
          timestep: {
            flag: '--generate.timestep',
            type: 'long',
            description: 'Simulation timestep in milliseconds',
            example: '604800000',
            default: '604800000',
            configKey: 'generate.timestep'
          }
        }
      },

      // DEMOGRAPHIC CONTROLS
      demographics: {
        category: 'Demographics & Population',
        description: 'Control patient demographics and population characteristics',
        color: 'bright_green',
        parameters: {
          gender: {
            flag: '-g',
            type: 'enum',
            description: 'Gender filter (M=Male, F=Female)',
            example: 'M',
            values: ['M', 'F'],
            validation: { enum: ['M', 'F'] }
          },
          age: {
            flag: '-a',
            type: 'range',
            description: 'Age range for patients (min-max)',
            example: '25-65',
            validation: { pattern: /^\d+(-\d+)?$/ }
          },
          overflowPopulation: {
            flag: '-o',
            type: 'boolean',
            description: 'Enable overflow population handling',
            example: 'true',
            default: 'false'
          },
          onlyDeadPatients: {
            flag: '--generate.only_dead_patients',
            type: 'boolean',
            description: 'Generate only deceased patients',
            example: 'true',
            default: 'false',
            configKey: 'generate.only_dead_patients'
          },
          onlyAlivePatients: {
            flag: '--generate.only_alive_patients',
            type: 'boolean',
            description: 'Generate only living patients',
            example: 'true',
            default: 'false',
            configKey: 'generate.only_alive_patients'
          },
          veteranPopulation: {
            flag: '--generate.veteran_population_override',
            type: 'boolean',
            description: 'Use veteran prevalence data for entire population',
            example: 'true',
            default: 'false',
            configKey: 'generate.veteran_population_override'
          },
          appendNumbersToNames: {
            flag: '--generate.append_numbers_to_person_names',
            type: 'boolean',
            description: 'Append numbers to person names to make them obviously fake',
            example: 'true',
            default: 'true',
            configKey: 'generate.append_numbers_to_person_names'
          },
          middleNameProbability: {
            flag: '--generate.middle_names',
            type: 'double',
            description: 'Probability of each person having a middle name (0.0-1.0)',
            example: '0.80',
            default: '0.80',
            configKey: 'generate.middle_names',
            validation: { min: 0.0, max: 1.0 }
          }
        }
      },

      // GEOGRAPHIC PARAMETERS
      geography: {
        category: 'Geography & Location',
        description: 'Geographic and location-based parameters',
        color: 'bright_yellow',
        parameters: {
          state: {
            flag: 'positional',
            type: 'string',
            description: 'State or province for patient generation',
            example: 'Massachusetts',
            default: 'Massachusetts',
            position: 1
          },
          city: {
            flag: 'positional',
            type: 'string',
            description: 'City for patient generation',
            example: 'Boston',
            position: 2
          },
          demographicsFile: {
            flag: '--generate.demographics.default_file',
            type: 'file',
            description: 'Demographics data file',
            example: 'geography/demographics.csv',
            default: 'geography/demographics.csv',
            configKey: 'generate.demographics.default_file'
          },
          zipcodesFile: {
            flag: '--generate.geography.zipcodes.default_file',
            type: 'file',
            description: 'ZIP codes data file',
            example: 'geography/zipcodes.csv',
            default: 'geography/zipcodes.csv',
            configKey: 'generate.geography.zipcodes.default_file'
          },
          countryCode: {
            flag: '--generate.geography.country_code',
            type: 'string',
            description: 'Country code for patient generation',
            example: 'US',
            default: 'US',
            configKey: 'generate.geography.country_code'
          },
          timezonesFile: {
            flag: '--generate.geography.timezones.default_file',
            type: 'file',
            description: 'Timezones data file',
            example: 'geography/timezones.csv',
            default: 'geography/timezones.csv',
            configKey: 'generate.geography.timezones.default_file'
          },
          foreignBirthplaceFile: {
            flag: '--generate.geography.foreign.birthplace.default_file',
            type: 'file',
            description: 'Foreign birthplace data file',
            example: 'geography/foreign_birthplace.json',
            default: 'geography/foreign_birthplace.json',
            configKey: 'generate.geography.foreign.birthplace.default_file'
          },
          sdohFile: {
            flag: '--generate.geography.sdoh.default_file',
            type: 'file',
            description: 'Social determinants of health data file',
            example: 'geography/sdoh.csv',
            default: 'geography/sdoh.csv',
            configKey: 'generate.geography.sdoh.default_file'
          },
          passportUri: {
            flag: '--generate.geography.passport_uri',
            type: 'uri',
            description: 'Passport identifier URI',
            example: 'http://hl7.org/fhir/sid/passport-USA',
            default: 'http://hl7.org/fhir/sid/passport-USA',
            configKey: 'generate.geography.passport_uri'
          }
        }
      },

      // MODULE AND PATHWAY CONTROLS
      modules: {
        category: 'Modules & Medical Logic',
        description: 'Control disease modules and medical pathways',
        color: 'bright_magenta',
        parameters: {
          enabledModules: {
            flag: '-m',
            type: 'list',
            description: 'Specific modules to enable (colon-separated)',
            example: 'diabetes:hypertension',
            validation: { separator: ':' }
          },
          localModulesDir: {
            flag: '-d',
            type: 'directory',
            description: 'Directory containing local module files',
            example: './my-modules/',
            validation: { exists: true, type: 'directory' }
          },
          lookupTablesDir: {
            flag: '--generate.lookup_tables',
            type: 'directory',
            description: 'Lookup tables directory',
            example: 'modules/lookup_tables/',
            default: 'modules/lookup_tables/',
            configKey: 'generate.lookup_tables'
          },
          trackDetailedMetrics: {
            flag: '--generate.track_detailed_transition_metrics',
            type: 'boolean',
            description: 'Track detailed transition metrics for debugging',
            example: 'true',
            default: 'false',
            configKey: 'generate.track_detailed_transition_metrics'
          }
        }
      },

      // POPULATION SNAPSHOTS
      snapshots: {
        category: 'Population Snapshots',
        description: 'Population snapshot management for continuity',
        color: 'bright_cyan',
        parameters: {
          initialSnapshot: {
            flag: '-i',
            type: 'file',
            description: 'Initial population snapshot file to load',
            example: './snapshots/initial.json',
            validation: { exists: true, readable: true }
          },
          updatedSnapshot: {
            flag: '-u',
            type: 'file',
            description: 'Updated population snapshot file to create',
            example: './snapshots/updated.json',
            validation: { creatable: true }
          }
        }
      },

      // PATIENT FILTERING
      filtering: {
        category: 'Patient Filtering',
        description: 'Advanced patient filtering and selection',
        color: 'bright_red',
        parameters: {
          fixedRecord: {
            flag: '-f',
            type: 'file',
            description: 'Fixed record file for specific patient data',
            example: './records/fixed_patient.json',
            validation: { exists: true, readable: true }
          },
          keepPatients: {
            flag: '-k',
            type: 'file',
            description: 'Keep-patients module file for filtering criteria',
            example: './keep_modules/diabetes.json',
            validation: { exists: true, readable: true }
          },
          maxAttemptsToKeep: {
            flag: '--generate.max_attempts_to_keep_patient',
            type: 'integer',
            description: 'Maximum attempts to generate matching patient',
            example: '1000',
            default: '1000',
            configKey: 'generate.max_attempts_to_keep_patient',
            validation: { min: 0 }
          }
        }
      },

      // PERFORMANCE AND THREADING
      performance: {
        category: 'Performance & Threading',
        description: 'Performance optimization and threading controls',
        color: 'dim_white',
        parameters: {
          threadPoolSize: {
            flag: '--generate.thread_pool_size',
            type: 'integer',
            description: 'Number of threads for generation (-1 = auto)',
            example: '4',
            default: '-1',
            configKey: 'generate.thread_pool_size',
            validation: { min: -1 }
          },
          logDetail: {
            flag: '--generate.log_patients.detail',
            type: 'enum',
            description: 'Detail level for patient logging',
            example: 'simple',
            default: 'simple',
            values: ['none', 'simple', 'detailed'],
            configKey: 'generate.log_patients.detail'
          }
        }
      },

      // EXPORT CONFIGURATION
      export: {
        category: 'Export Configuration',
        description: 'Output format and export control',
        color: 'bright_white',
        parameters: {
          // Base export settings
          baseDirectory: {
            flag: '--exporter.baseDirectory',
            type: 'directory',
            description: 'Base output directory for all exports',
            example: './output/',
            default: './output/',
            configKey: 'exporter.baseDirectory'
          },
          useUuidFilenames: {
            flag: '--exporter.use_uuid_filenames',
            type: 'boolean',
            description: 'Use UUID-based filenames',
            example: 'true',
            default: 'false',
            configKey: 'exporter.use_uuid_filenames'
          },
          subfoldersById: {
            flag: '--exporter.subfolders_by_id_substring',
            type: 'boolean',
            description: 'Create subfolders by ID substring',
            example: 'true',
            default: 'false',
            configKey: 'exporter.subfolders_by_id_substring'
          },
          prettyPrint: {
            flag: '--exporter.pretty_print',
            type: 'boolean',
            description: 'Enable pretty printing for XML/JSON exports',
            example: 'true',
            default: 'true',
            configKey: 'exporter.pretty_print'
          },
          yearsOfHistory: {
            flag: '--exporter.years_of_history',
            type: 'integer',
            description: 'Years of history to keep in exported records',
            example: '10',
            default: '10',
            configKey: 'exporter.years_of_history',
            validation: { min: 0 }
          },
          splitRecords: {
            flag: '--exporter.split_records',
            type: 'boolean',
            description: 'Split records by provider organization',
            example: 'true',
            default: 'false',
            configKey: 'exporter.split_records'
          },
          splitRecordsDuplicateData: {
            flag: '--exporter.split_records.duplicate_data',
            type: 'boolean',
            description: 'Duplicate data when splitting records',
            example: 'true',
            default: 'false',
            configKey: 'exporter.split_records.duplicate_data'
          },
          exportMetadata: {
            flag: '--exporter.metadata.export',
            type: 'boolean',
            description: 'Export metadata files',
            example: 'true',
            default: 'true',
            configKey: 'exporter.metadata.export'
          },
          encoding: {
            flag: '--exporter.encoding',
            type: 'string',
            description: 'Character encoding for exports',
            example: 'UTF-8',
            default: 'UTF-8',
            configKey: 'exporter.encoding'
          }
        }
      },

      // FHIR EXPORT OPTIONS
      fhir: {
        category: 'FHIR Export Options',
        description: 'FHIR format export configuration',
        color: 'green',
        parameters: {
          // FHIR R4 (default)
          fhirExport: {
            flag: '--exporter.fhir.export',
            type: 'boolean',
            description: 'Enable FHIR R4 export',
            example: 'true',
            default: 'true',
            configKey: 'exporter.fhir.export'
          },
          fhirStu3Export: {
            flag: '--exporter.fhir_stu3.export',
            type: 'boolean',
            description: 'Enable FHIR STU3 export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.fhir_stu3.export'
          },
          fhirDstu2Export: {
            flag: '--exporter.fhir_dstu2.export',
            type: 'boolean',
            description: 'Enable FHIR DSTU2 export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.fhir_dstu2.export'
          },
          useShrExtensions: {
            flag: '--exporter.fhir.use_shr_extensions',
            type: 'boolean',
            description: 'Use SHR (Standard Health Record) extensions',
            example: 'true',
            default: 'false',
            configKey: 'exporter.fhir.use_shr_extensions'
          },
          useUsCoreIg: {
            flag: '--exporter.fhir.use_us_core_ig',
            type: 'boolean',
            description: 'Use US Core Implementation Guide',
            example: 'true',
            default: 'true',
            configKey: 'exporter.fhir.use_us_core_ig'
          },
          usCoreVersion: {
            flag: '--exporter.fhir.us_core_version',
            type: 'string',
            description: 'US Core Implementation Guide version',
            example: '5.0.1',
            default: '5.0.1',
            configKey: 'exporter.fhir.us_core_version'
          },
          transactionBundle: {
            flag: '--exporter.fhir.transaction_bundle',
            type: 'boolean',
            description: 'Create FHIR transaction bundles',
            example: 'true',
            default: 'true',
            configKey: 'exporter.fhir.transaction_bundle'
          },
          bulkData: {
            flag: '--exporter.fhir.bulk_data',
            type: 'boolean',
            description: 'Enable FHIR bulk data export format',
            example: 'true',
            default: 'false',
            configKey: 'exporter.fhir.bulk_data'
          },
          bulkDataHostname: {
            flag: '--exporter.fhir.bulk_data.parameter_hostname',
            type: 'url',
            description: 'Hostname for bulk data parameters file',
            example: 'http://example.org/',
            default: 'http://localhost:8080/',
            configKey: 'exporter.fhir.bulk_data.parameter_hostname'
          },
          includedResources: {
            flag: '--exporter.fhir.included_resources',
            type: 'list',
            description: 'Resource types to include in FHIR export',
            example: 'Patient,Encounter,Observation',
            configKey: 'exporter.fhir.included_resources',
            validation: { separator: ',' }
          },
          excludedResources: {
            flag: '--exporter.fhir.excluded_resources',
            type: 'list',
            description: 'Resource types to exclude from FHIR export',
            example: 'Provenance,AuditEvent',
            configKey: 'exporter.fhir.excluded_resources',
            validation: { separator: ',' }
          }
        }
      },

      // OTHER EXPORT FORMATS
      exportFormats: {
        category: 'Export Formats',
        description: 'Various export format options',
        color: 'yellow',
        parameters: {
          // CCDA
          ccdaExport: {
            flag: '--exporter.ccda.export',
            type: 'boolean',
            description: 'Enable C-CDA (Consolidated Clinical Document Architecture) export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.ccda.export'
          },
          // CSV
          csvExport: {
            flag: '--exporter.csv.export',
            type: 'boolean',
            description: 'Enable CSV export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.csv.export'
          },
          csvAppendMode: {
            flag: '--exporter.csv.append_mode',
            type: 'boolean',
            description: 'Append to existing CSV files instead of overwriting',
            example: 'true',
            default: 'false',
            configKey: 'exporter.csv.append_mode'
          },
          csvFolderPerRun: {
            flag: '--exporter.csv.folder_per_run',
            type: 'boolean',
            description: 'Create unique subfolder for each CSV export run',
            example: 'true',
            default: 'false',
            configKey: 'exporter.csv.folder_per_run'
          },
          csvIncludedFiles: {
            flag: '--exporter.csv.included_files',
            type: 'list',
            description: 'CSV files to include in export',
            example: 'patients.csv,procedures.csv,medications.csv',
            configKey: 'exporter.csv.included_files',
            validation: { separator: ',' }
          },
          csvExcludedFiles: {
            flag: '--exporter.csv.excluded_files',
            type: 'list',
            description: 'CSV files to exclude from export',
            example: 'patient_expenses.csv',
            default: 'patient_expenses.csv',
            configKey: 'exporter.csv.excluded_files',
            validation: { separator: ',' }
          },
          // JSON
          jsonExport: {
            flag: '--exporter.json.export',
            type: 'boolean',
            description: 'Enable JSON export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.json.export'
          },
          jsonIncludeModuleHistory: {
            flag: '--exporter.json.include_module_history',
            type: 'boolean',
            description: 'Include module history in JSON export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.json.include_module_history'
          },
          // Text
          textExport: {
            flag: '--exporter.text.export',
            type: 'boolean',
            description: 'Enable text export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.text.export'
          },
          textPerEncounterExport: {
            flag: '--exporter.text.per_encounter_export',
            type: 'boolean',
            description: 'Export separate text file per encounter',
            example: 'true',
            default: 'false',
            configKey: 'exporter.text.per_encounter_export'
          },
          // Clinical Notes
          clinicalNoteExport: {
            flag: '--exporter.clinical_note.export',
            type: 'boolean',
            description: 'Enable clinical note export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.clinical_note.export'
          }
        }
      },

      // SPECIALIZED EXPORTS
      specializedExports: {
        category: 'Specialized Exports',
        description: 'Specialized export formats for specific use cases',
        color: 'magenta',
        parameters: {
          // CPCDS (Claims and Payment Claims Data Standard)
          cpcdsExport: {
            flag: '--exporter.cpcds.export',
            type: 'boolean',
            description: 'Enable CPCDS export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.cpcds.export'
          },
          cpcdsAppendMode: {
            flag: '--exporter.cpcds.append_mode',
            type: 'boolean',
            description: 'Append mode for CPCDS export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.cpcds.append_mode'
          },
          cpcdsFolderPerRun: {
            flag: '--exporter.cpcds.folder_per_run',
            type: 'boolean',
            description: 'Create folder per run for CPCDS export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.cpcds.folder_per_run'
          },
          cpcdsSinglePayer: {
            flag: '--exporter.cpcds.single_payer',
            type: 'boolean',
            description: 'Single payer mode for CPCDS export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.cpcds.single_payer'
          },
          // BFD (Blue Button on FHIR Data)
          bfdExport: {
            flag: '--exporter.bfd.export',
            type: 'boolean',
            description: 'Enable BFD (Blue Button on FHIR Data) export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.bfd.export'
          },
          // CDW (Clinical Data Warehouse)
          cdwExport: {
            flag: '--exporter.cdw.export',
            type: 'boolean',
            description: 'Enable CDW export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.cdw.export'
          }
        }
      },

      // PROVIDER AND HOSPITAL EXPORTS
      providers: {
        category: 'Provider & Hospital Exports',
        description: 'Provider and hospital information exports',
        color: 'cyan',
        parameters: {
          groupsFhirExport: {
            flag: '--exporter.groups.fhir.export',
            type: 'boolean',
            description: 'Export FHIR groups',
            example: 'true',
            default: 'false',
            configKey: 'exporter.groups.fhir.export'
          },
          hospitalFhirExport: {
            flag: '--exporter.hospital.fhir.export',
            type: 'boolean',
            description: 'Export hospital information in FHIR format',
            example: 'true',
            default: 'true',
            configKey: 'exporter.hospital.fhir.export'
          },
          hospitalFhirStu3Export: {
            flag: '--exporter.hospital.fhir_stu3.export',
            type: 'boolean',
            description: 'Export hospital information in FHIR STU3 format',
            example: 'true',
            default: 'false',
            configKey: 'exporter.hospital.fhir_stu3.export'
          },
          hospitalFhirDstu2Export: {
            flag: '--exporter.hospital.fhir_dstu2.export',
            type: 'boolean',
            description: 'Export hospital information in FHIR DSTU2 format',
            example: 'true',
            default: 'false',
            configKey: 'exporter.hospital.fhir_dstu2.export'
          },
          practitionerFhirExport: {
            flag: '--exporter.practitioner.fhir.export',
            type: 'boolean',
            description: 'Export practitioner information in FHIR format',
            example: 'true',
            default: 'true',
            configKey: 'exporter.practitioner.fhir.export'
          },
          practitionerFhirStu3Export: {
            flag: '--exporter.practitioner.fhir_stu3.export',
            type: 'boolean',
            description: 'Export practitioner information in FHIR STU3 format',
            example: 'true',
            default: 'false',
            configKey: 'exporter.practitioner.fhir_stu3.export'
          },
          practitionerFhirDstu2Export: {
            flag: '--exporter.practitioner.fhir_dstu2.export',
            type: 'boolean',
            description: 'Export practitioner information in FHIR DSTU2 format',
            example: 'true',
            default: 'false',
            configKey: 'exporter.practitioner.fhir_dstu2.export'
          }
        }
      },

      // SYMPTOMS EXPORT
      symptoms: {
        category: 'Symptoms Export',
        description: 'Symptom tracking and export options',
        color: 'red',
        parameters: {
          symptomsCsvExport: {
            flag: '--exporter.symptoms.csv.export',
            type: 'boolean',
            description: 'Enable symptoms CSV export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.symptoms.csv.export'
          },
          symptomsMode: {
            flag: '--exporter.symptoms.mode',
            type: 'integer',
            description: 'Symptoms selection mode (0=history limited, other=all conditions)',
            example: '0',
            default: '0',
            configKey: 'exporter.symptoms.mode',
            validation: { min: 0 }
          },
          symptomsCsvAppendMode: {
            flag: '--exporter.symptoms.csv.append_mode',
            type: 'boolean',
            description: 'Append mode for symptoms CSV export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.symptoms.csv.append_mode'
          },
          symptomsCsvFolderPerRun: {
            flag: '--exporter.symptoms.csv.folder_per_run',
            type: 'boolean',
            description: 'Create folder per run for symptoms CSV export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.symptoms.csv.folder_per_run'
          },
          symptomsTextExport: {
            flag: '--exporter.symptoms.text.export',
            type: 'boolean',
            description: 'Enable symptoms text export',
            example: 'true',
            default: 'false',
            configKey: 'exporter.symptoms.text.export'
          }
        }
      },

      // FLEXPORTER OPTIONS
      flexporter: {
        category: 'Flexporter & Advanced Mapping',
        description: 'Flexporter mapping and transformation options',
        color: 'blue',
        parameters: {
          flexporterMapping: {
            flag: '-fm',
            type: 'file',
            description: 'Flexporter mapping file for transformations',
            example: './mappings/us-core.json',
            validation: { exists: true, readable: true, extension: '.json' }
          },
          implementationGuide: {
            flag: '-ig',
            type: 'directory',
            description: 'Implementation Guide directory',
            example: './ig/us-core/',
            validation: { exists: true, type: 'directory' }
          },
          enableCustomExporters: {
            flag: '--exporter.enable_custom_exporters',
            type: 'boolean',
            description: 'Enable searching for custom exporter implementations',
            example: 'true',
            default: 'true',
            configKey: 'exporter.enable_custom_exporters'
          }
        }
      },

      // LIFECYCLE AND BEHAVIOR
      lifecycle: {
        category: 'Lifecycle & Behavior',
        description: 'Patient lifecycle and behavior simulation',
        color: 'dim_yellow',
        parameters: {
          // Smoking cessation
          quitSmokingBaseline: {
            flag: '--lifecycle.quit_smoking.baseline',
            type: 'double',
            description: 'Baseline probability of quitting smoking',
            example: '0.01',
            default: '0.01',
            configKey: 'lifecycle.quit_smoking.baseline',
            validation: { min: 0.0, max: 1.0 }
          },
          quitSmokingTimestepDelta: {
            flag: '--lifecycle.quit_smoking.timestep_delta',
            type: 'double',
            description: 'Timestep delta for smoking cessation probability',
            example: '-0.01',
            default: '-0.01',
            configKey: 'lifecycle.quit_smoking.timestep_delta'
          },
          smokingDurationFactor: {
            flag: '--lifecycle.quit_smoking.smoking_duration_factor_per_year',
            type: 'double',
            description: 'Smoking duration factor per year',
            example: '1.0',
            default: '1.0',
            configKey: 'lifecycle.quit_smoking.smoking_duration_factor_per_year'
          },
          // Alcoholism cessation
          quitAlcoholismBaseline: {
            flag: '--lifecycle.quit_alcoholism.baseline',
            type: 'double',
            description: 'Baseline probability of quitting alcoholism',
            example: '0.001',
            default: '0.001',
            configKey: 'lifecycle.quit_alcoholism.baseline',
            validation: { min: 0.0, max: 1.0 }
          },
          quitAlcoholismTimestepDelta: {
            flag: '--lifecycle.quit_alcoholism.timestep_delta',
            type: 'double',
            description: 'Timestep delta for alcoholism cessation probability',
            example: '-0.001',
            default: '-0.001',
            configKey: 'lifecycle.quit_alcoholism.timestep_delta'
          },
          alcoholismDurationFactor: {
            flag: '--lifecycle.quit_alcoholism.alcoholism_duration_factor_per_year',
            type: 'double',
            description: 'Alcoholism duration factor per year',
            example: '1.0',
            default: '1.0',
            configKey: 'lifecycle.quit_alcoholism.alcoholism_duration_factor_per_year'
          },
          // Adherence
          adherenceBaseline: {
            flag: '--lifecycle.adherence.baseline',
            type: 'double',
            description: 'Baseline medication adherence rate',
            example: '0.05',
            default: '0.05',
            configKey: 'lifecycle.adherence.baseline',
            validation: { min: 0.0, max: 1.0 }
          },
          // Death
          deathByNaturalCauses: {
            flag: '--lifecycle.death_by_natural_causes',
            type: 'boolean',
            description: 'Enable randomized death by natural causes',
            example: 'true',
            default: 'false',
            configKey: 'lifecycle.death_by_natural_causes'
          },
          deathByLossOfCare: {
            flag: '--lifecycle.death_by_loss_of_care',
            type: 'boolean',
            description: 'Enable death by loss of care/missed care',
            example: 'true',
            default: 'false',
            configKey: 'lifecycle.death_by_loss_of_care'
          }
        }
      },

      // CONFIGURATION AND FILES
      configuration: {
        category: 'Configuration & Files',
        description: 'Configuration files and settings',
        color: 'dim_blue',
        parameters: {
          configFile: {
            flag: '-c',
            type: 'file',
            description: 'Local configuration file path',
            example: './my-synthea.properties',
            validation: { exists: true, readable: true }
          },
          terminologyServiceUrl: {
            flag: '--generate.terminology_service_url',
            type: 'url',
            description: 'FHIR terminology service URL for ValueSet URIs',
            example: 'https://r4.ontoserver.csiro.au/fhir',
            configKey: 'generate.terminology_service_url'
          },
          birthweightsFile: {
            flag: '--generate.birthweights.default_file',
            type: 'file',
            description: 'Birth weights data file',
            example: 'birthweights.csv',
            default: 'birthweights.csv',
            configKey: 'generate.birthweights.default_file'
          },
          birthweightsLogging: {
            flag: '--generate.birthweights.logging',
            type: 'boolean',
            description: 'Enable birth weights logging',
            example: 'true',
            default: 'false',
            configKey: 'generate.birthweights.logging'
          },
          growthErrors: {
            flag: '--growtherrors',
            type: 'boolean',
            description: 'Introduce errors in height, weight, BMI for patients under 20',
            example: 'true',
            default: 'false',
            configKey: 'growtherrors'
          }
        }
      },

      // PHYSIOLOGY SIMULATION
      physiology: {
        category: 'Physiology Simulation',
        description: 'Advanced physiology simulation options',
        color: 'dim_green',
        parameters: {
          physiologyGeneratorsEnabled: {
            flag: '--physiology.generators.enabled',
            type: 'boolean',
            description: 'Enable physiology simulations for vital signs generation',
            example: 'true',
            default: 'false',
            configKey: 'physiology.generators.enabled'
          },
          physiologyStateEnabled: {
            flag: '--physiology.state.enabled',
            type: 'boolean',
            description: 'Allow physiology module states to be executed',
            example: 'true',
            default: 'false',
            configKey: 'physiology.state.enabled'
          }
        }
      },

      // ADVANCED SYSTEM OPTIONS
      advanced: {
        category: 'Advanced System Options',
        description: 'Advanced system-level configuration options',
        color: 'dim_magenta',
        parameters: {
          help: {
            flag: '-h',
            type: 'flag',
            description: 'Display usage information and exit',
            example: '-h'
          }
        }
      }
    };
  }

  /**
   * Get all parameters by category
   * @returns {object} Parameters organized by category
   */
  getAllParameters() {
    return this.parameters;
  }

  /**
   * Get parameters for a specific category
   * @param {string} category - Category name
   * @returns {object|null} Category parameters or null if not found
   */
  getParametersByCategory(category) {
    return this.parameters[category] || null;
  }

  /**
   * Search parameters by keyword
   * @param {string} keyword - Search keyword
   * @returns {object[]} Array of matching parameters with category info
   */
  searchParameters(keyword) {
    const results = [];
    const searchTerm = keyword.toLowerCase();

    Object.entries(this.parameters).forEach(([categoryKey, category]) => {
      Object.entries(category.parameters).forEach(([paramKey, param]) => {
        const matches = 
          paramKey.toLowerCase().includes(searchTerm) ||
          param.description.toLowerCase().includes(searchTerm) ||
          (param.flag && param.flag.toLowerCase().includes(searchTerm)) ||
          (param.configKey && param.configKey.toLowerCase().includes(searchTerm));

        if (matches) {
          results.push({
            category: categoryKey,
            categoryName: category.category,
            categoryColor: category.color,
            key: paramKey,
            ...param
          });
        }
      });
    });

    return results;
  }

  /**
   * Get parameter by flag
   * @param {string} flag - Parameter flag (e.g., '-p', '--exporter.fhir.export')
   * @returns {object|null} Parameter details or null if not found
   */
  getParameterByFlag(flag) {
    for (const [categoryKey, category] of Object.entries(this.parameters)) {
      for (const [paramKey, param] of Object.entries(category.parameters)) {
        if (param.flag === flag) {
          return {
            category: categoryKey,
            categoryName: category.category,
            key: paramKey,
            ...param
          };
        }
      }
    }
    return null;
  }

  /**
   * Get all configuration keys for synthea.properties
   * @returns {string[]} Array of all configuration keys
   */
  getAllConfigKeys() {
    const configKeys = [];
    
    Object.values(this.parameters).forEach(category => {
      Object.values(category.parameters).forEach(param => {
        if (param.configKey) {
          configKeys.push(param.configKey);
        }
      });
    });

    return configKeys.sort();
  }

  /**
   * Validate parameter value
   * @param {string} paramKey - Parameter key
   * @param {any} value - Value to validate
   * @returns {object} Validation result
   */
  validateParameter(paramKey, value) {
    // Find the parameter
    let param = null;
    let categoryKey = null;

    for (const [catKey, category] of Object.entries(this.parameters)) {
      if (category.parameters[paramKey]) {
        param = category.parameters[paramKey];
        categoryKey = catKey;
        break;
      }
    }

    if (!param) {
      return { valid: false, error: `Unknown parameter: ${paramKey}` };
    }

    const validation = param.validation || {};
    const errors = [];

    // Type validation
    switch (param.type) {
      case 'integer':
        const intVal = parseInt(value, 10);
        if (isNaN(intVal)) {
          errors.push(`Invalid integer value: ${value}`);
        } else {
          if (validation.min !== undefined && intVal < validation.min) {
            errors.push(`Value ${intVal} is below minimum ${validation.min}`);
          }
          if (validation.max !== undefined && intVal > validation.max) {
            errors.push(`Value ${intVal} is above maximum ${validation.max}`);
          }
        }
        break;

      case 'double':
        const doubleVal = parseFloat(value);
        if (isNaN(doubleVal)) {
          errors.push(`Invalid number value: ${value}`);
        } else {
          if (validation.min !== undefined && doubleVal < validation.min) {
            errors.push(`Value ${doubleVal} is below minimum ${validation.min}`);
          }
          if (validation.max !== undefined && doubleVal > validation.max) {
            errors.push(`Value ${doubleVal} is above maximum ${validation.max}`);
          }
        }
        break;

      case 'boolean':
        if (!['true', 'false'].includes(value.toLowerCase())) {
          errors.push(`Invalid boolean value: ${value}. Must be 'true' or 'false'`);
        }
        break;

      case 'enum':
        if (param.values && !param.values.includes(value)) {
          errors.push(`Invalid value: ${value}. Must be one of: ${param.values.join(', ')}`);
        }
        break;

      case 'range':
        if (validation.pattern && !validation.pattern.test(value)) {
          errors.push(`Invalid range format: ${value}`);
        }
        break;

      case 'date':
        if (validation.format === 'YYYYMMDD') {
          if (!/^\d{8}$/.test(value)) {
            errors.push(`Invalid date format: ${value}. Expected YYYYMMDD`);
          }
        }
        break;

      case 'file':
        if (validation.exists && !fs.existsSync(value)) {
          errors.push(`File does not exist: ${value}`);
        }
        if (validation.extension) {
          if (!value.endsWith(validation.extension)) {
            errors.push(`File must have extension: ${validation.extension}`);
          }
        }
        break;

      case 'directory':
        if (validation.exists && !fs.existsSync(value)) {
          errors.push(`Directory does not exist: ${value}`);
        }
        if (validation.type === 'directory' && fs.existsSync(value) && !fs.statSync(value).isDirectory()) {
          errors.push(`Path is not a directory: ${value}`);
        }
        break;
    }

    return {
      valid: errors.length === 0,
      errors,
      parameter: param,
      category: categoryKey
    };
  }

  /**
   * Get parameter usage examples
   * @param {string} paramKey - Parameter key
   * @returns {string[]} Array of usage examples
   */
  getParameterExamples(paramKey) {
    const examples = [];
    
    // Find the parameter
    for (const category of Object.values(this.parameters)) {
      const param = category.parameters[paramKey];
      if (param) {
        if (param.example) {
          examples.push(`${param.flag} ${param.example}`);
        }
        if (param.configKey) {
          examples.push(`--${param.configKey}=${param.example || param.default || 'value'}`);
        }
        break;
      }
    }

    return examples;
  }

  /**
   * Get default value for a parameter
   * @param {string} paramKey - Parameter key
   * @returns {string|null} Default value or null if none
   */
  getParameterDefault(paramKey) {
    for (const category of Object.values(this.parameters)) {
      const param = category.parameters[paramKey];
      if (param) {
        return param.default || null;
      }
    }
    return null;
  }
}

module.exports = { ParameterDiscovery };