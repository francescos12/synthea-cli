#!/bin/bash

# 🇬🇧 Francesco's Live Disease Simulation
# 1 REAL HOUR = 1 SIMULATED YEAR
# Complete UK disease development and progression

echo "⚡ Francesco's Accelerated UK Disease Simulation"
echo "=============================================="
echo "🕐 1 REAL MINUTE = 1 SIMULATED MONTH"
echo "🕐 1 REAL HOUR = 1 SIMULATED YEAR"
echo "🏥 Full UK NHS disease statistics & progression"
echo ""

# Check if population file exists
POPULATION_FILE="uk-population-100-2026-03-11T20-54-05.json"
if [ ! -f "$POPULATION_FILE" ]; then
    echo "❌ Population file not found: $POPULATION_FILE"
    echo "💡 Make sure you're in the francesco-uk-population directory"
    exit 1
fi

echo "📊 Found population: $POPULATION_FILE"
echo "👥 Starting with 100 UK patients..."
echo ""

# Create simulation output directory
SIMULATION_DIR="live_simulation_$(date +%Y%m%d_%H%M%S)"
mkdir -p "$SIMULATION_DIR"

echo "📁 Simulation output: $SIMULATION_DIR"
echo ""

echo "🎬 SIMULATION STARTING..."
echo "========================"
echo "⏰ Watch your population develop diseases in real-time!"
echo "🔄 Each minute = 1 month of life"
echo "🏥 Diseases appear based on UK NHS statistics"
echo "📈 Watch progression, complications, births, deaths"
echo ""
echo "⚠️  Press Ctrl+C to stop simulation and generate report"
echo ""

# Start the real-time simulation
node RealTimeDiseaseSimulator.js "$POPULATION_FILE" "$SIMULATION_DIR"

echo ""
echo "📊 Simulation completed!"
echo "📁 Results saved in: $SIMULATION_DIR"
echo "📋 Check final_report.json for summary"
echo "📸 Yearly snapshots available in snapshots/"
echo ""
echo "🇬🇧 Francesco, your UK population lived a full accelerated life!"