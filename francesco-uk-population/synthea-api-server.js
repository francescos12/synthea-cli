#!/usr/bin/env node

/**
 * Synthea Records API Server
 * REST API for real Synthea FHIR medical records
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs-extra');
const path = require('path');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const recordsDir = path.join(__dirname, 'synthea-records');

// Load and parse all patients at startup
let patients = [];

async function loadPatients() {
  console.log('📂 Loading Synthea FHIR records...');
  
  const files = await fs.readdir(recordsDir);
  const patientFiles = files.filter(f => f.endsWith('.json') && !f.includes('hospital') && !f.includes('practitioner'));
  
  for (const file of patientFiles) {
    try {
      const bundle = await fs.readJson(path.join(recordsDir, file));
      const patient = extractPatientInfo(bundle, file);
      if (patient) {
        patients.push(patient);
      }
    } catch (error) {
      console.error(`Error loading ${file}:`, error.message);
    }
  }
  
  console.log(`✅ Loaded ${patients.length} patients`);
}

function extractPatientInfo(bundle, filename) {
  try {
    const entries = bundle.entry || [];
    const patientEntry = entries.find(e => e.resource?.resourceType === 'Patient');
    
    if (!patientEntry) return null;
    
    const patient = patientEntry.resource;
    const name = patient.name?.[0];
    
    return {
      id: patient.id,
      filename: filename,
      name: `${name?.given?.join(' ') || ''} ${name?.family || ''}`.trim(),
      birthDate: patient.birthDate,
      gender: patient.gender,
      deceased: patient.deceasedDateTime || patient.deceasedBoolean || false,
      address: patient.address?.[0],
      conditions: entries.filter(e => e.resource?.resourceType === 'Condition').map(e => ({
        code: e.resource.code?.coding?.[0]?.code,
        display: e.resource.code?.coding?.[0]?.display,
        system: e.resource.code?.coding?.[0]?.system,
        onset: e.resource.onsetDateTime,
        status: e.resource.clinicalStatus?.coding?.[0]?.code,
        category: e.resource.category?.[0]?.coding?.[0]?.display
      })),
      medications: entries.filter(e => e.resource?.resourceType === 'MedicationRequest').map(e => ({
        code: e.resource.medicationCodeableConcept?.coding?.[0]?.code,
        display: e.resource.medicationCodeableConcept?.coding?.[0]?.display,
        authoredOn: e.resource.authoredOn,
        status: e.resource.status
      })),
      procedures: entries.filter(e => e.resource?.resourceType === 'Procedure').map(e => ({
        code: e.resource.code?.coding?.[0]?.code,
        display: e.resource.code?.coding?.[0]?.display,
        performedDateTime: e.resource.performedDateTime || e.resource.performedPeriod?.start,
        status: e.resource.status
      })),
      observations: entries.filter(e => e.resource?.resourceType === 'Observation').map(e => ({
        code: e.resource.code?.coding?.[0]?.display,
        value: e.resource.valueQuantity?.value,
        unit: e.resource.valueQuantity?.unit,
        effectiveDateTime: e.resource.effectiveDateTime
      })),
      encounters: entries.filter(e => e.resource?.resourceType === 'Encounter').map(e => ({
        type: e.resource.type?.[0]?.coding?.[0]?.display,
        start: e.resource.period?.start,
        end: e.resource.period?.end,
        status: e.resource.status
      })),
      immunizations: entries.filter(e => e.resource?.resourceType === 'Immunization').map(e => ({
        vaccine: e.resource.vaccineCode?.coding?.[0]?.display,
        date: e.resource.occurrenceDateTime
      })),
      allergies: entries.filter(e => e.resource?.resourceType === 'AllergyIntolerance').map(e => ({
        substance: e.resource.code?.coding?.[0]?.display,
        type: e.resource.type,
        category: e.resource.category?.[0]
      }))
    };
  } catch (error) {
    return null;
  }
}

function calculateAge(birthDate) {
  if (!birthDate) return null;
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

// API Endpoints

app.get('/api/stats', (req, res) => {
  const living = patients.filter(p => !p.deceased);
  const deceased = patients.filter(p => p.deceased);
  
  const conditionCounts = {};
  const medicationCounts = {};
  
  patients.forEach(p => {
    p.conditions.forEach(c => {
      const name = c.display || 'Unknown';
      conditionCounts[name] = (conditionCounts[name] || 0) + 1;
    });
    p.medications.forEach(m => {
      const name = m.display || 'Unknown';
      medicationCounts[name] = (medicationCounts[name] || 0) + 1;
    });
  });
  
  const topConditions = Object.entries(conditionCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 20)
    .map(([name, count]) => ({ name, count, percentage: (count / patients.length * 100).toFixed(1) }));
  
  const topMedications = Object.entries(medicationCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 20)
    .map(([name, count]) => ({ name, count }));
  
  res.json({
    total: patients.length,
    living: living.length,
    deceased: deceased.length,
    mortalityRate: (deceased.length / patients.length * 100).toFixed(1),
    topConditions,
    topMedications
  });
});

app.get('/api/patients', (req, res) => {
  const { search, condition, status } = req.query;
  
  let result = [...patients];
  
  if (search) {
    result = result.filter(p => 
      p.name.toLowerCase().includes(search.toLowerCase())
    );
  }
  
  if (condition) {
    result = result.filter(p => 
      p.conditions.some(c => 
        (c.display || '').toLowerCase().includes(condition.toLowerCase())
      )
    );
  }
  
  if (status === 'living') {
    result = result.filter(p => !p.deceased);
  } else if (status === 'deceased') {
    result = result.filter(p => p.deceased);
  }
  
  res.json(result.map(p => ({
    id: p.id,
    name: p.name,
    age: calculateAge(p.birthDate),
    gender: p.gender,
    deceased: p.deceased,
    conditionsCount: p.conditions.length,
    medicationsCount: p.medications.length,
    proceduresCount: p.procedures.length
  })));
});

app.get('/api/patients/:id', (req, res) => {
  const patient = patients.find(p => p.id === req.params.id);
  
  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }
  
  res.json({
    ...patient,
    age: calculateAge(patient.birthDate)
  });
});

app.get('/api/conditions', (req, res) => {
  const conditionCounts = {};
  
  patients.forEach(p => {
    p.conditions.forEach(c => {
      const name = c.display || 'Unknown';
      if (!conditionCounts[name]) {
        conditionCounts[name] = {
          name,
          count: 0,
          patients: []
        };
      }
      conditionCounts[name].count++;
      conditionCounts[name].patients.push({ id: p.id, name: p.name });
    });
  });
  
  res.json(Object.values(conditionCounts).sort((a, b) => b.count - a.count));
});

app.get('/api/medications', (req, res) => {
  const medicationCounts = {};
  
  patients.forEach(p => {
    p.medications.forEach(m => {
      const name = m.display || 'Unknown';
      if (!medicationCounts[name]) {
        medicationCounts[name] = {
          name,
          prescriptions: 0,
          patients: new Set()
        };
      }
      medicationCounts[name].prescriptions++;
      medicationCounts[name].patients.add(p.id);
    });
  });
  
  res.json(Object.values(medicationCounts)
    .map(m => ({ ...m, patients: m.patients.size }))
    .sort((a, b) => b.prescriptions - a.prescriptions));
});

// Serve static dashboard
app.use(express.static(path.join(__dirname, 'synthea-dashboard')));

// Start server
loadPatients().then(() => {
  app.listen(PORT, () => {
    console.log(`
🏥 SYNTHEA RECORDS API SERVER
============================
📡 API running on http://localhost:${PORT}
📊 Dashboard: http://localhost:${PORT}

Endpoints:
- GET /api/stats          - Global statistics
- GET /api/patients       - List patients (query: search, condition, status)
- GET /api/patients/:id   - Patient details
- GET /api/conditions     - All conditions with counts
- GET /api/medications    - All medications with counts
    `);
  });
});