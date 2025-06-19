# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with the Virtual Airline Management codebase.

> **📋 Complete Project Details**: See [PROJECT_STATUS.md](PROJECT_STATUS.md) for comprehensive documentation, technical architecture, current features, and development roadmap.

## Quick Development Reference

Virtual Airline Management is a **Flask-based airline tycoon web application** with real-time 3D flight tracking. Players manage $100B airline empires competing against 8 AI airlines across 66 global airports.

## Essential Development Commands

### **Setup and Run**
```bash
# Install dependencies and initialize
pip install -r requirements.txt
python scripts/initial_setup.py
python scripts/populate_routes_and_airports.py

# Run the game
python flask_app.py
# Open browser to http://127.0.0.1:5000
```

### **Database Management**
```bash
python scripts/initial_setup.py        # Reset/recreate database
python scripts/create_airline_data.py  # Add AI airlines
```

## Key Development Patterns

### **Configuration Access**
```python
from core.config_manager import ConfigManager
config_manager = ConfigManager()
db_path = config_manager.get_database_path('userdata')
```

### **Database Operations**
Use `database_utils` module for consistent operations. Database supports multi-airline through `airline_id` foreign keys.

## Important Notes
- Game uses Flask + Socket.IO for real-time WebSocket communication
- All graphics modes: 2D (Leaflet), 3D (MapTiler), Globe/Simulator (Cesium)
- 8 AI airlines with Budget/Premium/Aggressive strategies compete dynamically
- $100B starting capital, 66 airports, 168 routes, 12+ aircraft models

---

**Full documentation in PROJECT_STATUS.md** - includes complete feature list, technical architecture, and addiction-focused development roadmap.