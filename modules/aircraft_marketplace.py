# modules/aircraft_marketplace.py

import sqlite3
import json
from dataclasses import dataclass, asdict
from datetime import datetime, timedelta
from typing import List, Dict, Optional, Tuple
from enum import Enum
import random
import math

class AircraftCondition(Enum):
    NEW = "new"
    EXCELLENT = "excellent"
    GOOD = "good"
    FAIR = "fair"
    POOR = "poor"

class AircraftCategory(Enum):
    REGIONAL = "regional"
    NARROW_BODY = "narrow_body"
    WIDE_BODY = "wide_body"
    CARGO = "cargo"
    BUSINESS_JET = "business_jet"

class FinancingType(Enum):
    CASH = "cash"
    LEASE = "lease"
    LOAN = "loan"

@dataclass
class AircraftSpec:
    """Comprehensive aircraft specifications"""
    model: str
    manufacturer: str
    category: AircraftCategory
    passenger_capacity: int
    cargo_capacity: float  # tons
    max_range: int  # nautical miles
    cruise_speed: int  # knots
    fuel_capacity: float  # gallons
    fuel_burn_per_hour: float  # gallons per hour
    mtow: float  # maximum takeoff weight in tons
    runway_length_required: int  # feet
    base_price: float  # new aircraft price in millions USD
    annual_maintenance_cost: float  # percentage of aircraft value
    crew_required: int
    introduction_year: int

@dataclass
class MarketAircraft:
    """Aircraft available for purchase/lease in the marketplace"""
    id: str
    spec: AircraftSpec
    condition: AircraftCondition
    age_years: float
    total_flight_hours: int
    cycles: int  # takeoff/landing cycles
    asking_price: float  # millions USD
    lease_rate_monthly: float  # thousands USD per month
    seller_type: str  # "manufacturer", "airline", "leasing_company"
    location: str  # airport code where aircraft is located
    available_until: datetime
    maintenance_due_hours: int  # hours until next major maintenance
    financing_available: List[FinancingType]

@dataclass
class OwnedAircraft:
    """Aircraft owned by the player's airline"""
    id: str
    spec: AircraftSpec
    condition: AircraftCondition
    age_years: float
    total_flight_hours: int
    cycles: int
    purchase_price: float
    current_value: float
    financing_type: FinancingType
    monthly_payment: float
    remaining_payments: int
    location: str  # current airport
    maintenance_due_hours: int
    last_maintenance: datetime
    utilization_hours_month: float
    route_assignments: List[str]  # route IDs assigned to this aircraft

class AircraftDatabase:
    """Manages aircraft specifications and market data"""
    
    def __init__(self):
        # Complete aircraft specifications - All major Boeing and Airbus models
        self.aircraft_specs = {
            # === AIRBUS NARROW-BODY ===
            "A220-100": AircraftSpec("A220-100", "Airbus", AircraftCategory.NARROW_BODY, 135, 25.0, 3450, 454, 5790, 630, 60.8, 7500, 91.5, 2.2, 2, 2016),
            "A220-300": AircraftSpec("A220-300", "Airbus", AircraftCategory.NARROW_BODY, 160, 25.0, 3350, 454, 5845, 680, 67.9, 7500, 109.0, 2.2, 2, 2016),
            "A319": AircraftSpec("A319", "Airbus", AircraftCategory.NARROW_BODY, 156, 30.0, 3750, 447, 6400, 650, 75.5, 7500, 92.3, 2.3, 2, 1995),
            "A320": AircraftSpec("A320", "Airbus", AircraftCategory.NARROW_BODY, 180, 32.9, 3300, 447, 6400, 680, 78.0, 7500, 110.7, 2.3, 2, 1987),
            "A321": AircraftSpec("A321", "Airbus", AircraftCategory.NARROW_BODY, 220, 32.9, 3200, 454, 8700, 750, 97.0, 8200, 142.0, 2.3, 2, 1994),
            "A321neo": AircraftSpec("A321neo", "Airbus", AircraftCategory.NARROW_BODY, 244, 32.9, 4000, 454, 9500, 800, 97.0, 8200, 149.5, 2.1, 2, 2016),
            "A321XLR": AircraftSpec("A321XLR", "Airbus", AircraftCategory.NARROW_BODY, 244, 32.9, 4700, 454, 12800, 950, 97.0, 8200, 165.0, 2.0, 2, 2024),
            
            # === BOEING NARROW-BODY ===
            "B737-700": AircraftSpec("B737-700", "Boeing", AircraftCategory.NARROW_BODY, 149, 28.0, 3010, 453, 6875, 680, 79.0, 7500, 89.1, 2.4, 2, 1997),
            "B737-800": AircraftSpec("B737-800", "Boeing", AircraftCategory.NARROW_BODY, 189, 28.0, 2935, 453, 6875, 780, 79.0, 7500, 106.1, 2.4, 2, 1996),
            "B737-900": AircraftSpec("B737-900", "Boeing", AircraftCategory.NARROW_BODY, 220, 28.0, 2800, 453, 6875, 820, 85.1, 7500, 124.4, 2.4, 2, 2000),
            "B737 MAX 7": AircraftSpec("B737 MAX 7", "Boeing", AircraftCategory.NARROW_BODY, 172, 28.0, 3850, 453, 7500, 720, 79.0, 7500, 99.7, 2.2, 2, 2017),
            "B737 MAX 8": AircraftSpec("B737 MAX 8", "Boeing", AircraftCategory.NARROW_BODY, 210, 28.0, 3550, 453, 7500, 820, 79.0, 7500, 121.6, 2.2, 2, 2016),
            "B737 MAX 9": AircraftSpec("B737 MAX 9", "Boeing", AircraftCategory.NARROW_BODY, 220, 28.0, 3300, 453, 7500, 850, 85.1, 7500, 128.9, 2.2, 2, 2017),
            "B737 MAX 10": AircraftSpec("B737 MAX 10", "Boeing", AircraftCategory.NARROW_BODY, 230, 28.0, 3100, 453, 7500, 900, 85.1, 7500, 134.9, 2.2, 2, 2020),
            
            # === AIRBUS WIDE-BODY ===
            "A330-200": AircraftSpec("A330-200", "Airbus", AircraftCategory.WIDE_BODY, 406, 70.0, 7250, 541, 36740, 2150, 230.0, 7500, 238.0, 2.0, 2, 1997),
            "A330-300": AircraftSpec("A330-300", "Airbus", AircraftCategory.WIDE_BODY, 440, 70.0, 6350, 541, 36740, 2300, 242.0, 7500, 264.2, 2.0, 2, 1993),
            "A330-800neo": AircraftSpec("A330-800neo", "Airbus", AircraftCategory.WIDE_BODY, 406, 70.0, 8150, 541, 36740, 1950, 251.0, 7500, 259.9, 1.8, 2, 2018),
            "A330-900neo": AircraftSpec("A330-900neo", "Airbus", AircraftCategory.WIDE_BODY, 440, 70.0, 7200, 541, 36740, 2100, 251.0, 7500, 296.4, 1.8, 2, 2017),
            "A340-200": AircraftSpec("A340-200", "Airbus", AircraftCategory.WIDE_BODY, 303, 51.0, 8000, 541, 45620, 2600, 275.0, 9500, 175.0, 2.5, 3, 1993),
            "A340-300": AircraftSpec("A340-300", "Airbus", AircraftCategory.WIDE_BODY, 440, 51.0, 7300, 541, 45620, 2800, 295.0, 9500, 200.0, 2.5, 3, 1992),
            "A340-500": AircraftSpec("A340-500", "Airbus", AircraftCategory.WIDE_BODY, 372, 51.0, 9000, 541, 45620, 3000, 372.0, 11000, 261.8, 2.3, 3, 2002),
            "A340-600": AircraftSpec("A340-600", "Airbus", AircraftCategory.WIDE_BODY, 475, 51.0, 7900, 541, 45620, 3200, 380.0, 11000, 275.4, 2.3, 3, 2001),
            "A350-900": AircraftSpec("A350-900", "Airbus", AircraftCategory.WIDE_BODY, 440, 109.0, 8100, 561, 37100, 2100, 280.0, 8200, 317.4, 1.7, 2, 2013),
            "A350-1000": AircraftSpec("A350-1000", "Airbus", AircraftCategory.WIDE_BODY, 480, 109.0, 8700, 561, 47890, 2300, 316.0, 8200, 366.5, 1.7, 2, 2015),
            "A380": AircraftSpec("A380", "Airbus", AircraftCategory.WIDE_BODY, 853, 150.0, 8000, 560, 84535, 11000, 575.0, 9200, 445.6, 1.5, 4, 2005),
            
            # === BOEING WIDE-BODY ===
            "B767-200": AircraftSpec("B767-200", "Boeing", AircraftCategory.WIDE_BODY, 290, 45.0, 6385, 530, 23980, 1400, 179.2, 7500, 197.4, 2.1, 2, 1982),
            "B767-300": AircraftSpec("B767-300", "Boeing", AircraftCategory.WIDE_BODY, 350, 45.0, 5990, 530, 23980, 1600, 186.9, 7500, 217.9, 2.1, 2, 1986),
            "B767-400": AircraftSpec("B767-400", "Boeing", AircraftCategory.WIDE_BODY, 375, 45.0, 5625, 530, 23980, 1700, 204.1, 7500, 229.5, 2.1, 2, 1999),
            "B777-200": AircraftSpec("B777-200", "Boeing", AircraftCategory.WIDE_BODY, 440, 112.0, 5240, 560, 47890, 2200, 296.9, 11500, 261.5, 1.9, 2, 1994),
            "B777-200ER": AircraftSpec("B777-200ER", "Boeing", AircraftCategory.WIDE_BODY, 440, 112.0, 7700, 560, 47890, 2400, 296.9, 11500, 286.0, 1.9, 2, 1996),
            "B777-200LR": AircraftSpec("B777-200LR", "Boeing", AircraftCategory.WIDE_BODY, 440, 112.0, 8555, 560, 47890, 2600, 346.9, 11500, 346.9, 1.8, 2, 2005),
            "B777-300": AircraftSpec("B777-300", "Boeing", AircraftCategory.WIDE_BODY, 550, 112.0, 5845, 560, 47890, 2800, 315.0, 11500, 320.2, 1.9, 2, 1997),
            "B777-300ER": AircraftSpec("B777-300ER", "Boeing", AircraftCategory.WIDE_BODY, 550, 112.0, 7370, 560, 47890, 3000, 351.5, 11500, 375.5, 1.8, 2, 2003),
            "B777-8": AircraftSpec("B777-8", "Boeing", AircraftCategory.WIDE_BODY, 395, 112.0, 8700, 560, 47890, 2400, 351.5, 11500, 410.2, 1.6, 2, 2023),
            "B777-9": AircraftSpec("B777-9", "Boeing", AircraftCategory.WIDE_BODY, 425, 112.0, 7285, 560, 47890, 2600, 384.8, 11500, 442.2, 1.6, 2, 2020),
            "B787-8": AircraftSpec("B787-8", "Boeing", AircraftCategory.WIDE_BODY, 359, 91.0, 7355, 561, 33384, 1800, 227.9, 9800, 248.3, 1.9, 2, 2009),
            "B787-9": AircraftSpec("B787-9", "Boeing", AircraftCategory.WIDE_BODY, 406, 91.0, 7635, 561, 33384, 1900, 254.0, 9800, 292.5, 1.9, 2, 2013),
            "B787-10": AircraftSpec("B787-10", "Boeing", AircraftCategory.WIDE_BODY, 440, 91.0, 6430, 561, 33384, 2000, 280.0, 9800, 338.4, 1.9, 2, 2017),
            "B747-400": AircraftSpec("B747-400", "Boeing", AircraftCategory.WIDE_BODY, 660, 124.0, 7260, 567, 57285, 4500, 412.8, 12500, 266.5, 2.2, 3, 1988),
            "B747-8": AircraftSpec("B747-8", "Boeing", AircraftCategory.WIDE_BODY, 700, 124.0, 8000, 567, 57285, 5000, 448.1, 12500, 418.4, 2.0, 3, 2011),
            
            # === SPECIAL AIRCRAFT ===
            "A390": AircraftSpec("A390", "Airbus", AircraftCategory.WIDE_BODY, 999999999, 100000000.0, 999999999, 700, 10000000000, 1000000000, 3000.0, 50000, 10000.0, 0.5, 20, 2025)
        }

    def get_spec(self, model: str) -> Optional[AircraftSpec]:
        return self.aircraft_specs.get(model)
    
    def get_specs_by_category(self, category: AircraftCategory) -> List[AircraftSpec]:
        return [spec for spec in self.aircraft_specs.values() if spec.category == category]

class AircraftMarketplace:
    """Main aircraft marketplace system"""
    
    def __init__(self, db_path: str):
        self.db_path = db_path
        self.aircraft_db = AircraftDatabase()
        self.init_database()
        
    def init_database(self):
        """Initialize marketplace database tables"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Market aircraft table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS market_aircraft (
                id TEXT PRIMARY KEY,
                model TEXT NOT NULL,
                condition TEXT NOT NULL,
                age_years REAL NOT NULL,
                total_flight_hours INTEGER NOT NULL,
                cycles INTEGER NOT NULL,
                asking_price REAL NOT NULL,
                lease_rate_monthly REAL NOT NULL,
                seller_type TEXT NOT NULL,
                location TEXT NOT NULL,
                available_until TEXT NOT NULL,
                maintenance_due_hours INTEGER NOT NULL,
                financing_available TEXT NOT NULL,
                spec_data TEXT NOT NULL
            )
        ''')
        
        # Owned aircraft table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS owned_aircraft (
                id TEXT PRIMARY KEY,
                model TEXT NOT NULL,
                condition TEXT NOT NULL,
                age_years REAL NOT NULL,
                total_flight_hours INTEGER NOT NULL,
                cycles INTEGER NOT NULL,
                purchase_price REAL NOT NULL,
                current_value REAL NOT NULL,
                financing_type TEXT NOT NULL,
                monthly_payment REAL NOT NULL,
                remaining_payments INTEGER NOT NULL,
                location TEXT NOT NULL,
                maintenance_due_hours INTEGER NOT NULL,
                last_maintenance TEXT NOT NULL,
                utilization_hours_month REAL NOT NULL,
                route_assignments TEXT NOT NULL,
                spec_data TEXT NOT NULL
            )
        ''')
        
        # Aircraft transactions table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS aircraft_transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                aircraft_id TEXT NOT NULL,
                transaction_type TEXT NOT NULL,
                amount REAL NOT NULL,
                transaction_date TEXT NOT NULL,
                details TEXT
            )
        ''')
        
        conn.commit()
        conn.close()
    
    def generate_market_aircraft(self, count: int = 50) -> List[MarketAircraft]:
        """Generate realistic market aircraft for sale/lease"""
        market_aircraft = []
        
        # Ensure at least one A390 is always available in the marketplace
        models_list = list(self.aircraft_db.aircraft_specs.keys())
        
        # First aircraft is always A390 to guarantee availability
        if 'A390' in models_list:
            model = 'A390'
            spec = self.aircraft_db.get_spec(model)
            
            # Generate A390 with optimal characteristics
            age_years = random.uniform(0, 5)  # Keep A390 relatively new
            condition = self._determine_condition(age_years)
            
            # Flight hours based on age and utilization
            avg_annual_hours = random.uniform(2000, 4000)
            total_flight_hours = int(age_years * avg_annual_hours)
            
            # Cycles for ultra-long-haul aircraft
            cycles = int(total_flight_hours / 8.0)
            
            # Calculate market value
            asking_price = self._calculate_market_value(spec, age_years, condition, total_flight_hours)
            
            # Lease rate
            lease_rate_monthly = asking_price * random.uniform(0.008, 0.012)
            
            # Generate other attributes
            seller_type = random.choice(["manufacturer", "airline", "leasing_company"])
            location = random.choice(["JFK", "LAX", "LHR", "CDG", "FRA", "NRT", "SIN", "DXB"])
            available_until = datetime.now() + timedelta(days=random.randint(30, 90))
            
            # Maintenance due
            maintenance_due_hours = random.randint(500, 2000)
            
            # Available financing options
            financing_available = [FinancingType.CASH]
            if seller_type in ["manufacturer", "leasing_company"]:
                financing_available.extend([FinancingType.LEASE, FinancingType.LOAN])
            
            aircraft_id = f"A390_{random.randint(1000, 9999)}"
            
            market_aircraft.append(MarketAircraft(
                id=aircraft_id,
                spec=spec,
                condition=condition,
                age_years=age_years,
                total_flight_hours=total_flight_hours,
                cycles=cycles,
                asking_price=asking_price,
                lease_rate_monthly=lease_rate_monthly,
                seller_type=seller_type,
                location=location,
                available_until=available_until,
                maintenance_due_hours=maintenance_due_hours,
                financing_available=financing_available
            ))
        
        # Generate remaining aircraft (count - 1 since we already added A390)
        for _ in range(count - 1):
            # Randomly select aircraft model (with higher probability for premium aircraft)
            if random.random() < 0.15:  # 15% chance for another A390
                model = 'A390'
            elif random.random() < 0.1:  # 10% chance for A380
                model = 'A380'
            else:
                model = random.choice(models_list)
            spec = self.aircraft_db.get_spec(model)
            
            # Generate realistic aircraft characteristics based on model introduction year
            current_year = 2024
            intro_year = spec.introduction_year if hasattr(spec, 'introduction_year') else 2000
            max_age = min(25, current_year - intro_year)
            
            # Special handling for newer aircraft
            if model in ['A380', 'A350-900', 'A350-1000', 'B787-8', 'B787-9', 'B787-10', 'A220-100', 'A220-300']:
                # Modern aircraft - keep them relatively new
                age_years = random.uniform(0, min(15, max_age))
            elif model in ['B777-300ER', 'B777-200LR', 'A330-900neo']:
                # Recent aircraft
                age_years = random.uniform(0, min(20, max_age))
            else:
                # Older models can be up to their actual age
                age_years = random.uniform(0, max_age)
            condition = self._determine_condition(age_years)
            
            # Flight hours based on age and utilization
            avg_annual_hours = random.uniform(2000, 4000)
            total_flight_hours = int(age_years * avg_annual_hours)
            
            # Cycles (roughly 1 cycle per 1.5 flight hours for short-haul, 1 per 8 hours for long-haul)
            if spec.category == AircraftCategory.REGIONAL:
                cycles = int(total_flight_hours / 1.2)
            elif spec.category == AircraftCategory.NARROW_BODY:
                cycles = int(total_flight_hours / 2.0)
            else:
                cycles = int(total_flight_hours / 6.0)
            
            # Calculate depreciated value
            asking_price = self._calculate_market_value(spec, age_years, condition, total_flight_hours)
            
            # Lease rate (typically 0.8-1.2% of aircraft value per month)
            lease_rate_monthly = asking_price * random.uniform(0.008, 0.012)
            
            # Generate other attributes
            seller_type = random.choice(["manufacturer", "airline", "leasing_company"])
            location = random.choice(["JFK", "LAX", "LHR", "CDG", "FRA", "NRT", "SIN", "DXB"])
            available_until = datetime.now() + timedelta(days=random.randint(7, 90))
            
            # Maintenance due
            maintenance_due_hours = random.randint(100, 2000)
            
            # Available financing options
            financing_available = [FinancingType.CASH]
            if seller_type in ["manufacturer", "leasing_company"]:
                financing_available.extend([FinancingType.LEASE, FinancingType.LOAN])
            
            aircraft_id = f"{model.replace(' ', '_')}_{random.randint(1000, 9999)}"
            
            market_aircraft.append(MarketAircraft(
                id=aircraft_id,
                spec=spec,
                condition=condition,
                age_years=age_years,
                total_flight_hours=total_flight_hours,
                cycles=cycles,
                asking_price=asking_price,
                lease_rate_monthly=lease_rate_monthly,
                seller_type=seller_type,
                location=location,
                available_until=available_until,
                maintenance_due_hours=maintenance_due_hours,
                financing_available=financing_available
            ))
        
        # Save generated aircraft to database
        self.save_market_aircraft(market_aircraft)
        
        return market_aircraft
    
    def refresh_marketplace(self, count: int = 50) -> List[MarketAircraft]:
        """Generate completely new marketplace aircraft (refresh)"""
        print(f"🔄 Refreshing marketplace with {count} new aircraft...")
        
        # Clear existing marketplace
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM market_aircraft")
        conn.commit()
        conn.close()
        
        # Generate fresh aircraft
        return self.generate_market_aircraft(count)
    
    def _determine_condition(self, age_years: float) -> AircraftCondition:
        """Determine aircraft condition based on age and random factors"""
        if age_years < 2:
            return AircraftCondition.NEW
        elif age_years < 5:
            return random.choice([AircraftCondition.NEW, AircraftCondition.EXCELLENT])
        elif age_years < 10:
            return random.choice([AircraftCondition.EXCELLENT, AircraftCondition.GOOD])
        elif age_years < 20:
            return random.choice([AircraftCondition.GOOD, AircraftCondition.FAIR])
        else:
            return random.choice([AircraftCondition.FAIR, AircraftCondition.POOR])
    
    def _calculate_market_value(self, spec: AircraftSpec, age_years: float, 
                               condition: AircraftCondition, flight_hours: int) -> float:
        """Calculate realistic market value based on depreciation"""
        base_value = spec.base_price
        
        # Special pricing for A390 - points only, not dollars
        if spec.model == "A390":
            if age_years >= 20:
                return 50.0  # 50 points for very old A390 (display as points)
            else:
                return 100.0  # 100 points for normal A390 (display as points)
        
        # Reduced age depreciation (1.5% per year instead of 4%)
        age_factor = (1 - 0.015) ** age_years
        
        # Improved condition factors (less harsh penalties)
        condition_factors = {
            AircraftCondition.NEW: 1.1,        # 10% premium for new
            AircraftCondition.EXCELLENT: 1.0,  # Full value
            AircraftCondition.GOOD: 0.92,      # 8% discount (was 15%)
            AircraftCondition.FAIR: 0.85,      # 15% discount (was 30%)
            AircraftCondition.POOR: 0.75       # 25% discount (was 50%)
        }
        
        # Reduced utilization penalty
        expected_hours = age_years * 3000
        if flight_hours > expected_hours * 1.5:  # More lenient threshold
            utilization_factor = 0.95  # Smaller penalty
        elif flight_hours < expected_hours * 0.5:
            utilization_factor = 1.08  # Better bonus for low utilization
        else:
            utilization_factor = 1.0
        
        market_value = base_value * age_factor * condition_factors[condition] * utilization_factor
        
        # Reduced market randomness (±5% instead of ±10%)
        market_value *= random.uniform(0.95, 1.05)
        
        # Apply minimum value floor (aircraft retain more value)
        minimum_value = base_value * 0.4  # Never go below 40% of base price
        market_value = max(market_value, minimum_value)
        
        return round(market_value, 2)
    
    def save_market_aircraft(self, aircraft_list: List[MarketAircraft]):
        """Save market aircraft to database"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Clear existing market
        cursor.execute("DELETE FROM market_aircraft")
        
        for aircraft in aircraft_list:
            cursor.execute('''
                INSERT INTO market_aircraft VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                aircraft.id,
                aircraft.spec.model,
                aircraft.condition.value,
                aircraft.age_years,
                aircraft.total_flight_hours,
                aircraft.cycles,
                aircraft.asking_price,
                aircraft.lease_rate_monthly,
                aircraft.seller_type,
                aircraft.location,
                aircraft.available_until.isoformat(),
                aircraft.maintenance_due_hours,
                json.dumps([f.value for f in aircraft.financing_available]),
                json.dumps(self._spec_to_dict(aircraft.spec))
            ))
        
        conn.commit()
        conn.close()
    
    def _spec_to_dict(self, spec: AircraftSpec) -> Dict:
        """Convert AircraftSpec to dictionary with enum values"""
        spec_dict = asdict(spec)
        # Convert enum to its value
        spec_dict['category'] = spec.category.value
        return spec_dict
    
    def _dict_to_spec(self, spec_dict: Dict) -> AircraftSpec:
        """Convert dictionary back to AircraftSpec with proper enum"""
        # Convert string back to enum
        spec_dict['category'] = AircraftCategory(spec_dict['category'])
        return AircraftSpec(**spec_dict)
    
    def get_market_aircraft(self, filters: Dict = None) -> List[MarketAircraft]:
        """Retrieve market aircraft with optional filters"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        query = "SELECT * FROM market_aircraft WHERE available_until > ?"
        params = [datetime.now().isoformat()]
        
        if filters:
            if 'category' in filters:
                query += " AND spec_data LIKE ?"
                params.append(f'%"category": "{filters["category"].value}"%')
            
            if 'max_price' in filters:
                query += " AND asking_price <= ?"
                params.append(filters['max_price'])
            
            if 'min_price' in filters:
                query += " AND asking_price >= ?"
                params.append(filters['min_price'])
            
            if 'max_age' in filters:
                query += " AND age_years <= ?"
                params.append(filters['max_age'])
            
            if 'location' in filters:
                query += " AND location = ?"
                params.append(filters['location'])
        
        cursor.execute(query, params)
        rows = cursor.fetchall()
        conn.close()
        
        aircraft_list = []
        for row in rows:
            spec_data = json.loads(row[13])
            spec = self._dict_to_spec(spec_data)
            
            aircraft = MarketAircraft(
                id=row[0],
                spec=spec,
                condition=AircraftCondition(row[2]),
                age_years=row[3],
                total_flight_hours=row[4],
                cycles=row[5],
                asking_price=row[6],
                lease_rate_monthly=row[7],
                seller_type=row[8],
                location=row[9],
                available_until=datetime.fromisoformat(row[10]),
                maintenance_due_hours=row[11],
                financing_available=[FinancingType(f) for f in json.loads(row[12])]
            )
            aircraft_list.append(aircraft)
        
        return aircraft_list
    
    def purchase_aircraft(self, aircraft_id: str, financing_type: FinancingType, 
                         down_payment: float = 0, use_points: bool = False) -> Tuple[bool, str, OwnedAircraft]:
        """Purchase an aircraft from the marketplace"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Get aircraft from market
        cursor.execute("SELECT * FROM market_aircraft WHERE id = ?", (aircraft_id,))
        row = cursor.fetchone()
        
        if not row:
            return False, "Aircraft not found in marketplace", None
        
        # Create MarketAircraft object first to check if it's A390
        spec_data = json.loads(row[13])
        spec = self._dict_to_spec(spec_data)
        
        # Check if this is a points-only aircraft (A390)
        if self.is_aircraft_points_only(spec.model):
            if not use_points:
                return False, "A390 can only be purchased with points, not money!", None
            
            # Handle points purchase
            points_cost = int(row[6])  # asking_price field contains points for A390
            success, message, new_points = self.spend_points(points_cost, f"Purchased {spec.model} ({aircraft_id})")
            
            if not success:
                return False, message, None
                
            # Create owned aircraft (A390 purchased with points)
            owned_aircraft = OwnedAircraft(
                id=aircraft_id,
                spec=spec,
                condition=AircraftCondition(row[2]),
                age_years=row[3],
                total_flight_hours=row[4],
                cycles=row[5],
                purchase_price=0,  # No money cost
                current_value=0,   # Points-based aircraft have no monetary value
                financing_type=FinancingType.CASH,  # Points are like cash
                monthly_payment=0,
                remaining_payments=0,
                location=row[9],
                maintenance_due_hours=row[11],
                last_maintenance=datetime.now() - timedelta(days=30),
                utilization_hours_month=0,
                route_assignments=[]
            )
            
            # Save to database
            cursor.execute('''
                INSERT INTO owned_aircraft VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                owned_aircraft.id, owned_aircraft.spec.model, owned_aircraft.condition.value,
                owned_aircraft.age_years, owned_aircraft.total_flight_hours, owned_aircraft.cycles,
                owned_aircraft.purchase_price, owned_aircraft.current_value, owned_aircraft.financing_type.value,
                owned_aircraft.monthly_payment, owned_aircraft.remaining_payments, owned_aircraft.location,
                owned_aircraft.maintenance_due_hours, owned_aircraft.last_maintenance.isoformat(),
                owned_aircraft.utilization_hours_month, json.dumps(owned_aircraft.route_assignments),
                json.dumps(self._spec_to_dict(owned_aircraft.spec))
            ))
            
            # Record transaction
            cursor.execute('''
                INSERT INTO aircraft_transactions (aircraft_id, transaction_type, amount, transaction_date, details)
                VALUES (?, ?, ?, ?, ?)
            ''', (aircraft_id, "purchase_points", points_cost, datetime.now().isoformat(),
                  json.dumps({"points_spent": points_cost, "condition": owned_aircraft.condition.value})))
            
            # Remove from market
            cursor.execute("DELETE FROM market_aircraft WHERE id = ?", (aircraft_id,))
            
            conn.commit()
            conn.close()
            
            return True, f"A390 purchased with {points_cost} points! Remaining points: {new_points}", owned_aircraft
        
        # Regular money-based purchase for non-A390 aircraft
        if use_points:
            return False, "Only A390 aircraft can be purchased with points!", None
            
        # Check airline's current cash balance  
        cursor.execute("SELECT cash_balance FROM airline_finances ORDER BY date DESC LIMIT 1")
        balance_row = cursor.fetchone()
        current_cash = balance_row[0] if balance_row else 0
        
        # Create MarketAircraft object for regular aircraft
        market_aircraft = MarketAircraft(
            id=row[0], spec=spec, condition=AircraftCondition(row[2]),
            age_years=row[3], total_flight_hours=row[4], cycles=row[5],
            asking_price=row[6], lease_rate_monthly=row[7], seller_type=row[8],
            location=row[9], available_until=datetime.fromisoformat(row[10]),
            maintenance_due_hours=row[11],
            financing_available=[FinancingType(f) for f in json.loads(row[12])]
        )
        
        # Check if financing type is available
        if financing_type not in market_aircraft.financing_available:
            return False, f"Financing type {financing_type.value} not available for this aircraft", None
        
        # Calculate financing terms
        monthly_payment = 0
        remaining_payments = 0
        purchase_price = market_aircraft.asking_price * 1000000  # Convert millions to dollars
        upfront_cost = 0  # Amount needed immediately
        
        if financing_type == FinancingType.LEASE:
            monthly_payment = market_aircraft.lease_rate_monthly
            remaining_payments = 120  # 10 year lease
            purchase_price = 0  # No upfront cost for lease
            upfront_cost = 0  # Leases typically have no upfront cost
        elif financing_type == FinancingType.LOAN:
            down_payment_dollars = down_payment * 1000000  # Convert millions to dollars
            loan_amount = purchase_price - down_payment_dollars
            interest_rate = 0.05 / 12  # 5% annual rate
            remaining_payments = 240  # 20 year loan
            upfront_cost = down_payment_dollars  # Down payment required
            if loan_amount > 0:
                monthly_payment = loan_amount * (interest_rate * (1 + interest_rate)**remaining_payments) / ((1 + interest_rate)**remaining_payments - 1)
        elif financing_type == FinancingType.CASH:
            upfront_cost = purchase_price  # Full amount needed upfront
        
        # Check if airline has sufficient cash
        if upfront_cost > current_cash:
            return False, f"Insufficient funds. Need ${upfront_cost:,.0f} but only have ${current_cash:,.0f} available.", None
        
        # Create owned aircraft
        owned_aircraft = OwnedAircraft(
            id=aircraft_id,
            spec=spec,
            condition=market_aircraft.condition,
            age_years=market_aircraft.age_years,
            total_flight_hours=market_aircraft.total_flight_hours,
            cycles=market_aircraft.cycles,
            purchase_price=purchase_price if financing_type != FinancingType.LEASE else market_aircraft.asking_price * 1000000,
            current_value=market_aircraft.asking_price * 1000000,  # Convert millions to dollars for internal storage
            financing_type=financing_type,
            monthly_payment=monthly_payment,
            remaining_payments=remaining_payments,
            location=market_aircraft.location,
            maintenance_due_hours=market_aircraft.maintenance_due_hours,
            last_maintenance=datetime.now() - timedelta(days=30),  # Assume recent maintenance
            utilization_hours_month=0,
            route_assignments=[]
        )
        
        # Save to owned aircraft table
        cursor.execute('''
            INSERT INTO owned_aircraft VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            owned_aircraft.id,
            owned_aircraft.spec.model,
            owned_aircraft.condition.value,
            owned_aircraft.age_years,
            owned_aircraft.total_flight_hours,
            owned_aircraft.cycles,
            owned_aircraft.purchase_price,
            owned_aircraft.current_value,
            owned_aircraft.financing_type.value,
            owned_aircraft.monthly_payment,
            owned_aircraft.remaining_payments,
            owned_aircraft.location,
            owned_aircraft.maintenance_due_hours,
            owned_aircraft.last_maintenance.isoformat(),
            owned_aircraft.utilization_hours_month,
            json.dumps(owned_aircraft.route_assignments),
            json.dumps(self._spec_to_dict(owned_aircraft.spec))
        ))
        
        # Record transaction
        cursor.execute('''
            INSERT INTO aircraft_transactions (aircraft_id, transaction_type, amount, transaction_date, details)
            VALUES (?, ?, ?, ?, ?)
        ''', (
            aircraft_id,
            f"purchase_{financing_type.value}",
            purchase_price if financing_type != FinancingType.LEASE else monthly_payment,
            datetime.now().isoformat(),
            json.dumps({
                "financing_type": financing_type.value,
                "monthly_payment": monthly_payment,
                "down_payment": down_payment,
                "condition": owned_aircraft.condition.value
            })
        ))
        
        # Remove from market
        cursor.execute("DELETE FROM market_aircraft WHERE id = ?", (aircraft_id,))
        
        # Update airline's cash balance
        new_cash_balance = current_cash - upfront_cost
        cursor.execute('''
            INSERT INTO airline_finances (date, cash_balance, revenue, expenses, profit_loss, notes)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (
            datetime.now().isoformat(),
            new_cash_balance,
            0,  # No revenue from this transaction
            upfront_cost,  # This is an expense
            -upfront_cost,  # Negative profit (expense)
            f"Aircraft purchase: {aircraft_id} via {financing_type.value}"
        ))
        
        conn.commit()
        conn.close()
        
        return True, f"Aircraft purchased successfully! New cash balance: ${new_cash_balance/1000000:.1f}M", owned_aircraft
    
    def get_owned_aircraft(self) -> List[OwnedAircraft]:
        """Get all owned aircraft"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM owned_aircraft")
        rows = cursor.fetchall()
        conn.close()
        
        aircraft_list = []
        for row in rows:
            spec_data = json.loads(row[16])
            spec = self._dict_to_spec(spec_data)
            
            aircraft = OwnedAircraft(
                id=row[0],
                spec=spec,
                condition=AircraftCondition(row[2]),
                age_years=row[3],
                total_flight_hours=row[4],
                cycles=row[5],
                purchase_price=row[6],
                current_value=row[7],
                financing_type=FinancingType(row[8]),
                monthly_payment=row[9],
                remaining_payments=row[10],
                location=row[11],
                maintenance_due_hours=row[12],
                last_maintenance=datetime.fromisoformat(row[13]),
                utilization_hours_month=row[14],
                route_assignments=json.loads(row[15])
            )
            aircraft_list.append(aircraft)
        
        return aircraft_list
    
    def calculate_monthly_costs(self) -> Dict[str, float]:
        """Calculate total monthly aircraft-related costs"""
        owned_aircraft = self.get_owned_aircraft()
        
        total_payments = sum(aircraft.monthly_payment for aircraft in owned_aircraft)
        total_maintenance = sum(aircraft.current_value * aircraft.spec.annual_maintenance_cost / 12 
                             for aircraft in owned_aircraft)
        
        return {
            "financing_payments": total_payments,
            "maintenance_costs": total_maintenance,
            "total_monthly": total_payments + total_maintenance
        }
    
    def get_current_cash_balance(self) -> float:
        """Get the airline's current cash balance"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute("SELECT cash_balance FROM airline_finances ORDER BY date DESC LIMIT 1")
        balance_row = cursor.fetchone()
        conn.close()
        
        return balance_row[0] if balance_row else 0.0
    
    def get_current_points_balance(self) -> int:
        """Get the player's current points balance"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute("SELECT points FROM player_points LIMIT 1")
        points_row = cursor.fetchone()
        conn.close()
        
        return points_row[0] if points_row else 0
    
    def spend_points(self, points_amount: int, description: str = "Points spent") -> Tuple[bool, str, int]:
        """
        Spend points and return success status
        Returns: (success, message, new_balance)
        """
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            # Get current points
            cursor.execute("SELECT points FROM player_points LIMIT 1")
            current_points = cursor.fetchone()[0]
            
            if current_points < points_amount:
                return False, f"Insufficient points. Need {points_amount} but only have {current_points}.", current_points
            
            # Deduct points
            new_balance = current_points - points_amount
            cursor.execute("UPDATE player_points SET points = ?, spent_total = spent_total + ?", 
                          (new_balance, points_amount))
            
            # Record transaction
            cursor.execute("""
                INSERT INTO points_transactions (transaction_type, points_change, description)
                VALUES (?, ?, ?)
            """, ("spend", -points_amount, description))
            
            conn.commit()
            return True, f"Spent {points_amount} points successfully", new_balance
            
        except Exception as e:
            conn.rollback()
            return False, f"Error spending points: {str(e)}", 0
        finally:
            conn.close()
    
    def is_aircraft_points_only(self, aircraft_model: str) -> bool:
        """Check if an aircraft can only be purchased with points"""
        return aircraft_model == "A390"
    
    def add_points(self, points_amount: int, description: str = "Points earned") -> Tuple[bool, str, int]:
        """
        Add points to player account
        Returns: (success, message, new_balance)
        """
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            # Get current points
            cursor.execute("SELECT points FROM player_points LIMIT 1")
            current_points = cursor.fetchone()[0]
            
            # Add points
            new_balance = current_points + points_amount
            cursor.execute("UPDATE player_points SET points = ?, earned_total = earned_total + ?", 
                          (new_balance, points_amount))
            
            # Record transaction
            cursor.execute("""
                INSERT INTO points_transactions (transaction_type, points_change, description)
                VALUES (?, ?, ?)
            """, ("earn", points_amount, description))
            
            conn.commit()
            return True, f"Earned {points_amount} points!", new_balance
            
        except Exception as e:
            conn.rollback()
            return False, f"Error adding points: {str(e)}", 0
        finally:
            conn.close()
    
    def update_cash_balance(self, amount: float, description: str = "Financial update") -> float:
        """Update airline's cash balance by adding/subtracting amount"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Get current cash balance
        current_cash = self.get_current_cash_balance()
        new_cash_balance = current_cash + amount
        
        # Determine if this is revenue or expense
        revenue = max(0, amount)  # Positive amount = revenue
        expenses = max(0, -amount)  # Negative amount = expense
        
        # Insert new financial record
        cursor.execute('''
            INSERT INTO airline_finances (date, cash_balance, revenue, expenses, profit_loss, notes)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (
            datetime.now().isoformat(),
            new_cash_balance,
            revenue,
            expenses,
            amount,  # Profit/loss is the net amount
            description
        ))
        
        conn.commit()
        conn.close()
        
        return new_cash_balance
    
    def sell_aircraft(self, aircraft_id: str) -> Tuple[bool, str, float]:
        """
        Sell an owned aircraft (only if parked)
        Returns: (success, message, sale_price)
        """
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            # Get aircraft details
            cursor.execute("SELECT * FROM owned_aircraft WHERE id = ?", (aircraft_id,))
            aircraft_row = cursor.fetchone()
            
            if not aircraft_row:
                return False, "Aircraft not found", 0.0
            
            # Check if aircraft is currently assigned to any routes
            cursor.execute("SELECT COUNT(*) FROM route_assignments WHERE aircraft_id = ?", (aircraft_id,))
            route_count = cursor.fetchone()[0]
            
            if route_count > 0:
                return False, "Cannot sell aircraft - it has active route assignments. Remove from all routes first.", 0.0
            
            # Check if aircraft is currently flying (has active flights)
            # Only check if flights table exists
            try:
                cursor.execute("""
                    SELECT COUNT(*) FROM flights 
                    WHERE aircraft_id = ? AND status IN ('departing', 'enroute', 'arriving')
                """, (aircraft_id,))
                active_flights = cursor.fetchone()[0]
                
                if active_flights > 0:
                    return False, "Cannot sell aircraft - it has active flights. Wait for flights to complete.", 0.0
            except sqlite3.OperationalError:
                # flights table doesn't exist, skip this check
                print("ℹ️ Flights table doesn't exist, skipping active flights check")
            
            # Parse aircraft data
            spec_data = json.loads(aircraft_row[16])
            spec = self._dict_to_spec(spec_data)
            
            current_value = aircraft_row[7]  # current_value column
            financing_type = FinancingType(aircraft_row[8])
            remaining_payments = aircraft_row[10]
            monthly_payment = aircraft_row[9]
            
            # Calculate sale price (market value with depreciation)
            # Apply selling depreciation (typically 10-20% below market value)
            depreciation_factor = random.uniform(0.80, 0.90)  # Sell for 80-90% of current value
            sale_price = current_value * depreciation_factor
            
            # Handle financing obligations
            outstanding_debt = 0.0
            if financing_type in [FinancingType.LOAN, FinancingType.LEASE] and remaining_payments > 0:
                outstanding_debt = monthly_payment * remaining_payments
            
            # Net proceeds after paying off debt
            net_proceeds = max(0, sale_price - outstanding_debt)
            
            # Update cash balance
            current_cash = self.get_current_cash_balance()
            new_cash = current_cash + (net_proceeds * 1000000)  # Convert millions to dollars
            
            cursor.execute("""
                INSERT INTO airline_finances (date, cash_balance, transaction_type, amount, description)
                VALUES (?, ?, ?, ?, ?)
            """, (
                datetime.now().isoformat(),
                new_cash,
                "aircraft_sale",
                net_proceeds,
                f"Sold {spec.model} (ID: {aircraft_id})"
            ))
            
            # Remove aircraft from owned_aircraft
            cursor.execute("DELETE FROM owned_aircraft WHERE id = ?", (aircraft_id,))
            
            # Remove from route assignments if any
            cursor.execute("DELETE FROM route_assignments WHERE aircraft_id = ?", (aircraft_id,))
            
            # Also remove from fleet table if it exists (legacy table)
            try:
                cursor.execute("DELETE FROM fleet WHERE aircraft_id = ? OR id = ?", (aircraft_id, aircraft_id))
            except sqlite3.OperationalError:
                # fleet table doesn't exist, skip
                pass
            
            conn.commit()
            
            message = f"Sold {spec.model} for ${sale_price:.1f}M"
            if outstanding_debt > 0:
                message += f" (${outstanding_debt:.1f}M debt paid off)"
            message += f". Net proceeds: ${net_proceeds:.1f}M"
            
            return True, message, net_proceeds
            
        except Exception as e:
            conn.rollback()
            return False, f"Sale failed: {str(e)}", 0.0
        finally:
            conn.close()
    
    def get_aircraft_resale_value(self, aircraft_id: str) -> Tuple[bool, float, float]:
        """
        Get estimated resale value for an aircraft
        Returns: (found, current_value, estimated_sale_price)
        """
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute("SELECT current_value, monthly_payment, remaining_payments, financing_type FROM owned_aircraft WHERE id = ?", (aircraft_id,))
        row = cursor.fetchone()
        conn.close()
        
        if not row:
            return False, 0.0, 0.0
        
        current_value = row[0]
        monthly_payment = row[1] 
        remaining_payments = row[2]
        financing_type = FinancingType(row[3])
        
        # Estimate sale price (80-90% of current value)
        depreciation_factor = random.uniform(0.80, 0.90)
        estimated_sale_price = current_value * depreciation_factor
        
        # Calculate outstanding debt
        outstanding_debt = 0.0
        if financing_type in [FinancingType.LOAN, FinancingType.LEASE] and remaining_payments > 0:
            outstanding_debt = monthly_payment * remaining_payments
        
        net_proceeds = max(0, estimated_sale_price - outstanding_debt)
        
        return True, current_value, net_proceeds


# Example usage and testing
if __name__ == "__main__":
    # Initialize marketplace
    marketplace = AircraftMarketplace("airline_game.db")
    
    # Generate market aircraft
    market_aircraft = marketplace.generate_market_aircraft(30)
    marketplace.save_market_aircraft(market_aircraft)
    
    # Display some market aircraft
    print("=== Aircraft Marketplace ===")
    available = marketplace.get_market_aircraft()
    for aircraft in available[:10]:  # Show first 10
        print(f"{aircraft.spec.model} ({aircraft.age_years:.1f} years)")
        print(f"  Price: ${aircraft.asking_price:.1f}M | Lease: ${aircraft.lease_rate_monthly:.0f}k/month")
        print(f"  Condition: {aircraft.condition.value} | Location: {aircraft.location}")
        print(f"  Capacity: {aircraft.spec.passenger_capacity} pax | Range: {aircraft.spec.max_range} nm")
        print()
    
    # Example purchase
    if available:
        aircraft_to_buy = available[0]
        success, message, owned = marketplace.purchase_aircraft(
            aircraft_to_buy.id, 
            FinancingType.LOAN, 
            down_payment=aircraft_to_buy.asking_price * 0.2
        )
        
        if success:
            print(f"Successfully purchased {owned.spec.model}!")
            print(f"Monthly payment: ${owned.monthly_payment:.0f}k")
        else:
            print(f"Purchase failed: {message}")
    
    # Show monthly costs
    costs = marketplace.calculate_monthly_costs()
    print(f"\nMonthly Aircraft Costs:")
    print(f"Financing: ${costs['financing_payments']:.0f}k")
    print(f"Maintenance: ${costs['maintenance_costs']:.0f}k")
    print(f"Total: ${costs['total_monthly']:.0f}k")