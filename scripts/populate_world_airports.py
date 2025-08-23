#!/usr/bin/env python3
"""
Populate World Airports Database
Adds comprehensive worldwide airport coverage including major hubs missing from current database.
"""

import sqlite3
import sys
import os

def add_world_airports():
    """Add major world airports that are missing from the current database"""
    
    # Connect to database
    db_path = "userdata.db"
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Major world airports to add (ICAO, IATA, Name, City, Country, Lat, Lon, Elevation, Runway, Hub_Size, Landing_Fee, Gate_Cost)
    new_airports = [
        # Asia-Pacific Major Hubs
        ('ZBAD', 'PKX', 'Beijing Daxing International', 'Beijing', 'China', 39.5098, 116.4104, 98, 4000, 'large', 800.0, 300.0),
        ('VHHH', 'HKG', 'Hong Kong International', 'Hong Kong', 'Hong Kong SAR', 22.3080, 113.9185, 28, 3800, 'large', 1200.0, 400.0),
        ('VTBS', 'BKK', 'Suvarnabhumi Airport', 'Bangkok', 'Thailand', 13.6900, 100.7501, 5, 4000, 'large', 400.0, 200.0),
        ('WSSS', 'SIN', 'Singapore Changi Airport', 'Singapore', 'Singapore', 1.3644, 103.9915, 7, 4000, 'large', 600.0, 250.0),
        ('RKSI', 'ICN', 'Incheon International', 'Seoul', 'South Korea', 37.4602, 126.4407, 23, 4000, 'large', 500.0, 220.0),
        ('RJGG', 'NGO', 'Chubu Centrair International', 'Nagoya', 'Japan', 34.8584, 136.8054, 15, 3500, 'medium', 400.0, 180.0),
        ('RJAA', 'NRT', 'Narita International', 'Tokyo', 'Japan', 35.7653, 140.3864, 43, 4000, 'large', 800.0, 350.0),
        ('RJBB', 'KIX', 'Kansai International', 'Osaka', 'Japan', 34.4348, 135.2441, 26, 3500, 'large', 600.0, 280.0),
        ('YSSY', 'SYD', 'Sydney Kingsford Smith', 'Sydney', 'Australia', -33.9399, 151.1753, 21, 3962, 'large', 800.0, 300.0),
        ('YMML', 'MEL', 'Melbourne Airport', 'Melbourne', 'Australia', -37.6733, 144.8433, 434, 3657, 'large', 600.0, 250.0),
        
        # Middle East Major Hubs  
        ('OMDB', 'DXB', 'Dubai International', 'Dubai', 'UAE', 25.2532, 55.3657, 62, 4000, 'large', 1000.0, 400.0),
        ('OTHH', 'DOH', 'Hamad International', 'Doha', 'Qatar', 25.2731, 51.6080, 13, 4850, 'large', 800.0, 350.0),
        ('OERK', 'RUH', 'King Khalid International', 'Riyadh', 'Saudi Arabia', 24.9576, 46.6988, 2049, 4000, 'large', 600.0, 280.0),
        ('OTBD', 'AUH', 'Abu Dhabi International', 'Abu Dhabi', 'UAE', 24.4333, 54.6511, 27, 4000, 'large', 900.0, 380.0),
        
        # European Major Hubs
        ('LIRF', 'FCO', 'Leonardo da Vinci Airport', 'Rome', 'Italy', 41.8003, 12.2389, 13, 3902, 'large', 700.0, 300.0),
        ('LEMD', 'MAD', 'Adolfo Suárez Madrid-Barajas', 'Madrid', 'Spain', 40.4719, -3.5626, 2165, 4179, 'large', 600.0, 280.0),
        ('LFPG', 'CDG', 'Charles de Gaulle Airport', 'Paris', 'France', 49.0097, 2.5479, 392, 4215, 'large', 800.0, 350.0),
        ('EGLL', 'LHR', 'London Heathrow', 'London', 'UK', 51.4700, -0.4543, 83, 3902, 'large', 1200.0, 450.0),
        ('EDDF', 'FRA', 'Frankfurt am Main', 'Frankfurt', 'Germany', 50.0333, 8.5706, 364, 4000, 'large', 900.0, 400.0),
        ('EHAM', 'AMS', 'Amsterdam Schiphol', 'Amsterdam', 'Netherlands', 52.3086, 4.7639, -11, 3800, 'large', 800.0, 350.0),
        ('LSZH', 'ZUR', 'Zurich Airport', 'Zurich', 'Switzerland', 47.4647, 8.5492, 1416, 3700, 'large', 1000.0, 400.0),
        ('LOWW', 'VIE', 'Vienna International', 'Vienna', 'Austria', 48.1103, 16.5697, 600, 3500, 'medium', 500.0, 220.0),
        
        # Africa Major Hubs
        ('FAOR', 'JNB', 'O.R. Tambo International', 'Johannesburg', 'South Africa', -26.1392, 28.2460, 5558, 4418, 'large', 400.0, 180.0),
        ('HECA', 'CAI', 'Cairo International', 'Cairo', 'Egypt', 30.1219, 31.4056, 382, 3500, 'large', 300.0, 150.0),
        ('FALE', 'LOS', 'Murtala Muhammed International', 'Lagos', 'Nigeria', 6.5774, 3.3212, 135, 3900, 'medium', 200.0, 100.0),
        
        # North America Additional Hubs
        ('CYYZ', 'YYZ', 'Toronto Pearson International', 'Toronto', 'Canada', 43.6777, -79.6248, 569, 3389, 'large', 600.0, 280.0),
        ('CYVR', 'YVR', 'Vancouver International', 'Vancouver', 'Canada', 49.1967, -123.1815, 14, 3505, 'large', 500.0, 220.0),
        ('MMMX', 'MEX', 'Mexico City International', 'Mexico City', 'Mexico', 19.4363, -99.0721, 7316, 3900, 'large', 300.0, 150.0),
        
        # South America Major Hubs
        ('SBGR', 'GRU', 'São Paulo/Guarulhos International', 'São Paulo', 'Brazil', -23.4356, -46.4731, 2459, 3700, 'large', 400.0, 180.0),
        ('SAEZ', 'EZE', 'Ezeiza International', 'Buenos Aires', 'Argentina', -34.8222, -58.5358, 67, 3300, 'large', 350.0, 160.0),
        ('SCEL', 'SCL', 'Santiago International', 'Santiago', 'Chile', -33.3930, -70.7858, 1555, 3800, 'medium', 300.0, 140.0),
        
        # Additional Asian Hubs
        ('VIDP', 'DEL', 'Indira Gandhi International', 'New Delhi', 'India', 28.5562, 77.1000, 777, 4430, 'large', 400.0, 180.0),
        ('VABB', 'BOM', 'Chhatrapati Shivaji International', 'Mumbai', 'India', 19.0896, 72.8656, 37, 3445, 'large', 500.0, 200.0),
        ('WIII', 'CGK', 'Soekarno-Hatta International', 'Jakarta', 'Indonesia', -6.1256, 106.6558, 34, 3660, 'large', 300.0, 140.0),
        ('WMKK', 'KUL', 'Kuala Lumpur International', 'Kuala Lumpur', 'Malaysia', 2.7456, 101.7072, 69, 4124, 'large', 400.0, 180.0),
        ('RCTP', 'TPE', 'Taiwan Taoyuan International', 'Taipei', 'Taiwan', 25.0797, 121.2342, 108, 3800, 'large', 600.0, 250.0),
        ('RKPC', 'JEJ', 'Jeju International', 'Jeju', 'South Korea', 33.5113, 126.4928, 118, 3180, 'medium', 200.0, 120.0),
    ]
    
    print(f"🌍 Adding {len(new_airports)} major world airports...")
    
    # Add each airport
    added_count = 0
    for airport_data in new_airports:
        try:
            # Check if airport already exists
            cursor.execute("SELECT COUNT(*) FROM airports WHERE icao = ? OR iata = ?", 
                          (airport_data[0], airport_data[1]))
            exists = cursor.fetchone()[0] > 0
            
            if not exists:
                cursor.execute('''
                    INSERT INTO airports 
                    (icao, iata, name, city, country, latitude, longitude, elevation, 
                     runway_length, hub_size, landing_fee_base, gate_cost_per_hour)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ''', airport_data)
                added_count += 1
                print(f"   ✅ Added {airport_data[1]} ({airport_data[0]}) - {airport_data[2]}")
            else:
                print(f"   ⚠️ Skipped {airport_data[1]} ({airport_data[0]}) - already exists")
                
        except Exception as e:
            print(f"   ❌ Error adding {airport_data[1]}: {e}")
    
    # Commit changes
    conn.commit()
    
    # Get final count
    cursor.execute("SELECT COUNT(*) FROM airports")
    total_airports = cursor.fetchone()[0]
    
    conn.close()
    
    print(f"\n✅ Successfully added {added_count} new airports")
    print(f"📊 Total airports in database: {total_airports}")
    print("\n🌍 Major hubs now available:")
    print("   🇨🇳 PKX (Beijing Daxing), PVG (Shanghai Pudong)")
    print("   🇭🇰 HKG (Hong Kong International)")
    print("   🇹🇭 BKK (Bangkok Suvarnabhumi)")
    print("   🇸🇬 SIN (Singapore Changi)")
    print("   🇰🇷 ICN (Seoul Incheon)")
    print("   🇯🇵 NRT (Tokyo Narita), KIX (Osaka Kansai)")
    print("   🇦🇪 DXB (Dubai), AUH (Abu Dhabi)")
    print("   🇶🇦 DOH (Doha Hamad)")
    print("   🇦🇺 SYD (Sydney), MEL (Melbourne)")
    print("   🇮🇳 DEL (Delhi), BOM (Mumbai)")
    print("   🇮🇩 CGK (Jakarta)")
    print("   🇲🇾 KUL (Kuala Lumpur)")
    print("   🇹🇼 TPE (Taipei)")
    print("   🇿🇦 JNB (Johannesburg)")
    print("   🇪🇬 CAI (Cairo)")
    print("   🇧🇷 GRU (São Paulo)")
    print("   🇦🇷 EZE (Buenos Aires)")
    print("   🇨🇱 SCL (Santiago)")

if __name__ == "__main__":
    add_world_airports()