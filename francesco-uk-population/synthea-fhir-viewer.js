#!/usr/bin/env node

/**
 * Synthea FHIR Medical Records Viewer
 * Visualizza cartelle mediche REALI generate da Synthea
 */

const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const readline = require('readline');

class SyntheaFHIRViewer {
  constructor() {
    this.fhirDir = path.join(__dirname, '../synthea/output/fhir');
    this.patients = [];
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  async start() {
    console.log(chalk.cyan(`
╔══════════════════════════════════════════════════════════════╗
║  🏥 SYNTHEA FHIR MEDICAL RECORDS VIEWER                      ║
║  📋 Real Medical Records from Synthea Healthcare Simulation  ║
╚══════════════════════════════════════════════════════════════╝
`));

    try {
      await this.loadPatients();
      await this.mainMenu();
    } catch (error) {
      console.error(chalk.red('❌ Error:', error.message));
    } finally {
      this.rl.close();
    }
  }

  async loadPatients() {
    console.log(chalk.yellow('📂 Loading Synthea FHIR records...'));
    
    const files = await fs.readdir(this.fhirDir);
    const jsonFiles = files.filter(f => f.endsWith('.json') && !f.includes('hospital') && !f.includes('practitioner'));
    
    for (const file of jsonFiles) {
      try {
        const data = await fs.readJson(path.join(this.fhirDir, file));
        const patient = this.extractPatientInfo(data);
        if (patient) {
          patient.fileName = file;
          patient.fullData = data;
          this.patients.push(patient);
        }
      } catch (e) {
        // Skip invalid files
      }
    }
    
    console.log(chalk.green(`✅ Loaded ${this.patients.length} patient records\n`));
  }

  extractPatientInfo(bundle) {
    if (!bundle.entry) return null;
    
    const patientEntry = bundle.entry.find(e => e.resource?.resourceType === 'Patient');
    if (!patientEntry) return null;
    
    const patient = patientEntry.resource;
    const name = patient.name?.[0];
    
    return {
      id: patient.id,
      firstName: name?.given?.[0] || 'Unknown',
      lastName: name?.family || 'Unknown',
      birthDate: patient.birthDate,
      gender: patient.gender,
      deceased: patient.deceasedDateTime || patient.deceasedBoolean || false,
      address: patient.address?.[0],
      telecom: patient.telecom,
      maritalStatus: patient.maritalStatus?.text,
      extensions: patient.extension || []
    };
  }

  async mainMenu() {
    while (true) {
      console.log(chalk.yellow(`
📋 MAIN MENU:
1️⃣  List all patients
2️⃣  View patient details
3️⃣  Search patient by name
4️⃣  View conditions/diagnoses
5️⃣  View medications
6️⃣  View procedures
7️⃣  View observations/vitals
8️⃣  View encounters/visits
9️⃣  Population statistics
0️⃣  Exit
`));

      const choice = await this.getUserInput('Select option (0-9): ');

      switch (choice) {
        case '1': await this.listPatients(); break;
        case '2': await this.viewPatientDetails(); break;
        case '3': await this.searchPatient(); break;
        case '4': await this.viewConditions(); break;
        case '5': await this.viewMedications(); break;
        case '6': await this.viewProcedures(); break;
        case '7': await this.viewObservations(); break;
        case '8': await this.viewEncounters(); break;
        case '9': await this.showStatistics(); break;
        case '0': 
          console.log(chalk.green('👋 Goodbye!'));
          return;
        default:
          console.log(chalk.red('❌ Invalid option'));
      }

      await this.getUserInput('\nPress ENTER to continue...');
    }
  }

  async listPatients() {
    console.log(chalk.cyan('\n👥 ALL PATIENTS:\n'));
    
    this.patients.forEach((p, i) => {
      const age = this.calculateAge(p.birthDate);
      const status = p.deceased ? chalk.red('⚰️ DECEASED') : chalk.green('✅ ALIVE');
      console.log(`${String(i + 1).padStart(3)}. ${p.firstName} ${p.lastName} | Age: ${age} | ${p.gender} | ${status}`);
    });
    
    console.log(chalk.gray(`\nTotal: ${this.patients.length} patients`));
  }

  async viewPatientDetails() {
    await this.listPatients();
    const num = await this.getUserInput('\nEnter patient number: ');
    const index = parseInt(num) - 1;
    
    if (index < 0 || index >= this.patients.length) {
      console.log(chalk.red('❌ Invalid patient number'));
      return;
    }
    
    const patient = this.patients[index];
    await this.displayFullPatientRecord(patient);
  }

  async displayFullPatientRecord(patient) {
    const age = this.calculateAge(patient.birthDate);
    const conditions = this.getResourcesOfType(patient.fullData, 'Condition');
    const medications = this.getResourcesOfType(patient.fullData, 'MedicationRequest');
    const procedures = this.getResourcesOfType(patient.fullData, 'Procedure');
    const observations = this.getResourcesOfType(patient.fullData, 'Observation');
    const encounters = this.getResourcesOfType(patient.fullData, 'Encounter');
    const immunizations = this.getResourcesOfType(patient.fullData, 'Immunization');
    const allergies = this.getResourcesOfType(patient.fullData, 'AllergyIntolerance');
    const carePlans = this.getResourcesOfType(patient.fullData, 'CarePlan');
    const claims = this.getResourcesOfType(patient.fullData, 'Claim');

    console.log(chalk.cyan(`
╔══════════════════════════════════════════════════════════════╗
║               COMPLETE MEDICAL RECORD                        ║
╚══════════════════════════════════════════════════════════════╝

👤 PATIENT: ${patient.firstName} ${patient.lastName}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• ID: ${patient.id}
• Date of Birth: ${patient.birthDate}
• Age: ${age} years
• Gender: ${patient.gender}
• Status: ${patient.deceased ? '⚰️ DECEASED' : '✅ ALIVE'}
${patient.deceased && typeof patient.deceased === 'string' ? `• Date of Death: ${patient.deceased}` : ''}
• Marital Status: ${patient.maritalStatus || 'Unknown'}

📍 ADDRESS:
${patient.address ? `   ${patient.address.line?.[0] || ''}
   ${patient.address.city || ''}, ${patient.address.state || ''} ${patient.address.postalCode || ''}
   ${patient.address.country || ''}` : '   No address on file'}

📊 MEDICAL SUMMARY:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Conditions/Diagnoses: ${conditions.length}
• Medications: ${medications.length}
• Procedures: ${procedures.length}
• Lab Results/Vitals: ${observations.length}
• Healthcare Visits: ${encounters.length}
• Immunizations: ${immunizations.length}
• Allergies: ${allergies.length}
• Care Plans: ${carePlans.length}
• Insurance Claims: ${claims.length}
`));

    // Show active conditions
    if (conditions.length > 0) {
      console.log(chalk.yellow('\n🩺 CONDITIONS/DIAGNOSES:'));
      conditions.slice(0, 15).forEach(c => {
        const status = c.clinicalStatus?.coding?.[0]?.code || 'unknown';
        const statusIcon = status === 'active' ? '🔴' : status === 'resolved' ? '✅' : '⚪';
        console.log(`   ${statusIcon} ${c.code?.text || c.code?.coding?.[0]?.display || 'Unknown condition'}`);
        if (c.onsetDateTime) console.log(chalk.gray(`      Onset: ${c.onsetDateTime.split('T')[0]}`));
      });
      if (conditions.length > 15) console.log(chalk.gray(`   ... and ${conditions.length - 15} more`));
    }

    // Show medications
    if (medications.length > 0) {
      console.log(chalk.yellow('\n💊 MEDICATIONS:'));
      medications.slice(0, 10).forEach(m => {
        const med = m.medicationCodeableConcept?.text || m.medicationCodeableConcept?.coding?.[0]?.display || 'Unknown';
        const status = m.status || 'unknown';
        console.log(`   • ${med} (${status})`);
      });
      if (medications.length > 10) console.log(chalk.gray(`   ... and ${medications.length - 10} more`));
    }

    // Show recent procedures
    if (procedures.length > 0) {
      console.log(chalk.yellow('\n🔧 PROCEDURES:'));
      procedures.slice(0, 8).forEach(p => {
        const proc = p.code?.text || p.code?.coding?.[0]?.display || 'Unknown';
        const date = p.performedDateTime?.split('T')[0] || p.performedPeriod?.start?.split('T')[0] || '';
        console.log(`   • ${proc} ${date ? `(${date})` : ''}`);
      });
      if (procedures.length > 8) console.log(chalk.gray(`   ... and ${procedures.length - 8} more`));
    }

    // Show immunizations
    if (immunizations.length > 0) {
      console.log(chalk.yellow('\n💉 IMMUNIZATIONS:'));
      immunizations.slice(0, 10).forEach(i => {
        const vaccine = i.vaccineCode?.text || i.vaccineCode?.coding?.[0]?.display || 'Unknown';
        const date = i.occurrenceDateTime?.split('T')[0] || '';
        console.log(`   • ${vaccine} ${date ? `(${date})` : ''}`);
      });
      if (immunizations.length > 10) console.log(chalk.gray(`   ... and ${immunizations.length - 10} more`));
    }

    // Show allergies
    if (allergies.length > 0) {
      console.log(chalk.red('\n⚠️ ALLERGIES:'));
      allergies.forEach(a => {
        const allergen = a.code?.text || a.code?.coding?.[0]?.display || 'Unknown';
        console.log(`   ⚠️ ${allergen}`);
      });
    }

    // Show recent observations
    if (observations.length > 0) {
      console.log(chalk.yellow('\n📈 RECENT VITALS/OBSERVATIONS:'));
      const recentObs = observations
        .filter(o => o.valueQuantity || o.valueString || o.component)
        .slice(0, 10);
      
      recentObs.forEach(o => {
        const name = o.code?.text || o.code?.coding?.[0]?.display || 'Unknown';
        let value = '';
        if (o.valueQuantity) {
          value = `${o.valueQuantity.value} ${o.valueQuantity.unit || ''}`;
        } else if (o.valueString) {
          value = o.valueString;
        } else if (o.component) {
          value = o.component.map(c => 
            `${c.code?.text || c.code?.coding?.[0]?.display}: ${c.valueQuantity?.value} ${c.valueQuantity?.unit || ''}`
          ).join(', ');
        }
        const date = o.effectiveDateTime?.split('T')[0] || '';
        console.log(`   • ${name}: ${value} ${date ? `(${date})` : ''}`);
      });
    }
  }

  async searchPatient() {
    const name = await this.getUserInput('Enter name to search: ');
    const results = this.patients.filter(p => 
      p.firstName.toLowerCase().includes(name.toLowerCase()) ||
      p.lastName.toLowerCase().includes(name.toLowerCase())
    );
    
    if (results.length === 0) {
      console.log(chalk.yellow('⚠️ No patients found'));
      return;
    }
    
    console.log(chalk.green(`\n✅ Found ${results.length} patient(s):`));
    results.forEach((p, i) => {
      const age = this.calculateAge(p.birthDate);
      console.log(`${i + 1}. ${p.firstName} ${p.lastName} | Age: ${age} | ${p.gender}`);
    });
    
    if (results.length === 1) {
      const show = await this.getUserInput('\nView full record? (y/n): ');
      if (show.toLowerCase() === 'y') {
        await this.displayFullPatientRecord(results[0]);
      }
    }
  }

  async viewConditions() {
    const num = await this.getUserInput('Enter patient number (or "all" for population): ');
    
    if (num.toLowerCase() === 'all') {
      await this.showAllConditions();
      return;
    }
    
    const index = parseInt(num) - 1;
    if (index < 0 || index >= this.patients.length) {
      // First list patients
      await this.listPatients();
      return;
    }
    
    const patient = this.patients[index];
    const conditions = this.getResourcesOfType(patient.fullData, 'Condition');
    
    console.log(chalk.cyan(`\n🩺 CONDITIONS FOR ${patient.firstName} ${patient.lastName}:`));
    
    if (conditions.length === 0) {
      console.log('   No conditions recorded');
      return;
    }
    
    conditions.forEach(c => {
      const name = c.code?.text || c.code?.coding?.[0]?.display || 'Unknown';
      const status = c.clinicalStatus?.coding?.[0]?.code || 'unknown';
      const onset = c.onsetDateTime?.split('T')[0] || 'Unknown onset';
      const abatement = c.abatementDateTime?.split('T')[0] || '';
      
      console.log(`\n   📋 ${name}`);
      console.log(chalk.gray(`      Status: ${status} | Onset: ${onset}${abatement ? ` | Resolved: ${abatement}` : ''}`));
      
      if (c.code?.coding?.[0]?.code) {
        console.log(chalk.gray(`      SNOMED CT: ${c.code.coding[0].code}`));
      }
    });
  }

  async showAllConditions() {
    const conditionCounts = {};
    
    this.patients.forEach(patient => {
      const conditions = this.getResourcesOfType(patient.fullData, 'Condition');
      conditions.forEach(c => {
        const name = c.code?.text || c.code?.coding?.[0]?.display || 'Unknown';
        conditionCounts[name] = (conditionCounts[name] || 0) + 1;
      });
    });
    
    const sorted = Object.entries(conditionCounts).sort(([,a], [,b]) => b - a);
    
    console.log(chalk.cyan('\n📊 POPULATION CONDITIONS (All Patients):'));
    console.log(chalk.gray(`   Total unique conditions: ${sorted.length}\n`));
    
    sorted.slice(0, 30).forEach(([name, count], i) => {
      const pct = ((count / this.patients.length) * 100).toFixed(1);
      console.log(`   ${String(i + 1).padStart(2)}. ${name}: ${count} patients (${pct}%)`);
    });
    
    if (sorted.length > 30) {
      console.log(chalk.gray(`\n   ... and ${sorted.length - 30} more conditions`));
    }
  }

  async viewMedications() {
    const num = await this.getUserInput('Enter patient number (or "all" for population): ');
    
    if (num.toLowerCase() === 'all') {
      await this.showAllMedications();
      return;
    }
    
    const index = parseInt(num) - 1;
    if (index < 0 || index >= this.patients.length) {
      await this.listPatients();
      return;
    }
    
    const patient = this.patients[index];
    const medications = this.getResourcesOfType(patient.fullData, 'MedicationRequest');
    
    console.log(chalk.cyan(`\n💊 MEDICATIONS FOR ${patient.firstName} ${patient.lastName}:`));
    
    medications.forEach(m => {
      const name = m.medicationCodeableConcept?.text || m.medicationCodeableConcept?.coding?.[0]?.display || 'Unknown';
      const status = m.status || 'unknown';
      const date = m.authoredOn?.split('T')[0] || '';
      
      console.log(`\n   💊 ${name}`);
      console.log(chalk.gray(`      Status: ${status}${date ? ` | Prescribed: ${date}` : ''}`));
      
      if (m.dosageInstruction?.[0]) {
        const dosage = m.dosageInstruction[0];
        if (dosage.text) console.log(chalk.gray(`      Dosage: ${dosage.text}`));
      }
    });
  }

  async showAllMedications() {
    const medCounts = {};
    
    this.patients.forEach(patient => {
      const meds = this.getResourcesOfType(patient.fullData, 'MedicationRequest');
      meds.forEach(m => {
        const name = m.medicationCodeableConcept?.text || m.medicationCodeableConcept?.coding?.[0]?.display || 'Unknown';
        medCounts[name] = (medCounts[name] || 0) + 1;
      });
    });
    
    const sorted = Object.entries(medCounts).sort(([,a], [,b]) => b - a);
    
    console.log(chalk.cyan('\n💊 POPULATION MEDICATIONS (All Patients):'));
    console.log(chalk.gray(`   Total unique medications: ${sorted.length}\n`));
    
    sorted.slice(0, 25).forEach(([name, count], i) => {
      console.log(`   ${String(i + 1).padStart(2)}. ${name}: ${count} prescriptions`);
    });
  }

  async viewProcedures() {
    await this.listPatients();
    const num = await this.getUserInput('\nEnter patient number: ');
    const index = parseInt(num) - 1;
    
    if (index < 0 || index >= this.patients.length) {
      console.log(chalk.red('❌ Invalid'));
      return;
    }
    
    const patient = this.patients[index];
    const procedures = this.getResourcesOfType(patient.fullData, 'Procedure');
    
    console.log(chalk.cyan(`\n🔧 PROCEDURES FOR ${patient.firstName} ${patient.lastName}:`));
    
    procedures.forEach(p => {
      const name = p.code?.text || p.code?.coding?.[0]?.display || 'Unknown';
      const date = p.performedDateTime?.split('T')[0] || p.performedPeriod?.start?.split('T')[0] || '';
      const status = p.status || 'unknown';
      
      console.log(`\n   🔧 ${name}`);
      console.log(chalk.gray(`      Status: ${status}${date ? ` | Date: ${date}` : ''}`));
    });
  }

  async viewObservations() {
    await this.listPatients();
    const num = await this.getUserInput('\nEnter patient number: ');
    const index = parseInt(num) - 1;
    
    if (index < 0 || index >= this.patients.length) {
      console.log(chalk.red('❌ Invalid'));
      return;
    }
    
    const patient = this.patients[index];
    const observations = this.getResourcesOfType(patient.fullData, 'Observation');
    
    console.log(chalk.cyan(`\n📈 OBSERVATIONS FOR ${patient.firstName} ${patient.lastName}:`));
    console.log(chalk.gray(`   Total observations: ${observations.length}\n`));
    
    // Group by type
    const grouped = {};
    observations.forEach(o => {
      const name = o.code?.text || o.code?.coding?.[0]?.display || 'Unknown';
      if (!grouped[name]) grouped[name] = [];
      grouped[name].push(o);
    });
    
    Object.entries(grouped).slice(0, 15).forEach(([name, obs]) => {
      console.log(chalk.yellow(`\n   📊 ${name} (${obs.length} readings)`));
      
      obs.slice(-3).forEach(o => {
        let value = '';
        if (o.valueQuantity) {
          value = `${o.valueQuantity.value} ${o.valueQuantity.unit || ''}`;
        } else if (o.valueString) {
          value = o.valueString;
        } else if (o.component) {
          value = o.component.map(c => 
            `${c.valueQuantity?.value || '?'} ${c.valueQuantity?.unit || ''}`
          ).join(' / ');
        }
        const date = o.effectiveDateTime?.split('T')[0] || '';
        console.log(chalk.gray(`      ${date}: ${value}`));
      });
    });
  }

  async viewEncounters() {
    await this.listPatients();
    const num = await this.getUserInput('\nEnter patient number: ');
    const index = parseInt(num) - 1;
    
    if (index < 0 || index >= this.patients.length) {
      console.log(chalk.red('❌ Invalid'));
      return;
    }
    
    const patient = this.patients[index];
    const encounters = this.getResourcesOfType(patient.fullData, 'Encounter');
    
    console.log(chalk.cyan(`\n🏥 HEALTHCARE ENCOUNTERS FOR ${patient.firstName} ${patient.lastName}:`));
    console.log(chalk.gray(`   Total encounters: ${encounters.length}\n`));
    
    encounters.slice(-15).forEach(e => {
      const type = e.type?.[0]?.text || e.type?.[0]?.coding?.[0]?.display || 'Visit';
      const startDate = e.period?.start?.split('T')[0] || '';
      const endDate = e.period?.end?.split('T')[0] || '';
      const status = e.status || 'unknown';
      const classCode = e.class?.code || '';
      
      console.log(`\n   🏥 ${type}`);
      console.log(chalk.gray(`      Class: ${classCode} | Status: ${status}`));
      console.log(chalk.gray(`      Date: ${startDate}${endDate && endDate !== startDate ? ` to ${endDate}` : ''}`));
      
      if (e.reasonCode?.[0]) {
        const reason = e.reasonCode[0].text || e.reasonCode[0].coding?.[0]?.display || '';
        if (reason) console.log(chalk.gray(`      Reason: ${reason}`));
      }
    });
  }

  async showStatistics() {
    console.log(chalk.cyan('\n📊 POPULATION STATISTICS:'));
    
    const alive = this.patients.filter(p => !p.deceased);
    const deceased = this.patients.filter(p => p.deceased);
    const male = this.patients.filter(p => p.gender === 'male');
    const female = this.patients.filter(p => p.gender === 'female');
    
    // Age distribution
    const ages = this.patients.map(p => this.calculateAge(p.birthDate));
    const avgAge = (ages.reduce((a, b) => a + b, 0) / ages.length).toFixed(1);
    
    const ageGroups = {
      '0-17': ages.filter(a => a <= 17).length,
      '18-39': ages.filter(a => a >= 18 && a <= 39).length,
      '40-64': ages.filter(a => a >= 40 && a <= 64).length,
      '65+': ages.filter(a => a >= 65).length
    };
    
    // Count total conditions and medications
    let totalConditions = 0;
    let totalMedications = 0;
    let totalProcedures = 0;
    let totalEncounters = 0;
    
    this.patients.forEach(p => {
      totalConditions += this.getResourcesOfType(p.fullData, 'Condition').length;
      totalMedications += this.getResourcesOfType(p.fullData, 'MedicationRequest').length;
      totalProcedures += this.getResourcesOfType(p.fullData, 'Procedure').length;
      totalEncounters += this.getResourcesOfType(p.fullData, 'Encounter').length;
    });

    console.log(`
👥 POPULATION OVERVIEW:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Total Patients: ${this.patients.length}
• Living: ${alive.length} (${((alive.length/this.patients.length)*100).toFixed(1)}%)
• Deceased: ${deceased.length} (${((deceased.length/this.patients.length)*100).toFixed(1)}%)

👫 GENDER DISTRIBUTION:
• Male: ${male.length} (${((male.length/this.patients.length)*100).toFixed(1)}%)
• Female: ${female.length} (${((female.length/this.patients.length)*100).toFixed(1)}%)

📅 AGE DISTRIBUTION:
• Average Age: ${avgAge} years
• 0-17 years: ${ageGroups['0-17']} patients
• 18-39 years: ${ageGroups['18-39']} patients
• 40-64 years: ${ageGroups['40-64']} patients
• 65+ years: ${ageGroups['65+']} patients

🏥 MEDICAL DATA TOTALS:
• Total Conditions: ${totalConditions} (avg ${(totalConditions/this.patients.length).toFixed(1)} per patient)
• Total Medications: ${totalMedications} (avg ${(totalMedications/this.patients.length).toFixed(1)} per patient)
• Total Procedures: ${totalProcedures} (avg ${(totalProcedures/this.patients.length).toFixed(1)} per patient)
• Total Encounters: ${totalEncounters} (avg ${(totalEncounters/this.patients.length).toFixed(1)} per patient)
`);
  }

  getResourcesOfType(bundle, resourceType) {
    if (!bundle?.entry) return [];
    return bundle.entry
      .filter(e => e.resource?.resourceType === resourceType)
      .map(e => e.resource);
  }

  calculateAge(birthDate) {
    if (!birthDate) return 0;
    const birth = new Date(birthDate);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  }

  async getUserInput(question) {
    return new Promise((resolve) => {
      this.rl.question(question, (answer) => {
        resolve(answer.trim());
      });
    });
  }
}

// Start viewer
const viewer = new SyntheaFHIRViewer();
viewer.start().catch(error => {
  console.error(chalk.red('❌ Fatal error:', error));
  process.exit(1);
});
