# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with the Virtual Airline Management codebase - a comprehensive airline tycoon simulation game.

## Current Game State (Updated)

Virtual Airline Management is a **Flask-based web application** that simulates a complete airline tycoon experience with real-time flight tracking, AI competition, and comprehensive economic management. Players start with $100B capital and compete against 8 AI airlines across 66 global airports.

## Architecture Overview

### **Web Application Stack**
- **Backend**: Flask + Socket.IO for real-time communication
- **Frontend**: Single-page web application with Leaflet, MapTiler SDK, and Cesium
- **Database**: SQLite for game state persistence
- **Real-time**: WebSocket-based aircraft position updates
- **3D Graphics**: Multiple viewing modes (2D, 3D terrain, Globe, Flight simulator)

### **Core Components**

#### **Main Application Files**
- **`flask_app.py`**: Flask web server with Socket.IO endpoints for real-time communication
- **`templates/index.html`**: Complete single-page application with comprehensive tutorial (12 steps)
- **`static/css/style.css`**: Dark theme optimized for extended gameplay
- **`static/js/app.js`**: Real-time client with 3D support and camera following

#### **Core Modules (`core/`)**
- **`config_manager.py`**: Singleton ConfigManager for game configuration
- **`database_utils.py`**: Database operations and SQL utilities
- **`utils.py`**: Shared utility functions

#### **Game Feature Modules (`modules/`)**
- **`aircraft_marketplace.py`**: Aircraft buying/selling with lease/purchase options
- **`route_management.py`**: Route economics, assignments, and profitability analysis
- **`ai_competition.py`**: 8 AI airline competitors with different strategies
- **`forecasting_engine.py`**: Economic forecasting and market analysis
- **`secondary_aircraft_market.py`**: Used aircraft trading system

#### **Setup Scripts (`scripts/`)**
- **`initial_setup.py`**: Database initialization
- **`create_airline_data.py`**: Sample airline and competition data
- **`populate_routes_and_airports.py`**: Global route and airport data (66 airports, 168 routes)

## Current Game Features (Comprehensive)

### **🌍 Global Route Network**
- **66 major airports** worldwide across all continents
- **168 available routes** with realistic city-pair connections
- **Real-time aircraft tracking** with curved flight path visualization
- **Dynamic weather system** (rain, storms, fog, wind) affecting operations every 2-5 minutes

### **💼 Advanced Fleet Management**
- **Aircraft marketplace** with multiple financing options:
  - **Cash Purchase**: Full ownership, no monthly payments
  - **Lease Agreements**: Lower upfront cost, monthly payments
- **Fleet value tracking** with 4% annual depreciation
- **12+ realistic aircraft models** (A320neo, B737 MAX, A350, etc.)
- **Aircraft selling system** for fleet optimization (only when parked)

### **📊 Comprehensive Economics Engine**
- **$100B starting capital** for building aviation empire
- **Real-time financial tracking**: Net Worth, Cash Flow, ROI monitoring
- **Route profitability analysis** with detailed cost breakdowns:
  - Fuel costs: ~40% of operating expenses
  - Crew costs: ~20% of operating expenses  
  - Maintenance: ~25% of expenses
  - Airport fees: ~15% of expenses
- **Passenger load factors**: Random 50-95% affecting revenue per flight
- **Dynamic pricing system** with frequency and fare optimization

### **🤖 AI Competition System**
- **8 AI competitor airlines** with unique personalities:
  - GlobalWings Airways, SkyBridge, EconoFly, and others
  - Different strategies: Budget, Premium, Aggressive
- **Dynamic market competition** affecting route profitability
- **AI decision making**: Route expansion, pricing adjustments, fleet growth
- **Market share battles** with competitive responses

### **🎮 Immersive Flight Experience**
- **Multiple viewing modes**:
  - **2D Map**: Traditional Leaflet-based top-down view
  - **3D Terrain**: MapTiler SDK with realistic landscapes and aircraft models
  - **Globe Mode**: Full 3D Earth visualization
  - **Flight Simulator**: Cesium-powered realistic flight physics
- **Smart camera following** across all modes
- **Interactive flight selection** with automatic tracking and zoom
- **Time acceleration**: 0.05x to 200x speed multipliers

### **⚡ Professional Interface**
- **Compact control panel** with icon-based navigation
- **Real-time statistics dashboard** with live flight metrics
- **Comprehensive 12-step tutorial** built into the game
- **Dark theme** optimized for extended gameplay sessions
- **Tabbed management system**: Flights, Economics, Marketplace, Routes, Fleet

## Development Commands

### **Setup and Installation**
```bash
# Clone and setup
git clone <repository-url>
cd VirtualAirlineManagement

# Install dependencies
pip install -r requirements.txt

# Initialize game database
python scripts/initial_setup.py

# Create sample airline and competition data
python scripts/create_airline_data.py

# Populate global routes and airports (66 airports, 168 routes)
python scripts/populate_routes_and_airports.py
```

### **Running the Game**
```bash
# Launch web application
python flask_app.py

# Open browser to http://127.0.0.1:5000
```

### **Database Management**
```bash
# Reset/recreate all tables
python scripts/initial_setup.py

# Update database schema for new features
python scripts/update_database_schema.py

# Migrate aircraft system
python scripts/migrate_aircraft_system.py

# Diagnose database issues
python scripts/diagnose_issues.py
```

## Current Tutorial Content (12 Steps)

The game includes a comprehensive interactive tutorial covering:

1. **Welcome & Overview**: Game introduction and features
2. **Map Understanding**: Airport markers, flight status colors, weather
3. **Fleet Building**: Aircraft financing options (cash vs lease)
4. **Route Economics**: Financial analysis and cost breakdowns
5. **Weather Challenges**: Dynamic weather impact on operations
6. **Control Panel**: Time speed, financial displays, toggles
7. **Advanced Flight Tracking**: 3D modes and camera following
8. **Aircraft Trading**: Selling, fleet optimization, depreciation
9. **Global Route Network**: 66 airports, 168 routes, route visualization
10. **Passenger Systems**: Load factors (50-95%), revenue calculation
11. **AI Competition**: 8 competitors, market strategies, competition impact
12. **Master Strategy**: Complete roadmap to airline domination

## Game Configuration System

### **Configuration Sections (`config.ini`)**
- **`[DATABASES]`**: Database file paths
- **`[PREFERENCES]`**: User preferences (theme, refresh rates)
- **`[AeroAPI]`**: FlightAware API credentials (optional)
- **`[AIRCRAFT_MARKETPLACE]`**: Marketplace simulation settings
- **`[SIMULATION]`**: Game simulation parameters
- **`[AI_COMPETITION]`**: AI airline behavior settings

### **Database Architecture**
- **SQLite database**: `userdata.db` with game state persistence
- **Key tables**: aircraft, routes, route_assignments, ai_airlines, financial_history
- **Multi-airline support**: Extensible for multiplayer future development

## Development Patterns

### **Web Architecture**
The application follows modern web development patterns:
- **RESTful APIs**: Flask endpoints for aircraft, routes, financial data
- **WebSocket Communication**: Real-time aircraft position updates
- **Single-page Application**: All functionality in one HTML file
- **Responsive Design**: Dark theme with icon-based navigation
- **Real-time Updates**: No page refreshes, only data streaming

### **Configuration Access**
Always use ConfigManager for configuration:
```python
from core.config_manager import ConfigManager
config_manager = ConfigManager()
db_path = config_manager.get_database_path('userdata')
theme = config_manager.get_preference('theme', 'flatly')
```

### **Database Operations**
Use the database_utils module for consistent database operations and error handling. The database structure supports multi-airline operations through airline_id foreign keys.

## Gameplay Balance & Economics

### **Starting Conditions**
- **$100B starting capital** (updated from previous $250M)
- **Target ROI**: 10-15% for sustainable growth
- **AI Competition**: 8 competitors with varying strategies
- **Route Options**: 168 routes across 66 global airports

### **Strategic Gameplay Elements**
- **Fleet Strategy**: Mix short-haul (high frequency) with long-haul (high margin)
- **Financial Decisions**: Lease vs buy based on cash flow optimization
- **Competition Response**: Monitor AI moves and adapt pricing strategies
- **Route Optimization**: Balance passenger demand with operational costs
- **Weather Management**: Handle disruptions from dynamic weather system

### **Success Metrics**
- **Financial**: Net Worth growth, positive Cash Flow, ROI optimization
- **Operational**: Route profitability, load factor maximization, fleet utilization
- **Competitive**: Market share growth, outperforming AI airlines

## Technical Implementation Details

### **Real-time System**
- **WebSocket Communication**: Socket.IO for aircraft position streaming
- **Background Threads**: Continuous position updates and AI decision making
- **Dynamic Weather**: Weather changes every 2-5 minutes affecting operations
- **Camera Following**: Smart tracking across 2D/3D/Globe modes

### **3D Graphics Integration**
- **Leaflet**: 2D mapping foundation
- **MapTiler SDK**: 3D terrain visualization
- **Cesium**: Flight simulator and globe mode
- **Three.js Integration**: Aircraft model rendering

### **AI Competition Engine**
- **Strategy Patterns**: Budget, Premium, Aggressive airline behaviors
- **Decision Making**: Route selection, pricing, fleet expansion
- **Market Impact**: Competition affects route profitability and demand
- **Dynamic Responses**: AI adapts to player actions

## Important Files

- **`config.ini`**: Main configuration file (not tracked in git)
- **`userdata.db`**: SQLite game database (not tracked in git)
- **`airline_data.json`**: Reference airline data for AI competitors
- **`requirements.txt`**: Python dependencies
- **`templates/index.html`**: Complete game interface with tutorial
- **`static/js/app.js`**: Main client-side application logic

## Development Priorities

### **Current Focus Areas**
1. **Performance Optimization**: Real-time updates for multiple aircraft
2. **AI Enhancement**: More sophisticated competitor behaviors
3. **Economic Balancing**: Route profitability and cost models
4. **User Experience**: Tutorial refinement and interface improvements

### **Future Expansion Areas**
- **Seasonal Demand**: Dynamic passenger patterns
- **Cargo Operations**: Freight and logistics expansion  
- **Alliance System**: Airline partnerships and code-sharing
- **Airport Congestion**: Slot management and delays
- **Maintenance Scheduling**: Aircraft downtime simulation
- **Multiplayer Support**: Multi-user competition

## Error Handling & Debugging

The application uses comprehensive error handling with detailed logging. For debugging:
- Check Flask console output for backend errors
- Use browser developer tools for frontend WebSocket issues
- Monitor database operations through database_utils logging
- AI competition debugging available in ai_competition module

---

**This game represents a fully-featured airline tycoon simulation with real-time 3D graphics, comprehensive economics, AI competition, and immersive gameplay across 66 global airports.**