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
