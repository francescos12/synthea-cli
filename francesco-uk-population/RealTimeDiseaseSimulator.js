#!/usr/bin/env node

/**
 * Real-Time UK Disease Simulator
 * Simplified version that simulates diseases without requiring full Synthea install
 * Uses UK NHS statistics for realistic disease development
 * 1 year simulation = 1 hour real time
 */

const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');

class RealTimeDiseaseSimulator {
  constructor() {
    // Accelerated time: 1 real minute = 1 simulated month
    this.timeConfig = {
      minutesPerMonth: 1,     // 1 real minute = 1 simulated month
      monthsPerYear: 12,      // 12 months = 1 year
      hoursPerYear: 1,        // 1 real hour = 1 simulated year
      cycleDuration: 60000    // 60 seconds = 1 cycle (1 simulated month)
    };

    // Complete UK disease statistics with progression
    this.ukDiseases = {
      // Age-specific annual incidence rates
      incidenceByAge: {
        '0-18': {
          'asthma': { rate: 0.08, severity: 0.3, progression: 0.02, mortality: 1.1 },
          'eczema': { rate: 0.12, severity: 0.2, progression: 0.01, mortality: 1.0 },
          'type1_diabetes': { rate: 0.001, severity: 0.8, progression: 0.05, mortality: 1.5 },
          'adhd': { rate: 0.03, severity: 0.4, progression: 0.0, mortality: 1.0 },
          'autism': { rate: 0.01, severity: 0.6, progression: 0.0, mortality: 1.0 }
        },
        '19-39': {
          'depression': { rate: 0.05, severity: 0.6, progression: 0.03, mortality: 1.2 },
          'anxiety': { rate: 0.08, severity: 0.4, progression: 0.02, mortality: 1.1 },
          'type2_diabetes': { rate: 0.008, severity: 0.5, progression: 0.04, mortality: 1.8 },
          'hypertension': { rate: 0.02, severity: 0.3, progression: 0.02, mortality: 1.3 },
          'obesity': { rate: 0.15, severity: 0.4, progression: 0.01, mortality: 1.2 },
          'ibs': { rate: 0.06, severity: 0.3, progression: 0.01, mortality: 1.0 }
        },
        '40-59': {
          'type2_diabetes': { rate: 0.02, severity: 0.6, progression: 0.05, mortality: 2.0 },
          'hypertension': { rate: 0.08, severity: 0.5, progression: 0.03, mortality: 1.5 },
          'depression': { rate: 0.04, severity: 0.7, progression: 0.02, mortality: 1.3 },
          'arthritis': { rate: 0.06, severity: 0.5, progression: 0.04, mortality: 1.1 },
          'heart_disease': { rate: 0.015, severity: 0.8, progression: 0.06, mortality: 2.5 },
          'cancer': { rate: 0.01, severity: 0.9, progression: 0.08, mortality: 3.0 },
          'copd': { rate: 0.008, severity: 0.7, progression: 0.05, mortality: 2.2 }
        },
        '60-79': {
          'hypertension': { rate: 0.15, severity: 0.6, progression: 0.02, mortality: 1.6 },
          'type2_diabetes': { rate: 0.05, severity: 0.7, progression: 0.04, mortality: 2.2 },
          'heart_disease': { rate: 0.04, severity: 0.8, progression: 0.05, mortality: 2.8 },
          'arthritis': { rate: 0.20, severity: 0.6, progression: 0.03, mortality: 1.2 },
          'copd': { rate: 0.03, severity: 0.8, progression: 0.06, mortality: 2.5 },
          'stroke': { rate: 0.008, severity: 0.9, progression: 0.04, mortality: 3.5 },
          'dementia': { rate: 0.01, severity: 0.8, progression: 0.06, mortality: 2.0 },
          'cancer': { rate: 0.025, severity: 0.8, progression: 0.07, mortality: 3.2 }
        },
        '80+': {
          'dementia': { rate: 0.08, severity: 0.9, progression: 0.08, mortality: 2.5 },
          'hypertension': { rate: 0.25, severity: 0.7, progression: 0.01, mortality: 1.8 },
          'heart_disease': { rate: 0.12, severity: 0.8, progression: 0.04, mortality: 3.0 },
          'arthritis': { rate: 0.35, severity: 0.8, progression: 0.02, mortality: 1.3 },
          'stroke': { rate: 0.02, severity: 0.9, progression: 0.06, mortality: 4.0 },
          'copd': { rate: 0.08, severity: 0.9, progression: 0.05, mortality: 2.8 },
          'cancer': { rate: 0.04, severity: 0.9, progression: 0.06, mortality: 3.5 }
        }
      },

      // Disease complications and interactions
      complications: {
        'type2_diabetes': [
          { condition: 'diabetic_retinopathy', rate: 0.15, delay: 60 },
          { condition: 'diabetic_nephropathy', rate: 0.20, delay: 84 },
          { condition: 'peripheral_neuropathy', rate: 0.25, delay: 48 },
          { condition: 'heart_disease', rate: 0.30, delay: 120 }
        ],
        'hypertension': [
          { condition: 'stroke', rate: 0.08, delay: 60 },
          { condition: 'heart_disease', rate: 0.12, delay: 72 },
          { condition: 'kidney_disease', rate: 0.06, delay: 96 }
        ],
        'heart_disease': [
          { condition: 'heart_attack', rate: 0.20, delay: 24 },
          { condition: 'heart_failure', rate: 0.15, delay: 36 },
          { condition: 'arrhythmia', rate: 0.10, delay: 12 }
        ],
        'copd': [
          { condition: 'respiratory_failure', rate: 0.12, delay: 48 },
          { condition: 'pneumonia', rate: 0.25, delay: 12 },
          { condition: 'lung_cancer', rate: 0.06, delay: 120 }
        ]
      },

      // UK lifestyle risk factors
      riskFactors: {
        'smoking': {
          prevalence: 0.14,
          diseases: {
            'copd': 15.0, 'lung_cancer': 25.0, 'heart_disease': 2.0, 
            'stroke': 2.0, 'bladder_cancer': 4.0
          }
        },
        'obesity': {
          prevalence: 0.28,
          diseases: {
            'type2_diabetes': 7.0, 'hypertension': 2.5, 'heart_disease': 2.0,
            'stroke': 1.8, 'sleep_apnea': 3.0, 'arthritis': 2.0
          }
        },
        'alcohol_excess': {
          prevalence: 0.24,
          diseases: {
            'liver_disease': 8.0, 'hypertension': 1.5, 'depression': 2.0,
            'stroke': 1.4, 'pancreatitis': 5.0
          }
        },
        'sedentary': {
          prevalence: 0.35,
          diseases: {
            'type2_diabetes': 1.8, 'hypertension': 1.4, 'heart_disease': 1.6,
            'depression': 1.5, 'obesity': 2.2
          }
        }
      }
    };

    this.currentCycle = 0;
    this.simulationStart = new Date();
    this.isRunning = false;
  }

  /**
   * Start real-time simulation
   */
  async startRealTimeSimulation(populationFile, outputDir = './live_simulation') {
    console.log(chalk.blue.bold('\n⚡ Francesco\'s Real-Time UK Disease Simulation'));
    console.log(chalk.blue('═'.repeat(70)));
    console.log(chalk.green('⏰ Time Scale: 1 REAL MINUTE = 1 SIMULATED MONTH'));
    console.log(chalk.green('🔄 Continuous: 1 REAL HOUR = 1 SIMULATED YEAR'));
    console.log(chalk.green('🏥 Full UK Disease Development + Progression'));
    console.log(chalk.yellow('📊 Comprehensive Medical Analytics Every 12 Months'));
    console.log(chalk.yellow('📋 Disease-Segregated Analysis & Standard Medical Variables'));
    console.log(chalk.blue('═'.repeat(70)));
    
    // Initialize tracking for comprehensive analytics
    this.yearlyIncidence = {};
    this.epidemiologicalHistory = [];
    this.medicalRecords = new Map(); // Cartelle mediche individuali
    this.recordsDir = path.join(outputDir, 'medical-records');
    
    // Load and prepare population
    await fs.ensureDir(outputDir);
    await fs.ensureDir(this.recordsDir);
    this.population = await this.loadAndInitializePopulation(populationFile);
    this.outputDir = outputDir;
    
    console.log(chalk.yellow(`✅ Loaded ${this.population.length} UK patients`));
    console.log(chalk.cyan('📊 Analytics will be generated every simulated year'));
    console.log(chalk.cyan('📁 Medical reports saved to: medical_report_year_X.json'));
    console.log(chalk.cyan('📝 Human-readable summaries: medical_summary_year_X.txt'));
    console.log(chalk.magenta('🗂️  Individual medical records: medical-records/'));
    
    // Assign lifestyle risk factors
    this.assignLifestyleRiskFactors();
    
    // Initialize medical records for all patients
    await this.initializeMedicalRecords();
    
    console.log(chalk.blue('\n🎬 Starting real-time simulation...'));
    console.log(chalk.gray('Press Ctrl+C to stop simulation'));
    
    this.isRunning = true;
    
    // Setup graceful shutdown
    process.on('SIGINT', async () => {
      console.log(chalk.yellow('\n⏸️  Stopping simulation...'));
      this.isRunning = false;
      await this.generateFinalReport();
      process.exit(0);
    });
    
    // Start simulation loop
    while (this.isRunning) {
      await this.runMonthCycle();
      await this.sleep(this.timeConfig.cycleDuration); // 1 minute = 1 month
    }
  }

  /**
   * Run one month cycle
   */
  async runMonthCycle() {
    this.currentCycle++;
    const simulatedDate = this.getSimulatedDate();
    
    console.log(chalk.cyan(`\n🗓️  Month ${this.currentCycle}: ${simulatedDate.toLocaleDateString('en-GB')}`));
    
    const livingPatients = this.population.filter(p => p.status === 'alive');
    console.log(chalk.gray(`   👥 Living patients: ${livingPatients.length}`));
    
    let events = [];
    
    // 1. Age population by 1 month
    this.agePopulation(livingPatients);
    
    // 2. Generate new diseases
    const newDiseases = await this.generateNewDiseases(livingPatients);
    events.push(...newDiseases);
    
    // 3. Progress existing diseases
    const progressions = await this.progressExistingDiseases(livingPatients);
    events.push(...progressions);
    
    // 4. Generate complications
    const complications = await this.generateComplications(livingPatients);
    events.push(...complications);
    
    // 5. Apply mortality
    const deaths = await this.applyMortality(livingPatients);
    events.push(...deaths);
    
    // 6. Generate births
    const births = await this.generateBirths(livingPatients);
    events.push(...births);
    
    // Log cycle summary
    this.logCycleSummary(events);
    
    // Save monthly snapshot every 12 cycles (1 simulated year)
    if (this.currentCycle % 12 === 0) {
      await this.saveYearlySnapshot();
    }
    
    // Save events
    await this.saveMonthlyEvents(events);
  }

  /**
   * Generate new diseases based on UK statistics
   */
  async generateNewDiseases(patients) {
    const events = [];
    
    for (const patient of patients) {
      const ageGroup = this.getAgeGroup(patient.age);
      const diseases = this.ukDiseases.incidenceByAge[ageGroup];
      
      if (!diseases) continue;
      
      for (const [diseaseName, diseaseInfo] of Object.entries(diseases)) {
        // Skip if patient already has this disease
        if (patient.conditions?.includes(diseaseName)) continue;
        
        // Calculate monthly incidence rate
        let monthlyRate = diseaseInfo.rate / 12;
        
        // Apply lifestyle risk factors
        monthlyRate = this.applyLifestyleRisk(patient, diseaseName, monthlyRate);
        
        // Random disease onset
        if (Math.random() < monthlyRate) {
          if (!patient.conditions) patient.conditions = [];
          patient.conditions.push(diseaseName);
          
          // Initialize disease state
          if (!patient.diseaseStates) patient.diseaseStates = {};
          patient.diseaseStates[diseaseName] = {
            onset: this.currentCycle,
            severity: diseaseInfo.severity * (0.5 + Math.random() * 0.5),
            progression: 0
          };

          // Track for incidence analytics
          this.trackDiseaseIncidence(diseaseName, patient);
          
          events.push({
            type: 'disease_onset',
            cycle: this.currentCycle,
            patientId: patient.id,
            disease: diseaseName,
            severity: patient.diseaseStates[diseaseName].severity,
            patient: `${patient.firstName} ${patient.lastName} (${patient.age}y)`
          });
          
          console.log(chalk.red(`   🏥 ${patient.firstName} ${patient.lastName} (${patient.age}y) developed ${diseaseName.replace(/_/g, ' ')}`));
        }
      }
    }
    
    return events;
  }

  /**
   * Progress existing diseases
   */
  async progressExistingDiseases(patients) {
    const events = [];
    
    for (const patient of patients) {
      if (!patient.conditions) continue;
      
      for (const diseaseName of patient.conditions) {
        const ageGroup = this.getAgeGroup(patient.age);
        const diseaseInfo = this.ukDiseases.incidenceByAge[ageGroup]?.[diseaseName];
        
        if (!diseaseInfo) continue;
        
        const diseaseState = patient.diseaseStates?.[diseaseName];
        if (!diseaseState) continue;
        
        // Progress disease severity
        if (Math.random() < diseaseInfo.progression / 12) { // Monthly progression chance
          diseaseState.progression++;
          diseaseState.severity = Math.min(diseaseState.severity * 1.1, 1.0);
          
          events.push({
            type: 'disease_progression',
            cycle: this.currentCycle,
            patientId: patient.id,
            disease: diseaseName,
            newSeverity: diseaseState.severity,
            progressionLevel: diseaseState.progression,
            patient: `${patient.firstName} ${patient.lastName} (${patient.age}y)`
          });
          
          console.log(chalk.yellow(`   📈 ${patient.firstName} ${patient.lastName}: ${diseaseName.replace(/_/g, ' ')} progressed (severity: ${(diseaseState.severity * 100).toFixed(0)}%)`));
        }
        
        // Update mortality risk
        patient.mortalityRisk = (patient.baseMortalityRisk || this.getBaseMortalityRisk(patient.age)) * diseaseInfo.mortality;
      }
    }
    
    return events;
  }

  /**
   * Generate disease complications
   */
  async generateComplications(patients) {
    const events = [];
    
    for (const patient of patients) {
      if (!patient.conditions) continue;
      
      for (const diseaseName of patient.conditions) {
        const complications = this.ukDiseases.complications[diseaseName];
        if (!complications) continue;
        
        const diseaseState = patient.diseaseStates[diseaseName];
        const monthsSinceOnset = this.currentCycle - diseaseState.onset;
        
        for (const complication of complications) {
          // Check if enough time has passed and complication hasn't occurred
          if (monthsSinceOnset >= complication.delay && 
              !patient.conditions.includes(complication.condition)) {
            
            // Check for complication onset
            if (Math.random() < complication.rate / 12) { // Monthly chance
              patient.conditions.push(complication.condition);
              
              // Initialize complication state
              patient.diseaseStates[complication.condition] = {
                onset: this.currentCycle,
                severity: 0.7 + Math.random() * 0.3, // Complications start more severe
                progression: 0,
                primaryDisease: diseaseName
              };
              
              events.push({
                type: 'complication',
                cycle: this.currentCycle,
                patientId: patient.id,
                primaryDisease: diseaseName,
                complication: complication.condition,
                patient: `${patient.firstName} ${patient.lastName} (${patient.age}y)`
              });
              
              console.log(chalk.magenta(`   ⚡ ${patient.firstName} ${patient.lastName}: ${diseaseName} → ${complication.condition}`));
            }
          }
        }
      }
    }
    
    return events;
  }

  /**
   * Apply lifestyle risk multipliers
   */
  applyLifestyleRisk(patient, disease, baseRate) {
    let adjustedRate = baseRate;
    
    if (!patient.riskFactors) return adjustedRate;
    
    for (const [factor, present] of Object.entries(patient.riskFactors)) {
      if (present && this.ukDiseases.riskFactors[factor]?.diseases[disease]) {
        adjustedRate *= this.ukDiseases.riskFactors[factor].diseases[disease];
      }
    }
    
    return Math.min(adjustedRate, 0.8); // Cap at 80% monthly risk
  }

  /**
   * Apply mortality with disease effects
   */
  async applyMortality(patients) {
    const events = [];
    
    for (const patient of patients) {
      if (!patient.baseMortalityRisk) {
        patient.baseMortalityRisk = this.getBaseMortalityRisk(patient.age);
      }
      
      let monthlyMortalityRisk = patient.baseMortalityRisk / 12;
      
      // Apply disease mortality multipliers
      if (patient.conditions) {
        for (const condition of patient.conditions) {
          const ageGroup = this.getAgeGroup(patient.age);
          const diseaseInfo = this.ukDiseases.incidenceByAge[ageGroup]?.[condition];
          if (diseaseInfo) {
            monthlyMortalityRisk *= diseaseInfo.mortality;
          }
        }
      }
      
      // Apply death
      if (Math.random() < monthlyMortalityRisk) {
        patient.status = 'deceased';
        patient.dateOfDeath = this.getSimulatedDate().toISOString();
        patient.deathCause = this.determineDeathCause(patient);
        
        events.push({
          type: 'death',
          cycle: this.currentCycle,
          patientId: patient.id,
          age: patient.age,
          cause: patient.deathCause,
          conditions: patient.conditions || [],
          patient: `${patient.firstName} ${patient.lastName} (${patient.age}y)`
        });
        
        console.log(chalk.red(`   💀 ${patient.firstName} ${patient.lastName} (${patient.age}y) died: ${patient.deathCause}`));
      }
    }
    
    return events;
  }

  /**
   * Generate births
   */
  async generateBirths(patients) {
    const events = [];
    const fertileWomen = patients.filter(p => 
      p.gender === 'F' && p.age >= 15 && p.age <= 44 && p.status === 'alive'
    );
    
    for (const woman of fertileWomen) {
      const monthlyBirthRate = this.getBirthRate(woman.age) / 12;
      
      if (Math.random() < monthlyBirthRate) {
        const baby = this.generateBaby(woman);
        this.population.push(baby);
        
        events.push({
          type: 'birth',
          cycle: this.currentCycle,
          motherId: woman.id,
          babyId: baby.id,
          motherAge: woman.age,
          patient: `${woman.firstName} ${woman.lastName} (${woman.age}y) → ${baby.firstName}`
        });
        
        console.log(chalk.green(`   👶 ${woman.firstName} ${woman.lastName} (${woman.age}y) gave birth to ${baby.firstName}`));
      }
    }
    
    return events;
  }

  /**
   * Utility functions
   */
  assignLifestyleRiskFactors() {
    for (const patient of this.population) {
      patient.riskFactors = {};
      
      // Assign risk factors based on UK prevalence
      for (const [factor, info] of Object.entries(this.ukDiseases.riskFactors)) {
        patient.riskFactors[factor] = Math.random() < info.prevalence;
      }
    }
    
    // Log risk factors distribution
    const riskSummary = {};
    for (const factor of Object.keys(this.ukDiseases.riskFactors)) {
      riskSummary[factor] = this.population.filter(p => p.riskFactors[factor]).length;
    }
    
    console.log(chalk.blue('\n📊 Lifestyle Risk Factors Assigned:'));
    Object.entries(riskSummary).forEach(([factor, count]) => {
      console.log(chalk.gray(`   ${factor}: ${count} patients (${(count/this.population.length*100).toFixed(1)}%)`));
    });
  }

  agePopulation(patients) {
    for (const patient of patients) {
      patient.ageInMonths = (patient.ageInMonths || patient.age * 12) + 1;
      patient.age = Math.floor(patient.ageInMonths / 12);
    }
  }

  getAgeGroup(age) {
    if (age <= 18) return '0-18';
    if (age <= 39) return '19-39';
    if (age <= 59) return '40-59';
    if (age <= 79) return '60-79';
    return '80+';
  }

  getBaseMortalityRisk(age) {
    if (age < 1) return 0.005;
    if (age < 15) return 0.0002;
    if (age < 25) return 0.0005;
    if (age < 35) return 0.0008;
    if (age < 45) return 0.0015;
    if (age < 55) return 0.003;
    if (age < 65) return 0.008;
    if (age < 75) return 0.02;
    if (age < 85) return 0.06;
    return 0.15;
  }

  getBirthRate(age) {
    if (age < 15 || age > 44) return 0;
    if (age <= 19) return 0.02;
    if (age <= 24) return 0.08;
    if (age <= 29) return 0.12;
    if (age <= 34) return 0.11;
    if (age <= 39) return 0.06;
    return 0.02;
  }

  determineDeathCause(patient) {
    if (!patient.conditions || patient.conditions.length === 0) {
      return 'natural_causes';
    }
    
    // Weight by disease severity
    const seriousDiseases = patient.conditions.filter(c => 
      ['heart_disease', 'stroke', 'cancer', 'copd', 'dementia', 'heart_attack'].includes(c)
    );
    
    if (seriousDiseases.length > 0) {
      return seriousDiseases[Math.floor(Math.random() * seriousDiseases.length)];
    }
    
    return patient.conditions[Math.floor(Math.random() * patient.conditions.length)];
  }

  generateBaby(mother) {
    const genders = ['M', 'F'];
    const firstNames = {
      M: ['Oliver', 'George', 'Noah', 'Arthur', 'Harry', 'Leo', 'Muhammad', 'Jack', 'Charlie', 'Oscar'],
      F: ['Olivia', 'Amelia', 'Isla', 'Ava', 'Grace', 'Sophia', 'Lily', 'Isabella', 'Rosie', 'Aria']
    };
    
    const gender = genders[Math.floor(Math.random() * genders.length)];
    const firstName = firstNames[gender][Math.floor(Math.random() * firstNames[gender].length)];
    
    return {
      id: Math.max(...this.population.map(p => p.id)) + 1,
      firstName: firstName,
      lastName: mother.lastName,
      gender: gender,
      age: 0,
      ageInMonths: 0,
      dateOfBirth: this.getSimulatedDate().toISOString(),
      ethnicity: mother.ethnicity,
      region: mother.region,
      status: 'alive',
      motherId: mother.id,
      baseMortalityRisk: 0.005,
      conditions: [],
      diseaseStates: {},
      riskFactors: {} // Initialize empty, will inherit some genetic risk later
    };
  }

  getSimulatedDate() {
    const startDate = new Date('2026-03-11');
    startDate.setMonth(startDate.getMonth() + this.currentCycle);
    return startDate;
  }

  logCycleSummary(events) {
    const summary = events.reduce((acc, event) => {
      acc[event.type] = (acc[event.type] || 0) + 1;
      return acc;
    }, {});
    
    if (Object.keys(summary).length > 0) {
      const summaryText = Object.entries(summary)
        .map(([type, count]) => `${type}: ${count}`)
        .join(', ');
      console.log(chalk.gray(`   📋 Events: ${summaryText}`));
    }
  }

  async saveMonthlyEvents(events) {
    if (events.length === 0) return;
    
    const eventsFile = path.join(this.outputDir, 'monthly_events.jsonl');
    const eventLines = events.map(event => JSON.stringify(event)).join('\n') + '\n';
    
    await fs.appendFile(eventsFile, eventLines);
    
    // Update medical records for each event
    await this.updateMedicalRecordsForEvents(events);
  }

  /**
   * SISTEMA CARTELLE MEDICHE COMPLETE
   */

  /**
   * Initialize complete medical records for all patients
   */
  async initializeMedicalRecords() {
    console.log(chalk.magenta('\n🗂️  Inizializzando cartelle mediche complete per tutti i cittadini...'));
    
    for (const patient of this.population) {
      await this.createPatientMedicalRecord(patient);
    }
    
    console.log(chalk.green(`✅ ${this.population.length} cartelle mediche inizializzate`));
  }

  /**
   * Create initial medical record for a patient
   */
  async createPatientMedicalRecord(patient) {
    const medicalRecord = {
      // Informazioni Anagrafiche
      personalInfo: {
        id: patient.id,
        firstName: patient.firstName,
        lastName: patient.lastName,
        dateOfBirth: patient.birthDate,
        age: patient.age,
        gender: patient.gender,
        nhsNumber: `NHS-${String(patient.id).padStart(10, '0')}`,
        address: {
          street: `${Math.floor(Math.random() * 999) + 1} ${['High Street', 'Church Lane', 'Main Road', 'Victoria Street', 'Queens Avenue'][Math.floor(Math.random() * 5)]}`,
          city: patient.city || 'London',
          postcode: `${['SW', 'SE', 'NW', 'NE', 'E', 'W', 'N', 'S'][Math.floor(Math.random() * 8)]}${Math.floor(Math.random() * 20) + 1} ${Math.floor(Math.random() * 9)}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`,
          country: 'United Kingdom'
        }
      },

      // Storia Medica Completa
      medicalHistory: {
        allergies: this.generateAllergies(),
        chronicConditions: patient.conditions || [],
        medications: [],
        immunizations: this.generateImmunizations(patient),
        familyHistory: this.generateFamilyHistory(),
        socialHistory: {
          riskFactors: patient.riskFactors || {},
          occupation: this.generateOccupation(patient),
          lifestyle: this.generateLifestyleData(patient)
        }
      },

      // Cronologia Clinica Dettagliata
      clinicalTimeline: [{
        date: new Date().toISOString(),
        type: 'initial_assessment',
        description: 'Cartella medica inizializzata nel sistema',
        provider: 'Sistema Sanitario Nazionale UK',
        location: 'Registro Centrale'
      }],

      // Visite e Controlli
      appointments: [],

      // Risultati di Laboratorio
      labResults: [],

      // Imaging e Diagnostica
      diagnostics: [],

      // Ricoveri Ospedalieri
      hospitalizations: [],

      // Referti e Diagnosi
      diagnoses: {},

      // Farmaci e Trattamenti
      treatments: {
        currentMedications: [],
        pastMedications: [],
        procedures: []
      },

      // Monitoraggio Vital Signs
      vitalSigns: [],

      // Note Cliniche
      clinicalNotes: [],

      // Metadati
      metadata: {
        created: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        recordVersion: '1.0',
        accessLog: []
      }
    };

    // Store in memory and save to file
    this.medicalRecords.set(patient.id, medicalRecord);
    await this.saveMedicalRecordToFile(patient.id, medicalRecord);
  }

  /**
   * Update medical records based on simulation events
   */
  async updateMedicalRecordsForEvents(events) {
    for (const event of events) {
      if (event.patientId) {
        await this.updatePatientMedicalRecord(event);
      }
    }
  }

  /**
   * Update individual patient medical record
   */
  async updatePatientMedicalRecord(event) {
    const record = this.medicalRecords.get(event.patientId);
    if (!record) return;

    const currentDate = new Date().toISOString();
    const simulatedDate = this.getSimulatedDate().toISOString();

    // Add to clinical timeline
    const timelineEntry = {
      date: simulatedDate,
      realDate: currentDate,
      cycle: event.cycle,
      type: event.type,
      description: this.generateEventDescription(event),
      severity: event.severity || 'unknown',
      location: 'Community Healthcare / Simulation'
    };

    record.clinicalTimeline.push(timelineEntry);

    // Handle specific event types
    switch (event.type) {
      case 'new_disease':
        await this.addDiagnosisToRecord(record, event, simulatedDate);
        break;
      case 'disease_progression':
        await this.updateProgressionInRecord(record, event, simulatedDate);
        break;
      case 'complication':
        await this.addComplicationToRecord(record, event, simulatedDate);
        break;
      case 'death':
        await this.addDeathToRecord(record, event, simulatedDate);
        break;
      case 'birth':
        // Per i nuovi nati, creiamo una nuova cartella
        if (event.newPatient) {
          await this.createPatientMedicalRecord(event.newPatient);
        }
        break;
    }

    // Update metadata
    record.metadata.lastUpdated = currentDate;

    // Save updated record
    await this.saveMedicalRecordToFile(event.patientId, record);
  }

  async addDiagnosisToRecord(record, event, date) {
    const diagnosis = {
      condition: event.disease,
      diagnosedDate: date,
      severity: event.severity || 'mild',
      status: 'active',
      icd10Code: this.getICD10Code(event.disease),
      diagnosedBy: 'Dr. Sistema Sanitario',
      location: 'Primary Care'
    };

    if (!record.diagnoses[event.disease]) {
      record.diagnoses[event.disease] = [];
    }
    record.diagnoses[event.disease].push(diagnosis);

    // Add to chronic conditions if applicable
    if (!record.medicalHistory.chronicConditions.includes(event.disease)) {
      record.medicalHistory.chronicConditions.push(event.disease);
    }

    // Generate prescription if needed
    const medication = this.generateMedicationForCondition(event.disease);
    if (medication) {
      record.treatments.currentMedications.push({
        medication: medication,
        startDate: date,
        prescribedBy: 'Dr. Sistema Sanitario',
        dosage: this.generateDosage(medication),
        frequency: this.generateFrequency(medication)
      });
    }

    // Add clinical note
    record.clinicalNotes.push({
      date: date,
      type: 'diagnosis',
      note: `Nuova diagnosi: ${(event.disease || 'unknown').replace(/_/g, ' ')}. Paziente presenta sintomi compatibili con la condizione.`,
      provider: 'Dr. Sistema Sanitario'
    });
  }

  async updateProgressionInRecord(record, event, date) {
    // Update existing diagnosis
    if (record.diagnoses[event.disease]) {
      const latestDiagnosis = record.diagnoses[event.disease][record.diagnoses[event.disease].length - 1];
      latestDiagnosis.severity = event.newSeverity > 0.7 ? 'severe' : event.newSeverity > 0.4 ? 'moderate' : 'mild';
    }

    // Add clinical note
    record.clinicalNotes.push({
      date: date,
      type: 'progression',
      note: `Progressione ${(event.disease || 'unknown').replace(/_/g, ' ')}: livello ${event.progressionLevel || 0}, severità ${Math.round((event.newSeverity || 0) * 100)}%.`,
      provider: 'Dr. Sistema Sanitario'
    });

    // May require medication adjustment
    if ((event.newSeverity || 0) > 0.6) {
      record.clinicalNotes.push({
        date: date,
        type: 'treatment_plan',
        note: `Considerare adeguamento terapeutico per ${(event.disease || 'unknown').replace(/_/g, ' ')} data la progressione.`,
        provider: 'Dr. Sistema Sanitario'
      });
    }
  }

  async addComplicationToRecord(record, event, date) {
    // Add new complication diagnosis
    await this.addDiagnosisToRecord(record, { 
      disease: event.complication, 
      severity: 0.7 // Complications start more severe 
    }, date);

    // Add specific note about complication
    record.clinicalNotes.push({
      date: date,
      type: 'complication',
      note: `Complicazione sviluppata: ${(event.complication || 'unknown').replace(/_/g, ' ')} secondaria a ${(event.primaryDisease || 'unknown').replace(/_/g, ' ')}.`,
      provider: 'Dr. Sistema Sanitario',
      priority: 'urgent'
    });

    // May require specialist referral
    record.clinicalNotes.push({
      date: date,
      type: 'referral',
      note: `Consigliata valutazione specialistica per gestione complicazione ${(event.complication || 'unknown').replace(/_/g, ' ')}.`,
      provider: 'Dr. Sistema Sanitario'
    });
  }

  async addDeathToRecord(record, event, date) {
    // Update patient status
    record.personalInfo.status = 'deceased';
    record.personalInfo.dateOfDeath = date;
    record.personalInfo.causeOfDeath = event.cause || 'Natural causes';

    // Final clinical note
    record.clinicalNotes.push({
      date: date,
      type: 'death',
      note: `Paziente deceduto. Causa: ${event.cause || 'cause naturali'}.`,
      provider: 'Dr. Sistema Sanitario',
      final: true
    });

    // Close active treatments
    record.treatments.currentMedications.forEach(med => {
      med.endDate = date;
      med.reason = 'Patient deceased';
    });
  }

  /**
   * Save medical record to individual file
   */
  async saveMedicalRecordToFile(patientId, record) {
    const fileName = `patient_${patientId}_medical_record.json`;
    const filePath = path.join(this.recordsDir, fileName);
    
    await fs.writeJson(filePath, record, { spaces: 2 });
    
    // Also create a human-readable summary
    await this.generateReadableMedicalSummary(patientId, record);
  }

  /**
   * Generate human-readable medical summary
   */
  async generateReadableMedicalSummary(patientId, record) {
    const summary = `
CARTELLA CLINICA - SISTEMA SANITARIO NAZIONALE UK
===============================================

PAZIENTE: ${record.personalInfo.firstName} ${record.personalInfo.lastName}
NHS Number: ${record.personalInfo.nhsNumber}
Data di nascita: ${new Date(record.personalInfo.dateOfBirth).toLocaleDateString('it-IT')}
Età: ${record.personalInfo.age} anni
Sesso: ${record.personalInfo.gender === 'M' ? 'Maschio' : 'Femmina'}
Indirizzo: ${record.personalInfo.address.street}, ${record.personalInfo.address.city}, ${record.personalInfo.address.postcode}

CONDIZIONI CRONICHE ATTIVE:
${(record.medicalHistory.chronicConditions || []).map(condition => `• ${(condition || '').replace(/_/g, ' ')}`).join('\n') || 'Nessuna'}

FARMACI ATTUALI:
${(record.treatments.currentMedications || []).map(med => `• ${med.medication || 'Unknown'} - ${med.dosage || ''} ${med.frequency || ''}`).join('\n') || 'Nessuno'}

FATTORI DI RISCHIO:
${Object.entries(record.medicalHistory.socialHistory.riskFactors || {})
  .filter(([key, value]) => value)
  .map(([key]) => `• ${(key || '').replace(/_/g, ' ')}`)
  .join('\n') || 'Nessuno'}

CRONOLOGIA CLINICA RECENTE:
${(record.clinicalTimeline || []).slice(-10).map(entry => 
  `${new Date(entry.date).toLocaleDateString('it-IT')} - ${entry.description || 'N/A'}`
).join('\n')}

DIAGNOSI COMPLETE:
${Object.entries(record.diagnoses || {}).map(([condition, diagnoses]) => 
  `• ${(condition || '').replace(/_/g, ' ')}: ${(diagnoses || []).length} episodi`
).join('\n') || 'Nessuna diagnosi'}

Cartella aggiornata il: ${new Date(record.metadata.lastUpdated).toLocaleDateString('it-IT')}
`;

    const summaryPath = path.join(this.recordsDir, `patient_${patientId}_summary.txt`);
    await fs.writeFile(summaryPath, summary);
  }

  /**
   * FUNZIONI HELPER PER CARTELLE MEDICHE
   */

  generateAllergies() {
    const commonAllergies = ['penicillin', 'nuts', 'shellfish', 'latex', 'pollen', 'dust_mites'];
    const allergies = [];
    
    // 15% chance of having allergies
    if (Math.random() < 0.15) {
      const numAllergies = Math.random() < 0.7 ? 1 : Math.floor(Math.random() * 3) + 1;
      for (let i = 0; i < numAllergies; i++) {
        const allergy = commonAllergies[Math.floor(Math.random() * commonAllergies.length)];
        if (!allergies.includes(allergy)) {
          allergies.push(allergy);
        }
      }
    }
    
    return allergies;
  }

  generateImmunizations(patient) {
    const standardUKVaccines = [
      { vaccine: 'MMR', date: '1 year', status: 'completed' },
      { vaccine: 'DPT', date: '6 months', status: 'completed' },
      { vaccine: 'Polio', date: '6 months', status: 'completed' },
      { vaccine: 'Hepatitis B', date: '2 months', status: 'completed' }
    ];

    if (patient.age >= 65) {
      standardUKVaccines.push({ vaccine: 'Flu (Annual)', date: 'yearly', status: 'current' });
      standardUKVaccines.push({ vaccine: 'Pneumonia', date: '65 years', status: 'completed' });
    }

    return standardUKVaccines;
  }

  generateFamilyHistory() {
    const conditions = ['heart_disease', 'diabetes', 'cancer', 'hypertension', 'stroke'];
    const relatives = ['father', 'mother', 'paternal_grandfather', 'maternal_grandmother'];
    const familyHistory = {};

    // 40% chance of family history
    if (Math.random() < 0.4) {
      const numConditions = Math.floor(Math.random() * 2) + 1;
      for (let i = 0; i < numConditions; i++) {
        const condition = conditions[Math.floor(Math.random() * conditions.length)];
        const relative = relatives[Math.floor(Math.random() * relatives.length)];
        familyHistory[relative] = familyHistory[relative] || [];
        familyHistory[relative].push(condition);
      }
    }

    return familyHistory;
  }

  generateOccupation(patient) {
    const occupations = [
      'Office Worker', 'Teacher', 'Healthcare Worker', 'Retail Assistant', 'Engineer',
      'Construction Worker', 'Driver', 'Manager', 'Student', 'Retired', 'Unemployed',
      'Self-employed', 'Public Servant', 'Artist', 'Technician'
    ];
    
    if (patient.age < 16) return 'Student';
    if (patient.age >= 65) return 'Retired';
    
    return occupations[Math.floor(Math.random() * occupations.length)];
  }

  generateLifestyleData(patient) {
    return {
      exercise: ['Sedentary', 'Light', 'Moderate', 'Active'][Math.floor(Math.random() * 4)],
      diet: ['Poor', 'Average', 'Good', 'Excellent'][Math.floor(Math.random() * 4)],
      sleepHours: Math.floor(Math.random() * 4) + 6, // 6-9 hours
      stressLevel: ['Low', 'Moderate', 'High'][Math.floor(Math.random() * 3)],
      socialSupport: ['Poor', 'Average', 'Good', 'Excellent'][Math.floor(Math.random() * 4)]
    };
  }

  getICD10Code(disease) {
    const icd10Codes = {
      'hypertension': 'I10',
      'type2_diabetes': 'E11',
      'heart_disease': 'I25',
      'depression': 'F32',
      'anxiety': 'F41',
      'copd': 'J44',
      'asthma': 'J45',
      'arthritis': 'M19',
      'cancer': 'C80',
      'stroke': 'I64',
      'dementia': 'F03',
      'obesity': 'E66'
    };
    
    return icd10Codes[disease] || 'Z00';
  }

  generateMedicationForCondition(condition) {
    const medications = {
      'hypertension': ['Lisinopril', 'Amlodipine', 'Losartan'],
      'type2_diabetes': ['Metformin', 'Gliclazide', 'Insulin'],
      'heart_disease': ['Atorvastatin', 'Aspirin', 'Bisoprolol'],
      'depression': ['Sertraline', 'Citalopram', 'Fluoxetine'],
      'anxiety': ['Diazepam', 'Propranolol', 'Sertraline'],
      'copd': ['Salbutamol', 'Tiotropium', 'Prednisolone'],
      'asthma': ['Salbutamol', 'Beclometasone', 'Montelukast'],
      'arthritis': ['Ibuprofen', 'Paracetamol', 'Naproxen']
    };

    const meds = medications[condition];
    return meds ? meds[Math.floor(Math.random() * meds.length)] : null;
  }

  generateDosage(medication) {
    const dosages = {
      'Lisinopril': '10mg',
      'Amlodipine': '5mg',
      'Metformin': '500mg',
      'Sertraline': '50mg',
      'Aspirin': '75mg',
      'Salbutamol': '100mcg',
      'Ibuprofen': '400mg',
      'Paracetamol': '500mg'
    };
    
    return dosages[medication] || '1 tablet';
  }

  generateFrequency(medication) {
    const frequencies = [
      'Once daily',
      'Twice daily', 
      'Three times daily',
      'As needed',
      'Every 12 hours',
      'Before meals'
    ];
    
    return frequencies[Math.floor(Math.random() * frequencies.length)];
  }

  generateEventDescription(event) {
    switch (event.type) {
      case 'new_disease':
        return `Nuova diagnosi: ${(event.disease || 'unknown').replace(/_/g, ' ')}`;
      case 'disease_progression':
        return `Progressione di ${(event.disease || 'unknown').replace(/_/g, ' ')} (severità ${Math.round((event.newSeverity || 0) * 100)}%)`;
      case 'complication':
        return `Complicazione da ${(event.primaryDisease || 'unknown').replace(/_/g, ' ')}: ${(event.complication || 'unknown').replace(/_/g, ' ')}`;
      case 'death':
        return `Decesso - causa: ${event.cause || 'cause naturali'}`;
      case 'birth':
        return `Nascita registrata nel sistema`;
      default:
        return `Evento medico: ${event.type}`;
    }
  }

  /**
   * SISTEMA DI CONSULTAZIONE CARTELLE
   */

  /**
   * Get complete medical record for a patient
   */
  async getPatientMedicalRecord(patientId) {
    return this.medicalRecords.get(patientId);
  }

  /**
   * Search patients by various criteria
   */
  async searchPatients(criteria) {
    const results = [];
    
    for (const [patientId, record] of this.medicalRecords) {
      if (this.matchesCriteria(record, criteria)) {
        results.push({
          id: patientId,
          name: `${record.personalInfo.firstName} ${record.personalInfo.lastName}`,
          age: record.personalInfo.age,
          conditions: record.medicalHistory.chronicConditions,
          lastUpdated: record.metadata.lastUpdated
        });
      }
    }
    
    return results;
  }

  matchesCriteria(record, criteria) {
    if (criteria.condition) {
      if (!record.medicalHistory.chronicConditions.includes(criteria.condition)) {
        return false;
      }
    }
    
    if (criteria.ageRange) {
      const age = record.personalInfo.age;
      if (age < criteria.ageRange.min || age > criteria.ageRange.max) {
        return false;
      }
    }
    
    if (criteria.gender && record.personalInfo.gender !== criteria.gender) {
      return false;
    }
    
    return true;
  }

  /**
   * Generate medical records index
   */
  async generateMedicalRecordsIndex() {
    const index = {
      totalRecords: this.medicalRecords.size,
      lastGenerated: new Date().toISOString(),
      statistics: {
        conditions: {},
        ageGroups: { '0-18': 0, '19-39': 0, '40-59': 0, '60-79': 0, '80+': 0 },
        medications: {}
      },
      patients: []
    };

    for (const [patientId, record] of this.medicalRecords) {
      // Count conditions
      record.medicalHistory.chronicConditions.forEach(condition => {
        index.statistics.conditions[condition] = (index.statistics.conditions[condition] || 0) + 1;
      });

      // Count age groups
      const age = record.personalInfo.age;
      if (age <= 18) index.statistics.ageGroups['0-18']++;
      else if (age <= 39) index.statistics.ageGroups['19-39']++;
      else if (age <= 59) index.statistics.ageGroups['40-59']++;
      else if (age <= 79) index.statistics.ageGroups['60-79']++;
      else index.statistics.ageGroups['80+']++;

      // Count medications
      record.treatments.currentMedications.forEach(med => {
        index.statistics.medications[med.medication] = (index.statistics.medications[med.medication] || 0) + 1;
      });

      // Add patient summary
      index.patients.push({
        id: patientId,
        name: `${record.personalInfo.firstName} ${record.personalInfo.lastName}`,
        nhsNumber: record.personalInfo.nhsNumber,
        age: record.personalInfo.age,
        gender: record.personalInfo.gender,
        conditionsCount: record.medicalHistory.chronicConditions.length,
        medicationsCount: record.treatments.currentMedications.length,
        lastUpdated: record.metadata.lastUpdated,
        filePath: `patient_${patientId}_medical_record.json`
      });
    }

    // Save index
    const indexPath = path.join(this.recordsDir, 'medical_records_index.json');
    await fs.writeJson(indexPath, index, { spaces: 2 });

    // Generate human-readable index
    await this.generateReadableIndex(index);
    
    return index;
  }

  async generateReadableIndex(index) {
    const readableIndex = `
INDICE CARTELLE MEDICHE - SISTEMA SANITARIO NAZIONALE UK
========================================================

STATISTICHE GENERALI:
• Totale cartelle: ${index.totalRecords}
• Generato il: ${new Date(index.lastGenerated).toLocaleDateString('it-IT')}

DISTRIBUZIONE PER ETÀ:
${Object.entries(index.statistics.ageGroups).map(([age, count]) => 
  `• ${age} anni: ${count} pazienti`).join('\n')}

CONDIZIONI PIÙ COMUNI:
${Object.entries(index.statistics.conditions)
  .sort(([,a], [,b]) => b - a)
  .slice(0, 10)
  .map(([condition, count]) => `• ${condition.replace(/_/g, ' ')}: ${count} pazienti`)
  .join('\n')}

FARMACI PIÙ PRESCRITTI:
${Object.entries(index.statistics.medications)
  .sort(([,a], [,b]) => b - a)
  .slice(0, 10)
  .map(([medication, count]) => `• ${medication}: ${count} pazienti`)
  .join('\n')}

ISTRUZIONI PER CONSULTAZIONE:
• File delle cartelle: medical-records/patient_[ID]_medical_record.json
• Riassunti leggibili: medical-records/patient_[ID]_summary.txt
• Indice completo: medical-records/medical_records_index.json
`;

    const indexPath = path.join(this.recordsDir, 'medical_records_index.txt');
    await fs.writeFile(indexPath, readableIndex);
  }

  async saveYearlySnapshot() {
    const year = Math.floor(this.currentCycle / 12);
    const snapshotDir = path.join(this.outputDir, 'snapshots');
    await fs.ensureDir(snapshotDir);
    
    const living = this.population.filter(p => p.status === 'alive');
    const deceased = this.population.filter(p => p.status === 'deceased');
    
    // Generate comprehensive medical analytics
    const analytics = await this.generateComprehensiveMedicalAnalytics(living, deceased, year);
    
    const snapshot = {
      year: year,
      cycle: this.currentCycle,
      date: this.getSimulatedDate().toISOString(),
      analytics: analytics,
      population: this.population
    };
    
    await fs.writeJson(
      path.join(snapshotDir, `year_${year.toString().padStart(2, '0')}.json`),
      snapshot,
      { spaces: 2 }
    );
    
    // Generate detailed annual medical report
    await this.generateAnnualMedicalReport(analytics, year);
    
    // Generate comprehensive medical records index
    await this.generateMedicalRecordsIndex();
    
    console.log(chalk.blue(`\n📸 Year ${year} completed - Population: ${living.length} alive`));
    console.log(chalk.blue(`   🏥 Top diseases: ${Object.entries(analytics.diseaseAnalysis.prevalence).slice(0, 3).map(([d, c]) => `${d}: ${c.cases}`).join(', ')}`));
    console.log(chalk.green(`   📊 Annual medical report saved: medical_report_year_${year}.json`));
    console.log(chalk.magenta(`   🗂️  Medical records updated: ${this.medicalRecords.size} cartelle complete`));
  }

  async generateComprehensiveMedicalAnalytics(living, deceased, year) {
    const totalPopulation = living.length + deceased.length;
    
    return {
      // 1. Population Demographics
      demographics: {
        total: {
          population: totalPopulation,
          living: living.length,
          deceased: deceased.length,
          mortalityRate: (deceased.length / totalPopulation * 100).toFixed(2) + '%'
        },
        age: this.analyzeByAgeGroups(living),
        gender: this.analyzeByGender(living),
        ethnicity: this.analyzeByEthnicity(living),
        geography: this.analyzeByRegion(living)
      },

      // 2. Disease Analysis (by type and progression)
      diseaseAnalysis: {
        prevalence: this.analyzeDiseasePrevalence(living),
        incidence: this.analyzeDiseaseIncidence(year),
        progression: this.analyzeDiseaseProgression(living),
        complications: this.analyzeDiseaseComplications(living),
        byCategory: this.analyzeDiseasesByCategory(living)
      },

      // 3. Risk Factors Analysis
      riskFactors: {
        lifestyle: this.analyzeLifestyleFactors(living),
        cardiovascular: this.analyzeCardiovascularRisk(living),
        diabetic: this.analyzeDiabeticRisk(living),
        cancer: this.analyzeCancerRisk(living)
      },

      // 4. Mortality Analysis
      mortality: {
        overall: this.analyzeMortality(deceased),
        byCause: this.analyzeMortalityByCause(deceased),
        byAge: this.analyzeMortalityByAge(deceased),
        byGender: this.analyzeMortalityByGender(deceased),
        diseaseSpecific: this.analyzeDiseaseSpecificMortality(deceased)
      },

      // 5. Healthcare Utilization
      healthcare: {
        admissions: this.analyzeHospitalizations(living),
        chronicCare: this.analyzeChronicCareNeeds(living),
        emergencyVisits: this.analyzeEmergencyVisits(living),
        preventiveCare: this.analyzePreventiveCare(living)
      },

      // 6. Public Health Metrics
      publicHealth: {
        diseaseLoad: this.calculateDiseaseLoad(living),
        healthyLifeExpectancy: this.calculateHealthyLifeExpectancy(living),
        qualityAdjustedLifeYears: this.calculateQALY(living),
        epidemiologicalTrends: this.analyzeEpidemiologicalTrends(year)
      }
    };
  }

  // Demographic Analysis Methods
  analyzeByAgeGroups(population) {
    const ageGroups = {
      '0-17': 0, '18-29': 0, '30-44': 0, '45-64': 0, '65-79': 0, '80+': 0
    };
    
    population.forEach(p => {
      if (p.age <= 17) ageGroups['0-17']++;
      else if (p.age <= 29) ageGroups['18-29']++;
      else if (p.age <= 44) ageGroups['30-44']++;
      else if (p.age <= 64) ageGroups['45-64']++;
      else if (p.age <= 79) ageGroups['65-79']++;
      else ageGroups['80+']++;
    });

    // Calculate percentages and disease prevalence per age group
    const total = population.length;
    const analysis = {};
    for (const [group, count] of Object.entries(ageGroups)) {
      const groupPopulation = population.filter(p => {
        if (group === '0-17') return p.age <= 17;
        if (group === '18-29') return p.age > 17 && p.age <= 29;
        if (group === '30-44') return p.age > 29 && p.age <= 44;
        if (group === '45-64') return p.age > 44 && p.age <= 64;
        if (group === '65-79') return p.age > 64 && p.age <= 79;
        return p.age > 79;
      });

      analysis[group] = {
        count: count,
        percentage: ((count / total) * 100).toFixed(1) + '%',
        averageAge: groupPopulation.length > 0 ? 
          (groupPopulation.reduce((sum, p) => sum + p.age, 0) / groupPopulation.length).toFixed(1) : 0,
        diseasePrevalence: this.calculateDiseasePrevalence(groupPopulation),
        topConditions: Object.entries(this.calculateDiseasePrevalence(groupPopulation))
          .sort(([,a], [,b]) => b - a).slice(0, 3).map(([disease, count]) => ({ disease, count }))
      };
    }
    
    return analysis;
  }

  analyzeByGender(population) {
    const male = population.filter(p => p.gender === 'M');
    const female = population.filter(p => p.gender === 'F');
    
    return {
      male: {
        count: male.length,
        percentage: ((male.length / population.length) * 100).toFixed(1) + '%',
        averageAge: male.length > 0 ? (male.reduce((sum, p) => sum + p.age, 0) / male.length).toFixed(1) : 0,
        diseasePrevalence: this.calculateDiseasePrevalence(male),
        topConditions: Object.entries(this.calculateDiseasePrevalence(male))
          .sort(([,a], [,b]) => b - a).slice(0, 5).map(([disease, count]) => ({ disease, count }))
      },
      female: {
        count: female.length,
        percentage: ((female.length / population.length) * 100).toFixed(1) + '%',
        averageAge: female.length > 0 ? (female.reduce((sum, p) => sum + p.age, 0) / female.length).toFixed(1) : 0,
        diseasePrevalence: this.calculateDiseasePrevalence(female),
        topConditions: Object.entries(this.calculateDiseasePrevalence(female))
          .sort(([,a], [,b]) => b - a).slice(0, 5).map(([disease, count]) => ({ disease, count }))
      }
    };
  }

  analyzeByEthnicity(population) {
    const ethnicityGroups = {};
    population.forEach(p => {
      const ethnicity = p.ethnicity || p.race || 'Unknown';
      ethnicityGroups[ethnicity] = (ethnicityGroups[ethnicity] || []);
      ethnicityGroups[ethnicity].push(p);
    });

    const analysis = {};
    for (const [ethnicity, group] of Object.entries(ethnicityGroups)) {
      analysis[ethnicity] = {
        count: group.length,
        percentage: ((group.length / population.length) * 100).toFixed(1) + '%',
        averageAge: (group.reduce((sum, p) => sum + p.age, 0) / group.length).toFixed(1),
        diseasePrevalence: this.calculateDiseasePrevalence(group),
        topConditions: Object.entries(this.calculateDiseasePrevalence(group))
          .sort(([,a], [,b]) => b - a).slice(0, 3).map(([disease, count]) => ({ disease, count }))
      };
    }
    
    return analysis;
  }

  analyzeByRegion(population) {
    const regionGroups = {};
    population.forEach(p => {
      const region = p.region || p.address?.state || p.address?.city || 'Unknown';
      regionGroups[region] = (regionGroups[region] || []);
      regionGroups[region].push(p);
    });

    const analysis = {};
    for (const [region, group] of Object.entries(regionGroups)) {
      analysis[region] = {
        count: group.length,
        percentage: ((group.length / population.length) * 100).toFixed(1) + '%',
        averageAge: (group.reduce((sum, p) => sum + p.age, 0) / group.length).toFixed(1),
        diseasePrevalence: this.calculateDiseasePrevalence(group)
      };
    }
    
    return analysis;
  }

  // Disease Analysis Methods
  analyzeDiseasePrevalence(population) {
    const diseases = {};
    for (const patient of population) {
      if (patient.conditions) {
        for (const condition of patient.conditions) {
          diseases[condition] = (diseases[condition] || 0) + 1;
        }
      }
    }
    
    // Calculate prevalence rates per 1000 population
    const prevalenceRates = {};
    for (const [disease, count] of Object.entries(diseases)) {
      prevalenceRates[disease] = {
        cases: count,
        prevalenceRate: ((count / population.length) * 1000).toFixed(2),
        percentage: ((count / population.length) * 100).toFixed(2) + '%'
      };
    }
    
    return prevalenceRates;
  }

  analyzeDiseaseIncidence(year) {
    // Return new disease cases this year with detailed breakdown
    const incidenceData = this.yearlyIncidence[year] || {};
    
    const analysis = {};
    Object.entries(incidenceData).forEach(([disease, data]) => {
      analysis[disease] = {
        newCases: data.totalCases,
        incidenceRate: ((data.totalCases / this.population.filter(p => p.status === 'alive').length) * 1000).toFixed(2),
        byAgeGroup: data.ageGroups,
        byGender: data.gender,
        associatedRiskFactors: data.riskFactors
      };
    });
    
    return analysis;
  }

  analyzeDiseaseProgression(population) {
    const progression = {};
    
    population.forEach(patient => {
      if (patient.diseaseStates) {
        Object.entries(patient.diseaseStates).forEach(([disease, state]) => {
          if (!progression[disease]) {
            progression[disease] = {
              mild: 0, moderate: 0, severe: 0, critical: 0,
              averageSeverity: 0, totalCases: 0
            };
          }
          
          progression[disease].totalCases++;
          if (state.severity <= 0.25) progression[disease].mild++;
          else if (state.severity <= 0.5) progression[disease].moderate++;
          else if (state.severity <= 0.75) progression[disease].severe++;
          else progression[disease].critical++;
          
          progression[disease].averageSeverity += state.severity;
        });
      }
    });

    // Calculate averages
    Object.values(progression).forEach(disease => {
      if (disease.totalCases > 0) {
        disease.averageSeverity = (disease.averageSeverity / disease.totalCases).toFixed(3);
      }
    });

    return progression;
  }

  analyzeDiseaseComplications(population) {
    const complications = {};
    
    population.forEach(patient => {
      if (patient.conditions && patient.conditions.length > 1) {
        patient.conditions.forEach(primary => {
          if (!complications[primary]) complications[primary] = {};
          patient.conditions.forEach(secondary => {
            if (primary !== secondary) {
              complications[primary][secondary] = (complications[primary][secondary] || 0) + 1;
            }
          });
        });
      }
    });

    return complications;
  }

  analyzeDiseasesByCategory(population) {
    const categories = {
      cardiovascular: ['hypertension', 'heart_disease', 'stroke', 'heart_attack', 'high_cholesterol'],
      metabolic: ['type_2_diabetes', 'type_1_diabetes', 'obesity', 'metabolic_syndrome'],
      respiratory: ['asthma', 'copd', 'pneumonia', 'lung_cancer'],
      mental_health: ['depression', 'anxiety', 'bipolar_disorder', 'ptsd'],
      cancer: ['breast_cancer', 'lung_cancer', 'prostate_cancer', 'colon_cancer'],
      infectious: ['pneumonia', 'influenza', 'covid_19', 'tuberculosis'],
      chronic: ['arthritis', 'chronic_pain', 'fibromyalgia', 'autoimmune']
    };

    const analysis = {};
    
    Object.entries(categories).forEach(([category, diseases]) => {
      const affectedPatients = population.filter(patient => 
        patient.conditions && patient.conditions.some(condition => 
          diseases.some(disease => condition.toLowerCase().includes(disease.toLowerCase()))
        )
      );

      analysis[category] = {
        affected: affectedPatients.length,
        prevalence: ((affectedPatients.length / population.length) * 100).toFixed(2) + '%',
        averageAge: affectedPatients.length > 0 ? 
          (affectedPatients.reduce((sum, p) => sum + p.age, 0) / affectedPatients.length).toFixed(1) : 0,
        genderDistribution: {
          male: affectedPatients.filter(p => p.gender === 'M').length,
          female: affectedPatients.filter(p => p.gender === 'F').length
        }
      };
    });

    return analysis;
  }

  // Risk Factor Analysis Methods
  analyzeLifestyleFactors(population) {
    const factors = {
      smoking: 0, obesity: 0, excessive_alcohol: 0, sedentary: 0, poor_diet: 0
    };

    population.forEach(patient => {
      if (patient.riskFactors && Array.isArray(patient.riskFactors)) {
        Object.keys(factors).forEach(factor => {
          if (patient.riskFactors.includes(factor)) {
            factors[factor]++;
          }
        });
      }
    });

    const analysis = {};
    Object.entries(factors).forEach(([factor, count]) => {
      analysis[factor] = {
        affected: count,
        percentage: ((count / population.length) * 100).toFixed(1) + '%',
        associatedDiseases: this.getDiseasesAssociatedWithRiskFactor(population, factor)
      };
    });

    return analysis;
  }

  analyzeCardiovascularRisk(population) {
    const highRisk = population.filter(p => 
      p.age > 45 && (
        (p.riskFactors && Array.isArray(p.riskFactors) && p.riskFactors.includes('smoking')) ||
        (p.riskFactors && Array.isArray(p.riskFactors) && p.riskFactors.includes('obesity')) ||
        p.conditions?.includes('hypertension') ||
        p.conditions?.includes('high_cholesterol')
      )
    );

    return {
      highRiskCount: highRisk.length,
      percentage: ((highRisk.length / population.length) * 100).toFixed(1) + '%',
      averageAge: highRisk.length > 0 ? 
        (highRisk.reduce((sum, p) => sum + p.age, 0) / highRisk.length).toFixed(1) : 0
    };
  }

  analyzeDiabeticRisk(population) {
    const highRisk = population.filter(p => 
      p.age > 35 && (
        (p.riskFactors && Array.isArray(p.riskFactors) && p.riskFactors.includes('obesity')) ||
        (p.riskFactors && Array.isArray(p.riskFactors) && p.riskFactors.includes('poor_diet')) ||
        (p.riskFactors && Array.isArray(p.riskFactors) && p.riskFactors.includes('sedentary')) ||
        p.conditions?.includes('hypertension')
      )
    );

    return {
      highRiskCount: highRisk.length,
      percentage: ((highRisk.length / population.length) * 100).toFixed(1) + '%',
      diabeticCases: population.filter(p => 
        p.conditions?.some(c => c.includes('diabetes'))).length
    };
  }

  analyzeCancerRisk(population) {
    const highRisk = population.filter(p => 
      p.age > 50 || 
      (p.riskFactors && Array.isArray(p.riskFactors) && p.riskFactors.includes('smoking')) ||
      (p.riskFactors && Array.isArray(p.riskFactors) && p.riskFactors.includes('excessive_alcohol'))
    );

    return {
      highRiskCount: highRisk.length,
      percentage: ((highRisk.length / population.length) * 100).toFixed(1) + '%',
      cancerCases: population.filter(p => 
        p.conditions?.some(c => c.includes('cancer'))).length
    };
  }

  // Mortality Analysis Methods
  analyzeMortality(deceased) {
    if (deceased.length === 0) return { totalDeaths: 0 };

    const averageAgeAtDeath = deceased.reduce((sum, p) => sum + p.age, 0) / deceased.length;
    
    return {
      totalDeaths: deceased.length,
      averageAgeAtDeath: averageAgeAtDeath.toFixed(1),
      genderDistribution: {
        male: deceased.filter(p => p.gender === 'M').length,
        female: deceased.filter(p => p.gender === 'F').length
      }
    };
  }

  analyzeMortalityByCause(deceased) {
    const causes = {};
    deceased.forEach(p => {
      const cause = p.deathCause || 'Unknown';
      causes[cause] = (causes[cause] || 0) + 1;
    });
    
    return Object.entries(causes)
      .sort(([,a], [,b]) => b - a)
      .reduce((acc, [cause, count]) => {
        acc[cause] = {
          deaths: count,
          percentage: ((count / deceased.length) * 100).toFixed(1) + '%'
        };
        return acc;
      }, {});
  }

  analyzeMortalityByAge(deceased) {
    const ageGroups = { '0-17': 0, '18-44': 0, '45-64': 0, '65-79': 0, '80+': 0 };
    
    deceased.forEach(p => {
      if (p.age <= 17) ageGroups['0-17']++;
      else if (p.age <= 44) ageGroups['18-44']++;
      else if (p.age <= 64) ageGroups['45-64']++;
      else if (p.age <= 79) ageGroups['65-79']++;
      else ageGroups['80+']++;
    });

    return ageGroups;
  }

  analyzeMortalityByGender(deceased) {
    return {
      male: deceased.filter(p => p.gender === 'M').length,
      female: deceased.filter(p => p.gender === 'F').length
    };
  }

  analyzeDiseaseSpecificMortality(deceased) {
    const diseases = {};
    
    deceased.forEach(p => {
      if (p.conditions) {
        p.conditions.forEach(condition => {
          diseases[condition] = (diseases[condition] || 0) + 1;
        });
      }
    });

    return diseases;
  }

  // Healthcare Utilization Methods
  analyzeHospitalizations(population) {
    const hospitalized = population.filter(p => 
      p.diseaseStates && Object.values(p.diseaseStates).some(state => state.severity > 0.7)
    );

    return {
      currentlyHospitalized: hospitalized.length,
      percentage: ((hospitalized.length / population.length) * 100).toFixed(1) + '%'
    };
  }

  analyzeChronicCareNeeds(population) {
    const chronicDiseases = ['diabetes', 'hypertension', 'heart_disease', 'copd', 'arthritis'];
    const chronicPatients = population.filter(p => 
      p.conditions && p.conditions.some(condition => 
        chronicDiseases.some(cd => condition.toLowerCase().includes(cd))
      )
    );

    return {
      chronicCarePatients: chronicPatients.length,
      percentage: ((chronicPatients.length / population.length) * 100).toFixed(1) + '%'
    };
  }

  analyzeEmergencyVisits(population) {
    const highSeverity = population.filter(p => 
      p.diseaseStates && Object.values(p.diseaseStates).some(state => state.severity > 0.8)
    );

    return {
      emergencyVisits: highSeverity.length,
      percentage: ((highSeverity.length / population.length) * 100).toFixed(1) + '%'
    };
  }

  analyzePreventiveCare(population) {
    const needsScreening = population.filter(p => 
      (p.age > 40 && p.gender === 'F') || // Breast/cervical cancer screening
      (p.age > 50) || // Colon cancer screening
      (p.age > 65) // General elderly screening
    );

    return {
      needsScreening: needsScreening.length,
      percentage: ((needsScreening.length / population.length) * 100).toFixed(1) + '%'
    };
  }

  // Public Health Metrics
  calculateDiseaseLoad(population) {
    return population.reduce((sum, patient) => {
      return sum + (patient.conditions?.length || 0);
    }, 0);
  }

  calculateHealthyLifeExpectancy(population) {
    const healthyPatients = population.filter(p => !p.conditions || p.conditions.length === 0);
    return {
      healthyCount: healthyPatients.length,
      percentage: ((healthyPatients.length / population.length) * 100).toFixed(1) + '%',
      averageAge: healthyPatients.length > 0 ? 
        (healthyPatients.reduce((sum, p) => sum + p.age, 0) / healthyPatients.length).toFixed(1) : 0
    };
  }

  calculateQALY(population) {
    // Simplified QALY calculation based on disease burden
    let totalQALY = 0;
    
    population.forEach(patient => {
      let qualityOfLife = 1.0; // Perfect health = 1.0
      
      if (patient.conditions) {
        patient.conditions.forEach(condition => {
          // Reduce quality of life based on condition severity
          if (patient.diseaseStates && patient.diseaseStates[condition]) {
            qualityOfLife -= patient.diseaseStates[condition].severity * 0.3;
          } else {
            qualityOfLife -= 0.1; // Default reduction for any condition
          }
        });
      }
      
      qualityOfLife = Math.max(0, qualityOfLife); // Minimum 0
      totalQALY += qualityOfLife;
    });

    return {
      totalQALY: totalQALY.toFixed(1),
      averageQALY: (totalQALY / population.length).toFixed(3)
    };
  }

  analyzeEpidemiologicalTrends(year) {
    // Track trends over time
    if (!this.epidemiologicalHistory) this.epidemiologicalHistory = [];
    
    return {
      currentYear: year,
      trendsAvailable: this.epidemiologicalHistory.length,
      note: "Multi-year trend analysis available after multiple years of data"
    };
  }

  // Helper Methods
  getDiseasesAssociatedWithRiskFactor(population, riskFactor) {
    const associated = {};
    
    population.forEach(patient => {
      if (patient.riskFactors && Array.isArray(patient.riskFactors) && 
          patient.riskFactors.includes(riskFactor) && patient.conditions) {
        patient.conditions.forEach(condition => {
          associated[condition] = (associated[condition] || 0) + 1;
        });
      }
    });

    return Object.entries(associated)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([disease, count]) => ({ disease, count }));
  }

  trackDiseaseIncidence(diseaseName, patient) {
    const year = Math.floor(this.currentCycle / 12);
    
    if (!this.yearlyIncidence[year]) {
      this.yearlyIncidence[year] = {};
    }
    
    if (!this.yearlyIncidence[year][diseaseName]) {
      this.yearlyIncidence[year][diseaseName] = {
        totalCases: 0,
        ageGroups: { '0-17': 0, '18-44': 0, '45-64': 0, '65+': 0 },
        gender: { male: 0, female: 0 },
        riskFactors: {}
      };
    }
    
    const diseaseData = this.yearlyIncidence[year][diseaseName];
    diseaseData.totalCases++;
    
    // Track by age group
    if (patient.age <= 17) diseaseData.ageGroups['0-17']++;
    else if (patient.age <= 44) diseaseData.ageGroups['18-44']++;
    else if (patient.age <= 64) diseaseData.ageGroups['45-64']++;
    else diseaseData.ageGroups['65+']++;
    
    // Track by gender
    if (patient.gender === 'M') diseaseData.gender.male++;
    else diseaseData.gender.female++;
    
    // Track associated risk factors
    if (patient.riskFactors && Array.isArray(patient.riskFactors)) {
      patient.riskFactors.forEach(factor => {
        diseaseData.riskFactors[factor] = (diseaseData.riskFactors[factor] || 0) + 1;
      });
    }
  }

  async generateAnnualMedicalReport(analytics, year) {
    const reportPath = path.join(this.outputDir, `medical_report_year_${year}.json`);
    
    const medicalReport = {
      reportMetadata: {
        year: year,
        generatedDate: new Date().toISOString(),
        reportType: "Annual Population Health Analysis",
        populationType: "UK Simulated Population"
      },
      executiveSummary: {
        keyFindings: this.generateKeyFindings(analytics),
        recommendations: this.generateRecommendations(analytics),
        populationHealth: this.generatePopulationHealthSummary(analytics)
      },
      detailedAnalytics: analytics,
      comparisons: year > 0 ? await this.generateYearOverYearComparisons(year) : null
    };

    await fs.writeJson(reportPath, medicalReport, { spaces: 2 });
    
    // Also save a human-readable summary
    await this.generateHumanReadableReport(medicalReport, year);
  }

  generateKeyFindings(analytics) {
    const findings = [];
    
    // Population health findings
    if (analytics.demographics.total.living < 90) {
      findings.push(`Higher than normal mortality rate: ${analytics.demographics.total.mortalityRate}`);
    }
    
    // Disease prevalence findings
    const topDisease = Object.entries(analytics.diseaseAnalysis.prevalence)
      .sort(([,a], [,b]) => b.cases - a.cases)[0];
    if (topDisease) {
      findings.push(`Most prevalent condition: ${topDisease[0]} (${topDisease[1].percentage} of population)`);
    }
    
    // Risk factor findings
    Object.entries(analytics.riskFactors.lifestyle).forEach(([factor, data]) => {
      if (parseFloat(data.percentage) > 20) {
        findings.push(`High prevalence of ${factor}: ${data.percentage} of population`);
      }
    });

    return findings.length > 0 ? findings : ["Population showing normal health patterns"];
  }

  generateRecommendations(analytics) {
    const recommendations = [];
    
    // Based on disease analysis
    Object.entries(analytics.diseaseAnalysis.byCategory).forEach(([category, data]) => {
      if (parseFloat(data.prevalence) > 15) {
        recommendations.push(`Focus prevention efforts on ${category} diseases (${data.prevalence} affected)`);
      }
    });
    
    // Based on risk factors
    Object.entries(analytics.riskFactors.lifestyle).forEach(([factor, data]) => {
      if (parseFloat(data.percentage) > 25) {
        recommendations.push(`Implement ${factor} reduction programs (${data.percentage} affected)`);
      }
    });

    return recommendations.length > 0 ? recommendations : ["Continue current health monitoring practices"];
  }

  generatePopulationHealthSummary(analytics) {
    return {
      overallHealth: analytics.publicHealth.healthyLifeExpectancy.percentage,
      diseaseLoad: analytics.publicHealth.diseaseLoad,
      qualityOfLife: analytics.publicHealth.qualityAdjustedLifeYears.averageQALY,
      mainHealthChallenges: Object.entries(analytics.diseaseAnalysis.byCategory)
        .sort(([,a], [,b]) => parseFloat(b.prevalence) - parseFloat(a.prevalence))
        .slice(0, 3)
        .map(([category, data]) => `${category}: ${data.prevalence}`)
    };
  }

  async generateYearOverYearComparisons(currentYear) {
    try {
      const previousYearPath = path.join(this.outputDir, `medical_report_year_${currentYear - 1}.json`);
      if (await fs.pathExists(previousYearPath)) {
        const previousReport = await fs.readJson(previousYearPath);
        return {
          availablePreviousYear: true,
          note: "Year-over-year comparison data available",
          previousYear: currentYear - 1
        };
      }
    } catch (error) {
      // Previous year data not available
    }
    
    return { availablePreviousYear: false, note: "No previous year data for comparison" };
  }

  async generateHumanReadableReport(medicalReport, year) {
    const summaryPath = path.join(this.outputDir, `medical_summary_year_${year}.txt`);
    
    const summary = `
UK POPULATION HEALTH REPORT - YEAR ${year}
========================================

POPULATION OVERVIEW:
- Living Population: ${medicalReport.detailedAnalytics.demographics.total.living}
- Mortality Rate: ${medicalReport.detailedAnalytics.demographics.total.mortalityRate}
- Overall Health Score: ${medicalReport.detailedAnalytics.publicHealth.healthyLifeExpectancy.percentage}

KEY FINDINGS:
${medicalReport.executiveSummary.keyFindings.map(f => `- ${f}`).join('\n')}

RECOMMENDATIONS:
${medicalReport.executiveSummary.recommendations.map(r => `- ${r}`).join('\n')}

TOP HEALTH CONDITIONS:
${Object.entries(medicalReport.detailedAnalytics.diseaseAnalysis.prevalence)
  .sort(([,a], [,b]) => b.cases - a.cases)
  .slice(0, 5)
  .map(([disease, data]) => `- ${disease}: ${data.cases} cases (${data.percentage})`)
  .join('\n')}

Report generated: ${new Date().toISOString()}
    `.trim();

    await fs.writeFile(summaryPath, summary);
  }

  calculateDiseasePrevalence(population) {
    const diseases = {};
    for (const patient of population) {
      if (patient.conditions) {
        for (const condition of patient.conditions) {
          diseases[condition] = (diseases[condition] || 0) + 1;
        }
      }
    }
    return diseases;
  }

  async loadAndInitializePopulation(populationFile) {
    const data = await fs.readJson(populationFile);
    const population = data.population || data;
    
    return population.map(p => ({
      ...p,
      status: 'alive',
      ageInMonths: p.age * 12,
      conditions: [],
      diseaseStates: {},
      baseMortalityRisk: this.getBaseMortalityRisk(p.age)
    }));
  }

  async generateFinalReport() {
    const living = this.population.filter(p => p.status === 'alive');
    const deceased = this.population.filter(p => p.status === 'deceased');
    
    const report = {
      simulation: {
        totalCycles: this.currentCycle,
        simulatedMonths: this.currentCycle,
        simulatedYears: this.currentCycle / 12,
        realTimeElapsed: (Date.now() - this.simulationStart.getTime()) / 1000 / 60, // minutes
        startDate: this.simulationStart.toISOString(),
        endDate: new Date().toISOString()
      },
      population: {
        initial: 100,
        final: this.population.length,
        living: living.length,
        deceased: deceased.length,
        averageAge: living.reduce((sum, p) => sum + p.age, 0) / living.length
      },
      diseases: {
        prevalence: this.calculateDiseasePrevalence(living),
        totalConditions: living.reduce((sum, p) => sum + (p.conditions?.length || 0), 0)
      }
    };
    
    await fs.writeJson(path.join(this.outputDir, 'final_report.json'), report, { spaces: 2 });
    
    console.log(chalk.green.bold('\n📊 Final Report Generated'));
    console.log(chalk.cyan(`   💻 Real time: ${report.simulation.realTimeElapsed.toFixed(1)} minutes`));
    console.log(chalk.cyan(`   📅 Simulated: ${report.simulation.simulatedYears.toFixed(1)} years`));
    console.log(chalk.cyan(`   👥 Population: ${living.length} alive, ${deceased.length} deceased`));
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// CLI interface
if (require.main === module) {
  const simulator = new RealTimeDiseaseSimulator();
  const populationFile = process.argv[2] || 'uk-population-100-2026-03-11T20-54-05.json';
  const outputDir = process.argv[3] || './live_simulation';

  async function main() {
    try {
      await simulator.startRealTimeSimulation(populationFile, outputDir);
    } catch (error) {
      console.error(chalk.red.bold('\n❌ Simulation failed:'), error.message);
      process.exit(1);
    }
  }

  main();
}

module.exports = { RealTimeDiseaseSimulator };