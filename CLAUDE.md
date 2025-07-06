# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with the Virtual Airline Management codebase.

## ✈️ Game Overview - Build Your Airline Tycoon Empire

**Virtual Airline Management** is a comprehensive **airline tycoon simulation** where you become the CEO of a global aviation empire. Strategize, manage, and conquer the skies in this immersive airline manager game with real-time 3D flight tracking.

### 🎯 Core Vision
Transform from a startup airline to the world's largest aviation empire, competing against 8 AI airlines across 66 global airports. Experience the thrill of building a $100B airline empire with realistic economics, dynamic weather, and live flight tracking.

### 🛠️ Key Features - Current & Planned

#### **🌍 Global Operations**
- **66 Major Airports**: Real-world airports across all continents
- **168 Available Routes**: City-pair connections with realistic demand modeling
- **Real-time Flight Tracking**: Live 3D flight paths with curved trajectories
- **Dynamic Weather System**: Rain, storms, fog affecting operations every 2-5 minutes
- **Multiple Graphics Modes**: 2D (Leaflet), 3D (MapTiler), Globe/Simulator (Cesium)
- **Smart Camera Following**: Automatic tracking across all viewing modes

#### **💼 Enhanced Fleet Management** ⭐ NEW!
- **Manual Flight Control**: No automatic round trips - specify each flight route manually
- **Base Airport Selection**: Choose your airline's home base with monthly costs and benefits
- **Aircraft States**: Real-time tracking (parked, flying, returning, maintenance, refueling)
- **Start/Cancel Flights**: Manual flight initiation with mid-flight cancellation capability
- **Aircraft Parameters**: Fuel levels (gallons), condition (0-100%), passenger count, wear tracking
- **Airport-Specific Selling**: Different aircraft values at each airport location
- **Immediate Map Updates**: Aircraft appear/disappear instantly when bought/sold
- **Detailed Aircraft Cards**: Visual fuel/condition bars, real-time status indicators

#### **📊 Economic Simulation**
- **Starting Capital**: $100B for building your aviation empire
- **Load Factor System**: Random 50-95% passenger loads affecting revenue
- **Route Profitability**: Detailed P&L analysis per route
- **Real-time Financials**: Net worth, cash flow, ROI tracking
- **Cost Management**: Optimize fuel, crew, maintenance, and airport fees

#### **🤖 AI Competition**
- **8 Competitor Airlines**: GlobalWings, SkyBridge, EconoFly with distinct strategies
- **AI Strategies**: Budget, Premium, Aggressive, Balanced approaches
- **Dynamic Competition**: AI airlines react to player actions and market conditions
- **Market Share Battles**: Competitive pricing and route expansion

#### **🎮 Immersive Experience**
- **4 Viewing Modes**: 2D Map, 3D Terrain, Globe Mode, Flight Simulator
- **Flight Simulator**: Full Cesium integration with realistic physics
  - **W/S Acceleration**: Smooth acceleration/deceleration controls
  - **Arrow Key Flight Controls**: Pitch, roll, turn, banking
  - **Advanced Controls**: Shift+Arrow for instant adjustments
- **Time Control**: 0.05x to 200x speed multipliers
- **12-Step Interactive Tutorial**: Comprehensive onboarding system

### 🚀 Planned Expansion Features (AirlineManager2025 Level)

#### **🏆 Achievement & Progression System**
- **Achievement Categories**: Financial, Operational, Competitive, Exploration, Mastery
- **Visual Rewards**: Animated notifications, progress bars, achievement gallery
- **Unlock System**: Special aircraft liveries, premium routes, exclusive airports
- **Reputation System**: Safety, Service, Innovation, Reliability, Value metrics

#### **📅 Daily Challenges & Events**
- **Daily Challenges**: Operations, financial, exploration, competition targets
- **Streak System**: Consecutive login bonuses and challenge completion rewards
- **Random Events**: Market shifts, weather extremes, crisis management
- **Decision System**: Multiple choice outcomes with risk/reward tradeoffs

#### **🏅 Social & Competition Features**
- **Global Leaderboards**: Net worth, profit, efficiency, fleet size rankings
- **Real-time Rankings**: Live updates during gameplay
- **Achievement Badges**: Social status through accomplishments
- **Competitive Events**: Limited-time challenges against other players

#### **🔬 Research & Development**
- **Technology Tree**: Aircraft tech, operations, marketing, finance, expansion
- **Research Projects**: Fuel efficiency, quick turnaround, dynamic pricing
- **Innovation Unlocks**: New aircraft types, advanced features, market access
- **Strategic Depth**: Long-term progression through technological advancement

## Essential Development Commands

### **Setup and Run**
```bash
# Install dependencies and initialize (using uv)
uv sync
uv run python scripts/initial_setup.py
uv run python scripts/populate_routes_and_airports.py

# IMPORTANT: Apply Enhanced Aircraft Management Schema
uv run python scripts/enhanced_aircraft_schema.py

# Run the game
uv run flask_app.py
# Open browser to http://127.0.0.1:9999
```

### **Database Management**
```bash
uv run python scripts/initial_setup.py        # Reset/recreate database
uv run python scripts/create_airline_data.py  # Add AI airlines
uv run python scripts/enhanced_aircraft_schema.py  # Apply enhanced aircraft management
```

## Technical Architecture

### **Core Technology Stack**
- **Backend**: Flask + Socket.IO (real-time WebSocket communication)
- **Frontend**: Single-page web app with advanced 3D graphics
- **Database**: SQLite with unified schema supporting multi-airline operations
- **Maps**: Leaflet (2D), MapTiler SDK (3D terrain), Cesium (flight simulator)
- **Graphics**: Three.js integration for aircraft models

### **Key Components**
```
VirtualAirlineManagement/
├── flask_app.py                 # Main Flask server with Socket.IO
├── templates/index.html         # Complete SPA with tutorial system
├── static/
│   ├── css/style.css           # Dark theme UI optimized for gameplay
│   └── js/
│       ├── app.js              # Main client app with 3D support
│       ├── enhanced_aircraft_management.js  # Manual flight control UI
│       └── flight_simulator_tutorial.js  # Cesium flight controls
├── core/
│   ├── config_manager.py       # Singleton configuration management
│   ├── database_utils.py       # Database operations
│   └── utils.py               # Shared utilities
├── modules/
│   ├── aircraft_marketplace.py # Fleet buying/selling/leasing
│   ├── enhanced_aircraft_manager.py  # Manual flight control & base airports
│   ├── route_management.py    # Route economics & assignments
│   ├── ai_competition.py      # AI airlines with strategies
│   ├── forecasting_engine.py  # Economic forecasting
│   └── secondary_aircraft_market.py  # Used aircraft trading
└── scripts/
    ├── initial_setup.py        # Database initialization
    ├── enhanced_aircraft_schema.py  # Enhanced aircraft management schema
    ├── populate_routes_and_airports.py  # Global route data
    └── create_airline_data.py  # AI competition setup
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

### **Enhanced Aircraft Management**
```python
from modules.enhanced_aircraft_manager import EnhancedAircraftManager
manager = EnhancedAircraftManager(db_path)

# Create manual flight
flight_id = manager.create_flight("aircraft_id", "KJFK", "KLAX", passengers=180)
manager.start_flight(flight_id)  # Start the flight
manager.cancel_flight(flight_id)  # Cancel mid-flight

# Aircraft operations
manager.refuel_aircraft("aircraft_id", fuel_amount=500)
manager.sell_aircraft("aircraft_id")  # Sells at current location
```

## Development Roadmap

### **✅ COMPLETED: Enhanced Aircraft Management** 
- ✅ Manual flight control with Start/Cancel buttons
- ✅ Base airport selection with monthly costs
- ✅ Real-time aircraft state tracking (parked, flying, returning)
- ✅ Fuel management system (gallons-based)
- ✅ Aircraft condition tracking (0-100% wear)
- ✅ Airport-specific selling prices
- ✅ Enhanced Fleet Management UI with action buttons
- ✅ 15 new API endpoints for aircraft operations

### **✅ COMPLETED: UI Simplification & Data Consistency (Latest)**
- ✅ Reduced excessive "Enhanced Financial Update" logging spam in backend (threshold >$1000)
- ✅ Simplified Economics tab to show ONLY P&L analysis of historical flights
- ✅ Added `/api/flight_history` endpoint with realistic airline operating costs calculation
- ✅ Fixed Fleet tab alternating between different UI designs when clicked repeatedly
- ✅ Completely removed AI competition features (buttons, JavaScript, backend code)
- ✅ Fixed aircraft detail panel showing "N/A", "Unknown", "undefined" values
- ✅ Enhanced aircraft detail panel with proper field mapping for both data sources
- ✅ Replaced irrelevant Route/Frequency fields with Fuel Level/Condition for resting aircraft
- ✅ Fixed external aircraft image API 404 errors by using reliable generic images
- ✅ Added comprehensive CSS styling for flight history P&L table with grid layout

### **✅ COMPLETED: Flight System Fixes**
- ✅ Fixed aircraft markers appearing frozen on map by updating positions instead of recreating
- ✅ Added time speed acceleration to enhanced aircraft flight progress calculation
- ✅ Implemented queue-based flight completion system to resolve database locking conflicts
- ✅ Fixed aircraft count display to include enhanced aircraft in top bar economics
- ✅ Removed redundant Active Flights section from Routes tab (dedicated Flights tab exists)
- ✅ Added database timeout handling (10 seconds) to prevent indefinite waiting
- ✅ Unified flight system - no more legacy vs enhanced flights confusion
- ✅ Fixed flight status progression from "Departing" → "En Route" → "Arriving" → "Parked"
- ✅ Added proper error handling for flight attribute mismatches
- ✅ Implemented immediate aircraft state updates on map when flights complete

### **Phase 1: Achievement System (Next)**
- Implement achievement framework with visual rewards
- Add progression milestones for dopamine-driven engagement
- Create achievement gallery and notification system

### **Phase 2: Daily Engagement**
- Add daily challenges with rotating content
- Implement streak system with escalating rewards
- Create FOMO elements through limited-time content

### **Phase 3: Social Competition**
- Build global leaderboards with real-time rankings
- Add competitive events and tournaments
- Implement reputation and brand building system

### **Phase 4: Research & Expansion**
- Create technology research tree
- Add aircraft customization and upgrades
- Implement market expansion mechanics

## Important Notes
- **Enhanced Aircraft Management**: Fully implemented manual flight control system with dual data sources
- **Base Airport System**: Monthly costs, maintenance discounts, crew availability
- **Manual Flight Operations**: No automatic round trips - player controls every flight
- **Real-time State Tracking**: Aircraft show parked/flying/returning states instantly
- **Airport-Specific Economics**: Different selling prices and operational costs per location
- **Fuel & Condition Management**: Gallons-based fuel system with 0-100% wear tracking
- **Simplified UI**: Removed AI competition features, unified fleet management system
- **Data Source Handling**: Aircraft detail panel works with both enhanced API and socket data
- **P&L Analysis**: Realistic airline economics with detailed cost breakdowns
- Game uses Flask + Socket.IO for real-time WebSocket communication
- All graphics modes: 2D (Leaflet), 3D (MapTiler), Globe/Simulator (Cesium)
- $100B starting capital, 66 airports, 168 routes, 12+ aircraft models

## Recent Technical Fixes & Known Issues

### **✅ RESOLVED: Data Structure & UI Consistency Issues**
- **Aircraft Detail Panel N/A Values**: Fixed field mapping between enhanced API (`current_airport`, `fuel_gallons`) and socket data (`location`, `fuel_percent`)
- **External API 404 Errors**: Replaced failing aircraft image API with reliable generic aircraft images
- **Fleet Tab UI Alternating**: Fixed conflict between legacy and enhanced aircraft management systems
- **Economics Tab Complexity**: Simplified to show only flight history P&L with realistic cost calculations
- **Financial Logging Spam**: Reduced excessive backend logging with $1000+ threshold
- **AI Competition Removal**: Completely removed AI features to eliminate UI conflicts and errors

### **✅ RESOLVED: Aircraft Movement & Flight System**
- **Aircraft Frozen on Map**: Fixed by updating existing marker positions instead of recreating markers
- **Time Speed Not Working**: Fixed by applying time_speed multiplier to flight progress calculation
- **Database Lock Conflicts**: Resolved with queue-based flight completion and 10-second timeouts
- **Aircraft Count Showing 0**: Fixed by including enhanced aircraft in economics display
- **Flight Status Stuck**: Fixed progression from "Departing" → "En Route" → "Arriving" → "Parked"
- **Redundant UI Elements**: Removed duplicate Active Flights section from Routes tab

### **Key Technical Details**
- **Data Source Mapping**: Aircraft detail panel handles both enhanced API and socket data structures
- **Field Name Differences**: `current_airport` vs `location`, `fuel_gallons` vs `fuel_percent`
- **UI System Consistency**: Uses enhanced aircraft management exclusively, no legacy system conflicts
- **P&L Calculation**: Realistic airline costs (fuel $6/gal, crew $500/hr, airport fees, maintenance)
- **Database Connection**: Uses 10-second timeout to prevent indefinite waiting
- **Flight Progress**: `real_elapsed_time * time_speed` for proper acceleration
- **Marker Management**: Update existing markers with `setLatLng()` instead of recreating
- **Flight Completion**: Queue-based system prevents database locking conflicts
- **Economics API**: Includes both legacy and enhanced aircraft counts

## Getting Started
1. Run setup commands above to initialize database and enhanced schema
2. Purchase aircraft from marketplace (they appear at your base airport)
3. Click "Create Flight" to manually specify routes
4. Use "Start" button to begin flights, "Cancel" to abort mid-flight
5. Refuel aircraft when needed, sell only when parked
6. Aircraft disappear immediately from map when sold

---

**Achievement**: Enhanced Aircraft Management system now rivals AirlineManager2025's manual flight control, providing the realistic airline tycoon experience you envisioned!