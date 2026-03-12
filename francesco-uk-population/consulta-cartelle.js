#!/usr/bin/env node

/**
 * Sistema di Consultazione Cartelle Mediche
 * Francesco's UK Population Medical Records Browser
 */

const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const readline = require('readline');

class MedicalRecordsBrowser {
  constructor() {
    this.recordsDir = path.join(__dirname, 'medical-records');
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  async start() {
    console.log(chalk.cyan(`
🏥 SISTEMA CONSULTAZIONE CARTELLE MEDICHE 🏥
============================================
NHS - Sistema Sanitario Nazionale UK
Francesco's Population Medical Records
============================================
`));

    try {
      await this.mainMenu();
    } catch (error) {
      console.error(chalk.red('❌ Errore:', error.message));
    } finally {
      this.rl.close();
    }
  }

  async mainMenu() {
    while (true) {
      console.log(chalk.yellow(`
📋 MENU PRINCIPALE:
1️⃣  Visualizza indice cartelle mediche
2️⃣  Cerca paziente per nome/ID
3️⃣  Cerca pazienti per condizione medica
4️⃣  Statistiche sistema sanitario
5️⃣  Visualizza cartella completa paziente
6️⃣  Report pazienti per età
7️⃣  Exit
`));

      const choice = await this.getUserInput('Seleziona opzione (1-7): ');

      switch (choice) {
        case '1':
          await this.showMedicalIndex();
          break;
        case '2':
          await this.searchPatientByName();
          break;
        case '3':
          await this.searchPatientsByCondition();
          break;
        case '4':
          await this.showSystemStatistics();
          break;
        case '5':
          await this.showCompleteRecord();
          break;
        case '6':
          await this.showPatientsByAge();
          break;
        case '7':
          console.log(chalk.green('👋 Arrivederci!'));
          return;
        default:
          console.log(chalk.red('❌ Opzione non valida'));
      }

      await this.getUserInput('\n📝 Premi ENTER per continuare...');
    }
  }

  async showMedicalIndex() {
    console.log(chalk.blue('\n📊 CARICAMENTO INDICE CARTELLE MEDICHE...'));
    
    try {
      const indexPath = path.join(this.recordsDir, 'medical_records_index.json');
      
      if (!await fs.pathExists(indexPath)) {
        console.log(chalk.red('❌ Indice non trovato. Il sistema di cartelle non è stato inizializzato.'));
        return;
      }

      const index = await fs.readJson(indexPath);
      
      console.log(chalk.green(`
📁 INDICE CARTELLE MEDICHE
========================
• Totale cartelle: ${index.totalRecords}
• Ultimo aggiornamento: ${new Date(index.lastGenerated).toLocaleString('it-IT')}

📈 DISTRIBUZIONE PER ETÀ:
${Object.entries(index.statistics.ageGroups).map(([age, count]) => 
  `• ${age} anni: ${count} pazienti`).join('\n')}

🏥 CONDIZIONI PIÙ COMUNI (Top 10):
${Object.entries(index.statistics.conditions)
  .sort(([,a], [,b]) => b - a)
  .slice(0, 10)
  .map(([condition, count], i) => `${String(i+1).padStart(2, ' ')}. ${condition.replace(/_/g, ' ')}: ${count} pazienti`)
  .join('\n')}

💊 FARMACI PIÙ PRESCRITTI (Top 10):
${Object.entries(index.statistics.medications)
  .sort(([,a], [,b]) => b - a)
  .slice(0, 10)
  .map(([medication, count], i) => `${String(i+1).padStart(2, ' ')}. ${medication}: ${count} pazienti`)
  .join('\n')}
`));
    } catch (error) {
      console.log(chalk.red('❌ Errore nel caricamento dell\'indice:', error.message));
    }
  }

  async searchPatientByName() {
    const searchTerm = await this.getUserInput('🔍 Inserisci nome, cognome o ID paziente: ');
    
    console.log(chalk.blue('\n🔍 RICERCA IN CORSO...'));
    
    try {
      const indexPath = path.join(this.recordsDir, 'medical_records_index.json');
      const index = await fs.readJson(indexPath);
      
      const results = index.patients.filter(patient => 
        patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        patient.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        patient.nhsNumber.toLowerCase().includes(searchTerm.toLowerCase())
      );

      if (results.length === 0) {
        console.log(chalk.yellow('⚠️  Nessun paziente trovato'));
        return;
      }

      console.log(chalk.green(`\n✅ TROVATI ${results.length} PAZIENTI:`));
      results.forEach((patient, i) => {
        console.log(chalk.cyan(`
${i + 1}. ${patient.name}
   • ID: ${patient.id}
   • NHS Number: ${patient.nhsNumber}
   • Età: ${patient.age} anni (${patient.gender === 'M' ? 'Maschio' : 'Femmina'})
   • Condizioni: ${patient.conditionsCount}
   • Farmaci: ${patient.medicationsCount}
   • Ultimo aggiornamento: ${new Date(patient.lastUpdated).toLocaleString('it-IT')}
   • File: ${patient.filePath}`));
      });

      if (results.length === 1) {
        const viewRecord = await this.getUserInput('\n👁️  Visualizzare cartella completa? (s/n): ');
        if (viewRecord.toLowerCase() === 's') {
          await this.displayPatientRecord(results[0].id);
        }
      }
    } catch (error) {
      console.log(chalk.red('❌ Errore nella ricerca:', error.message));
    }
  }

  async searchPatientsByCondition() {
    const condition = await this.getUserInput('🔍 Inserisci condizione medica (es. diabetes, hypertension): ');
    
    console.log(chalk.blue('\n🔍 RICERCA PAZIENTI CON CONDIZIONE...'));
    
    try {
      const indexPath = path.join(this.recordsDir, 'medical_records_index.json');
      const index = await fs.readJson(indexPath);
      
      // Load records and search for condition
      const results = [];
      
      for (const patient of index.patients) {
        const recordPath = path.join(this.recordsDir, patient.filePath);
        if (await fs.pathExists(recordPath)) {
          const record = await fs.readJson(recordPath);
          
          const hasCondition = record.medicalHistory.chronicConditions.some(cond => 
            cond.toLowerCase().includes(condition.toLowerCase())
          );
          
          if (hasCondition) {
            results.push({
              ...patient,
              conditions: record.medicalHistory.chronicConditions
            });
          }
        }
      }

      if (results.length === 0) {
        console.log(chalk.yellow('⚠️  Nessun paziente trovato con questa condizione'));
        return;
      }

      console.log(chalk.green(`\n✅ TROVATI ${results.length} PAZIENTI CON '${condition.toUpperCase()}':`));
      results.forEach((patient, i) => {
        console.log(chalk.cyan(`
${i + 1}. ${patient.name} (${patient.age} anni)
   • ID: ${patient.id}
   • Condizioni: ${patient.conditions.join(', ')}
   • Farmaci attivi: ${patient.medicationsCount}`));
      });
    } catch (error) {
      console.log(chalk.red('❌ Errore nella ricerca per condizione:', error.message));
    }
  }

  async showSystemStatistics() {
    console.log(chalk.blue('\n📊 CARICAMENTO STATISTICHE SISTEMA...'));
    
    try {
      const indexPath = path.join(this.recordsDir, 'medical_records_index.json');
      const index = await fs.readJson(indexPath);
      
      // Calculate additional statistics
      const totalConditions = Object.values(index.statistics.conditions).reduce((a, b) => a + b, 0);
      const totalMedications = Object.values(index.statistics.medications).reduce((a, b) => a + b, 0);
      const avgConditionsPerPatient = (totalConditions / index.totalRecords).toFixed(1);
      const avgMedicationsPerPatient = (totalMedications / index.totalRecords).toFixed(1);

      console.log(chalk.green(`
📈 STATISTICHE SISTEMA SANITARIO
===============================
👥 POPOLAZIONE:
• Totale pazienti registrati: ${index.totalRecords}
• Ultimo aggiornamento: ${new Date(index.lastGenerated).toLocaleString('it-IT')}

🏥 CONDIZIONI MEDICHE:
• Totale diagnosi registrate: ${totalConditions}
• Media condizioni per paziente: ${avgConditionsPerPatient}
• Condizioni uniche nel sistema: ${Object.keys(index.statistics.conditions).length}

💊 FARMACI:
• Totale prescrizioni attive: ${totalMedications}
• Media farmaci per paziente: ${avgMedicationsPerPatient}
• Farmaci diversi prescritti: ${Object.keys(index.statistics.medications).length}

👨‍👩‍👧‍👦 DISTRIBUZIONE PER ETÀ:
${Object.entries(index.statistics.ageGroups).map(([age, count]) => {
  const percentage = ((count / index.totalRecords) * 100).toFixed(1);
  return `• ${age} anni: ${count} pazienti (${percentage}%)`;
}).join('\n')}

🔝 TOP 5 CONDIZIONI:
${Object.entries(index.statistics.conditions)
  .sort(([,a], [,b]) => b - a)
  .slice(0, 5)
  .map(([condition, count], i) => {
    const percentage = ((count / index.totalRecords) * 100).toFixed(1);
    return `${i + 1}. ${condition.replace(/_/g, ' ')}: ${count} pazienti (${percentage}%)`;
  }).join('\n')}

💉 TOP 5 FARMACI:
${Object.entries(index.statistics.medications)
  .sort(([,a], [,b]) => b - a)
  .slice(0, 5)
  .map(([medication, count], i) => {
    const percentage = ((count / index.totalRecords) * 100).toFixed(1);
    return `${i + 1}. ${medication}: ${count} pazienti (${percentage}%)`;
  }).join('\n')}
`));
    } catch (error) {
      console.log(chalk.red('❌ Errore nel caricamento delle statistiche:', error.message));
    }
  }

  async showCompleteRecord() {
    const patientId = await this.getUserInput('👤 Inserisci ID paziente: ');
    await this.displayPatientRecord(patientId);
  }

  async displayPatientRecord(patientId) {
    try {
      const recordPath = path.join(this.recordsDir, `patient_${patientId}_medical_record.json`);
      
      if (!await fs.pathExists(recordPath)) {
        console.log(chalk.red(`❌ Cartella medica non trovata per paziente ${patientId}`));
        return;
      }

      const record = await fs.readJson(recordPath);
      
      console.log(chalk.green(`
🏥 CARTELLA MEDICA COMPLETA
==========================
👤 PAZIENTE: ${record.personalInfo.firstName} ${record.personalInfo.lastName}
• NHS Number: ${record.personalInfo.nhsNumber}
• Data di nascita: ${new Date(record.personalInfo.dateOfBirth).toLocaleDateString('it-IT')}
• Età: ${record.personalInfo.age} anni
• Sesso: ${record.personalInfo.gender === 'M' ? 'Maschio' : 'Femmina'}
• Indirizzo: ${record.personalInfo.address.street}, ${record.personalInfo.address.city}
• Postcode: ${record.personalInfo.address.postcode}
${record.personalInfo.status === 'deceased' ? `• ⚰️  DECEDUTO il ${new Date(record.personalInfo.dateOfDeath).toLocaleDateString('it-IT')}` : ''}

🩺 CONDIZIONI CRONICHE ATTIVE:
${record.medicalHistory.chronicConditions.length > 0 ? 
  record.medicalHistory.chronicConditions.map(cond => `• ${cond.replace(/_/g, ' ')}`).join('\n') : 
  '• Nessuna condizione cronica registrata'}

💊 FARMACI ATTUALI:
${record.treatments.currentMedications.length > 0 ? 
  record.treatments.currentMedications.map(med => 
    `• ${med.medication} ${med.dosage} - ${med.frequency} (dal ${new Date(med.startDate).toLocaleDateString('it-IT')})`
  ).join('\n') : 
  '• Nessun farmaco attualmente prescritto'}

🚨 ALLERGIE:
${record.medicalHistory.allergies.length > 0 ? 
  record.medicalHistory.allergies.map(allergy => `• ${allergy}`).join('\n') : 
  '• Nessuna allergia nota'}

👨‍💼 INFORMAZIONI SOCIALI:
• Occupazione: ${record.medicalHistory.socialHistory.occupation}
• Stile di vita: Esercizio ${record.medicalHistory.socialHistory.lifestyle.exercise}, Dieta ${record.medicalHistory.socialHistory.lifestyle.diet}
• Ore di sonno: ${record.medicalHistory.socialHistory.lifestyle.sleepHours}h
• Livello stress: ${record.medicalHistory.socialHistory.lifestyle.stressLevel}

⚠️  FATTORI DI RISCHIO:
${Object.entries(record.medicalHistory.socialHistory.riskFactors || {})
  .filter(([key, value]) => value)
  .map(([key]) => `• ${key.replace(/_/g, ' ')}`)
  .join('\n') || '• Nessun fattore di rischio identificato'}

📋 DIAGNOSI COMPLETE:
${Object.keys(record.diagnoses).length > 0 ? 
  Object.entries(record.diagnoses).map(([condition, diagnoses]) => 
    `• ${condition.replace(/_/g, ' ')}: ${diagnoses.length} episodi`
  ).join('\n') : 
  '• Nessuna diagnosi registrata'}

📝 ULTIME NOTE CLINICHE (5 più recenti):
${record.clinicalNotes.slice(-5).map(note => 
  `${new Date(note.date).toLocaleDateString('it-IT')} - ${note.type}: ${note.note}`
).join('\n') || '• Nessuna nota clinica'}

📅 CRONOLOGIA CLINICA (10 eventi più recenti):
${record.clinicalTimeline.slice(-10).map(entry => 
  `${new Date(entry.date).toLocaleDateString('it-IT')} - ${entry.description}`
).join('\n')}

📊 METADATI:
• Cartella creata: ${new Date(record.metadata.created).toLocaleString('it-IT')}
• Ultimo aggiornamento: ${new Date(record.metadata.lastUpdated).toLocaleString('it-IT')}
• Versione cartella: ${record.metadata.recordVersion}
`));

      // Ask if user wants to see the human-readable summary too
      const showSummary = await this.getUserInput('\n📄 Visualizzare anche riassunto leggibile? (s/n): ');
      if (showSummary.toLowerCase() === 's') {
        await this.showReadableSummary(patientId);
      }
      
    } catch (error) {
      console.log(chalk.red('❌ Errore nel caricamento della cartella:', error.message));
    }
  }

  async showReadableSummary(patientId) {
    try {
      const summaryPath = path.join(this.recordsDir, `patient_${patientId}_summary.txt`);
      
      if (await fs.pathExists(summaryPath)) {
        const summary = await fs.readFile(summaryPath, 'utf8');
        console.log(chalk.cyan('\n📄 RIASSUNTO LEGGIBILE:'));
        console.log(chalk.white(summary));
      } else {
        console.log(chalk.yellow('⚠️  Riassunto leggibile non disponibile'));
      }
    } catch (error) {
      console.log(chalk.red('❌ Errore nel caricamento del riassunto:', error.message));
    }
  }

  async showPatientsByAge() {
    const ageRange = await this.getUserInput('👴 Inserisci fascia età (es. "18-65" o "65+" o "0-18"): ');
    
    console.log(chalk.blue('\n🔍 RICERCA PAZIENTI PER ETÀ...'));
    
    try {
      let minAge = 0, maxAge = 150;
      
      if (ageRange.includes('-')) {
        [minAge, maxAge] = ageRange.split('-').map(age => parseInt(age.trim()));
      } else if (ageRange.includes('+')) {
        minAge = parseInt(ageRange.replace('+', '').trim());
        maxAge = 150;
      } else {
        const age = parseInt(ageRange.trim());
        minAge = maxAge = age;
      }

      const indexPath = path.join(this.recordsDir, 'medical_records_index.json');
      const index = await fs.readJson(indexPath);
      
      const results = index.patients.filter(patient => 
        patient.age >= minAge && patient.age <= maxAge
      );

      if (results.length === 0) {
        console.log(chalk.yellow(`⚠️  Nessun paziente trovato nella fascia ${ageRange} anni`));
        return;
      }

      console.log(chalk.green(`\n✅ TROVATI ${results.length} PAZIENTI (${ageRange} anni):`));
      
      // Sort by age
      results.sort((a, b) => a.age - b.age);
      
      results.forEach((patient, i) => {
        console.log(chalk.cyan(`${String(i + 1).padStart(3, ' ')}. ${patient.name} (${patient.age} anni, ${patient.gender === 'M' ? 'M' : 'F'}) - Condizioni: ${patient.conditionsCount}`));
      });

      // Show statistics
      const avgAge = (results.reduce((sum, p) => sum + p.age, 0) / results.length).toFixed(1);
      const maleCount = results.filter(p => p.gender === 'M').length;
      const femaleCount = results.filter(p => p.gender === 'F').length;
      
      console.log(chalk.yellow(`
📊 STATISTICHE FASCIA ${ageRange} ANNI:
• Totale pazienti: ${results.length}
• Età media: ${avgAge} anni
• Maschi: ${maleCount} (${((maleCount/results.length)*100).toFixed(1)}%)
• Femmine: ${femaleCount} (${((femaleCount/results.length)*100).toFixed(1)}%)
`));
      
    } catch (error) {
      console.log(chalk.red('❌ Errore nella ricerca per età:', error.message));
    }
  }

  async getUserInput(question) {
    return new Promise((resolve) => {
      this.rl.question(question, (answer) => {
        resolve(answer.trim());
      });
    });
  }
}

// Start the medical records browser
const browser = new MedicalRecordsBrowser();
browser.start().catch(error => {
  console.error(chalk.red('❌ Errore fatale:', error));
  process.exit(1);
});