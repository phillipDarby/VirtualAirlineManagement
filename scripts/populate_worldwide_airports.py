#!/usr/bin/env python3
"""
Populate Worldwide Airports Database
Comprehensive airport database organized by country like Airline Manager 4
"""

import sqlite3
import math
import itertools
from datetime import datetime

# Comprehensive worldwide airport database organized by continent and country
WORLDWIDE_AIRPORTS = {
    # NORTH AMERICA
    'United States': {
        'continent': 'North America',
        'airports': {
            # Major Hubs
            'KJFK': {'lat': 40.6413, 'lon': -73.7781, 'name': 'John F. Kennedy International', 'city': 'New York', 'iata': 'JFK'},
            'KLAX': {'lat': 33.9425, 'lon': -118.4081, 'name': 'Los Angeles International', 'city': 'Los Angeles', 'iata': 'LAX'},
            'KATL': {'lat': 33.6407, 'lon': -84.4277, 'name': 'Hartsfield-Jackson Atlanta International', 'city': 'Atlanta', 'iata': 'ATL'},
            'KORD': {'lat': 41.9742, 'lon': -87.9073, 'name': 'O\'Hare International', 'city': 'Chicago', 'iata': 'ORD'},
            'KDFW': {'lat': 32.8998, 'lon': -97.0403, 'name': 'Dallas/Fort Worth International', 'city': 'Dallas', 'iata': 'DFW'},
            'KDEN': {'lat': 39.8561, 'lon': -104.6737, 'name': 'Denver International', 'city': 'Denver', 'iata': 'DEN'},
            'KSFO': {'lat': 37.6213, 'lon': -122.3790, 'name': 'San Francisco International', 'city': 'San Francisco', 'iata': 'SFO'},
            'KSEA': {'lat': 47.4502, 'lon': -122.3088, 'name': 'Seattle-Tacoma International', 'city': 'Seattle', 'iata': 'SEA'},
            'KMIA': {'lat': 25.7931, 'lon': -80.2906, 'name': 'Miami International', 'city': 'Miami', 'iata': 'MIA'},
            'KLAS': {'lat': 36.0840, 'lon': -115.1537, 'name': 'McCarran International', 'city': 'Las Vegas', 'iata': 'LAS'},
            'KPHX': {'lat': 33.4342, 'lon': -112.0116, 'name': 'Phoenix Sky Harbor International', 'city': 'Phoenix', 'iata': 'PHX'},
            'KIAH': {'lat': 29.9902, 'lon': -95.3368, 'name': 'George Bush Intercontinental', 'city': 'Houston', 'iata': 'IAH'},
            'KBOS': {'lat': 42.3656, 'lon': -71.0096, 'name': 'Logan International', 'city': 'Boston', 'iata': 'BOS'},
            'KEWR': {'lat': 40.6925, 'lon': -74.1687, 'name': 'Newark Liberty International', 'city': 'Newark', 'iata': 'EWR'},
            'KMCO': {'lat': 28.4312, 'lon': -81.3081, 'name': 'Orlando International', 'city': 'Orlando', 'iata': 'MCO'},
            'KDCA': {'lat': 38.8512, 'lon': -77.0402, 'name': 'Ronald Reagan Washington National', 'city': 'Washington DC', 'iata': 'DCA'},
            'KBWI': {'lat': 39.1754, 'lon': -76.6683, 'name': 'Baltimore-Washington International', 'city': 'Baltimore', 'iata': 'BWI'},
            'KDTW': {'lat': 42.2162, 'lon': -83.3554, 'name': 'Detroit Metropolitan Wayne County', 'city': 'Detroit', 'iata': 'DTW'},
            'KMSP': {'lat': 44.8820, 'lon': -93.2218, 'name': 'Minneapolis-Saint Paul International', 'city': 'Minneapolis', 'iata': 'MSP'},
            'KPDX': {'lat': 45.5898, 'lon': -122.5951, 'name': 'Portland International', 'city': 'Portland', 'iata': 'PDX'},
            'KSAN': {'lat': 32.7336, 'lon': -117.1897, 'name': 'San Diego International', 'city': 'San Diego', 'iata': 'SAN'},
            'KTPA': {'lat': 27.9755, 'lon': -82.5332, 'name': 'Tampa International', 'city': 'Tampa', 'iata': 'TPA'},
            'KCLT': {'lat': 35.2144, 'lon': -80.9473, 'name': 'Charlotte Douglas International', 'city': 'Charlotte', 'iata': 'CLT'},
            'KSTL': {'lat': 38.7487, 'lon': -90.3700, 'name': 'Lambert-St. Louis International', 'city': 'St. Louis', 'iata': 'STL'},
            'KCVG': {'lat': 39.0488, 'lon': -84.6678, 'name': 'Cincinnati/Northern Kentucky International', 'city': 'Cincinnati', 'iata': 'CVG'},
        }
    },
    'Canada': {
        'continent': 'North America',
        'airports': {
            'CYYZ': {'lat': 43.6777, 'lon': -79.6248, 'name': 'Toronto Pearson International', 'city': 'Toronto', 'iata': 'YYZ'},
            'CYVR': {'lat': 49.1939, 'lon': -123.1844, 'name': 'Vancouver International', 'city': 'Vancouver', 'iata': 'YVR'},
            'CYUL': {'lat': 45.4657, 'lon': -73.7455, 'name': 'Montréal-Pierre Elliott Trudeau International', 'city': 'Montreal', 'iata': 'YUL'},
            'CYYC': {'lat': 51.1315, 'lon': -114.0106, 'name': 'Calgary International', 'city': 'Calgary', 'iata': 'YYC'},
            'CYWG': {'lat': 49.9100, 'lon': -97.2396, 'name': 'Winnipeg James Armstrong Richardson International', 'city': 'Winnipeg', 'iata': 'YWG'},
            'CYOW': {'lat': 45.3192, 'lon': -75.6692, 'name': 'Ottawa Macdonald-Cartier International', 'city': 'Ottawa', 'iata': 'YOW'},
        }
    },
    'Mexico': {
        'continent': 'North America',
        'airports': {
            'MMMX': {'lat': 19.4363, 'lon': -99.0721, 'name': 'Mexico City International', 'city': 'Mexico City', 'iata': 'MEX'},
            'MMUN': {'lat': 21.0365, 'lon': -86.8770, 'name': 'Cancún International', 'city': 'Cancún', 'iata': 'CUN'},
            'MMGL': {'lat': 20.5218, 'lon': -103.3117, 'name': 'Guadalajara International', 'city': 'Guadalajara', 'iata': 'GDL'},
            'MMTJ': {'lat': 32.5411, 'lon': -116.9700, 'name': 'General Abelardo L. Rodríguez International', 'city': 'Tijuana', 'iata': 'TIJ'},
        }
    },

    # EUROPE
    'United Kingdom': {
        'continent': 'Europe',
        'airports': {
            'EGLL': {'lat': 51.4700, 'lon': -0.4543, 'name': 'London Heathrow', 'city': 'London', 'iata': 'LHR'},
            'EGKK': {'lat': 51.1481, 'lon': -0.1903, 'name': 'London Gatwick', 'city': 'London', 'iata': 'LGW'},
            'EGSS': {'lat': 51.8860, 'lon': 0.2350, 'name': 'London Stansted', 'city': 'London', 'iata': 'STN'},
            'EGGW': {'lat': 51.8747, 'lon': -0.3683, 'name': 'London Luton', 'city': 'London', 'iata': 'LTN'},
            'EGPH': {'lat': 55.9500, 'lon': -3.3725, 'name': 'Edinburgh Airport', 'city': 'Edinburgh', 'iata': 'EDI'},
            'EGPF': {'lat': 55.8719, 'lon': -4.4333, 'name': 'Glasgow International', 'city': 'Glasgow', 'iata': 'GLA'},
            'EGCC': {'lat': 53.3537, 'lon': -2.2750, 'name': 'Manchester Airport', 'city': 'Manchester', 'iata': 'MAN'},
        }
    },
    'Germany': {
        'continent': 'Europe',
        'airports': {
            'EDDF': {'lat': 50.0379, 'lon': 8.5622, 'name': 'Frankfurt am Main Airport', 'city': 'Frankfurt', 'iata': 'FRA'},
            'EDDM': {'lat': 48.3538, 'lon': 11.7861, 'name': 'Munich Airport', 'city': 'Munich', 'iata': 'MUC'},
            'EDDB': {'lat': 52.3667, 'lon': 13.5033, 'name': 'Berlin Brandenburg Airport', 'city': 'Berlin', 'iata': 'BER'},
            'EDDL': {'lat': 51.2895, 'lon': 6.7668, 'name': 'Düsseldorf Airport', 'city': 'Düsseldorf', 'iata': 'DUS'},
            'EDDT': {'lat': 52.5597, 'lon': 13.2877, 'name': 'Berlin Tegel Airport', 'city': 'Berlin', 'iata': 'TXL'},
            'EDDH': {'lat': 53.6304, 'lon': 9.9882, 'name': 'Hamburg Airport', 'city': 'Hamburg', 'iata': 'HAM'},
        }
    },
    'France': {
        'continent': 'Europe',
        'airports': {
            'LFPG': {'lat': 49.0097, 'lon': 2.5479, 'name': 'Paris Charles de Gaulle', 'city': 'Paris', 'iata': 'CDG'},
            'LFPO': {'lat': 48.7233, 'lon': 2.3794, 'name': 'Paris Orly', 'city': 'Paris', 'iata': 'ORY'},
            'LFML': {'lat': 43.4393, 'lon': 5.2214, 'name': 'Marseille Provence Airport', 'city': 'Marseille', 'iata': 'MRS'},
            'LFLL': {'lat': 45.7256, 'lon': 5.0811, 'name': 'Lyon Saint-Exupéry Airport', 'city': 'Lyon', 'iata': 'LYS'},
            'LFPB': {'lat': 48.9694, 'lon': 2.4414, 'name': 'Paris Le Bourget Airport', 'city': 'Paris', 'iata': 'LBG'},
        }
    },
    'Netherlands': {
        'continent': 'Europe',
        'airports': {
            'EHAM': {'lat': 52.3086, 'lon': 4.7639, 'name': 'Amsterdam Airport Schiphol', 'city': 'Amsterdam', 'iata': 'AMS'},
            'EHRD': {'lat': 51.9569, 'lon': 4.4370, 'name': 'Rotterdam The Hague Airport', 'city': 'Rotterdam', 'iata': 'RTM'},
        }
    },
    'Italy': {
        'continent': 'Europe',
        'airports': {
            'LIRF': {'lat': 41.8003, 'lon': 12.2389, 'name': 'Rome Fiumicino Airport', 'city': 'Rome', 'iata': 'FCO'},
            'LIMC': {'lat': 45.6306, 'lon': 8.7281, 'name': 'Milan Malpensa Airport', 'city': 'Milan', 'iata': 'MXP'},
            'LIME': {'lat': 45.5053, 'lon': 9.6847, 'name': 'Milan Bergamo Airport', 'city': 'Milan', 'iata': 'BGY'},
            'LIPZ': {'lat': 45.5053, 'lon': 12.3519, 'name': 'Venice Marco Polo Airport', 'city': 'Venice', 'iata': 'VCE'},
        }
    },
    'Spain': {
        'continent': 'Europe',
        'airports': {
            'LEMD': {'lat': 40.4839, 'lon': -3.5680, 'name': 'Madrid Barajas Airport', 'city': 'Madrid', 'iata': 'MAD'},
            'LEBL': {'lat': 41.2971, 'lon': 2.0785, 'name': 'Barcelona El Prat Airport', 'city': 'Barcelona', 'iata': 'BCN'},
            'LEAL': {'lat': 38.2822, 'lon': -0.5581, 'name': 'Alicante Airport', 'city': 'Alicante', 'iata': 'ALC'},
            'LEPA': {'lat': 39.5517, 'lon': 2.7388, 'name': 'Palma de Mallorca Airport', 'city': 'Palma', 'iata': 'PMI'},
        }
    },
    'Switzerland': {
        'continent': 'Europe',
        'airports': {
            'LSZH': {'lat': 47.4647, 'lon': 8.5492, 'name': 'Zurich Airport', 'city': 'Zurich', 'iata': 'ZUR'},
            'LSGG': {'lat': 46.2381, 'lon': 6.1089, 'name': 'Geneva Airport', 'city': 'Geneva', 'iata': 'GVA'},
        }
    },
    'Austria': {
        'continent': 'Europe',
        'airports': {
            'LOWW': {'lat': 48.1103, 'lon': 16.5697, 'name': 'Vienna International Airport', 'city': 'Vienna', 'iata': 'VIE'},
        }
    },
    'Belgium': {
        'continent': 'Europe',
        'airports': {
            'EBBR': {'lat': 50.9014, 'lon': 4.4844, 'name': 'Brussels Airport', 'city': 'Brussels', 'iata': 'BRU'},
        }
    },
    'Denmark': {
        'continent': 'Europe',
        'airports': {
            'EKCH': {'lat': 55.6181, 'lon': 12.6558, 'name': 'Copenhagen Airport', 'city': 'Copenhagen', 'iata': 'CPH'},
        }
    },
    'Sweden': {
        'continent': 'Europe',
        'airports': {
            'ESSA': {'lat': 59.6519, 'lon': 17.9186, 'name': 'Stockholm Arlanda Airport', 'city': 'Stockholm', 'iata': 'ARN'},
        }
    },
    'Norway': {
        'continent': 'Europe',
        'airports': {
            'ENGM': {'lat': 60.1939, 'lon': 11.1004, 'name': 'Oslo Gardermoen Airport', 'city': 'Oslo', 'iata': 'OSL'},
        }
    },
    'Finland': {
        'continent': 'Europe',
        'airports': {
            'EFHK': {'lat': 60.3172, 'lon': 24.9633, 'name': 'Helsinki Airport', 'city': 'Helsinki', 'iata': 'HEL'},
        }
    },
    'Russia': {
        'continent': 'Europe/Asia',
        'airports': {
            'UUEE': {'lat': 55.9736, 'lon': 37.4125, 'name': 'Moscow Sheremetyevo International', 'city': 'Moscow', 'iata': 'SVO'},
            'UUDD': {'lat': 55.4086, 'lon': 37.9063, 'name': 'Moscow Domodedovo Airport', 'city': 'Moscow', 'iata': 'DME'},
            'ULLI': {'lat': 59.8003, 'lon': 30.2625, 'name': 'Saint Petersburg Pulkovo Airport', 'city': 'Saint Petersburg', 'iata': 'LED'},
        }
    },
    'Portugal': {
        'continent': 'Europe',
        'airports': {
            'LPPT': {'lat': 38.7813, 'lon': -9.1357, 'name': 'Lisbon Portela Airport', 'city': 'Lisbon', 'iata': 'LIS'},
        }
    },

    # ASIA-PACIFIC
    'Japan': {
        'continent': 'Asia',
        'airports': {
            'RJTT': {'lat': 35.5523, 'lon': 139.7798, 'name': 'Tokyo Haneda Airport', 'city': 'Tokyo', 'iata': 'HND'},
            'RJAA': {'lat': 35.7647, 'lon': 140.3864, 'name': 'Tokyo Narita International', 'city': 'Tokyo', 'iata': 'NRT'},
            'RJBB': {'lat': 34.4347, 'lon': 135.2441, 'name': 'Kansai International Airport', 'city': 'Osaka', 'iata': 'KIX'},
            'RJOO': {'lat': 34.7858, 'lon': 135.4381, 'name': 'Osaka International Airport', 'city': 'Osaka', 'iata': 'ITM'},
            'RJGG': {'lat': 35.1322, 'lon': 136.9247, 'name': 'Chubu Centrair International', 'city': 'Nagoya', 'iata': 'NGO'},
        }
    },
    'China': {
        'continent': 'Asia',
        'airports': {
            'ZBAA': {'lat': 40.0801, 'lon': 116.5846, 'name': 'Beijing Capital International', 'city': 'Beijing', 'iata': 'PEK'},
            'ZSPD': {'lat': 31.1434, 'lon': 121.8052, 'name': 'Shanghai Pudong International', 'city': 'Shanghai', 'iata': 'PVG'},
            'ZGSZ': {'lat': 22.6393, 'lon': 113.8107, 'name': 'Shenzhen Bao\'an International', 'city': 'Shenzhen', 'iata': 'SZX'},
            'ZGGG': {'lat': 23.3924, 'lon': 113.2988, 'name': 'Guangzhou Baiyun International', 'city': 'Guangzhou', 'iata': 'CAN'},
            'ZUUU': {'lat': 30.5785, 'lon': 103.9487, 'name': 'Chengdu Shuangliu International', 'city': 'Chengdu', 'iata': 'CTU'},
            'ZUCK': {'lat': 29.7192, 'lon': 106.6417, 'name': 'Chongqing Jiangbei International', 'city': 'Chongqing', 'iata': 'CKG'},
        }
    },
    'South Korea': {
        'continent': 'Asia',
        'airports': {
            'RKSI': {'lat': 37.4691, 'lon': 126.4505, 'name': 'Seoul Incheon International', 'city': 'Seoul', 'iata': 'ICN'},
            'RKSS': {'lat': 37.5583, 'lon': 126.7906, 'name': 'Seoul Gimpo International', 'city': 'Seoul', 'iata': 'GMP'},
            'RKPK': {'lat': 35.1795, 'lon': 128.9382, 'name': 'Busan Gimhae International', 'city': 'Busan', 'iata': 'PUS'},
        }
    },
    'Singapore': {
        'continent': 'Asia',
        'airports': {
            'WSSS': {'lat': 1.3644, 'lon': 103.9915, 'name': 'Singapore Changi Airport', 'city': 'Singapore', 'iata': 'SIN'},
        }
    },
    'Malaysia': {
        'continent': 'Asia',
        'airports': {
            'WMKK': {'lat': 2.7456, 'lon': 101.7072, 'name': 'Kuala Lumpur International', 'city': 'Kuala Lumpur', 'iata': 'KUL'},
        }
    },
    'Thailand': {
        'continent': 'Asia',
        'airports': {
            'VTBS': {'lat': 13.6900, 'lon': 100.7501, 'name': 'Bangkok Suvarnabhumi Airport', 'city': 'Bangkok', 'iata': 'BKK'},
            'VTBD': {'lat': 13.9129, 'lon': 100.6067, 'name': 'Bangkok Don Mueang International', 'city': 'Bangkok', 'iata': 'DMK'},
        }
    },
    'India': {
        'continent': 'Asia',
        'airports': {
            'VIDP': {'lat': 28.5665, 'lon': 77.1031, 'name': 'Indira Gandhi International', 'city': 'New Delhi', 'iata': 'DEL'},
            'VABB': {'lat': 19.0896, 'lon': 72.8656, 'name': 'Chhatrapati Shivaji Maharaj International', 'city': 'Mumbai', 'iata': 'BOM'},
            'VOBL': {'lat': 13.1979, 'lon': 77.7063, 'name': 'Kempegowda International Airport', 'city': 'Bangalore', 'iata': 'BLR'},
            'VOMM': {'lat': 13.0827, 'lon': 80.2707, 'name': 'Chennai International Airport', 'city': 'Chennai', 'iata': 'MAA'},
        }
    },
    'Australia': {
        'continent': 'Oceania',
        'airports': {
            'YSSY': {'lat': -33.9461, 'lon': 151.1772, 'name': 'Sydney Kingsford Smith Airport', 'city': 'Sydney', 'iata': 'SYD'},
            'YMML': {'lat': -37.6733, 'lon': 144.8433, 'name': 'Melbourne Airport', 'city': 'Melbourne', 'iata': 'MEL'},
            'YBBN': {'lat': -27.3942, 'lon': 153.1218, 'name': 'Brisbane Airport', 'city': 'Brisbane', 'iata': 'BNE'},
            'YPPH': {'lat': -31.9403, 'lon': 115.9669, 'name': 'Perth Airport', 'city': 'Perth', 'iata': 'PER'},
        }
    },
    'New Zealand': {
        'continent': 'Oceania',
        'airports': {
            'NZAA': {'lat': -37.0082, 'lon': 174.7850, 'name': 'Auckland Airport', 'city': 'Auckland', 'iata': 'AKL'},
            'NZCH': {'lat': -43.4894, 'lon': 172.5320, 'name': 'Christchurch Airport', 'city': 'Christchurch', 'iata': 'CHC'},
        }
    },

    # MIDDLE EAST
    'United Arab Emirates': {
        'continent': 'Middle East',
        'airports': {
            'OMDB': {'lat': 25.2532, 'lon': 55.3657, 'name': 'Dubai International Airport', 'city': 'Dubai', 'iata': 'DXB'},
            'OMAA': {'lat': 24.4330, 'lon': 54.6511, 'name': 'Abu Dhabi International Airport', 'city': 'Abu Dhabi', 'iata': 'AUH'},
        }
    },
    'Qatar': {
        'continent': 'Middle East',
        'airports': {
            'OTHH': {'lat': 25.2731, 'lon': 51.6080, 'name': 'Hamad International Airport', 'city': 'Doha', 'iata': 'DOH'},
        }
    },
    'Saudi Arabia': {
        'continent': 'Middle East',
        'airports': {
            'OERK': {'lat': 24.9576, 'lon': 46.6988, 'name': 'King Khalid International Airport', 'city': 'Riyadh', 'iata': 'RUH'},
            'OEJN': {'lat': 21.6796, 'lon': 39.1565, 'name': 'King Abdulaziz International Airport', 'city': 'Jeddah', 'iata': 'JED'},
        }
    },
    'Kuwait': {
        'continent': 'Middle East',
        'airports': {
            'OKBK': {'lat': 29.2267, 'lon': 47.9689, 'name': 'Kuwait International Airport', 'city': 'Kuwait City', 'iata': 'KWI'},
        }
    },
    'Israel': {
        'continent': 'Middle East',
        'airports': {
            'LLBG': {'lat': 32.0114, 'lon': 34.8867, 'name': 'Ben Gurion Airport', 'city': 'Tel Aviv', 'iata': 'TLV'},
        }
    },
    'Turkey': {
        'continent': 'Europe/Asia',
        'airports': {
            'LTFM': {'lat': 41.2619, 'lon': 28.7279, 'name': 'Istanbul Airport', 'city': 'Istanbul', 'iata': 'IST'},
            'LTBA': {'lat': 40.9769, 'lon': 28.8146, 'name': 'Istanbul Atatürk Airport', 'city': 'Istanbul', 'iata': 'ISL'},
        }
    },

    # AFRICA
    'South Africa': {
        'continent': 'Africa',
        'airports': {
            'FAOR': {'lat': -26.1367, 'lon': 28.2411, 'name': 'O.R. Tambo International Airport', 'city': 'Johannesburg', 'iata': 'JNB'},
            'FACT': {'lat': -33.9715, 'lon': 18.6021, 'name': 'Cape Town International Airport', 'city': 'Cape Town', 'iata': 'CPT'},
        }
    },
    'Egypt': {
        'continent': 'Africa',
        'airports': {
            'HECA': {'lat': 30.1219, 'lon': 31.4056, 'name': 'Cairo International Airport', 'city': 'Cairo', 'iata': 'CAI'},
        }
    },
    'Morocco': {
        'continent': 'Africa',
        'airports': {
            'GMMN': {'lat': 33.3675, 'lon': -7.5897, 'name': 'Mohammed V International Airport', 'city': 'Casablanca', 'iata': 'CMN'},
        }
    },
    'Kenya': {
        'continent': 'Africa',
        'airports': {
            'HKJK': {'lat': -1.3192, 'lon': 36.9278, 'name': 'Jomo Kenyatta International Airport', 'city': 'Nairobi', 'iata': 'NBO'},
        }
    },
    'Nigeria': {
        'continent': 'Africa',
        'airports': {
            'DNMM': {'lat': 9.0068, 'lon': 7.2631, 'name': 'Nnamdi Azikiwe International Airport', 'city': 'Abuja', 'iata': 'ABV'},
            'DNMM': {'lat': 6.5774, 'lon': 3.3211, 'name': 'Murtala Muhammed International Airport', 'city': 'Lagos', 'iata': 'LOS'},
        }
    },

    # SOUTH AMERICA
    'Brazil': {
        'continent': 'South America',
        'airports': {
            'SBGR': {'lat': -23.4356, 'lon': -46.4731, 'name': 'São Paulo/Guarulhos International', 'city': 'São Paulo', 'iata': 'GRU'},
            'SBGL': {'lat': -22.8075, 'lon': -43.2436, 'name': 'Rio de Janeiro/Galeão International', 'city': 'Rio de Janeiro', 'iata': 'GIG'},
            'SBBR': {'lat': -15.8711, 'lon': -47.9172, 'name': 'Brasília International Airport', 'city': 'Brasília', 'iata': 'BSB'},
        }
    },
    'Argentina': {
        'continent': 'South America',
        'airports': {
            'SAEZ': {'lat': -34.8222, 'lon': -58.5358, 'name': 'Ezeiza International Airport', 'city': 'Buenos Aires', 'iata': 'EZE'},
        }
    },
    'Chile': {
        'continent': 'South America',
        'airports': {
            'SCEL': {'lat': -33.3928, 'lon': -70.7858, 'name': 'Arturo Merino Benítez International Airport', 'city': 'Santiago', 'iata': 'SCL'},
        }
    },
    'Colombia': {
        'continent': 'South America',
        'airports': {
            'SKBO': {'lat': 4.7016, 'lon': -74.1469, 'name': 'El Dorado International Airport', 'city': 'Bogotá', 'iata': 'BOG'},
        }
    },
    'Peru': {
        'continent': 'South America',
        'airports': {
            'SPJC': {'lat': -12.0219, 'lon': -77.1147, 'name': 'Jorge Chávez International Airport', 'city': 'Lima', 'iata': 'LIM'},
        }
    },
}

def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two points using Haversine formula"""
    R = 3440.065  # Earth's radius in nautical miles
    
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lon = math.radians(lon2 - lon1)
    
    a = math.sin(delta_lat/2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon/2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    
    return int(R * c)

def update_airports_schema(conn):
    """Update airports table to include continent and country organization"""
    cursor = conn.cursor()
    
    # Add new columns if they don't exist
    try:
        cursor.execute("ALTER TABLE airports ADD COLUMN continent TEXT")
    except:
        pass  # Column already exists
    
    try:
        cursor.execute("ALTER TABLE airports ADD COLUMN country_name TEXT")
    except:
        pass  # Column already exists
    
    print("✅ Updated airports schema with continent and country columns")

def populate_worldwide_airports(conn):
    """Populate database with comprehensive worldwide airports"""
    cursor = conn.cursor()
    
    # Clear existing airports
    cursor.execute("DELETE FROM airports")
    print("🗄️ Cleared existing airports")
    
    airport_count = 0
    
    # Insert airports organized by country
    for country, country_data in WORLDWIDE_AIRPORTS.items():
        continent = country_data['continent']
        airports = country_data['airports']
        
        for icao, airport_data in airports.items():
            # Generate IATA from ICAO if not provided
            iata = airport_data.get('iata', icao[1:4] if len(icao) > 3 else icao[:3])
            
            # Default values for required fields
            elevation = 100  # Default elevation
            runway_length = 10000  # Default runway length
            
            # Determine hub size based on major airports
            major_hubs = ['KJFK', 'KLAX', 'EGLL', 'EDDF', 'RJTT', 'OMDB', 'ZBAA', 'ZSPD', 'WSSS', 'YSSY']
            hub_size = "large" if icao in major_hubs else "medium"
            
            # Set costs based on continent and hub size
            if continent == 'Europe':
                landing_fee = 800 if hub_size == "large" else 500
                gate_cost = 300 if hub_size == "large" else 200
            elif continent in ['Asia', 'Middle East']:
                landing_fee = 600 if hub_size == "large" else 400
                gate_cost = 250 if hub_size == "large" else 150
            elif continent == 'North America':
                landing_fee = 700 if hub_size == "large" else 450
                gate_cost = 280 if hub_size == "large" else 180
            else:  # Africa, South America, Oceania
                landing_fee = 400 if hub_size == "large" else 250
                gate_cost = 150 if hub_size == "large" else 100
            
            cursor.execute("""
                INSERT INTO airports (icao, iata, name, city, country, latitude, longitude,
                                    elevation, runway_length, hub_size, landing_fee_base, 
                                    gate_cost_per_hour, continent, country_name)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (icao, iata, airport_data['name'], airport_data['city'], country,
                  airport_data['lat'], airport_data['lon'], elevation, runway_length, 
                  hub_size, landing_fee, gate_cost, continent, country))
            
            airport_count += 1
    
    print(f"✅ Added {airport_count} airports from {len(WORLDWIDE_AIRPORTS)} countries")
    return airport_count

def generate_comprehensive_routes(conn):
    """Generate routes between all airport pairs with realistic constraints"""
    cursor = conn.cursor()
    
    # Clear existing routes
    cursor.execute("DELETE FROM routes")
    
    # Get all airports
    cursor.execute("SELECT icao, latitude, longitude, continent, country_name FROM airports")
    airports = cursor.fetchall()
    
    route_count = 0
    
    # Generate routes with realistic constraints
    for i, origin in enumerate(airports):
        for j, destination in enumerate(airports):
            if i >= j:  # Skip same airport and duplicates
                continue
            
            origin_icao, origin_lat, origin_lon, origin_continent, origin_country = origin
            dest_icao, dest_lat, dest_lon, dest_continent, dest_country = destination
            
            distance = calculate_distance(origin_lat, origin_lon, dest_lat, dest_lon)
            
            # Skip very short routes (less than 100nm)
            if distance < 100:
                continue
            
            # Determine if this is a realistic commercial route
            is_domestic = origin_country == dest_country
            is_continental = origin_continent == dest_continent
            is_intercontinental = not is_continental
            
            # Skip very long domestic routes (over 3000nm)
            if is_domestic and distance > 3000:
                continue
            
            # Determine passenger demand based on route type
            if is_domestic:
                base_demand = min(400, max(50, 500 - distance // 10))
            elif is_continental:
                base_demand = min(350, max(100, 400 - distance // 15))
            else:  # intercontinental
                base_demand = min(300, max(150, 350 - distance // 20))
            
            # Determine competition level
            if distance < 500:  # Short haul
                competition = 3  # High competition
            elif distance < 2000:  # Medium haul
                competition = 2  # Medium competition
            else:  # Long haul
                competition = 1  # Low competition
            
            # Base ticket price
            if distance < 500:
                base_price = 150 + distance * 0.3
            elif distance < 2000:
                base_price = 200 + distance * 0.25
            else:
                base_price = 400 + distance * 0.2
            
            # Create route ID
            route_id = f"{origin_icao}-{dest_icao}"
            
            cursor.execute("""
                INSERT INTO routes (id, departure_airport, arrival_airport, distance_nm,
                                  demand_passengers, demand_cargo, competition_level,
                                  base_ticket_price, created_date)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (route_id, origin_icao, dest_icao, distance, base_demand, 
                  distance * 0.5, competition, base_price, datetime.now().isoformat()))
            
            route_count += 1
    
    print(f"✅ Generated {route_count} realistic commercial routes")
    return route_count

def main():
    """Main function to populate worldwide airports and routes"""
    db_path = "user_data.db"
    conn = None
    
    try:
        print("🌍 Populating Worldwide Airports Database")
        print("=" * 50)
        
        # Connect to database
        conn = sqlite3.connect(db_path)
        
        # Update schema
        update_airports_schema(conn)
        
        # Populate airports
        airport_count = populate_worldwide_airports(conn)
        
        # Generate routes
        route_count = generate_comprehensive_routes(conn)
        
        # Commit changes
        conn.commit()
        
        # Summary
        print(f"\n📊 Database Summary:")
        print(f"   Countries: {len(WORLDWIDE_AIRPORTS)}")
        print(f"   Airports: {airport_count}")
        print(f"   Routes: {route_count}")
        print(f"\n✅ Worldwide airports database populated successfully!")
        print(f"🎮 Airport selection will now be organized by country like Airline Manager 4!")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
    
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    main()