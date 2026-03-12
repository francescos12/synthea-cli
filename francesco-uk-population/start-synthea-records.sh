#!/bin/bash

echo ""
echo "🏥 =============================================="
echo "   SYNTHEA REAL MEDICAL RECORDS SYSTEM"
echo "   FHIR R4 Standard - Authentic Patient Data"
echo "=============================================="
echo ""

cd /workspaces/synthea-cli/francesco-uk-population

# Check if records exist
RECORDS_COUNT=$(ls -1 synthea-records/*.json 2>/dev/null | wc -l)

if [ "$RECORDS_COUNT" -eq "0" ]; then
    echo "⚠️  No Synthea records found!"
    echo ""
    echo "Generate patients with:"
    echo "  cd /workspaces/synthea-cli/synthea"
    echo "  ./run_synthea -p 50 Massachusetts"
    echo "  cp output/fhir/*.json ../francesco-uk-population/synthea-records/"
    echo ""
    exit 1
fi

echo "📊 Found $RECORDS_COUNT FHIR records"
echo ""
echo "Choose an option:"
echo ""
echo "1) 🌐 Start Web Dashboard (port 3001)"
echo "2) 💻 Terminal Viewer (interactive)"
echo "3) 📖 View single patient record"
echo "4) 📊 Quick statistics"
echo "5) 🔄 Generate MORE patients with Synthea"
echo "6) Exit"
echo ""

read -p "Select (1-6): " choice

case $choice in
    1)
        echo ""
        echo "🚀 Starting Synthea Records Dashboard..."
        echo "📡 API Server: http://localhost:3001"
        echo "🌐 Dashboard:  http://localhost:3001"
        echo ""
        echo "Press Ctrl+C to stop"
        echo ""
        node synthea-api-server.js
        ;;
    2)
        echo ""
        node view-synthea-records.js
        ;;
    3)
        echo ""
        echo "Available patients:"
        ls synthea-records/*.json | grep -v hospital | grep -v practitioner | head -20
        echo ""
        read -p "Enter filename to view: " filename
        if [ -f "synthea-records/$filename" ]; then
            cat "synthea-records/$filename" | node -e "
                let data = '';
                process.stdin.on('data', chunk => data += chunk);
                process.stdin.on('end', () => {
                    const bundle = JSON.parse(data);
                    const patient = bundle.entry.find(e => e.resource.resourceType === 'Patient')?.resource;
                    if (patient) {
                        const name = patient.name?.[0];
                        console.log('\\n👤 Patient:', (name?.given?.join(' ') || '') + ' ' + (name?.family || ''));
                        console.log('📅 Birth:', patient.birthDate);
                        console.log('⚧  Gender:', patient.gender);
                        console.log('📍 Status:', patient.deceasedDateTime ? 'Deceased' : 'Living');
                    }
                    const conditions = bundle.entry.filter(e => e.resource.resourceType === 'Condition');
                    console.log('\\n🩺 Conditions:', conditions.length);
                    conditions.slice(0,10).forEach(c => {
                        console.log('  •', c.resource.code?.coding?.[0]?.display);
                    });
                    const meds = bundle.entry.filter(e => e.resource.resourceType === 'MedicationRequest');
                    console.log('\\n💊 Medications:', meds.length);
                });
            "
        else
            echo "File not found"
        fi
        ;;
    4)
        echo ""
        echo "📊 Quick Statistics:"
        echo "===================="
        echo "Total FHIR files: $RECORDS_COUNT"
        
        PATIENT_COUNT=$(ls synthea-records/*.json | grep -v hospital | grep -v practitioner | wc -l)
        echo "Patient bundles: $PATIENT_COUNT"
        
        # Count conditions across all files
        CONDITIONS=$(grep -h '"resourceType": "Condition"' synthea-records/*.json 2>/dev/null | wc -l)
        echo "Total conditions: $CONDITIONS"
        
        MEDS=$(grep -h '"resourceType": "MedicationRequest"' synthea-records/*.json 2>/dev/null | wc -l)
        echo "Total medications: $MEDS"
        
        PROCEDURES=$(grep -h '"resourceType": "Procedure"' synthea-records/*.json 2>/dev/null | wc -l)
        echo "Total procedures: $PROCEDURES"
        
        echo ""
        ;;
    5)
        echo ""
        read -p "How many patients to generate? " count
        echo "🚀 Generating $count patients with Synthea..."
        cd /workspaces/synthea-cli/synthea
        ./run_synthea -p "$count" Massachusetts
        echo ""
        echo "📂 Copying new records..."
        cp output/fhir/*.json ../francesco-uk-population/synthea-records/
        echo "✅ Done! New records added."
        ;;
    6)
        echo "👋 Bye!"
        exit 0
        ;;
    *)
        echo "Invalid option"
        ;;
esac