#!/bin/bash

# 🇬🇧 Francesco's UK Population - Quick Setup Script
# Email: francesco.combe@gmail.com
# Generated: 2026-03-11

echo "🇬🇧 Francesco's UK Population Database - Quick Setup"
echo "===================================================="
echo "👤 User: francesco.combe@gmail.com"
echo "📊 Population: 100 UK patients (61% F, 39% M)"
echo ""

# Check if we're in the right directory
if [ ! -f "francesco-config.json" ]; then
    echo "❌ Error: Please run this script from francesco-uk-population directory"
    echo "💡 Run: cd francesco-uk-population && bash quick-setup.sh"
    exit 1
fi

echo "📁 Checking files..."
echo "✅ Population data: $(ls uk-population-100-*.json 2>/dev/null || echo 'Missing')"
echo "✅ CSV data: $(ls uk-population-100-*.csv 2>/dev/null || echo 'Missing')"
echo "✅ Setup guide: $(ls FRANCESCO_SETUP.md 2>/dev/null || echo 'Missing')"
echo "✅ SQL import: $(ls supabase-import.sql 2>/dev/null || echo 'Missing')"
echo "✅ Configuration: $(ls francesco-config.json 2>/dev/null || echo 'Missing')"

echo ""
echo "🎯 Quick Setup Steps for Francesco:"
echo "=================================="

echo ""
echo "📋 Step 1: Create Supabase Account"
echo "   1. Go to: https://supabase.com"
echo "   2. Sign up with: francesco.combe@gmail.com"
echo "   3. Password: [Your secure password]"
echo "   4. Create new project: 'Francesco-UK-Population'"

echo ""
echo "🗄️  Step 2: Setup Database Structure"
echo "   1. In Supabase Dashboard → SQL Editor"
echo "   2. Copy entire content from: ../living-db-supabase-setup/schemas/population_schema.sql"
echo "   3. Paste and click 'Run' (creates tables, functions, etc.)"

echo ""
echo "📊 Step 3: Import Your 100 UK Patients"
echo "   Option A - Quick Sample (30 patients):"
echo "   1. Copy content from: supabase-import.sql"
echo "   2. Paste in SQL Editor and run"
echo ""
echo "   Option B - Full Import (100 patients):"
echo "   1. Update francesco-config.json with your Supabase URL/keys"
echo "   2. Run: node ../src/LivingPopulationDB.js import supabase uk-population-100-*.json"

echo ""
echo "🔄 Step 4: Start Living Simulation"
echo "   1. cd ../living-db-supabase-setup/scripts/"
echo "   2. Edit simulate.js with your credentials"
echo "   3. node simulate.js run (single cycle)"
echo "   4. node simulate.js continuous (ongoing simulation)"

echo ""
echo "📈 Step 5: Analyze Your Population"
echo "   1. View real-time dashboard in Supabase"
echo "   2. Run analytics queries from FRANCESCO_SETUP.md"
echo "   3. Monitor births, deaths, aging over time"

echo ""
echo "🔍 Your UK Population Statistics:"
echo "==============================="
echo "👫 Gender: 61 women (61%), 39 men (39%)"
echo "📅 Ages: 0-80+ years following UK Census 2024"
echo "🌍 Ethnicity: 81% White British, 19% other ethnic groups"
echo "📍 Regions: All UK regions represented proportionally"
echo "💰 Income: Realistic UK income distribution by age/gender"
echo "🏥 NHS: Valid NHS numbers and GP practice assignments"

echo ""
echo "📚 Documentation Available:"
echo "========================="
echo "📄 FRANCESCO_SETUP.md - Complete setup guide"
echo "⚙️  francesco-config.json - Database configuration"
echo "💾 uk-population-100-*.json - Complete population data"
echo "📊 uk-population-100-*.csv - CSV for analysis"
echo "🗄️  supabase-import.sql - Direct SQL import script"

echo ""
echo "🆘 Need Help?"
echo "============"
echo "📖 Read: FRANCESCO_SETUP.md for detailed instructions"
echo "🗄️  Database schema: ../living-db-supabase-setup/schemas/"
echo "🔧 Scripts: ../living-db-supabase-setup/scripts/"
echo "📊 Example queries in FRANCESCO_SETUP.md"

echo ""
echo "✨ Success Metrics:"
echo "=================="
echo "✅ Supabase project created"
echo "✅ Schema imported (population, events, simulation tables)"  
echo "✅ 100 UK patients imported successfully"
echo "✅ Demographics validation passes"
echo "✅ Simulation running (monthly cycles)"

echo ""
echo "🇬🇧 Ready to start your UK population simulation, Francesco!"
echo "Next: Create your Supabase account and follow the steps above."
echo ""
echo "Generated on $(date) for francesco.combe@gmail.com"