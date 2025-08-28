#!/usr/bin/env python3
"""
Enhanced Aircraft Management Module
Handles manual flight control, base airport management, and detailed aircraft state tracking.
"""

import sqlite3
import json
import uuid
import math
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
from enum import Enum
from dataclasses import dataclass, asdict

class AircraftState(Enum):
    """Aircraft operational states"""
    PARKED = "parked"
    FLYING = "flying"
    REFUELING = "refueling"
    MAINTENANCE = "maintenance"
    RETURNING = "returning"

class FlightStatus(Enum):
    """Flight status tracking"""
    SCHEDULED = "scheduled"
    ACTIVE = "active"
    CANCELLED = "cancelled"
    COMPLETED = "completed"
    EMERGENCY = "emergency"

@dataclass
class Aircraft:
    """Enhanced aircraft data structure"""
    id: str
    registration: str
    model: str
    manufacturer: str
    category: str
    
    # Specifications
    passenger_capacity: int
    cargo_capacity: float
    max_range: int
    cruise_speed: int
    fuel_capacity: float
    fuel_burn_per_hour: float
    mtow: float
    runway_length_required: int
    crew_required: int
    
    # Financial
    purchase_price: float
    current_value: float
    financing_type: str
    monthly_payment: float
    remaining_payments: int
    
    # Condition
    condition_percent: float
    age_years: float
    total_flight_hours: int
    cycles: int
    last_maintenance: str
    maintenance_due_hours: int
    annual_maintenance_cost: float
    
    # Current state
    state: str  # Store as string, convert to enum when needed
    current_airport: str
    fuel_gallons: float
    current_passengers: int
    
    # Metadata
    purchased_date: str
    last_updated: str
    current_flight_id: Optional[str] = None
    
    # Route memory system
    last_origin_airport: Optional[str] = None
    last_destination_airport: Optional[str] = None
    last_passengers: Optional[int] = None
    last_ticket_price: Optional[float] = None
    last_flight_date: Optional[str] = None
    route_memory_enabled: Optional[int] = None

@dataclass
class Flight:
    """Flight data structure"""
    id: str
    aircraft_id: str
    flight_number: str
    origin_airport: str
    destination_airport: str
    distance_nm: int
    planned_duration_hours: float
    status: str  # Store as string, convert to enum when needed
    passengers_boarded: int
    cargo_loaded: float
    fuel_required: float
    
    # Timing
    scheduled_departure: str
    actual_departure: Optional[str]
    estimated_arrival: str
    actual_arrival: Optional[str]
    
    # Progress
    progress_percent: float
    current_latitude: Optional[float]
    current_longitude: Optional[float]
    
    # Economics
    ticket_price: float
    total_revenue: float
    fuel_cost: float
    crew_cost: float
    airport_fees: float
    profit_loss: float
    
    created_date: str
    last_updated: str

@dataclass
class PlayerProfile:
    """Player profile and base airport info"""
    id: int
    airline_name: str
    base_airport: str
    base_airport_cost: float
    base_airport_changed_date: Optional[str]
    cash_balance: float
    total_aircraft: int
    total_routes: int
    reputation_score: float
    created_date: str
    last_login: Optional[str]

class EnhancedAircraftManager:
    """Enhanced aircraft management system"""
    
    def __init__(self, db_path: str):
        self.db_path = db_path
        self.current_flights: Dict[str, Flight] = {}
        self.flight_update_interval = 30  # seconds
        
        # Employee system removed - no pilot requirements
        
    def _get_connection(self) -> sqlite3.Connection:
        """Get database connection with timeout"""
        conn = sqlite3.connect(self.db_path, timeout=10.0)  # 10 second timeout
        conn.row_factory = sqlite3.Row
        return conn
    
    def get_all_aircraft(self):
        """Get all enhanced aircraft"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM aircraft ORDER BY created_at DESC")
        rows = cursor.fetchall()
        conn.close()
        
        return [dict(row) for row in rows]
    
    def _check_pilot_availability(self, aircraft_model: str) -> tuple[bool, str]:
        """Check if pilots are available for this aircraft type"""
        # No employee system - always allow flights
        return True, "No pilot requirements"
    
    def _get_aircraft_family(self, model: str) -> str:
        """Get aircraft family for pilot certification matching"""
        families = {
            # Airbus Families
            'A220-100': 'A220', 'A220-300': 'A220',
            'A319': 'A320', 'A320': 'A320', 'A321': 'A320', 'A321neo': 'A320', 'A321XLR': 'A320',
            'A330-200': 'A330', 'A330-300': 'A330', 'A330-900neo': 'A330',
            'A340-200': 'A340', 'A340-300': 'A340', 'A340-500': 'A340', 'A340-600': 'A340',
            'A350-900': 'A350', 'A350-1000': 'A350',
            'A380': 'A380',
            'A390': 'A390',
            
            # Boeing Families  
            'B737-700': 'B737', 'B737-800': 'B737', 'B737-900': 'B737',
            'B737 MAX 7': 'B737MAX', 'B737 MAX 8': 'B737MAX', 'B737 MAX 9': 'B737MAX', 'B737 MAX 10': 'B737MAX',
            'B747-400': 'B747', 'B747-8': 'B747',
            'B767-200': 'B767', 'B767-300': 'B767',
            'B777-200': 'B777', 'B777-200LR': 'B777', 'B777-300ER': 'B777', 'B777-8': 'B777',
            'B787-8': 'B787', 'B787-9': 'B787', 'B787-10': 'B787',
            
            # Regional
            'CRJ-200': 'CRJ', 'ERJ-145': 'ERJ', 'DHC-8-400': 'DHC8'
        }
        
        return families.get(model, model)
    
    def _assign_pilot_to_flight(self, flight_id: str, aircraft_model: str):
        """Assign an available pilot to a flight and mark them as working"""
        # No employee system - no pilot assignment needed
        return
    
    def get_player_profile(self) -> Optional[PlayerProfile]:
        """Get player profile including base airport and financial info"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute("SELECT * FROM player_profile WHERE id = 1")
            row = cursor.fetchone()
            
            if row:
                return PlayerProfile(
                    id=row['id'],
                    airline_name=row['airline_name'],
                    base_airport=row['base_airport'] or 'KJFK',
                    base_airport_cost=row['base_airport_cost'] or 0.0,
                    base_airport_changed_date=row['base_airport_changed_date'],
                    cash_balance=row['cash_balance'] or 0.0,
                    total_aircraft=row['total_aircraft'] or 0,
                    total_routes=row['total_routes'] or 0,
                    reputation_score=row['reputation_score'] or 50.0,
                    created_date=row['created_date'],
                    last_login=row['last_login']
                )
            else:
                return None
                
        except Exception as e:
            print(f"Error getting player profile: {e}")
            return None
        finally:
            conn.close()
    
    def award_flight_completion_points(self, flight_id: str) -> bool:
        """Award points when a flight is completed"""
        try:
            conn = self._get_connection()
            cursor = conn.cursor()
            
            # Get current flight count and points
            cursor.execute("SELECT total_flights_completed, premium_points, points_earned_from_flights FROM player_profile WHERE id = 1")
            profile_data = cursor.fetchone()
            
            if profile_data:
                current_flights = profile_data['total_flights_completed'] or 0
                total_points = profile_data['premium_points'] or 0
                earned_points = profile_data['points_earned_from_flights'] or 0
                
                # Increment flight count
                new_flight_count = current_flights + 1
                
                # Calculate new earned points based on flights (1000 flights = 1 point)
                new_earned_points = new_flight_count // 1000
                points_to_award = new_earned_points - earned_points
                
                # Add earned points to total points
                new_total_points = total_points + points_to_award
                
                if points_to_award > 0:
                    print(f"🌟 Flight #{new_flight_count} completed! Earned {points_to_award} point(s) from flights! Total: {new_total_points}")
                
                # Update database
                cursor.execute("""
                    UPDATE player_profile 
                    SET total_flights_completed = ?, premium_points = ?, points_earned_from_flights = ?
                    WHERE id = 1
                """, (new_flight_count, new_total_points, new_earned_points))
                
                conn.commit()
                conn.close()
                
                if points_to_award > 0:
                    print(f"🎉 Premium points awarded! Total: {current_points + points_to_award} points")
                
                return True
            else:
                conn.close()
                return False
                
        except Exception as e:
            print(f"Error awarding flight completion points: {e}")
            return False
    
    def get_base_airport_costs(self):
        """Get available base airports and their costs"""
        try:
            conn = self._get_connection()
            cursor = conn.cursor()
            
            # Check if base_airport_costs table has data
            cursor.execute("SELECT COUNT(*) FROM base_airport_costs")
            count = cursor.fetchone()[0]
            
            if count == 0:
                # Populate base airports from main airports table
                print("📍 Populating base airport costs...")
                self._populate_base_airport_costs(cursor)
                conn.commit()
            
            # Get all base airports with IATA codes from airports table
            cursor.execute("""
                SELECT b.airport_code, b.monthly_cost, b.description, b.maintenance_discount, 
                       b.fuel_discount, b.crew_availability, b.airport_capacity,
                       a.iata, a.name, a.city, a.country
                FROM base_airport_costs b 
                LEFT JOIN airports a ON b.airport_code = a.icao
                ORDER BY a.iata, b.airport_code
            """)
            
            rows = cursor.fetchall()
            airports = []
            
            for row in rows:
                # Create display name with IATA code prominently shown
                iata_code = row[7] or "N/A"
                icao_code = row[0]
                airport_name = row[8] or f"{icao_code} Airport"
                city = row[9] or "Unknown"
                country = row[10] or "Unknown"
                
                display_name = f"{iata_code} ({icao_code}) - {airport_name}, {city}"
                if country != "Unknown":
                    display_name += f", {country}"
                
                airports.append({
                    'airport_code': icao_code,  # Keep ICAO as primary identifier for backend
                    'iata_code': iata_code,     # Add IATA for display
                    'display_name': display_name,  # Full display with IATA prominent
                    'monthly_cost': row[1],
                    'description': row[2] or display_name,
                    'maintenance_discount': row[3],
                    'fuel_discount': row[4],
                    'crew_availability': row[5],
                    'airport_capacity': row[6],
                    'city': city,
                    'country': country
                })
            
            conn.close()
            return airports
            
        except Exception as e:
            print(f"Error getting base airport costs: {e}")
            return []
    
    def _populate_base_airport_costs(self, cursor):
        """Populate base airport costs from airports table"""
        try:
            # Get all airports
            cursor.execute("SELECT icao, name FROM airports")
            airports = cursor.fetchall()
            
            print(f"📍 Found {len(airports)} airports to populate as base airports")
            
            for airport_code, name in airports:
                # Calculate costs based on airport type/region
                if airport_code in ['KJFK', 'KLAX', 'KORD', 'KATL', 'KBOS']:
                    # Major US hubs - expensive
                    monthly_cost = 1000000  # $1M/month
                    maintenance_discount = 0.95
                    fuel_discount = 0.98
                    crew_availability = 1.0
                    airport_capacity = 100
                elif airport_code in ['EGLL', 'EGKK', 'LFPG', 'EDDF', 'EHAM']:
                    # Major European hubs
                    monthly_cost = 800000  # $800K/month
                    maintenance_discount = 0.96
                    fuel_discount = 0.97
                    crew_availability = 0.95
                    airport_capacity = 90
                elif airport_code in ['ZBAA', 'ZSPD', 'RJTT', 'RKSI', 'VHHH']:
                    # Major Asian hubs
                    monthly_cost = 600000  # $600K/month
                    maintenance_discount = 0.92
                    fuel_discount = 0.95
                    crew_availability = 0.85
                    airport_capacity = 80
                else:
                    # Regional airports - cheaper
                    monthly_cost = 200000  # $200K/month
                    maintenance_discount = 0.90
                    fuel_discount = 0.93
                    crew_availability = 0.75
                    airport_capacity = 50
                
                cursor.execute("""
                    INSERT OR REPLACE INTO base_airport_costs 
                    (airport_code, monthly_cost, maintenance_discount, fuel_discount, 
                     crew_availability, airport_capacity, description)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                """, (airport_code, monthly_cost, maintenance_discount, fuel_discount,
                      crew_availability, airport_capacity, name or f"{airport_code} Airport"))
            
            print(f"✅ Populated {len(airports)} base airports")
            
        except Exception as e:
            print(f"Error populating base airport costs: {e}")
    
    def _complete_flight(self, flight_id: str):
        """Complete a flight and award points"""
        try:
            conn = self._get_connection()
            cursor = conn.cursor()
            
            # Mark flight as completed
            cursor.execute("""
                UPDATE flights 
                SET status = 'completed', actual_arrival = CURRENT_TIMESTAMP
                WHERE id = ?
            """, (flight_id,))
            
            # Mark aircraft as parked at destination
            cursor.execute("""
                UPDATE aircraft 
                SET state = 'parked', current_airport = (
                    SELECT destination_airport FROM flights WHERE id = ?
                )
                WHERE id = (SELECT aircraft_id FROM flights WHERE id = ?)
            """, (flight_id, flight_id))
            
            conn.commit()
            conn.close()
            
            # Award points for completing the flight
            self.award_flight_completion_points(flight_id)
            
            print(f"✅ Flight {flight_id} completed successfully")
            
        except Exception as e:
            print(f"Error completing flight {flight_id}: {e}")
    
    def get_active_flights(self):
        """Get all active flights for enhanced aircraft"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute("""
                SELECT f.*, a.registration, a.model 
                FROM flights f 
                JOIN aircraft a ON f.aircraft_id = a.id 
                WHERE f.status IN ('active', 'scheduled', 'departing', 'en_route', 'arriving')
                ORDER BY f.scheduled_departure DESC
            """)
            
            rows = cursor.fetchall()
            flights = []
            
            for row in rows:
                flight_dict = dict(row)
                flights.append(flight_dict)
            
            return flights
            
        except Exception as e:
            print(f"Error getting active flights: {e}")
            return []
        finally:
            conn.close()
    
    def update_owned_aircraft_location(self, aircraft_id: str, new_location: str):
        """Update aircraft location after purchase"""
        try:
            conn = self._get_connection()
            cursor = conn.cursor()
            
            # Update aircraft location
            cursor.execute("""
                UPDATE aircraft 
                SET current_airport = ?
                WHERE id = ?
            """, (new_location, aircraft_id))
            
            conn.commit()
            print(f"✅ Updated aircraft {aircraft_id} location to {new_location}")
            
        except Exception as e:
            print(f"Error updating aircraft location: {e}")
        finally:
            conn.close()
    
    def update_base_airport(self, new_base_airport: str, monthly_cost: float = None):
        """Change the airline's base airport with optional cost override"""
        try:
            conn = self._get_connection()
            cursor = conn.cursor()
            
            # Check if airport exists in base_airport_costs
            cursor.execute("""
                SELECT COUNT(*) FROM base_airport_costs WHERE airport_code = ?
            """, (new_base_airport,))
            
            if cursor.fetchone()[0] == 0:
                # Add new base airport with default values or provided cost
                if monthly_cost is None:
                    monthly_cost_calc, maintenance_discount, fuel_discount, crew_availability, airport_capacity = self.get_base_airport_cost_and_benefits(new_base_airport)
                    monthly_cost = monthly_cost_calc
                else:
                    # Use provided cost and calculate other benefits based on airport
                    _, maintenance_discount, fuel_discount, crew_availability, airport_capacity = self.get_base_airport_cost_and_benefits(new_base_airport)
                
                # Get airport name
                cursor.execute("""
                    SELECT name FROM airports WHERE icao = ? OR iata = ?
                """, (new_base_airport, new_base_airport))
                
                airport_name = cursor.fetchone()
                description = airport_name[0] if airport_name else new_base_airport
                
                cursor.execute("""
                    INSERT INTO base_airport_costs 
                    (airport_code, monthly_cost, maintenance_discount, fuel_discount, crew_availability, airport_capacity, description)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                """, (new_base_airport, monthly_cost, maintenance_discount, fuel_discount, crew_availability, airport_capacity, description))
                
                print(f"✅ Added {new_base_airport} as new base airport option")
            
            # Record base airport change (could be stored in a separate table for current selection)
            print(f"✅ Base airport set to {new_base_airport}")
            
            conn.commit()
            return True
            
        except Exception as e:
            print(f"Error updating base airport: {e}")
            return False
        finally:
            conn.close()
