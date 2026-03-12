#!/usr/bin/env node

/**
 * AcceleratedLifeSimulator 
 * Time-accelerated UK population with Synthea-driven medical conditions
 * 1 year patient time = 1 hour real time
 * Full disease progression using UK medical statistics
 */

const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const { spawn } = require('child_process');

class AcceleratedLifeSimulator {
  constructor() {
    // Time acceleration: 1 real hour = 1 simulated year
    this.timeAcceleration = {
      realHour: 1,           // 1 real hour
      simulatedYear: 1,      // = 1 simulated year
      cyclesPerHour: 12,     // 12 cycles per hour = 1 month per 5 minutes
      minutesPerMonth: 5     // 5 real minutes = 1 simulated month
    };

    // UK medical statistics for disease development
    this.ukMedicalStats = {
      // Age-specific disease prevalence (UK NHS data)
      diseasesByAge: {
        '0-18': {
          'asthma': 0.12,
          'allergic_rhinitis': 0.08,
          'eczema': 0.15,
          'adhd': 0.05,
          'diabetes_type1': 0.002
        },
        '19-39': {
          'asthma': 0.08,
          'diabetes_type2': 0.02,
          'hypertension': 0.05,
          'depression': 0.08,
          'anxiety': 0.12,
          'obesity': 0.25
        },
        '40-59': {
          'hypertension': 0.28,
          'diabetes_type2': 0.08,
          'arthritis': 0.15,
          'coronary_heart_disease': 0.06,
          'depression': 0.10,
          'obesity': 0.35
        },
        '60-79': {
          'hypertension': 0.58,
          'diabetes_type2': 0.15,
          'arthritis': 0.45,
          'coronary_heart_disease': 0.18,
          'copd': 0.12,
          'dementia': 0.08,
          'stroke': 0.05
        },
        '80+': {
          'hypertension': 0.75,
          'dementia': 0.25,
          'arthritis': 0.60,
          'coronary_heart_disease': 0.35,
          'copd': 0.20,
          'stroke': 0.15,
          'cancer': 0.12
        }
      },

      // Disease progression rates (per month in accelerated time)
      diseaseProgression: {
        'diabetes_type2': {
          complications: ['diabetic_retinopathy', 'diabetic_nephropathy', 'peripheral_neuropathy'],
          progressionRate: 0.02,
          mortalityIncrease: 1.8
        },
        'hypertension': {
          complications: ['stroke', 'heart_attack', 'kidney_disease'],
          progressionRate: 0.015,
          mortalityIncrease: 1.5
        },
        'copd': {
          complications: ['respiratory_failure', 'cor_pulmonale'],
          progressionRate: 0.03,
          mortalityIncrease: 2.2
        },
        'coronary_heart_disease': {
          complications: ['heart_attack', 'heart_failure', 'arrhythmia'],
          progressionRate: 0.025,
          mortalityIncrease: 2.5
        }
      },

      // Lifestyle factors affecting disease (UK specific)
      lifestyleFactors: {
        'smoking': {
          prevalence: 0.14,  // 14% UK adults smoke
          diseaseRiskMultiplier: {
            'copd': 15.0,
            'lung_cancer': 25.0,
            'coronary_heart_disease': 2.0,
            'stroke': 2.0
          }
        },
        'obesity': {
          prevalence: 0.28,  // 28% UK adults obese
          diseaseRiskMultiplier: {
            'diabetes_type2': 7.0,
            'hypertension': 2.5,
            'coronary_heart_disease': 2.0,
            'stroke': 1.8
          }
        },
        'alcohol_excess': {
          prevalence: 0.24,  // 24% exceed guidelines
          diseaseRiskMultiplier: {
            'liver_disease': 8.0,
            'hypertension': 1.5,
            'stroke': 1.4
          }
        }
      }
    };

    // Synthea integration for realistic medical records
    this.syntheaConfig = {
      enablePhysiology: true,
      enableSymptoms: true,
      keepPatients: true,
      exporter: {
        csv: true,
        fhir: true,
        ccda: true,
        symptoms: true,
        hospitalInfo: true
      },
      modules: {
        cardiovascular: true,
        diabetes: true,
        lung_cancer: true,
        copd: true,
        asthma: true,
        allergies: true,
        dermatitis: true,
        depression: true
      }
    };
  }

  /**
   * Start accelerated life simulation
   */
  async startAcceleratedSimulation(populationFile, outputDir, durationHours = 24) {
    console.log(chalk.blue.bold('\n⚡ Accelerated Life Simulation - Francesco\'s UK Population'));
    console.log(chalk.blue('═'.repeat(70)));
    console.log(chalk.green(`⏰ Time Scale: 1 hour real = 1 year simulated`));
    console.log(chalk.green(`🔄 Simulation Duration: ${durationHours} hours (${durationHours} simulated years)`));
    console.log(chalk.green(`📊 Population: 100 UK patients`));
    
    await fs.ensureDir(outputDir);
    
    // Load initial population
    const population = await this.loadPopulation(populationFile);
    console.log(chalk.yellow(`✅ Loaded ${population.length} patients`));

    // Setup accelerated timeline
    const simulationState = {
      currentCycle: 0,
      simulatedDate: new Date('2026-03-11'),
      populations: [population], // Store population state each month
      events: [],
      diseaseProgression: new Map(),
      births: [],
      deaths: []
    };

    // Start simulation loop
    console.log(chalk.blue('\n🚀 Starting accelerated simulation...'));
    const startTime = Date.now();
    
    const totalCycles = durationHours * this.timeAcceleration.cyclesPerHour;
    
    for (let cycle = 0; cycle < totalCycles; cycle++) {
      await this.runAcceleratedCycle(simulationState, outputDir);
      
      // Progress update every simulated year (12 cycles)
      if (cycle % 12 === 0) {
        const yearsSimulated = Math.floor(cycle / 12);
        const realTimeElapsed = (Date.now() - startTime) / 1000 / 60; // minutes
        console.log(chalk.cyan(`📅 Year ${yearsSimulated + 1} complete (${realTimeElapsed.toFixed(1)} min real time)`));
        
        // Save yearly snapshot
        await this.saveYearlySnapshot(simulationState, outputDir, yearsSimulated + 1);
      }
      
      // Wait for next cycle (5 minutes real time = 1 month simulated)
      if (cycle < totalCycles - 1) {
        await this.sleep(this.timeAcceleration.minutesPerMonth * 60 * 1000);
      }
    }

    // Generate final report
    await this.generateSimulationReport(simulationState, outputDir, durationHours);
    
    console.log(chalk.green.bold('\n🎉 Accelerated simulation complete!'));
    console.log(chalk.cyan(`📊 Simulated ${durationHours} years in ${(Date.now() - startTime) / 1000 / 60 / 60} hours`));
  }

  /**
   * Run single accelerated cycle (1 simulated month)
   */
  async runAcceleratedCycle(state, outputDir) {
    state.currentCycle++;
    
    // Advance simulated date by 1 month
    state.simulatedDate.setMonth(state.simulatedDate.getMonth() + 1);
    
    console.log(chalk.gray(`🔄 Cycle ${state.currentCycle}: ${state.simulatedDate.toISOString().split('T')[0]}`));
    
    // Get current population (living patients)
    let currentPop = state.populations[state.populations.length - 1];
    let livingPatients = currentPop.filter(p => p.status === 'alive');
    
    console.log(chalk.gray(`   👥 Living patients: ${livingPatients.length}`));

    // 1. Age population by 1 month
    livingPatients = this.agePopulation(livingPatients);
    
    // 2. Generate diseases using UK statistics + Synthea
    await this.generateDiseases(livingPatients, state);
    
    // 3. Progress existing diseases
    await this.progressDiseases(livingPatients, state);
    
    // 4. Apply mortality with disease effects
    const deaths = await this.applyAcceleratedMortality(livingPatients, state);
    
    // 5. Generate births with genetic factors
    const births = await this.generateAcceleratedBirths(livingPatients, state);
    
    // 6. Generate medical events using Synthea
    await this.generateSyntheaMedicalEvents(livingPatients, state, outputDir);
    
    // Save updated population
    const updatedPop = [
      ...livingPatients.map(p => ({ ...p, lastUpdated: state.simulatedDate.toISOString() })),
      ...births,
      ...currentPop.filter(p => p.status === 'deceased')
    ];
    
    state.populations.push(updatedPop);
    
    // Log cycle summary
    const newDiseases = state.events.filter(e => 
      e.cycle === state.currentCycle && e.type === 'disease_onset'
    ).length;
    
    console.log(chalk.gray(`   🏥 New diseases: ${newDiseases}, 💀 Deaths: ${deaths.length}, 👶 Births: ${births.length}`));
  }

  /**
   * Age population by 1 month (accelerated)
   */
  agePopulation(patients) {
    return patients.map(patient => {
      // Age by 1 month
      patient.ageInMonths = (patient.ageInMonths || patient.age * 12) + 1;
      patient.age = Math.floor(patient.ageInMonths / 12);
      
      // Update age group
      patient.ageGroup = this.getAgeGroup(patient.age);
      
      return patient;
    });
  }

  /**
   * Generate new diseases using UK statistics + Synthea modules
   */
  async generateDiseases(patients, state) {
    for (const patient of patients) {
      const ageGroup = this.getAgeGroup(patient.age);
      const ageDiseases = this.ukMedicalStats.diseasesByAge[ageGroup];
      
      if (!ageDiseases) continue;
      
      // Check each possible disease for this age group
      for (const [disease, baseRate] of Object.entries(ageDiseases)) {
        // Skip if patient already has this disease
        if (patient.conditions && patient.conditions.includes(disease)) continue;
        
        // Calculate risk with lifestyle factors
        let riskRate = baseRate / 12; // Monthly rate from annual rate
        riskRate = this.adjustRiskForLifestyle(patient, disease, riskRate);
        
        // Random disease onset
        if (Math.random() < riskRate) {
          await this.onsetDisease(patient, disease, state);
        }
      }
    }
  }

  /**
   * Adjust disease risk based on lifestyle factors
   */
  adjustRiskForLifestyle(patient, disease, baseRate) {
    let adjustedRate = baseRate;
    
    // Smoking effects
    if (patient.lifestyle?.smoking && this.ukMedicalStats.lifestyleFactors.smoking.diseaseRiskMultiplier[disease]) {
      adjustedRate *= this.ukMedicalStats.lifestyleFactors.smoking.diseaseRiskMultiplier[disease];
    }
    
    // Obesity effects
    if (patient.lifestyle?.obese && this.ukMedicalStats.lifestyleFactors.obesity.diseaseRiskMultiplier[disease]) {
      adjustedRate *= this.ukMedicalStats.lifestyleFactors.obesity.diseaseRiskMultiplier[disease];
    }
    
    // Alcohol effects
    if (patient.lifestyle?.alcoholExcess && this.ukMedicalStats.lifestyleFactors.alcohol_excess.diseaseRiskMultiplier[disease]) {
      adjustedRate *= this.ukMedicalStats.lifestyleFactors.alcohol_excess.diseaseRiskMultiplier[disease];
    }
    
    return Math.min(adjustedRate, 0.5); // Cap at 50% monthly risk
  }

  /**
   * Create disease onset event
   */
  async onsetDisease(patient, disease, state) {
    // Add to patient conditions
    if (!patient.conditions) patient.conditions = [];
    patient.conditions.push(disease);
    
    // Generate Synthea medical record for this condition
    const medicalRecord = await this.generateSyntheaCondition(patient, disease);
    
    // Record event
    state.events.push({
      type: 'disease_onset',
      cycle: state.currentCycle,
      date: state.simulatedDate.toISOString(),
      patientId: patient.id,
      disease: disease,
      severity: this.calculateInitialSeverity(disease, patient.age),
      syntheaRecord: medicalRecord
    });
    
    // Initialize disease progression tracking
    if (!state.diseaseProgression.has(patient.id)) {
      state.diseaseProgression.set(patient.id, new Map());
    }
    
    state.diseaseProgression.get(patient.id).set(disease, {
      onsetCycle: state.currentCycle,
      currentSeverity: 1,
      complications: []
    });
    
    console.log(chalk.red(`   🏥 ${patient.firstName} ${patient.lastName} (${patient.age}y) developed ${disease}`));
  }

  /**
   * Progress existing diseases
   */
  async progressDiseases(patients, state) {
    for (const patient of patients) {
      if (!patient.conditions) continue;
      
      for (const disease of patient.conditions) {
        const progression = this.ukMedicalStats.diseaseProgression[disease];
        if (!progression) continue;
        
        const patientDiseaseState = state.diseaseProgression.get(patient.id)?.get(disease);
        if (!patientDiseaseState) continue;
        
        // Check for disease progression
        if (Math.random() < progression.progressionRate) {
          await this.progressDisease(patient, disease, patientDiseaseState, state);
        }
        
        // Adjust mortality risk
        patient.mortalityRisk = (patient.mortalityRisk || 0.01) * progression.mortalityIncrease;
      }
    }
  }

  /**
   * Progress a specific disease
   */
  async progressDisease(patient, disease, diseaseState, state) {
    diseaseState.currentSeverity++;
    
    // Check for complications
    const progression = this.ukMedicalStats.diseaseProgression[disease];
    for (const complication of progression.complications) {
      if (Math.random() < 0.1) { // 10% chance of complication per progression
        if (!diseaseState.complications.includes(complication)) {
          diseaseState.complications.push(complication);
          
          // Generate Synthea record for complication
          const medicalRecord = await this.generateSyntheaCondition(patient, complication);
          
          state.events.push({
            type: 'disease_complication',
            cycle: state.currentCycle,
            date: state.simulatedDate.toISOString(),
            patientId: patient.id,
            primaryDisease: disease,
            complication: complication,
            syntheaRecord: medicalRecord
          });
          
          console.log(chalk.yellow(`   ⚠️  ${patient.firstName} ${patient.lastName}: ${disease} → ${complication}`));
        }
      }
    }
  }

  /**
   * Apply accelerated mortality with disease effects
   */
  async applyAcceleratedMortality(patients, state) {
    const deaths = [];
    
    for (const patient of patients) {
      let monthlyMortalityRisk = this.getBaseMortalityRisk(patient.age) / 12;
      
      // Apply disease mortality multipliers
      if (patient.conditions) {
        for (const condition of patient.conditions) {
          const progression = this.ukMedicalStats.diseaseProgression[condition];
          if (progression) {
            monthlyMortalityRisk *= progression.mortalityIncrease;
          }
        }
      }
      
      // Apply random death
      if (Math.random() < monthlyMortalityRisk) {
        patient.status = 'deceased';
        patient.dateOfDeath = state.simulatedDate.toISOString();
        patient.deathCause = this.determinateDeathCause(patient);
        
        deaths.push(patient);
        
        state.events.push({
          type: 'death',
          cycle: state.currentCycle,
          date: state.simulatedDate.toISOString(),
          patientId: patient.id,
          age: patient.age,
          cause: patient.deathCause,
          conditions: patient.conditions || []
        });
        
        console.log(chalk.magenta(`   💀 ${patient.firstName} ${patient.lastName} (${patient.age}y) died: ${patient.deathCause}`));
      }
    }
    
    return deaths;
  }

  /**
   * Generate accelerated births
   */
  async generateAcceleratedBirths(patients, state) {
    const births = [];
    const fertileWomen = patients.filter(p => 
      p.gender === 'F' && p.age >= 15 && p.age <= 44 && p.status === 'alive'
    );
    
    for (const woman of fertileWomen) {
      const birthRate = this.getFertilityRate(woman.age) / 12; // Monthly rate
      
      if (Math.random() < birthRate) {
        const baby = await this.generateBaby(woman, state);
        births.push(baby);
        
        state.events.push({
          type: 'birth',
          cycle: state.currentCycle,
          date: state.simulatedDate.toISOString(),
          motherId: woman.id,
          babyId: baby.id,
          motherAge: woman.age
        });
        
        console.log(chalk.green(`   👶 ${woman.firstName} ${woman.lastName} (${woman.age}y) gave birth to ${baby.firstName}`));
      }
    }
    
    return births;
  }

  /**
   * Generate Synthea medical events for the population
   */
  async generateSyntheaMedicalEvents(patients, state, outputDir) {
    // Create temporary population file for Synthea
    const tempPopFile = path.join(outputDir, `temp_pop_cycle_${state.currentCycle}.json`);
    
    const syntheaPopulation = patients.map(p => ({
      id: p.id,
      gender: p.gender,
      age: p.age,
      ethnicity: p.ethnicity,
      conditions: p.conditions || [],
      region: p.region
    }));
    
    await fs.writeJson(tempPopFile, { population: syntheaPopulation });
    
    try {
      // Run Synthea to generate medical events for this cycle
      const syntheaOutput = await this.runSyntheaForCycle(tempPopFile, outputDir, state.currentCycle);
      
      // Parse Synthea output and integrate into our simulation
      if (syntheaOutput) {
        await this.integrateSyntheaOutput(syntheaOutput, state);
      }
      
    } catch (error) {
      console.log(chalk.red(`   ⚠️  Synthea generation failed for cycle ${state.currentCycle}: ${error.message}`));
    } finally {
      // Cleanup temp file
      await fs.remove(tempPopFile);
    }
  }

  /**
   * Run Synthea for a specific cycle
   */
  async runSyntheaForCycle(populationFile, outputDir, cycle) {
    return new Promise((resolve, reject) => {
      const syntheaArgs = [
        '-p', '1', // Generate 1 patient at a time
        '--exporter.baseDirectory', path.join(outputDir, `synthea_cycle_${cycle}`),
        '--exporter.csv.export', 'true',
        '--exporter.fhir.export', 'true',
        '--exporter.symptoms.csv.export', 'true',
        '--generate.database_type', 'none',
        '--generate.only_alive_patients', 'true'
      ];
      
      const synthea = spawn('java', ['-jar', 'synthea.jar', ...syntheaArgs], {
        cwd: '/path/to/synthea', // You'll need to set the correct Synthea path
        stdio: ['pipe', 'pipe', 'pipe']
      });
      
      let output = '';
      let error = '';
      
      synthea.stdout.on('data', (data) => {
        output += data.toString();
      });
      
      synthea.stderr.on('data', (data) => {
        error += data.toString();
      });
      
      synthea.on('close', (code) => {
        if (code === 0) {
          resolve(path.join(outputDir, `synthea_cycle_${cycle}`));
        } else {
          reject(new Error(`Synthea failed: ${error}`));
        }
      });
      
      // Timeout after 30 seconds
      setTimeout(() => {
        synthea.kill('SIGTERM');
        reject(new Error('Synthea timeout'));
      }, 30000);
    });
  }

  /**
   * Generate Synthea condition record
   */
  async generateSyntheaCondition(patient, condition) {
    // Map our disease names to Synthea/SNOMED codes
    const snomedMapping = {
      'diabetes_type2': '44054006',
      'hypertension': '38341003',
      'asthma': '195967001',
      'copd': '13645005',
      'coronary_heart_disease': '53741008',
      'depression': '35489007',
      'anxiety': '48694002',
      'arthritis': '3723001',
      'dementia': '52448006',
      'stroke': '230690007'
    };
    
    return {
      code: snomedMapping[condition] || 'unknown',
      display: condition.replace(/_/g, ' ').toUpperCase(),
      onset: new Date().toISOString(),
      patient: patient.id,
      severity: this.calculateInitialSeverity(condition, patient.age)
    };
  }

  /**
   * Integrate Synthea output into simulation
   */
  async integrateSyntheaOutput(syntheaOutputDir, state) {
    try {
      // Read Synthea-generated CSV files
      const conditionsFile = path.join(syntheaOutputDir, 'conditions.csv');
      const encountersFile = path.join(syntheaOutputDir, 'encounters.csv');
      const medicationsFile = path.join(syntheaOutputDir, 'medications.csv');
      
      if (await fs.pathExists(conditionsFile)) {
        const conditions = await this.parseSyntheaCSV(conditionsFile);
        state.syntheaEvents = (state.syntheaEvents || []).concat(conditions.map(c => ({
          type: 'synthea_condition',
          cycle: state.currentCycle,
          data: c
        })));
      }
      
    } catch (error) {
      console.log(chalk.red(`   ⚠️  Error integrating Synthea output: ${error.message}`));
    }
  }

  /**
   * Utility functions
   */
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

  getFertilityRate(age) {
    if (age < 15 || age > 44) return 0;
    if (age <= 19) return 0.02;
    if (age <= 24) return 0.08;
    if (age <= 29) return 0.12;
    if (age <= 34) return 0.11;
    if (age <= 39) return 0.06;
    return 0.02;
  }

  calculateInitialSeverity(disease, age) {
    const baseSeverity = Math.random() * 0.3 + 0.1; // 10-40%
    const ageMultiplier = 1 + (age / 100); // Older = more severe
    return Math.min(baseSeverity * ageMultiplier, 1.0);
  }

  determinateDeathCause(patient) {
    if (!patient.conditions || patient.conditions.length === 0) {
      return 'natural_causes';
    }
    
    const seriousDiseases = patient.conditions.filter(c => 
      ['coronary_heart_disease', 'stroke', 'copd', 'cancer', 'dementia'].includes(c)
    );
    
    if (seriousDiseases.length > 0) {
      return seriousDiseases[Math.floor(Math.random() * seriousDiseases.length)];
    }
    
    return patient.conditions[Math.floor(Math.random() * patient.conditions.length)];
  }

  async generateBaby(mother, state) {
    const { UKPopulationGenerator } = require('../src/UKPopulationGenerator');
    const generator = new UKPopulationGenerator();
    
    // Generate baby with some genetic factors from mother
    const baby = await generator.generateUKPatient(Math.max(...state.populations[0].map(p => p.id)) + 1);
    
    // Inherit some characteristics
    baby.region = mother.region;
    baby.ethnicity = mother.ethnicity; // Simplified inheritance
    baby.age = 0;
    baby.ageInMonths = 0;
    baby.ageGroup = '0-18';
    baby.dateOfBirth = state.simulatedDate.toISOString();
    baby.status = 'alive';
    baby.motherId = mother.id;
    
    // Genetic predisposition (simplified)
    if (mother.conditions) {
      baby.geneticRisk = {};
      for (const condition of mother.conditions) {
        if (['diabetes_type2', 'hypertension', 'asthma'].includes(condition)) {
          baby.geneticRisk[condition] = 2.0; // 2x inherited risk
        }
      }
    }
    
    return baby;
  }

  async loadPopulation(populationFile) {
    const data = await fs.readJson(populationFile);
    const population = data.population || data;
    
    // Initialize additional fields for simulation
    return population.map(p => ({
      ...p,
      status: 'alive',
      ageInMonths: p.age * 12,
      conditions: [],
      lifecycle: 'active'
    }));
  }

  async saveYearlySnapshot(state, outputDir, year) {
    const snapshotDir = path.join(outputDir, 'yearly_snapshots');
    await fs.ensureDir(snapshotDir);
    
    const snapshot = {
      year: year,
      cycle: state.currentCycle,
      date: state.simulatedDate.toISOString(),
      population: state.populations[state.populations.length - 1],
      events: state.events.filter(e => e.cycle >= (year - 1) * 12 && e.cycle < year * 12),
      statistics: this.calculateStatistics(state.populations[state.populations.length - 1])
    };
    
    await fs.writeJson(
      path.join(snapshotDir, `year_${year.toString().padStart(2, '0')}.json`), 
      snapshot, 
      { spaces: 2 }
    );
    
    console.log(chalk.blue(`   📸 Year ${year} snapshot saved`));
  }

  calculateStatistics(population) {
    const living = population.filter(p => p.status === 'alive');
    
    return {
      totalPopulation: population.length,
      livingPopulation: living.length,
      deaths: population.length - living.length,
      averageAge: living.reduce((sum, p) => sum + p.age, 0) / living.length,
      genderDistribution: {
        male: living.filter(p => p.gender === 'M').length,
        female: living.filter(p => p.gender === 'F').length
      },
      diseasePrevalence: this.calculateDiseasePrevalence(living),
      ageDistribution: this.calculateAgeDistribution(living)
    };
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

  calculateAgeDistribution(population) {
    const ageGroups = {};
    for (const patient of population) {
      const group = this.getAgeGroup(patient.age);
      ageGroups[group] = (ageGroups[group] || 0) + 1;
    }
    return ageGroups;
  }

  async generateSimulationReport(state, outputDir, durationHours) {
    const finalPopulation = state.populations[state.populations.length - 1];
    const finalStats = this.calculateStatistics(finalPopulation);
    
    const report = {
      simulation: {
        duration: `${durationHours} hours real time`,
        simulatedTime: `${durationHours} years`,
        timeAcceleration: '1 hour = 1 year',
        totalCycles: state.currentCycle,
        startDate: '2026-03-11',
        endDate: state.simulatedDate.toISOString()
      },
      population: {
        initial: state.populations[0].length,
        final: finalStats.totalPopulation,
        living: finalStats.livingPopulation,
        deaths: finalStats.deaths,
        births: state.events.filter(e => e.type === 'birth').length
      },
      diseases: {
        totalOnsets: state.events.filter(e => e.type === 'disease_onset').length,
        complications: state.events.filter(e => e.type === 'disease_complication').length,
        prevalence: finalStats.diseasePrevalence
      },
      events: {
        total: state.events.length,
        byType: state.events.reduce((acc, e) => {
          acc[e.type] = (acc[e.type] || 0) + 1;
          return acc;
        }, {})
      }
    };
    
    await fs.writeJson(path.join(outputDir, 'simulation_report.json'), report, { spaces: 2 });
    
    console.log(chalk.blue.bold('\n📊 Final Simulation Report:'));
    console.log(chalk.cyan(`   🔄 Simulated: ${durationHours} years in ${durationHours} hours`));
    console.log(chalk.cyan(`   👥 Population: ${finalStats.totalPopulation} (${finalStats.livingPopulation} alive)`));
    console.log(chalk.cyan(`   🏥 Disease onsets: ${state.events.filter(e => e.type === 'disease_onset').length}`));
    console.log(chalk.cyan(`   💀 Deaths: ${finalStats.deaths}`));
    console.log(chalk.cyan(`   👶 Births: ${state.events.filter(e => e.type === 'birth').length}`));
  }

  async parseSyntheaCSV(filePath) {
    // Simple CSV parser - in production use a proper library
    const content = await fs.readFile(filePath, 'utf-8');
    const lines = content.split('\n').filter(line => line.trim());
    const headers = lines[0].split(',');
    
    return lines.slice(1).map(line => {
      const values = line.split(',');
      const record = {};
      headers.forEach((header, index) => {
        record[header] = values[index];
      });
      return record;
    });
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// CLI interface
if (require.main === module) {
  const simulator = new AcceleratedLifeSimulator();
  const populationFile = process.argv[2] || 'uk-population-100-2026-03-11T20-54-05.json';
  const outputDir = process.argv[3] || './accelerated_simulation_output';
  const durationHours = parseInt(process.argv[4]) || 24; // 24 hours = 24 simulated years

  async function main() {
    try {
      console.log(chalk.blue.bold('⚡ Francesco\'s Accelerated Life Simulation'));
      console.log(chalk.gray(`Population: ${populationFile}`));
      console.log(chalk.gray(`Output: ${outputDir}`));
      console.log(chalk.gray(`Duration: ${durationHours} hours (${durationHours} simulated years)`));
      
      await simulator.startAcceleratedSimulation(populationFile, outputDir, durationHours);
      
    } catch (error) {
      console.error(chalk.red.bold('\n❌ Simulation failed:'), error.message);
      console.error(error.stack);
      process.exit(1);
    }
  }

  main();
}

module.exports = { AcceleratedLifeSimulator };