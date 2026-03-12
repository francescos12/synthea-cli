#!/bin/bash

# Francesco's UK Population Medical System
# Complete system launcher with all medical records functionality

echo "🏥 FRANCESCO'S UK POPULATION MEDICAL SYSTEM 🏥"
echo "=============================================="
echo "Sistema completo di simulazione popolazione con cartelle mediche"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

while true; do
    echo -e "${CYAN}📋 MENU PRINCIPALE:${NC}"
    echo "1️⃣  Avvia simulazione popolazione completa"
    echo "2️⃣  Avvia dashboard web (http://localhost:3000)"
    echo "3️⃣  Consulta cartelle mediche (terminale)"
    echo "4️⃣  Verifica stato sistema"
    echo "5️⃣  Mostra statistiche complete"
    echo "6️⃣  Pulisci dati e ricomincia"
    echo "7️⃣  Exit"
    echo ""
    echo -e "${YELLOW}💡 CARATTERISTICHE SISTEMA:${NC}"
    echo "• 🗂️  Cartelle mediche complete per ogni cittadino"
    echo "• 📊 Analytics medici segregati per tipo malattia"
    echo "• 🌐 Dashboard web live con visualizzazione real-time"
    echo "• 🔍 Sistema di ricerca e consultazione cartelle"
    echo "• 📈 Tracking completo cronologia clinica"
    echo "• 💊 Gestione farmaci e prescrizioni"
    echo ""
    read -p "Seleziona opzione (1-7): " choice

    case $choice in
        1)
            echo -e "${GREEN}🚀 Avvio simulazione popolazione completa...${NC}"
            echo "• Simulazione con realismo 100%"
            echo "• Monitoraggio tutte le malattie conosciute"
            echo "• Generazione cartelle mediche complete"
            echo "• 1 anno simulato = 1 ora reale"
            echo ""
            node RealTimeDiseaseSimulator.js
            ;;
        2)
            echo -e "${BLUE}🌐 Avvio dashboard web...${NC}"
            echo "Dashboard disponibile su: http://localhost:3000"
            echo "• Visualizzazione live popolazione"
            echo "• Charts interattivi malattie"
            echo "• Consultazione cartelle mediche web"
            echo "• Real-time updates ogni 5 secondi"
            echo ""
            node dashboard-server.js
            ;;
        3)
            echo -e "${PURPLE}🗂️  Apertura sistema consultazione cartelle...${NC}"
            echo "Sistema terminale per consultazione cartelle mediche complete"
            echo ""
            node consulta-cartelle.js
            ;;
        4)
            echo -e "${YELLOW}⚙️  Verifica stato sistema...${NC}"
            echo ""
            echo -e "${CYAN}📊 STATO SIMULAZIONE:${NC}"
            if pgrep -f "RealTimeDiseaseSimulator.js" > /dev/null; then
                echo -e "${GREEN}✅ Simulazione ATTIVA${NC}"
                echo "PID: $(pgrep -f RealTimeDiseaseSimulator.js)"
            else
                echo -e "${RED}❌ Simulazione NON ATTIVA${NC}"
            fi
            echo ""
            
            echo -e "${CYAN}🌐 STATO DASHBOARD:${NC}"
            if pgrep -f "dashboard-server.js" > /dev/null; then
                echo -e "${GREEN}✅ Dashboard SERVER ATTIVO${NC}"
                echo "PID: $(pgrep -f dashboard-server.js)"
                echo "URL: http://localhost:3000"
            else
                echo -e "${RED}❌ Dashboard SERVER NON ATTIVO${NC}"
            fi
            echo ""
            
            echo -e "${CYAN}🗂️  CARTELLE MEDICHE:${NC}"
            if [ -d "medical-records" ]; then
                record_count=$(ls -1 medical-records/patient_*_medical_record.json 2>/dev/null | wc -l)
                summary_count=$(ls -1 medical-records/patient_*_summary.txt 2>/dev/null | wc -l)
                echo -e "${GREEN}✅ Directory cartelle presente${NC}"
                echo "• Cartelle complete: ${record_count}"
                echo "• Riassunti leggibili: ${summary_count}"
                if [ -f "medical-records/medical_records_index.json" ]; then
                    echo -e "${GREEN}• Indice cartelle presente${NC}"
                else
                    echo -e "${YELLOW}• Indice cartelle da generare${NC}"
                fi
            else
                echo -e "${RED}❌ Directory cartelle NON PRESENTE${NC}"
            fi
            echo ""
            read -p "Premi ENTER per continuare..."
            ;;
        5)
            echo -e "${CYAN}📈 STATISTICHE COMPLETE SISTEMA...${NC}"
            echo ""
            
            # Population stats
            if [ -d "snapshots" ]; then
                latest_snapshot=$(ls -1t snapshots/year_*.json 2>/dev/null | head -1)
                if [ ! -z "$latest_snapshot" ]; then
                    echo -e "${GREEN}📊 ULTIMO SNAPSHOT POPOLAZIONE:${NC}"
                    echo "File: $latest_snapshot"
                    # Extract basic info using node
                    node -e "
                        const fs = require('fs');
                        try {
                            const data = JSON.parse(fs.readFileSync('$latest_snapshot'));
                            console.log(\`Anno simulato: \${data.year}\`);
                            console.log(\`Popolazione viva: \${data.analytics.demographics.total.living}\`);
                            console.log(\`Popolazione deceduta: \${data.analytics.demographics.total.deceased}\`);
                            console.log(\`Tasso mortalità: \${data.analytics.demographics.total.mortalityRate}\`);
                            const topDiseases = Object.entries(data.analytics.diseaseAnalysis.prevalence).slice(0,5);
                            console.log('Top 5 malattie:');
                            topDiseases.forEach(([disease, data], i) => console.log(\`  \${i+1}. \${disease}: \${data.cases} casi\`));
                        } catch(e) { console.log('Errore lettura snapshot'); }
                    "
                    echo ""
                fi
            fi
            
            # Medical records stats
            if [ -f "medical-records/medical_records_index.json" ]; then
                echo -e "${GREEN}🗂️  STATISTICHE CARTELLE MEDICHE:${NC}"
                node -e "
                    const fs = require('fs');
                    try {
                        const index = JSON.parse(fs.readFileSync('medical-records/medical_records_index.json'));
                        console.log(\`Totale cartelle: \${index.totalRecords}\`);
                        console.log(\`Ultimo aggiornamento: \${new Date(index.lastGenerated).toLocaleString('it-IT')}\`);
                        console.log('Distribuzione età:');
                        Object.entries(index.statistics.ageGroups).forEach(([age, count]) => 
                            console.log(\`  \${age}: \${count} pazienti\`));
                        console.log('Top 5 condizioni:');
                        Object.entries(index.statistics.conditions).sort(([,a], [,b]) => b-a).slice(0,5)
                            .forEach(([cond, count], i) => console.log(\`  \${i+1}. \${cond}: \${count}\`));
                    } catch(e) { console.log('Errore lettura indice cartelle'); }
                "
            else
                echo -e "${YELLOW}⚠️  Indice cartelle mediche non disponibile${NC}"
            fi
            echo ""
            read -p "Premi ENTER per continuare..."
            ;;
        6)
            echo -e "${RED}🗑️  PULIZIA COMPLETA SISTEMA...${NC}"
            echo "⚠️  ATTENZIONE: Questa operazione eliminerà tutti i dati!"
            echo "• Tutti i file di simulazione"
            echo "• Tutte le cartelle mediche"
            echo "• Tutti gli snapshot e reports"
            echo ""
            read -p "Sei sicuro? Scrivi 'CONFERMA' per procedere: " confirm
            
            if [ "$confirm" = "CONFERMA" ]; then
                echo -e "${YELLOW}🧹 Pulizia in corso...${NC}"
                
                # Stop running processes
                pkill -f "RealTimeDiseaseSimulator.js" 2>/dev/null
                pkill -f "dashboard-server.js" 2>/dev/null
                
                # Remove data directories and files
                rm -rf medical-records/ 2>/dev/null
                rm -rf snapshots/ 2>/dev/null
                rm -f monthly_events.jsonl 2>/dev/null
                rm -f medical_report_year_*.json 2>/dev/null
                rm -f medical_summary_year_*.txt 2>/dev/null
                
                echo -e "${GREEN}✅ Pulizia completata!${NC}"
                echo "Sistema pronto per una nuova simulazione"
            else
                echo -e "${YELLOW}❌ Pulizia annullata${NC}"
            fi
            echo ""
            read -p "Premi ENTER per continuare..."
            ;;
        7)
            echo -e "${GREEN}👋 Arrivederci dal Medical System di Francesco!${NC}"
            exit 0
            ;;
        *)
            echo -e "${RED}❌ Opzione non valida. Seleziona 1-7.${NC}"
            ;;
    esac
    echo ""
done