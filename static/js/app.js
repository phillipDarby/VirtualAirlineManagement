/**
 * Real-Time Aircraft Tracking App - MINIMAL WORKING VERSION
 */

class AircraftTracker {
    constructor() {
        this.map = null;
        this.map3D = null;
        this.layer3D = null;
        this.socket = null;
        this.aircraftMarkers = new Map();
        this.airportMarkers = new Map();
        this.aircraft3DModels = new Map();
        this.currentFlights = [];
        this.timeSpeed = 1;
        this.is3DMode = false;
        this.isGlobeMode = false;
        this.globeMap = null;
        this.globeLayer3D = null;
        this.followingFlight = null;
        this.flightTrackingInterval = null;
        this.routeLinesVisible = false;
        this.routeLines = new Map();
        this.aiRouteLinesVisible = false;
        this.aiRouteLines = new Map();
        this.aiRoutes = [];
        this.isAssigningRoute = false;
        this.legendVisible = false;
        this.currentlyFollowing = null; // Track which aircraft camera is following
        this.freeCameraMode = false; // Free camera mode toggle
        this.selectedFlight = null; // Track selected flight for camera control - null = free camera, selected = locked camera
        this.maptilerApiKey = 'icLNtmi1FuvbINsiGgdt'; // Demo API key for testing
        this.currentTileLayer = null; // Track current tile layer for style switching
        
        // Cesium Flight Simulator
        this.cesiumViewer = null;
        this.isCesiumMode = false;
        
        // Airport coordinates - Major world airports for airline tycoon game
        this.AIRPORTS = {
            // North America
            'KJFK': { lat: 40.6413, lon: -73.7781, name: 'John F Kennedy Intl', city: 'New York', country: 'USA' },
            'KLAX': { lat: 33.9425, lon: -118.4081, name: 'Los Angeles Intl', city: 'Los Angeles', country: 'USA' },
            'KATL': { lat: 33.6407, lon: -84.4277, name: 'Atlanta Hartsfield', city: 'Atlanta', country: 'USA' },
            'KORD': { lat: 41.9742, lon: -87.9073, name: 'Chicago O\'Hare', city: 'Chicago', country: 'USA' },
            'KBOS': { lat: 42.3656, lon: -71.0096, name: 'Boston Logan', city: 'Boston', country: 'USA' },
            'KDCA': { lat: 38.8512, lon: -77.0402, name: 'Reagan Washington', city: 'Washington DC', country: 'USA' },
            'KLAS': { lat: 36.0840, lon: -115.1537, name: 'Las Vegas McCarran', city: 'Las Vegas', country: 'USA' },
            'KMCO': { lat: 28.4312, lon: -81.3081, name: 'Orlando Intl', city: 'Orlando', country: 'USA' },
            'KSFO': { lat: 37.6213, lon: -122.3790, name: 'San Francisco Intl', city: 'San Francisco', country: 'USA' },
            'KIAH': { lat: 29.9902, lon: -95.3368, name: 'Houston Intercontinental', city: 'Houston', country: 'USA' },
            'KPHX': { lat: 33.4342, lon: -112.0116, name: 'Phoenix Sky Harbor', city: 'Phoenix', country: 'USA' },
            'KDEN': { lat: 39.8561, lon: -104.6737, name: 'Denver Intl', city: 'Denver', country: 'USA' },
            'KMIA': { lat: 25.7931, lon: -80.2906, name: 'Miami Intl', city: 'Miami', country: 'USA' },
            'KSEA': { lat: 47.4502, lon: -122.3088, name: 'Seattle Tacoma', city: 'Seattle', country: 'USA' },
            'KDFW': { lat: 32.8998, lon: -97.0403, name: 'Dallas Fort Worth', city: 'Dallas', country: 'USA' },
            'CYYZ': { lat: 43.6777, lon: -79.6248, name: 'Toronto Pearson', city: 'Toronto', country: 'Canada' },
            'CYVR': { lat: 49.1939, lon: -123.1844, name: 'Vancouver Intl', city: 'Vancouver', country: 'Canada' },
            'MMMX': { lat: 19.4363, lon: -99.0721, name: 'Mexico City Intl', city: 'Mexico City', country: 'Mexico' },
            
            // Europe
            'EGLL': { lat: 51.4700, lon: -0.4543, name: 'London Heathrow', city: 'London', country: 'UK' },
            'EDDF': { lat: 50.0379, lon: 8.5622, name: 'Frankfurt am Main', city: 'Frankfurt', country: 'Germany' },
            'LFPG': { lat: 49.0097, lon: 2.5479, name: 'Paris Charles de Gaulle', city: 'Paris', country: 'France' },
            'EHAM': { lat: 52.3086, lon: 4.7639, name: 'Amsterdam Schiphol', city: 'Amsterdam', country: 'Netherlands' },
            'EDDB': { lat: 52.3667, lon: 13.5033, name: 'Berlin Brandenburg', city: 'Berlin', country: 'Germany' },
            'LIRF': { lat: 41.8003, lon: 12.2389, name: 'Rome Fiumicino', city: 'Rome', country: 'Italy' },
            'LEMD': { lat: 40.4839, lon: -3.5680, name: 'Madrid Barajas', city: 'Madrid', country: 'Spain' },
            'EDDM': { lat: 48.3538, lon: 11.7861, name: 'Munich Airport', city: 'Munich', country: 'Germany' },
            'LOWW': { lat: 48.1103, lon: 16.5697, name: 'Vienna Intl', city: 'Vienna', country: 'Austria' },
            'LSZH': { lat: 47.4647, lon: 8.5492, name: 'Zurich Airport', city: 'Zurich', country: 'Switzerland' },
            'EKCH': { lat: 55.6181, lon: 12.6558, name: 'Copenhagen Airport', city: 'Copenhagen', country: 'Denmark' },
            'ESSA': { lat: 59.6519, lon: 17.9186, name: 'Stockholm Arlanda', city: 'Stockholm', country: 'Sweden' },
            'UUEE': { lat: 55.9736, lon: 37.4125, name: 'Moscow Sheremetyevo', city: 'Moscow', country: 'Russia' },
            'EGKK': { lat: 51.1481, lon: -0.1903, name: 'London Gatwick', city: 'London', country: 'UK' },
            'LPPT': { lat: 38.7813, lon: -9.1357, name: 'Lisbon Portela', city: 'Lisbon', country: 'Portugal' },
            
            // Asia-Pacific
            'RJTT': { lat: 35.7653, lon: 140.3864, name: 'Tokyo Narita', city: 'Tokyo', country: 'Japan' },
            'RJBB': { lat: 34.7848, lon: 135.4381, name: 'Osaka Kansai', city: 'Osaka', country: 'Japan' },
            'ZBAA': { lat: 40.0801, lon: 116.5846, name: 'Beijing Capital', city: 'Beijing', country: 'China' },
            'ZSSS': { lat: 31.1979, lon: 121.3364, name: 'Shanghai Pudong', city: 'Shanghai', country: 'China' },
            'VHHH': { lat: 22.3080, lon: 113.9185, name: 'Hong Kong Intl', city: 'Hong Kong', country: 'China' },
            'WSSS': { lat: 1.3644, lon: 103.9915, name: 'Singapore Changi', city: 'Singapore', country: 'Singapore' },
            'VTBS': { lat: 13.6900, lon: 100.7501, name: 'Bangkok Suvarnabhumi', city: 'Bangkok', country: 'Thailand' },
            'RKSI': { lat: 37.4602, lon: 126.4407, name: 'Seoul Incheon', city: 'Seoul', country: 'South Korea' },
            'RJAA': { lat: 35.5494, lon: 139.7798, name: 'Tokyo Haneda', city: 'Tokyo', country: 'Japan' },
            'YSSY': { lat: -33.9399, lon: 151.1753, name: 'Sydney Kingsford Smith', city: 'Sydney', country: 'Australia' },
            'YMML': { lat: -37.6690, lon: 144.8410, name: 'Melbourne Tullamarine', city: 'Melbourne', country: 'Australia' },
            'NZAA': { lat: -36.9985, lon: 174.7872, name: 'Auckland Airport', city: 'Auckland', country: 'New Zealand' },
            'VIDP': { lat: 28.5562, lon: 77.1000, name: 'Delhi Indira Gandhi', city: 'Delhi', country: 'India' },
            'VOMM': { lat: 13.1979, lon: 80.1689, name: 'Chennai Airport', city: 'Chennai', country: 'India' },
            'OPKC': { lat: 24.9065, lon: 67.1609, name: 'Karachi Jinnah', city: 'Karachi', country: 'Pakistan' },
            
            // Middle East
            'OMDB': { lat: 25.2532, lon: 55.3657, name: 'Dubai Intl', city: 'Dubai', country: 'UAE' },
            'OERK': { lat: 24.9576, lon: 46.6988, name: 'Riyadh King Khalid', city: 'Riyadh', country: 'Saudi Arabia' },
            'OTHH': { lat: 25.2731, lon: 51.6081, name: 'Doha Hamad', city: 'Doha', country: 'Qatar' },
            'LTBA': { lat: 40.9769, lon: 28.8146, name: 'Istanbul Airport', city: 'Istanbul', country: 'Turkey' },
            'OIIE': { lat: 35.4161, lon: 51.1522, name: 'Tehran Imam Khomeini', city: 'Tehran', country: 'Iran' },
            'LLBG': { lat: 32.0114, lon: 34.8867, name: 'Tel Aviv Ben Gurion', city: 'Tel Aviv', country: 'Israel' },
            
            // Africa
            'FACT': { lat: -33.9648, lon: 18.6017, name: 'Cape Town Intl', city: 'Cape Town', country: 'South Africa' },
            'FAOR': { lat: -26.1392, lon: 28.2460, name: 'Johannesburg OR Tambo', city: 'Johannesburg', country: 'South Africa' },
            'HECA': { lat: 30.1219, lon: 31.4056, name: 'Cairo Intl', city: 'Cairo', country: 'Egypt' },
            'HAAB': { lat: 9.0300, lon: 38.7999, name: 'Addis Ababa Bole', city: 'Addis Ababa', country: 'Ethiopia' },
            'DTTA': { lat: 36.8510, lon: 10.2272, name: 'Tunis Carthage', city: 'Tunis', country: 'Tunisia' },
            'GMMN': { lat: 33.3675, lon: -7.5898, name: 'Casablanca Mohammed V', city: 'Casablanca', country: 'Morocco' },
            
            // South America
            'SBGR': { lat: -23.4356, lon: -46.4731, name: 'São Paulo Guarulhos', city: 'São Paulo', country: 'Brazil' },
            'SAEZ': { lat: -34.8222, lon: -58.5358, name: 'Buenos Aires Ezeiza', city: 'Buenos Aires', country: 'Argentina' },
            'SCEL': { lat: -33.3928, lon: -70.7858, name: 'Santiago Arturo Merino', city: 'Santiago', country: 'Chile' },
            'SKBO': { lat: 4.7016, lon: -74.1469, name: 'Bogotá El Dorado', city: 'Bogotá', country: 'Colombia' },
            'SPJC': { lat: -12.0219, lon: -77.1143, name: 'Lima Jorge Chávez', city: 'Lima', country: 'Peru' }
        };
        
        // Weather system
        this.weatherSystem = {
            enabled: true,
            currentWeather: new Map(), // airport code -> weather data
            weatherLayers: new Map(),  // weather visual layers
            lastWeatherUpdate: 0,
            weatherTypes: ['clear', 'rain', 'storm', 'snow', 'fog', 'wind']
        };
        
        // Tutorial system
        this.tutorialStep = 1;
        this.tutorialMaxSteps = 12; // Expanded for airline tycoon features
        this.tutorialCompleted = this.checkTutorialCompleted();
        
        this.init();
    }

    init() {
        this.initMap();
        this.initSocket();
        this.initUI();
        this.initTutorial();
        // loadInitialData and initWeatherSystem are now called after map is ready
    }

    initMap() {
        try {
            // Wait for DOM to be ready and container to have dimensions
            setTimeout(() => {
                // Initialize Leaflet map with dark theme
                this.map = L.map('map', {
                    center: [40.6413, -73.7781], // JFK
                    zoom: 3,
                    zoomControl: true,
                    preferCanvas: true, // Better performance on Mac
                    renderer: L.canvas() // Use canvas renderer for Mac compatibility
                });

                // Add MapTiler tile layer with fallback
                console.log('🗺️ Initializing MapTiler tiles...');
                this.currentTileLayer = this.createMapTilerLayer('streets-v2');
                
                this.currentTileLayer.on('tileerror', (e) => {
                    // Fallback to dark CartoDB if MapTiler fails
                    console.warn('MapTiler tiles failed, switching to CartoDB fallback');
                    if (this.currentTileLayer) {
                        this.map.removeLayer(this.currentTileLayer);
                    }
                    this.currentTileLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
                        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
                        subdomains: 'abcd',
                        maxZoom: 20
                    });
                    this.currentTileLayer.addTo(this.map);
                });
                
                this.currentTileLayer.on('tileload', () => {
                    console.log('🗺️ MapTiler tiles loaded successfully');
                });
                
                this.currentTileLayer.addTo(this.map);

                // Force map to invalidate size after initialization (Mac fix)
                setTimeout(() => {
                    this.map.invalidateSize();
                    
                    // Initialize data and weather after map is ready
                    this.loadInitialData();
                    this.initWeatherSystem();
                    
                }, 100);

                console.log('✅ Map initialized');
            }, 100); // Small delay to ensure container is ready
        } catch (error) {
            console.error('❌ Map initialization failed:', error);
        }
    }

    createMapTilerLayer(style) {
        console.log(`🗺️ Creating layer with style: ${style}`);
        
        // Handle special cases
        if (style === 'dark') {
            // Use CartoDB dark style
            console.log(`🌙 Using CartoDB dark style`);
            return L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
                subdomains: 'abcd',
                maxZoom: 20
            });
        }
        
        if (style === 'openstreetmap') {
            // Use regular OpenStreetMap
            console.log(`🗺️ Using OpenStreetMap style`);
            return L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
                maxZoom: 19
            });
        }
        
        // Use MapTiler for other styles
        console.log(`🗺️ Using MapTiler style: ${style}`);
        return L.tileLayer(`https://api.maptiler.com/maps/${style}/{z}/{x}/{y}.png?key=${this.maptilerApiKey}`, {
            tileSize: 512,
            zoomOffset: -1,
            minZoom: 1,
            maxZoom: 18,
            attribution: '<a href="https://www.maptiler.com/copyright/" target="_blank">&copy; MapTiler</a> <a href="https://www.openstreetmap.org/copyright" target="_blank">&copy; OpenStreetMap contributors</a>',
            crossOrigin: true
        });
    }

    changeMapStyle(styleName) {
        if (!this.map || !this.currentTileLayer) {
            console.warn('⚠️ Map not initialized, cannot change style');
            return;
        }

        console.log(`🎨 Changing map style from current to: ${styleName}`);
        
        // Show loading feedback
        const notification = this.showMapStyleChangeNotification(styleName);
        
        // Remove current tile layer
        this.map.removeLayer(this.currentTileLayer);
        
        // Create new tile layer with selected style
        this.currentTileLayer = this.createMapTilerLayer(styleName);
        
        // Add error handling for new layer
        this.currentTileLayer.on('tileerror', (e) => {
            console.warn(`Style ${styleName} failed, switching to OpenStreetMap fallback`);
            this.map.removeLayer(this.currentTileLayer);
            this.currentTileLayer = this.createMapTilerLayer('openstreetmap');
            this.currentTileLayer.addTo(this.map);
            this.updateNotification(notification, `❌ ${styleName} failed, using OpenStreetMap`);
        });
        
        this.currentTileLayer.on('tileload', () => {
            console.log(`🗺️ ${styleName} style loaded successfully`);
            this.updateNotification(notification, `✅ ${styleName} style loaded`);
        });
        
        // Add new layer to map
        this.currentTileLayer.addTo(this.map);
    }

    showMapStyleChangeNotification(styleName) {
        const notification = document.createElement('div');
        notification.className = 'map-style-notification';
        notification.innerHTML = `
            <i class="fas fa-map"></i>
            Loading ${styleName} style...
        `;
        notification.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: rgba(45, 45, 45, 0.95);
            color: white;
            padding: 10px 15px;
            border-radius: 5px;
            z-index: 2000;
            font-size: 14px;
            border-left: 4px solid #4CAF50;
        `;
        
        document.body.appendChild(notification);
        return notification;
    }

    updateNotification(notification, message) {
        if (notification && notification.parentNode) {
            notification.innerHTML = `<i class="fas fa-map"></i> ${message}`;
            
            // Remove after 3 seconds
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 3000);
        }
    }

    initSocket() {
        // Connect to Flask-SocketIO
        this.socket = io();

        this.socket.on('connect', () => {
            console.log('🔌 Connected to server');
            this.updateConnectionStatus(true);
        });

        this.socket.on('disconnect', () => {
            console.log('❌ Disconnected from server');
            this.updateConnectionStatus(false);
        });

        this.socket.on('aircraft_update', (data) => {
            this.updateAircraft(data);
        });

        this.socket.on('time_speed_update', (data) => {
            console.log(`⚡ Time speed updated to ${data.speed}x via WebSocket`);
            this.timeSpeed = data.speed;
            // Update the dropdown to reflect the new speed
            const speedSelect = document.getElementById('time-speed');
            if (speedSelect) {
                speedSelect.value = data.speed;
            }
        });

        this.socket.on('game_reset', (data) => {
            console.log('🔄 Game reset notification received');
            if (data.reload_required) {
                alert('Game has been reset successfully! The page will now reload.');
                window.location.reload();
            }
        });

        this.socket.on('financial_update', (data) => {
            console.log('💰 Financial update received via WebSocket', data);
            // Refresh the economics display to show updated cash balance
            this.refreshEconomicsDisplay();
        });

        console.log('🚀 WebSocket initialized');
    }

    initUI() {
        // Time speed control
        document.getElementById('time-speed').addEventListener('change', (e) => {
            this.setTimeSpeed(parseFloat(e.target.value));
        });

        // Sidebar toggle
        document.getElementById('toggle-sidebar').addEventListener('click', () => {
            this.toggleSidebar();
        });

        // Tab switching
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });

        // Marketplace
        document.getElementById('load-marketplace').addEventListener('click', () => {
            this.loadMarketplace();
        });

        // AI Competition
        document.getElementById('load-competition').addEventListener('click', () => {
            this.loadAICompetition();
        });

        // Reset Game
        document.getElementById('reset-game').addEventListener('click', () => {
            this.resetGame();
        });

        // 3D Flight Mode Controls
        document.getElementById('toggle-3d-flight').addEventListener('click', () => {
            this.toggle3DFlightMode();
        });

        document.getElementById('toggle-globe-mode').addEventListener('click', () => {
            this.toggleGlobeFlightMode();
        });

        document.getElementById('toggle-2d-map').addEventListener('click', () => {
            this.toggle2DMapMode();
        });

        document.getElementById('toggle-free-camera').addEventListener('click', () => {
            this.toggleFreeCamera();
        });

        document.getElementById('exit-3d-mode').addEventListener('click', () => {
            this.toggle2DMapMode();
        });

        document.getElementById('exit-globe-mode').addEventListener('click', () => {
            this.toggle2DMapMode();
        });

        // Flight Simulator
        document.getElementById('start-flight-simulator').addEventListener('click', () => {
            this.startFlightSimulator();
        });

        document.getElementById('exit-cesium-mode').addEventListener('click', () => {
            this.exitFlightSimulator();
        });

        // Route lines toggle
        document.getElementById('toggle-routes').addEventListener('click', () => {
            this.toggleRouteLines();
        });

        // AI routes toggle
        const aiRoutesButton = document.getElementById('toggle-ai-routes');
        if (aiRoutesButton) {
            console.log('✅ AI routes button found, adding event listener');
            aiRoutesButton.addEventListener('click', () => {
                console.log('🔥 AI routes button clicked!');
                this.toggleAIRouteLines();
            });
        } else {
            console.error('❌ AI routes button not found in DOM!');
        }

        // Weather toggle
        document.getElementById('toggle-weather').addEventListener('click', () => {
            this.toggleWeather();
        });

        // Legend toggle
        document.getElementById('toggle-legend').addEventListener('click', () => {
            this.toggleLegend();
        });

        // Info panel close button
        document.getElementById('close-info-panel').addEventListener('click', () => {
            this.hideInfoPanel();
        });

        // Map style selector
        document.getElementById('map-style').addEventListener('change', (e) => {
            this.changeMapStyle(e.target.value);
        });

        console.log('🎮 UI initialized');
        
        // Debug: Test if AI routes button exists after UI init
        setTimeout(() => {
            const testButton = document.getElementById('toggle-ai-routes');
            if (testButton) {
                console.log('✅ AI routes button found after UI init');
                console.log('Button element:', testButton);
            } else {
                console.error('❌ AI routes button still not found after UI init!');
            }
        }, 1000);
    }

    async loadInitialData() {
        try {
            // Load airports
            const airportsResponse = await this.fetchAPI('/api/airports');
            this.addAirports(airportsResponse.airports || airportsResponse);

            // Load economics data after a short delay to ensure DOM is ready
            setTimeout(() => {
                this.loadEconomics();
            }, 500);

            // Check if player has selected a base airport
            await this.checkBaseAirportSelection();

            console.log('📊 Initial data loaded');
        } catch (error) {
            console.error('❌ Error loading initial data:', error);
        }
    }

    async fetchAPI(endpoint) {
        const response = await fetch(endpoint);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return response.json();
    }

    async checkBaseAirportSelection() {
        console.log('🏠 Checking base airport selection...');
        
        try {
            // Check if player has a base airport selected
            const response = await fetch('/api/player_profile');
            const data = await response.json();
            
            console.log('👤 Player profile:', data);
            
            if (data.success && data.profile) {
                const profile = data.profile;
                
                // If no base airport selected (NULL or empty), show mandatory selection
                if (!profile.base_airport) {
                    console.log('🏠 No base airport selected, showing mandatory selection...');
                    setTimeout(() => {
                        this.showMandatoryBaseAirportSelection();
                    }, 1000); // Give UI time to fully load
                } else {
                    console.log('✅ Base airport already selected:', profile.base_airport);
                }
            } else {
                console.error('❌ Failed to get player profile:', data.message);
            }
        } catch (error) {
            console.error('❌ Error checking base airport selection:', error);
        }
    }

    async resetGame() {
        console.log('🔄 Resetting game to initial state...');
        
        // Show visual feedback
        const resetBtn = document.getElementById('reset-game');
        const icon = resetBtn.querySelector('i');
        
        // Add spinning animation
        icon.style.animation = 'spin 1s linear infinite';
        resetBtn.disabled = true;
        
        try {
            // Call backend to reinitialize database
            const response = await fetch('/api/reset_game', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const result = await response.json();
            console.log('✅ Game reset successfully:', result);
            
            // Clear local data
            this.currentFlights = [];
            this.aircraftMarkers.forEach(marker => this.map.removeLayer(marker));
            this.aircraftMarkers.clear();
            this.aircraft3DModels.clear();
            
            // Reset financial display
            document.getElementById('net-worth').textContent = '$0.0M';
            document.getElementById('cash-flow').textContent = '$0/mo';
            document.getElementById('fleet-count').textContent = '0 aircraft';
            
            // Show success message and mandatory base airport selection
            alert('Game has been reset successfully! Please select your base airport to continue.');
            
            // Show mandatory base airport selection modal after a small delay
            setTimeout(() => {
                console.log('🏠 Showing mandatory base airport selection...');
                this.showMandatoryBaseAirportSelection();
            }, 500);
            
        } catch (error) {
            console.error('❌ Failed to reset game:', error);
            alert('Failed to reset game. Please try again.');
        } finally {
            // Remove spinning animation
            icon.style.animation = '';
            resetBtn.disabled = false;
        }
    }

    async showMandatoryBaseAirportSelection() {
        console.log('🏠 Starting mandatory base airport selection...');
        
        // Load base airports first
        try {
            console.log('📡 Fetching base airports...');
            const response = await fetch('/api/base_airports');
            const data = await response.json();
            
            console.log('📡 Base airports response:', data);
            
            if (!data.success || !data.airports || data.airports.length === 0) {
                console.error('No base airports available');
                alert('Error: No base airports available. Please refresh the page.');
                return;
            }
            
            const baseAirports = data.airports;
            console.log('✅ Loaded', baseAirports.length, 'base airports');
            
            // Create mandatory modal (non-dismissible)
            const modal = document.getElementById('base-airport-modal');
            const grid = document.getElementById('airport-grid');
            
            console.log('🎯 Modal element:', modal);
            console.log('🎯 Grid element:', grid);
            
            if (!modal || !grid) {
                console.error('❌ Modal or grid element not found!');
                alert('Error: Base airport modal not found. Please refresh the page.');
                return;
            }
            
            const closeBtn = modal.querySelector('.modal-close');
            console.log('🎯 Close button:', closeBtn);
            
            // Hide close button to make it mandatory
            if (closeBtn) {
                closeBtn.style.display = 'none';
            }
            
            // Update modal title
            const title = modal.querySelector('h3');
            if (title) {
                title.innerHTML = '<i class="fas fa-home"></i> Select Your Base Airport';
            }
            
            // Populate airport grid
            grid.innerHTML = baseAirports.map(airport => `
                <div class="airport-option mandatory-selection" data-airport-code="${airport.airport_code}">
                    <div class="airport-name">${airport.airport_code}</div>
                    <div class="airport-location">${airport.description}</div>
                    <div class="airport-cost">$${(airport.monthly_cost / 1000).toFixed(0)}K/month</div>
                </div>
            `).join('');
            
            // Bind click events for mandatory selection
            grid.querySelectorAll('.airport-option').forEach(option => {
                option.addEventListener('click', () => {
                    this.selectMandatoryBaseAirport(option.dataset.airportCode);
                });
            });
            
            // Show modal as mandatory (non-dismissible)
            console.log('🎯 Showing modal...');
            modal.style.display = 'flex';
            console.log('🎯 Modal display style set to flex');
            
            // Prevent closing by clicking outside
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    e.stopPropagation();
                    // Optional: show a message that selection is required
                    console.log('🚫 User tried to close modal by clicking outside');
                    alert('Please select a base airport to continue.');
                }
            });
            
        } catch (error) {
            console.error('Error loading base airports:', error);
            alert('Error loading base airports. Please refresh the page.');
        }
    }

    async selectMandatoryBaseAirport(airportCode) {
        console.log('🏠 Selecting base airport:', airportCode);
        try {
            const response = await fetch('/api/change_base_airport', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ airport_code: airportCode })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Base airport selected successfully
                const modal = document.getElementById('base-airport-modal');
                const closeBtn = modal.querySelector('.modal-close');
                
                // Restore close button
                closeBtn.style.display = 'block';
                
                // Restore original title
                const title = modal.querySelector('h3');
                title.innerHTML = '<i class="fas fa-home"></i> Change Base Airport';
                
                // Close modal
                modal.style.display = 'none';
                
                // Reload the page to get fresh initial state with base airport
                window.location.reload();
                
            } else {
                alert(`Failed to select base airport: ${data.message}`);
            }
        } catch (error) {
            console.error('Error selecting base airport:', error);
            alert('Error selecting base airport. Please try again.');
        }
    }

    addAirports(airports) {
        // Check if map is initialized
        if (!this.map) {
            console.warn('⚠️ Map not initialized, skipping airports');
            return;
        }

        Object.entries(airports).forEach(([code, airport]) => {
            const marker = L.circleMarker([airport.lat, airport.lon], {
                radius: 8,
                fillColor: '#3388ff',
                color: '#ffffff',
                weight: 2,
                opacity: 1,
                fillOpacity: 0.8
            }).addTo(this.map);

            marker.on('click', () => {
                this.showInfoPanel('airport', { ...airport, code });
            });
            this.airportMarkers.set(code, marker);
        });

        console.log(`✈️ Added ${Object.keys(airports).length} airports`);
    }

    async loadEconomics() {
        try {
            const economics = await this.fetchAPI('/api/economics');
            this.updateEconomicsDisplay(economics);
        } catch (error) {
            console.error('❌ Error loading economics:', error);
        }
    }

    updateEconomicsDisplay(economics) {
        // Check for bankruptcy
        if (economics.bankruptcy) {
            alert('💸 BANKRUPTCY! 💸\n\nYour airline has run out of money and is being liquidated!\n\nThe game will now reset to give you a fresh start.');
            this.resetGame();
            return;
        }
        
        // Calculate combined net worth (cash + aircraft value + 12 months of profit potential)
        const fleetValue = economics.fleet_value || 0; // Aircraft current value
        const projectedAnnualProfit = economics.net_profit * 12;
        const netWorth = economics.cash_balance + fleetValue + (projectedAnnualProfit > 0 ? projectedAnnualProfit * 0.1 : 0); // Add 10% of positive annual profit as enterprise value
        
        // Update header controls - show cash balance instead of net worth
        const cashBalanceElement = document.getElementById('net-worth');
        console.log(`💰 Updating cash balance: $${economics.cash_balance.toFixed(1)}M (from economics.cash_balance: ${economics.cash_balance})`);
        cashBalanceElement.textContent = `$${economics.cash_balance.toFixed(1)}M`;
        cashBalanceElement.className = 'net-worth-amount ' + (economics.cash_balance >= 250 ? 'positive' : (economics.cash_balance >= 100 ? 'neutral' : 'negative'));
        
        const cashFlowElement = document.getElementById('cash-flow');
        if (cashFlowElement) {
            cashFlowElement.textContent = `$${(economics.net_profit / 1000).toFixed(1)}k/mo`;
            cashFlowElement.className = 'cash-flow-amount ' + (economics.net_profit >= 0 ? 'positive' : 'negative');
        }
        
        const fleetCountElement = document.getElementById('fleet-count');
        if (fleetCountElement) {
            const fleetSize = economics.fleet_size || 0;
            console.log(`🛩️ Updating fleet count: ${fleetSize} aircraft (from economics.fleet_size: ${economics.fleet_size})`);
            fleetCountElement.textContent = `${fleetSize} aircraft`;
        }

        // Update economics tab financial metrics
        if (document.getElementById('monthly-revenue')) {
            document.getElementById('monthly-revenue').textContent = `$${economics.monthly_revenue.toLocaleString()}`;
        }
        if (document.getElementById('monthly-costs')) {
            document.getElementById('monthly-costs').textContent = `$${economics.monthly_costs.toLocaleString()}`;
        }
        if (document.getElementById('net-profit')) {
            const netProfitElement = document.getElementById('net-profit');
            netProfitElement.textContent = `$${economics.net_profit.toLocaleString()}`;
            netProfitElement.className = economics.net_profit >= 0 ? 'positive' : 'negative';
        }
        if (document.getElementById('roi')) {
            const roiElement = document.getElementById('roi');
            roiElement.textContent = `${economics.roi.toFixed(1)}%`;
            roiElement.className = economics.roi >= 0 ? 'positive' : 'negative';
        }

        // Update cost breakdown
        this.updateCostBreakdown(economics.cost_breakdown, economics.monthly_costs);

        // Update route performance
        this.updateRoutePerformance(economics.route_performance);
    }

    refreshEconomicsDisplay() {
        console.log('🔄 Refreshing economics display after financial update...');
        this.loadEconomics();
    }

    updateCostBreakdown(costBreakdown, totalCosts) {
        // Update cost amounts
        if (document.getElementById('fuel-cost')) {
            document.getElementById('fuel-cost').textContent = `$${costBreakdown.fuel.toLocaleString()}`;
        }
        if (document.getElementById('crew-cost')) {
            document.getElementById('crew-cost').textContent = `$${costBreakdown.crew.toLocaleString()}`;
        }
        if (document.getElementById('maintenance-cost')) {
            document.getElementById('maintenance-cost').textContent = `$${costBreakdown.maintenance.toLocaleString()}`;
        }
        if (document.getElementById('fees-cost')) {
            document.getElementById('fees-cost').textContent = `$${costBreakdown.airport_fees.toLocaleString()}`;
        }

        // Update cost breakdown bars (visual representation)
        if (totalCosts > 0) {
            const fuelPercent = (costBreakdown.fuel / totalCosts) * 100;
            const crewPercent = (costBreakdown.crew / totalCosts) * 100;
            const maintenancePercent = (costBreakdown.maintenance / totalCosts) * 100;
            const feesPercent = (costBreakdown.airport_fees / totalCosts) * 100;

            if (document.querySelector('.fuel-bar')) {
                document.querySelector('.fuel-bar').style.width = `${fuelPercent}%`;
            }
            if (document.querySelector('.crew-bar')) {
                document.querySelector('.crew-bar').style.width = `${crewPercent}%`;
            }
            if (document.querySelector('.maintenance-bar')) {
                document.querySelector('.maintenance-bar').style.width = `${maintenancePercent}%`;
            }
            if (document.querySelector('.fees-bar')) {
                document.querySelector('.fees-bar').style.width = `${feesPercent}%`;
            }
        }
    }

    updateRoutePerformance(routePerformance) {
        const routePerformanceContainer = document.getElementById('route-performance');
        if (!routePerformanceContainer) return;

        if (!routePerformance || routePerformance.length === 0) {
            routePerformanceContainer.innerHTML = `
                <div class="no-data">
                    <i class="fas fa-chart-line"></i>
                    <p>No route performance data available</p>
                    <small>Start operating flights to see route profitability</small>
                </div>
            `;
            return;
        }

        // Create route performance list
        let html = '<div class="route-performance-list">';
        routePerformance.forEach(route => {
            const profitClass = route.profit >= 0 ? 'profit' : 'loss';
            const profitIcon = route.profit >= 0 ? 'fa-arrow-up' : 'fa-arrow-down';
            
            html += `
                <div class="route-item">
                    <div class="route-info">
                        <div class="route-name">
                            <i class="fas fa-route"></i>
                            ${route.origin} → ${route.destination}
                        </div>
                        <div class="route-details">
                            <span class="aircraft-type">${route.aircraft_type || 'N/A'}</span>
                            <span class="frequency">${route.frequency || 0} flights/month</span>
                        </div>
                    </div>
                    <div class="route-metrics">
                        <div class="metric">
                            <label>Revenue</label>
                            <span class="value">$${route.revenue.toLocaleString()}</span>
                        </div>
                        <div class="metric">
                            <label>Costs</label>
                            <span class="value">$${route.costs.toLocaleString()}</span>
                        </div>
                        <div class="metric">
                            <label>Profit</label>
                            <span class="value ${profitClass}">
                                <i class="fas ${profitIcon}"></i>
                                $${route.profit.toLocaleString()}
                            </span>
                        </div>
                        <div class="metric">
                            <label>Margin</label>
                            <span class="value ${profitClass}">${route.margin.toFixed(1)}%</span>
                        </div>
                    </div>
                </div>
            `;
        });
        html += '</div>';

        routePerformanceContainer.innerHTML = html;
    }


    updateConnectionStatus(connected) {
        const statusElement = document.getElementById('connection-status');
        if (connected) {
            statusElement.textContent = 'Connected';
            statusElement.className = 'status connected';
        } else {
            statusElement.textContent = 'Disconnected';
            statusElement.className = 'status disconnected';
        }
    }

    setTimeSpeed(speed) {
        this.timeSpeed = speed;
        console.log(`⚡ Setting time speed to ${speed}x`);
        
        if (this.socket) {
            // Use the correct API endpoint
            fetch('/api/time_speed', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ speed: speed })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    console.log(`✅ Speed set to ${data.speed}x successfully`);
                } else {
                    console.error('❌ Failed to set speed:', data.error);
                }
            })
            .catch(error => {
                console.error('❌ Error setting speed:', error);
            });
        }
    }

    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        sidebar.classList.toggle('collapsed');
    }

    switchTab(tabName) {
        // Hide all tab contents
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.remove('active');
        });
        
        // Remove active class from all buttons
        document.querySelectorAll('.tab-button').forEach(button => {
            button.classList.remove('active');
        });
        
        // Show selected tab
        document.getElementById(`${tabName}-tab`).classList.add('active');
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        
        // Load tab-specific data
        if (tabName === 'marketplace') {
            this.loadMarketplace();
        } else if (tabName === 'routes') {
            this.loadRoutesData();
        } else if (tabName === 'fleet') {
            this.loadFleetData();
        } else if (tabName === 'economics') {
            this.loadEconomics();
        }
    }

    async loadMarketplace() {
        try {
            const aircraft = await this.fetchAPI('/api/marketplace');
            console.log('📊 Marketplace data received:', aircraft);
            this.updateMarketplaceList(aircraft);
        } catch (error) {
            console.error('❌ Error loading marketplace:', error);
        }
    }

    updateMarketplaceList(aircraft) {
        const container = document.getElementById('marketplace-list');
        
        if (aircraft.length === 0) {
            container.innerHTML = '<div class="no-data">No aircraft available</div>';
            return;
        }

        container.innerHTML = aircraft.slice(0, 10).map((plane, index) => {
            const aircraftId = plane.id || `aircraft_${index}_${Date.now()}`;
            console.log(`🛩️ Aircraft ${index}:`, plane);
            return `
            <div class="aircraft-item">
                <h5>${plane.model || 'A321'}</h5>
                <p><strong>Capacity:</strong> ${plane.capacity || 220} passengers</p>
                <p><strong>Range:</strong> ${(plane.range || 3200).toLocaleString()} nm</p>
                <p><strong>Age:</strong> ${(plane.age || 0).toFixed(1)} years</p>
                <p class="price"><strong>Price:</strong> $${(plane.price || 100).toFixed(1)}M</p>
                <div class="aircraft-actions">
                    <button class="btn btn-secondary" onclick="tracker.show3DModel('${plane.model || 'A321'}', ${JSON.stringify(plane).replace(/"/g, '&quot;')})">
                        🎲 3D
                    </button>
                    <button class="btn btn-success" onclick="tracker.purchaseAircraft('${aircraftId}', 'CASH')">
                        💰 Buy
                    </button>
                    <button class="btn btn-primary" onclick="tracker.purchaseAircraft('${aircraftId}', 'LEASE')">
                        📋 Lease
                    </button>
                </div>
            </div>
        `;
        }).join('');
    }

    show3DModel(aircraftModel, aircraftData) {
        console.log('🎲 Opening 3D model for:', aircraftModel);
        this.createAndShow3DViewer(aircraftModel, aircraftData);
    }

    createAndShow3DViewer(aircraftModel, aircraftData) {
        // Create popup if it doesn't exist
        let popup = document.getElementById('aircraft-3d-popup');
        if (!popup) {
            popup = document.createElement('div');
            popup.id = 'aircraft-3d-popup';
            popup.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.8);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 10000;
            `;
            document.body.appendChild(popup);
        }

        // Create content container with Google's model-viewer
        popup.innerHTML = `
            <div style="
                background: white;
                border-radius: 10px;
                padding: 20px;
                max-width: 90%;
                max-height: 90%;
                width: 800px;
                height: 650px;
                display: flex;
                flex-direction: column;
                position: relative;
            ">
                <div style="
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 15px;
                    border-bottom: 1px solid #eee;
                    padding-bottom: 10px;
                ">
                    <h3 style="margin: 0; color: #333;">${aircraftModel} - 3D View</h3>
                    <button id="close-3d-popup" style="
                        background: #ff4444;
                        color: white;
                        border: none;
                        border-radius: 5px;
                        padding: 8px 12px;
                        cursor: pointer;
                        font-size: 14px;
                    ">✕ Close</button>
                </div>
                <model-viewer 
                    src="/static/models/aircraft/a321.glb"
                    alt="A321 Aircraft 3D Model"
                    auto-rotate 
                    camera-controls 
                    style="
                        flex: 1;
                        width: 100%; 
                        height: 500px;
                        border-radius: 5px;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    ">
                </model-viewer>
                <div style="
                    margin-top: 15px;
                    padding: 10px;
                    background: #f5f5f5;
                    border-radius: 5px;
                    font-size: 14px;
                ">
                    <strong>Model:</strong> ${aircraftModel} | 
                    <strong>Capacity:</strong> ${aircraftData.capacity || 220} passengers | 
                    <strong>Range:</strong> ${aircraftData.range ? aircraftData.range.toLocaleString() : '3,200'} nm | 
                    <strong>Price:</strong> $${aircraftData.price ? aircraftData.price.toFixed(1) : 'N/A'}M
                </div>
            </div>
        `;

        // Show popup
        popup.style.display = 'flex';

        // Setup close button
        document.getElementById('close-3d-popup').onclick = () => {
            popup.style.display = 'none';
        };
    }

    // No longer needed - using Google model-viewer instead of Three.js

    async purchaseAircraft(aircraftId, financingType) {
        console.log(`💰 Attempting to purchase aircraft: ${aircraftId} with ${financingType}`);
        
        if (!aircraftId || aircraftId === 'undefined') {
            alert('❌ Invalid aircraft ID');
            return;
        }
        
        try {
            const requestData = { 
                aircraft_id: aircraftId, 
                financing_type: financingType 
            };
            console.log('📤 Purchase request:', requestData);
            
            const response = await fetch('/api/purchase', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestData)
            });
            
            const result = await response.json();
            console.log('📥 Purchase response:', result);
            
            if (result.success) {
                alert(`✅ ${result.message}`);
                this.loadMarketplace(); // Refresh marketplace
                this.loadEconomics(); // Refresh cash balance
            } else {
                alert(`❌ ${result.message || 'Purchase failed'}`);
            }
        } catch (error) {
            console.error('❌ Error purchasing aircraft:', error);
            alert(`❌ Purchase failed: ${error.message}`);
        }
    }

    updateAircraft(data) {
        // Always store current flights regardless of mode
        if (data.flights) {
            this.currentFlights = data.flights;
        }
        
        // Store parked aircraft data
        if (data.parked_aircraft) {
            this.parkedAircraft = data.parked_aircraft;
        }
        
        if (this.isGlobeMode && this.globeLayer3D) {
            this.updateGlobeAircraft(data);
        } else if (this.is3DMode && this.layer3D) {
            this.update3DAircraft(data);
        } else {
            this.update2DAircraft(data);
        }
        console.log('📡 Aircraft update received:', 
            data.flights ? data.flights.length : 0, 'flights,',
            data.parked_aircraft ? data.parked_aircraft.length : 0, 'parked aircraft');
        
        // Minimal debug logging
        if (data.flights && data.flights.length > 0) {
            console.log(`📡 Aircraft update: ${data.flights.length} flights`);
        }
    }

    update2DAircraft(data) {
        // Don't clear all markers - update existing ones instead
        const currentFlightIds = new Set();
        
        if (data.flights) {
            data.flights.forEach(flight => {
                currentFlightIds.add(flight.id);
            });
        }
        
        // Remove markers for flights that no longer exist
        this.aircraftMarkers.forEach((marker, flightId) => {
            if (!currentFlightIds.has(flightId)) {
                this.map.removeLayer(marker);
                this.aircraftMarkers.delete(flightId);
            }
        });
        
        // Clear existing route lines
        this.routeLines.forEach(line => {
            this.map.removeLayer(line);
        });
        this.routeLines.clear();

        if (!data.flights) return;

        // Update or create aircraft markers
        data.flights.forEach(flight => {
            const color = flight.color || 'red';
            
            // Processing flight for map updates
            
            // Calculate proper heading towards destination
            const compassHeading = this.calculateProperHeading(flight);
            const cssRotation = (compassHeading - 90 + 360) % 360;
            
            // Check if marker already exists
            const existingMarker = this.aircraftMarkers.get(flight.id);
            
            if (existingMarker) {
                // Update existing marker position
                existingMarker.setLatLng([flight.lat, flight.lon]);
                
                // Update icon rotation
                const planeIcon = L.divIcon({
                    className: 'aircraft-marker',
                    html: `<i class="fas fa-plane" style="color: ${color}; font-size: 16px; transform: rotate(${cssRotation}deg);"></i>`,
                    iconSize: [20, 20],
                    iconAnchor: [10, 10]
                });
                existingMarker.setIcon(planeIcon);
            } else {
                // Create new marker
                
                const planeIcon = L.divIcon({
                    className: 'aircraft-marker',
                    html: `<i class="fas fa-plane" style="color: ${color}; font-size: 16px; transform: rotate(${cssRotation}deg);"></i>`,
                    iconSize: [20, 20],
                    iconAnchor: [10, 10]
                });
                
                const marker = L.marker([flight.lat, flight.lon], {
                    icon: planeIcon
                }).addTo(this.map);

                marker.on('click', () => {
                    this.showInfoPanel('aircraft', flight);
                });

                this.aircraftMarkers.set(flight.id, marker);
            }
            
            // Add route line if enabled
            if (this.routeLinesVisible) {
                this.addRouteLineForFlight(flight);
            }
        });

        // Add resting aircraft markers
        this.addRestingAircraftMarkers(data.flights);
        
        // 📹 CAMERA FOLLOWING: Follow selected flight in 2D mode
        this.follow2DMapCamera(data.flights);

        // Update statistics
        this.updateFlightStats(data.flights);
    }
    
    follow2DMapCamera(flights) {
        // 📹 CAMERA FOLLOWING for 2D Map: Follow selected flight
        if (!this.selectedFlight || !flights || !this.map) {
            console.log(`🎥 2D SKIP: selectedFlight=${this.selectedFlight}, flights=${flights?.length}, map=${!!this.map}`);
            return;
        }
        
        // Find the selected flight
        const selectedFlight = flights.find(flight => flight.id === this.selectedFlight);
        if (!selectedFlight) {
            console.log(`🎥 2D SKIP: Selected flight ${this.selectedFlight} not found in current flights`);
            return;
        }
        
        console.log(`🎥 2D FOLLOW: Following flight ${selectedFlight.id} at ${selectedFlight.lat}, ${selectedFlight.lon} (${selectedFlight.status})`);
        
        // Follow the aircraft with smooth camera movement
        const currentZoom = this.map.getZoom();
        let targetZoom = currentZoom;
        
        // Adjust zoom based on flight status for better viewing
        switch (selectedFlight.status) {
            case 'parked':
                targetZoom = Math.max(12, currentZoom); // Close zoom for parked aircraft
                break;
            case 'departing':
            case 'arriving':
                targetZoom = Math.max(10, currentZoom); // Medium zoom for takeoff/landing
                break;
            case 'en_route':
                targetZoom = Math.min(8, currentZoom); // Wider view for cruising
                break;
        }
        
        // Smooth camera movement to follow the aircraft
        this.map.flyTo([selectedFlight.lat, selectedFlight.lon], targetZoom, {
            duration: 1.5, // Smooth 1.5 second transition
            easeLinearity: 0.5
        });
    }

    follow3DCamera(flights) {
        // 📹 CAMERA FOLLOWING for 3D Map: Follow selected flight
        if (!this.selectedFlight || !flights || !this.map3D) {
            console.log(`🎥 3D SKIP: selectedFlight=${this.selectedFlight}, flights=${flights?.length}, map3D=${!!this.map3D}`);
            return;
        }
        
        // Find the selected flight
        const selectedFlight = flights.find(flight => flight.id === this.selectedFlight);
        if (!selectedFlight) {
            console.log(`🎥 3D SKIP: Selected flight ${this.selectedFlight} not found in current flights`);
            return;
        }
        
        console.log(`🎥 3D FOLLOW: Following flight ${selectedFlight.id} at ${selectedFlight.lat}, ${selectedFlight.lon} (${selectedFlight.status})`);
        
        // Follow the aircraft with smooth camera movement
        const currentZoom = this.map3D.getZoom();
        let targetZoom = currentZoom;
        let targetPitch = this.map3D.getPitch();
        
        // Adjust zoom and pitch based on flight status for better 3D viewing
        switch (selectedFlight.status) {
            case 'parked':
                targetZoom = Math.max(14, currentZoom); // Close zoom for parked aircraft
                targetPitch = 45; // Lower angle for ground view
                break;
            case 'departing':
            case 'arriving':
                targetZoom = Math.max(12, currentZoom); // Medium zoom for takeoff/landing
                targetPitch = 60; // Good angle to see aircraft and ground
                break;
            case 'en_route':
                targetZoom = Math.max(8, Math.min(10, currentZoom)); // Good range for cruising
                targetPitch = 70; // High angle for aerial view
                break;
        }
        
        // Smooth camera movement to follow the aircraft in 3D
        this.map3D.flyTo({
            center: [selectedFlight.lon, selectedFlight.lat],
            zoom: targetZoom,
            pitch: targetPitch,
            duration: 1500, // Smooth 1.5 second transition
            easing: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t // Smooth easing
        });
    }
    
    addRestingAircraftMarkers(activeFlights) {
        try {
            // Use parked aircraft data from socket updates instead of API calls
            if (!this.parkedAircraft || !Array.isArray(this.parkedAircraft)) {
                console.log('🏠 No parked aircraft data available yet');
                return; // No parked aircraft data available yet
            }
            
            console.log('🏠 Adding resting aircraft markers for', this.parkedAircraft.length, 'parked aircraft');
            
            // Add resting markers for parked aircraft
            this.parkedAircraft.forEach(aircraft => {
                console.log('🏠 Processing aircraft:', aircraft.id, 'at', aircraft.location || aircraft.current_airport);
                
                // Place aircraft at its current airport
                const airport = this.AIRPORTS[aircraft.location || aircraft.current_airport];
                if (!airport) {
                    console.log('❌ Airport not found for aircraft:', aircraft.id, 'at', aircraft.location || aircraft.current_airport);
                    return;
                }
                
                // Create resting aircraft icon
                const restingIcon = L.divIcon({
                    className: 'aircraft-marker resting-aircraft',
                    html: `<i class="fas fa-parking" style="color: #FFC107; font-size: 14px;"></i>`,
                    iconSize: [18, 18],
                    iconAnchor: [9, 9]
                });
                
                const marker = L.marker([airport.lat, airport.lon], {
                    icon: restingIcon
                }).addTo(this.map);
                
                marker.on('click', () => {
                    this.showInfoPanel('aircraft', aircraft);
                });
                
                this.aircraftMarkers.set(`resting-${aircraft.id}`, marker);
            });
            
        } catch (error) {
            console.error('❌ Error adding resting aircraft markers:', error);
        }
    }
    
    calculateNextDeparture(assignment) {
        // Calculate next departure time based on new single-flight system
        const now = Date.now() / 1000; // Current time in seconds
        const timeSpeed = this.timeSpeed || 1;
        const currentTime = now * timeSpeed;
        
        // Flight cycle parameters (matching backend logic)
        const cycleDurationHours = 168 / assignment.frequency_weekly;
        const cycleDurationSeconds = cycleDurationHours * 3600;
        
        // Estimate flight time (simplified calculation)
        const flightTimeHours = 1; // Simplified estimate for fast gameplay
        const flightTimeSeconds = flightTimeHours * 3600;
        
        // Current position in cycle
        const currentCycleTime = currentTime % cycleDurationSeconds;
        
        if (currentCycleTime < flightTimeSeconds) {
            // Currently flying - next departure is after rest period
            const timeToRest = flightTimeSeconds - currentCycleTime;
            const restTime = 0.5 * 3600; // 30 minutes rest
            const timeToNextDeparture = timeToRest + restTime;
            
            const nextDeparture = new Date((now + timeToNextDeparture / timeSpeed) * 1000);
            return this.formatTime(nextDeparture);
        } else {
            // Currently resting - next departure is at next cycle
            const timeToNextCycle = cycleDurationSeconds - currentCycleTime;
            const nextDeparture = new Date((now + timeToNextCycle / timeSpeed) * 1000);
            return this.formatTime(nextDeparture);
        }
    }

    formatTime(date) {
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
    }

    async toggle3DFlightMode() {
        console.log('🎲 Switching to 3D flight mode...');
        
        if (!this.map3D) {
            await this.init3DMap();
        }
        
        this.is3DMode = true;
        
        // Hide 2D map, show 3D viewer, respect legend toggle preference
        document.getElementById('map').style.display = 'none';
        document.getElementById('flight-3d-viewer').style.display = 'block';
        // Legend visibility controlled by user toggle preference, not automatically hidden
        
        // Toggle button visibility
        document.getElementById('toggle-3d-flight').style.display = 'none';
        document.getElementById('toggle-2d-map').style.display = 'inline-block';
        
        // Show real aircraft immediately if available
        if (this.currentFlights.length > 0) {
            console.log(`🛩️ Adding ${this.currentFlights.length} real aircraft to 3D scene`);
            this.update3DAircraft({ flights: this.currentFlights });
            
            // Center map on first aircraft
            const firstFlight = this.currentFlights[0];
            this.map3D.setCenter([firstFlight.lon, firstFlight.lat]);
            this.map3D.setZoom(8);
            this.map3D.setPitch(60);
        } else {
            console.log('⚠️ No flights available yet - waiting for real-time data');
            // Show message while waiting for flights
            const container = document.getElementById('flight-3d-container');
            const loadingDiv = container.querySelector('.aircraft-3d-loading');
            if (loadingDiv) {
                loadingDiv.innerHTML = '<i class="fas fa-plane"></i> Waiting for flight data...';
                loadingDiv.style.display = 'block';
            }
        }
        
        console.log('✅ 3D flight mode activated');
    }

    toggle2DMapMode() {
        console.log('🗺️ Switching to 2D map mode...');
        
        this.is3DMode = false;
        this.isGlobeMode = false;
        
        // Show 2D map, hide 3D and globe viewers, respect legend toggle preference
        document.getElementById('map').style.display = 'block';
        document.getElementById('flight-3d-viewer').style.display = 'none';
        document.getElementById('globe-flight-viewer').style.display = 'none';
        // Legend visibility controlled by user toggle preference, not automatically shown
        
        // Toggle button visibility
        document.getElementById('toggle-3d-flight').style.display = 'inline-block';
        document.getElementById('toggle-globe-mode').style.display = 'inline-block';
        document.getElementById('toggle-2d-map').style.display = 'none';
        document.getElementById('toggle-free-camera').style.display = 'none';
        
        console.log('✅ 2D map mode activated');
    }

    async toggleGlobeFlightMode() {
        console.log('🌍 Switching to Globe Flight mode...');
        
        // Set mode flags first
        this.isGlobeMode = true;
        this.is3DMode = false;
        
        // Always update UI regardless of globe initialization success
        // Hide 2D map and 3D viewer, show globe viewer, respect legend toggle preference
        document.getElementById('map').style.display = 'none';
        document.getElementById('flight-3d-viewer').style.display = 'none';
        document.getElementById('globe-flight-viewer').style.display = 'block';
        // Legend visibility controlled by user toggle preference, not automatically hidden
        
        // Toggle button visibility - ALWAYS show free camera button in globe mode
        document.getElementById('toggle-3d-flight').style.display = 'none';
        document.getElementById('toggle-globe-mode').style.display = 'none';
        document.getElementById('toggle-2d-map').style.display = 'inline-block';
        document.getElementById('toggle-free-camera').style.display = 'inline-block';
        
        // Try to initialize globe map if not already done
        if (!this.globeMap) {
            try {
                await this.initGlobeMap();
                // Setup globe controls only if initialization succeeds
                this.setupGlobeControls();
            } catch (error) {
                console.error('❌ Globe initialization failed, but UI is still functional:', error);
                // Show a message in the globe container
                const container = document.getElementById('globe-flight-container');
                container.innerHTML = `
                    <div class="globe-error">
                        <i class="fas fa-exclamation-triangle"></i>
                        <h3>Globe View Not Available</h3>
                        <p>3D Globe mode requires MapTiler API key. Free camera controls are still available.</p>
                        <p>You can still use the 2D map with all flight tracking features.</p>
                    </div>
                `;
            }
        } else {
            // Setup globe controls if map already exists
            this.setupGlobeControls();
        }
        
        console.log('✅ Globe Flight mode activated (UI ready, free camera available)');
    }

    toggleFreeCamera() {
        this.freeCameraMode = !this.freeCameraMode;
        const button = document.getElementById('toggle-free-camera');
        
        if (this.freeCameraMode) {
            // Enable free camera mode
            button.classList.add('active');
            button.innerHTML = '<i class="fas fa-video"></i> Free Camera ON';
            console.log('🎥 FREE CAMERA MODE: Enabled - You control the camera!');
        } else {
            // Disable free camera mode
            button.classList.remove('active');
            button.innerHTML = '<i class="fas fa-video"></i> Free Camera';
            console.log('📹 AUTO CAMERA MODE: Enabled - Camera follows aircraft automatically');
        }
    }

    async initGlobeMap() {
        try {
            console.log('🌍 Initializing Globe Flight Map...');
            
            // Remove loading indicator
            const loadingElement = document.querySelector('.globe-loading');
            if (loadingElement) {
                loadingElement.remove();
            }
            
            // Configure MapTiler SDK
            maptilersdk.config.apiKey = this.maptilerApiKey;
            
            // Create globe map container
            const globeContainer = document.getElementById('globe-flight-container');
            const mapContainer = document.createElement('div');
            mapContainer.id = 'globe-map-container';
            globeContainer.appendChild(mapContainer);
            
            // Initialize MapTiler globe map exactly like tutorial
            const paris = [2.3120283730734648, 48.8556923989924];
            
            this.globeMap = new maptilersdk.Map({
                container: 'globe-map-container',
                style: maptilersdk.MapStyle.STREETS.DARK, // Dark theme like tutorial
                zoom: 2,
                center: paris,
                maptilerLogo: true,
                maxPitch: 95,
                pitch: 71,
                hash: false,
                projection: 'globe' // Enable globe projection
            });
            
            await this.globeMap.onReadyAsync();
            
            // Add 3D layer for aircraft
            this.globeLayer3D = new maptiler3d.Layer3D("globe-aircraft-layer");
            this.globeMap.addLayer(this.globeLayer3D);
            
            // Configure lighting exactly like tutorial
            this.globeLayer3D.setAmbientLight({intensity: 2});
            this.globeLayer3D.addPointLight("point-light", {intensity: 30});
            
            console.log('✅ Globe map initialized');
            
        } catch (error) {
            console.error('❌ Globe map initialization error:', error);
            const container = document.getElementById('globe-flight-container');
            container.innerHTML = `
                <div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #ff6b6b;">
                    <div style="text-align: center;">
                        <i class="fas fa-exclamation-triangle" style="font-size: 2rem; margin-bottom: 10px;"></i>
                        <h3>Globe Mode Error</h3>
                        <p>Failed to initialize globe flight mode</p>
                        <button onclick="tracker.toggle2DMapMode()" style="
                            background: #007bff; color: white; border: none; 
                            padding: 10px 20px; border-radius: 5px; cursor: pointer;
                        ">Back to 2D Map</button>
                    </div>
                </div>
            `;
        }
    }

    setupGlobeControls() {
        // Show real aircraft immediately if available
        if (this.currentFlights.length > 0) {
            console.log(`🛩️ Adding ${this.currentFlights.length} real aircraft to globe scene`);
            this.updateGlobeAircraft({ flights: this.currentFlights });
            
            // Center globe on first aircraft
            const firstFlight = this.currentFlights[0];
            this.globeMap.flyTo({
                center: [firstFlight.lon, firstFlight.lat],
                zoom: 6,
                pitch: 71,
                duration: 2000
            });
        } else {
            console.log('⚠️ No flights available yet - waiting for real-time data');
        }
    }

    async updateGlobeAircraft(data) {
        if (!this.globeLayer3D || !data.flights) return;

        // Remove loading indicator when we have real flights
        const loadingElement = document.querySelector('.globe-loading');
        if (loadingElement) {
            loadingElement.remove();
        }

        try {
            console.log(`🌍 GLOBE UPDATE: Processing ${data.flights.length} flights - selectedFlight: ${this.selectedFlight}`);
            for (const flight of data.flights) {
                const aircraftId = `globe-aircraft-${flight.id}`;
                console.log(`🌍 PROCESSING: Flight ID ${flight.id} -> Aircraft ID ${aircraftId}`);
                
                // Check if aircraft already exists
                const existingAircraft = this.aircraft3DModels.has(aircraftId);
                
                if (!existingAircraft) {
                    // Calculate heading based on route (for new aircraft)
                    const properHeading = this.calculateRouteHeading(flight);
                    
                    // Calculate altitude-based scale and position for 3D effect with auto-zoom
                    const altitudeMeters = flight.altitude_meters || (flight.altitude * 0.3048) || 10000;
                    const { scale, visualAltitude, cameraZoom } = this.calculateAircraftScale(flight, altitudeMeters);
                    
                    console.log(`🛫 Aircraft ${flight.id} at ${flight.altitude}ft (${altitudeMeters}m), scale: ${scale}, status: ${flight.status}`);
                    
                    // Add new aircraft to globe with realistic 3D positioning
                    // Apply heading offset for globe mode 3D model orientation
                    const globeHeading = (properHeading + 270) % 360; // Adjust for model's forward direction (nose points forward)
                    
                    await this.globeLayer3D.addMeshFromURL(
                        aircraftId,
                        "/static/models/aircraft/a340.glb", // Your local file
                        {
                            lngLat: [flight.lon, flight.lat],
                            heading: globeHeading,
                            scale: scale, // Dynamic scale based on altitude
                            altitude: visualAltitude, // Realistic altitude for 3D positioning
                            altitudeReference: maptiler3d.AltitudeReference.MEAN_SEA_LEVEL,
                        }
                    );
                    
                    // 📹 AUTO-ZOOM: Adjust camera zoom to maintain aircraft visibility
                    this.autoZoomForAircraft(flight, cameraZoom);
                    
                    this.aircraft3DModels.set(aircraftId, {
                        flight: flight,
                        lastUpdate: Date.now()
                    });
                    
                    console.log(`✈️ Added aircraft ${flight.id} to globe at ${flight.lat}, ${flight.lon}`);
                } else {
                    // Update existing aircraft position with smooth animation
                    const aircraftData = this.aircraft3DModels.get(aircraftId);
                    
                    // Calculate heading based on movement direction (same as 3D mode)
                    const heading = this.calculateHeading(aircraftData.flight, flight);
                    
                    // Calculate altitude-based scale and position for 3D effect with auto-zoom
                    const altitudeMeters = flight.altitude_meters || (flight.altitude * 0.3048) || 10000;
                    const { scale, visualAltitude, cameraZoom } = this.calculateAircraftScale(flight, altitudeMeters);
                    
                    // Apply heading offset for globe mode 3D model orientation
                    const globeHeading = (heading + 270) % 360; // Adjust for model's forward direction (nose points forward)
                    
                    // Update existing aircraft position with dynamic scaling
                    this.globeLayer3D.modifyMesh(aircraftId, {
                        lngLat: [flight.lon, flight.lat],
                        heading: globeHeading,
                        scale: scale, // Dynamic scale based on altitude
                        altitude: visualAltitude // Realistic altitude for 3D positioning
                    });
                    
                    // 📹 AUTO-ZOOM: Adjust camera zoom to maintain aircraft visibility
                    this.autoZoomForAircraft(flight, cameraZoom);
                    
                    // Update stored data
                    this.aircraft3DModels.set(aircraftId, {
                        flight: flight,
                        lastUpdate: Date.now()
                    });
                    
                    // 📹 CAMERA FOLLOWING: Follow aircraft during landing/takeoff for dramatic effect
                    this.followAircraftIfLandingOrTakeoff(flight);
                }
            }

            // Remove aircraft that are no longer in the data
            const currentFlightIds = new Set(data.flights.map(f => `globe-aircraft-${f.id}`));
            for (const [aircraftId, aircraftData] of this.aircraft3DModels.entries()) {
                if (!currentFlightIds.has(aircraftId) && aircraftId.startsWith('globe-aircraft-')) {
                    try {
                        this.globeLayer3D.removeMesh(aircraftId);
                        this.aircraft3DModels.delete(aircraftId);
                        console.log(`🗑️ Removed aircraft ${aircraftId} from globe`);
                    } catch (error) {
                        console.error(`❌ Error removing aircraft ${aircraftId}:`, error);
                    }
                }
            }

            // Follow the selected flight if tracking is enabled
            if (this.followingFlight) {
                const updatedFlight = data.flights.find(f => f.id === this.followingFlight.id);
                if (updatedFlight) {
                    this.globeMap.flyTo({
                        center: [updatedFlight.lon, updatedFlight.lat],
                        pitch: 71,
                        zoom: 8,
                        duration: 1000
                    });
                    this.followingFlight = updatedFlight; // Update position
                }
            }

        } catch (error) {
            console.error('❌ Error updating globe aircraft:', error);
        }
    }
    
    setupGlobeClickHandler() {
        console.log('✅ Globe click handlers setup');
    }
    
    followFlightOnGlobe(flight) {
        if (!flight || !this.globeMap) return;
        
        console.log(`📹 Following flight ${flight.id} on globe`);
        
        this.globeMap.flyTo({
            center: [flight.lon, flight.lat],
            pitch: 71,
            zoom: 8,
            duration: 1500
        });
        
        // Store the followed flight for continued tracking
        this.followingFlight = flight;
    }

    async init3DMap() {
        try {
            console.log('🎲 Initializing 3D map...');
            
            // Remove loading indicator immediately
            const loadingElement = document.querySelector('.aircraft-3d-loading');
            if (loadingElement) {
                loadingElement.style.display = 'none';
                console.log('✅ Loading indicator hidden');
            }
            
            // Check if MapTiler SDK is loaded
            console.log('🔍 Checking MapTiler SDK...', typeof maptilersdk, typeof maptiler3d);
            
            // Set MapTiler API key
            if (typeof maptilersdk !== 'undefined') {
                maptilersdk.config.apiKey = this.maptilerApiKey;
                console.log('🔑 API key set:', this.maptilerApiKey);
            } else {
                throw new Error('MapTiler SDK not loaded');
            }
            
            if (typeof maptiler3d === 'undefined') {
                throw new Error('MapTiler 3D SDK not loaded');
            }
            
            // Initialize 3D map - will center on actual flights later
            const defaultCenter = [-73.7781, 40.6413]; // JFK as default
            console.log('🗺️ Creating map...');
            
            this.map3D = new maptilersdk.Map({
                container: 'flight-3d-container',
                style: maptilersdk.MapStyle.STREETS.DARK,
                zoom: 6, // Lower zoom to see larger area
                center: defaultCenter,
                maxPitch: 85,
                terrainControl: true,
                terrain: true,
                terrainExaggeration: 0.001,
                maptilerLogo: true,
            });

            console.log('⏳ Waiting for map to be ready...');
            await this.map3D.onReadyAsync();
            console.log('✅ Map ready!');

            // Configure sky and atmosphere
            this.map3D.setSky({
                "sky-color": "#0C2E4B",
                "horizon-color": "#09112F",
                "fog-color": "#09112F",
                "fog-ground-blend": 0.5,
                "horizon-fog-blend": 0.1,
                "sky-horizon-blend": 1.0,
                "atmosphere-blend": 0.5,
            });
            console.log('🌌 Sky configured');

            // Add 3D layer
            this.layer3D = new maptiler3d.Layer3D("aircraft-3d-layer");
            this.map3D.addLayer(this.layer3D);
            console.log('🏗️ 3D layer added');

            // Configure lighting
            this.layer3D.setAmbientLight({ intensity: 2 });
            this.layer3D.addPointLight("point-light", { intensity: 30 });
            console.log('💡 Lighting configured');

            console.log('✅ 3D map fully initialized');
            
        } catch (error) {
            console.error('❌ 3D Map initialization failed:', error);
            
            // Show error message instead of loading
            const container = document.getElementById('flight-3d-container');
            if (container) {
                container.innerHTML = `
                    <div style="
                        position: absolute; top: 50%; left: 50%; 
                        transform: translate(-50%, -50%);
                        background: rgba(255, 0, 0, 0.8); 
                        color: white; padding: 20px; 
                        border-radius: 8px; text-align: center;
                    ">
                        <h3>❌ 3D View Failed to Load</h3>
                        <p>Error: ${error.message}</p>
                        <p>Check browser console for details</p>
                        <button onclick="tracker.toggle2DMapMode()" style="
                            background: #007bff; color: white; border: none; 
                            padding: 10px 20px; border-radius: 5px; cursor: pointer;
                        ">Back to 2D Map</button>
                    </div>
                `;
            }
        }
    }


    async update3DAircraft(data) {
        if (!this.layer3D || !data.flights) return;

        // Remove loading indicator when we have real flights
        const loadingElement = document.querySelector('.aircraft-3d-loading');
        if (loadingElement && data.flights.length > 0) {
            loadingElement.style.display = 'none';
            console.log(`📡 Showing ${data.flights.length} real aircraft in 3D`);
        }

        // Store current flights for state management
        this.currentFlights = data.flights;

        // Update each aircraft with route-based animation
        for (const flight of data.flights) {
            const modelId = `aircraft-${flight.id}`;
            
            try {
                // Check if aircraft model already exists
                if (!this.aircraft3DModels.has(flight.id)) {
                    // Add new aircraft model using local A321 model
                    await this.layer3D.addMeshFromURL(
                        modelId,
                        "/static/models/aircraft/a321.glb",
                        {
                            lngLat: [flight.lon, flight.lat],
                            heading: flight.heading || 0,
                            scale: 200, // Much larger scale for maximum visibility
                            altitude: 5000, // Lower altitude for better visibility
                            altitudeReference: maptiler3d.AltitudeReference.MEAN_SEA_LEVEL,
                        }
                    );
                    
                    this.aircraft3DModels.set(flight.id, {
                        modelId: modelId,
                        flight: flight,
                        departureAirport: [flight.dep_airport_lon || flight.lon, flight.dep_airport_lat || flight.lat],
                        arrivalAirport: [flight.arr_airport_lon || flight.lon, flight.arr_airport_lat || flight.lat]
                    });
                    
                    console.log(`✈️ Added 3D aircraft: ${flight.id} at real position [${flight.lon}, ${flight.lat}]`);
                } else {
                    // Update existing aircraft position with smooth animation
                    const aircraftData = this.aircraft3DModels.get(flight.id);
                    
                    // Calculate heading based on movement direction
                    const heading = this.calculateHeading(aircraftData.flight, flight);
                    
                    this.layer3D.modifyMesh(modelId, {
                        lngLat: [flight.lon, flight.lat],
                        heading: heading,
                        altitude: 5000 // Keep at visible altitude
                    });
                    
                    // Update stored flight data
                    aircraftData.flight = flight;
                    
                    console.log(`🔄 Updated aircraft ${flight.id} to [${flight.lon}, ${flight.lat}] heading: ${heading.toFixed(1)}°`);
                }

            } catch (error) {
                console.error(`❌ Error updating 3D aircraft ${flight.id}:`, error);
            }
        }

        // Remove aircraft that are no longer active
        this.aircraft3DModels.forEach((aircraftData, flightId) => {
            const stillActive = data.flights.find(f => f.id === flightId);
            if (!stillActive) {
                try {
                    this.layer3D.removeMesh(aircraftData.modelId);
                    this.aircraft3DModels.delete(flightId);
                    console.log(`🗑️ Removed inactive aircraft: ${flightId}`);
                } catch (error) {
                    console.error(`❌ Error removing aircraft ${flightId}:`, error);
                }
            }
        });

        // 📹 CAMERA FOLLOWING: Follow selected flight in 3D mode
        this.follow3DCamera(data.flights);

        // Update flight statistics
        this.updateFlightStats(data.flights);
    }

    calculateHeading(oldFlight, newFlight) {
        // Calculate heading based on curved flight path direction
        if (!oldFlight) {
            // For new flights, calculate heading from route
            return this.calculateRouteHeading(newFlight);
        }
        
        const deltaLat = newFlight.lat - oldFlight.lat;
        const deltaLon = newFlight.lon - oldFlight.lon;
        
        if (Math.abs(deltaLat) < 0.0001 && Math.abs(deltaLon) < 0.0001) {
            // No movement, calculate heading from route
            return this.calculateRouteHeading(newFlight);
        }
        
        // Calculate heading based on actual movement direction
        let heading = Math.atan2(deltaLon, deltaLat) * 180 / Math.PI;
        if (heading < 0) heading += 360;
        
        return heading;
    }

    calculateRouteHeading(flight) {
        // Calculate heading based on route and progress for curved paths
        if (!flight.route) return 0;
        
        const routeParts = flight.route.split(' → ');
        if (routeParts.length !== 2) return 0;
        
        const depAirport = this.AIRPORTS[routeParts[0]];
        const arrAirport = this.AIRPORTS[routeParts[1]];
        
        if (!depAirport || !arrAirport) return 0;
        
        // Calculate heading based on curved path tangent
        const progress = (flight.progress || 0) / 100;
        const heading = this.calculateCurvedPathHeading(
            depAirport.lat, depAirport.lon,
            arrAirport.lat, arrAirport.lon,
            progress
        );
        
        return heading;
    }

    calculateCurvedPathHeading(lat1, lon1, lat2, lon2, progress) {
        // Calculate heading along curved path (tangent to the curve)
        const deltaLat = lat2 - lat1;
        const deltaLon = lon2 - lon1;
        const distance = Math.sqrt(deltaLat * deltaLat + deltaLon * deltaLon);
        
        // For very short routes, use direct heading
        if (distance < 5) {
            let heading = Math.atan2(deltaLon, deltaLat) * 180 / Math.PI;
            if (heading < 0) heading += 360;
            return heading;
        }
        
        // Calculate curve parameters (same as route visualization)
        const midLat = (lat1 + lat2) / 2;
        const midLon = (lon1 + lon2) / 2;
        const curveOffset = Math.min(distance * 0.15, 15);
        const perpLat = -deltaLon * (curveOffset / distance);
        const perpLon = deltaLat * (curveOffset / distance);
        const controlLat = midLat + perpLat;
        const controlLon = midLon + perpLon;
        
        // Calculate tangent to curve at current progress
        const t = progress;
        
        // Derivative of Bezier curve for tangent direction
        const tangentLat = 2 * (1 - t) * (controlLat - lat1) + 2 * t * (lat2 - controlLat);
        const tangentLon = 2 * (1 - t) * (controlLon - lon1) + 2 * t * (lon2 - controlLon);
        
        // Convert tangent to heading
        let heading = Math.atan2(tangentLon, tangentLat) * 180 / Math.PI;
        if (heading < 0) heading += 360;
        
        return heading;
    }


    updateFlightStats(flights) {
        const stats = {
            total: flights.length,
            departing: flights.filter(f => f.status === 'departing').length,
            enroute: flights.filter(f => f.status === 'en_route').length,
            arriving: flights.filter(f => f.status === 'arriving').length
        };

        document.getElementById('total-flights').textContent = stats.total;
        document.getElementById('departing-flights').textContent = stats.departing;
        document.getElementById('enroute-flights').textContent = stats.enroute;
        document.getElementById('arriving-flights').textContent = stats.arriving;

        // Update flights list
        const flightsList = document.getElementById('flights-list');
        if (flights.length === 0) {
            flightsList.innerHTML = '<div class="no-data">No active flights</div>';
        } else {
            flightsList.innerHTML = flights.map(flight => {
                const isSelected = this.selectedFlight === flight.id;
                console.log(`🎨 RENDER: Flight ${flight.id} - isSelected: ${isSelected}, selectedFlight: ${this.selectedFlight}`);
                
                const html = `
                <div class="flight-item ${isSelected ? 'selected' : ''}" 
                     onclick="tracker.selectFlight('${flight.id}')" 
                     style="cursor: pointer;" 
                     data-flight-id="${flight.id}" 
                     data-selected="${isSelected}">
                    <div class="flight-header">
                        <div class="flight-title">
                            <i class="fas fa-${isSelected ? 'video' : 'plane'}"></i>
                            <strong>${flight.name}</strong>
                            ${isSelected ? '<span class="camera-indicator">📹 Camera Locked</span>' : ''}
                        </div>
                        <span class="flight-status ${flight.status}">${flight.status}</span>
                    </div>
                    <div class="flight-details">
                        <div>Route: ${flight.route}</div>
                        <div>Progress: ${flight.progress.toFixed(1)}%</div>
                        <div>Speed: ${flight.ground_speed} kt</div>
                        <div>Alt: ${flight.altitude} ft</div>
                    </div>
                </div>
                `;
                
                if (isSelected) {
                    console.log(`✅ SELECTED HTML for ${flight.id}:`, html.substring(0, 100) + '...');
                }
                
                return html;
            }).join('');
        }
        
        // Update route assignments display if Routes tab is active
        this.updateRouteAssignmentsIfVisible();
    }
    
    updateRouteAssignmentsIfVisible() {
        // Check if routes tab is active
        const routesTab = document.getElementById('routes-tab');
        if (routesTab && routesTab.classList.contains('active')) {
            // Refresh assignments display to update flight statuses
            this.refreshRouteAssignments();
        }
    }
    
    async refreshRouteAssignments() {
        try {
            const [fleetAircraft, routes, assignments] = await Promise.all([
                this.fetchAPI('/api/aircraft'),
                this.fetchAPI('/api/routes'),
                this.fetchAPI('/api/assignments')
            ]);
            
            this.displayRouteAssignments(assignments, fleetAircraft, routes);
        } catch (error) {
            console.error('❌ Error refreshing route assignments:', error);
        }
    }

    focusOnFlight(flightId) {
        const flight = this.currentFlights.find(f => f.id === flightId);
        if (!flight) return;

        if (this.isGlobeMode && this.globeMap) {
            // Globe mode: follow flight like 3D mode
            this.followFlightOnGlobe(flight);
            console.log(`🌍 Focused on flight: ${flightId} in globe mode`);
        } else if (this.is3DMode && this.map3D) {
            // Tutorial-style route animation: center on aircraft and follow
            this.map3D.setCenter([flight.lon, flight.lat]);
            this.map3D.setZoom(8); // Good zoom level to see aircraft
            this.map3D.setPitch(60); // Nice 3D angle
            
            // Set this flight as the one to follow
            this.followingFlight = flight;
            
            // Start following the flight automatically (like tutorial's trackFlight)
            this.startFlightTracking(flight);
            
            console.log(`🎯 Focused on flight: ${flightId} - now tracking route`);
        } else if (this.map) {
            this.map.setView([flight.lat, flight.lon], 8);
            console.log(`🎯 Focused on flight: ${flightId}`);
        }
    }

    startFlightTracking(flight) {
        // Implement tutorial-style tracking
        if (this.flightTrackingInterval) {
            clearInterval(this.flightTrackingInterval);
        }
        
        this.flightTrackingInterval = setInterval(() => {
            if (this.followingFlight && this.map3D && this.is3DMode) {
                const currentFlight = this.currentFlights.find(f => f.id === this.followingFlight.id);
                if (currentFlight) {
                    // Smoothly follow the aircraft like in the tutorial
                    this.map3D.setCenter([currentFlight.lon, currentFlight.lat]);
                    // Optional: rotate the bearing slightly for dynamic effect
                    // this.map3D.setBearing(360 * currentFlight.progress / 100);
                }
            }
        }, 1000); // Update every second for smooth tracking
    }

    async loadRoutesData() {
        try {
            console.log('📊 Loading routes data...');
            
            // Load both fleet aircraft and owned aircraft, routes, and existing assignments
            const [fleetAircraft, ownedAircraft, routes, assignments] = await Promise.all([
                this.fetchAPI('/api/aircraft'),
                this.fetchAPI('/api/owned_aircraft'), 
                this.fetchAPI('/api/routes'),
                this.fetchAPI('/api/assignments')
            ]);
            
            console.log('✈️ Fleet aircraft loaded:', fleetAircraft.length);
            console.log('🛒 Owned aircraft loaded:', ownedAircraft.length);
            console.log('🗺️ Routes loaded:', routes.length);
            console.log('📋 Assignments loaded:', assignments.length);
            
            // Store routes for visualization
            this.availableRoutes = routes;
            
            // Don't automatically show route network - let user control it with toggle button
            
            // Populate aircraft dropdown with fleet aircraft (needed for assignments)
            const aircraftSelect = document.getElementById('aircraft-select');
            aircraftSelect.innerHTML = '<option value="">Select Aircraft</option>';
            
            fleetAircraft.forEach(plane => {
                const option = document.createElement('option');
                option.value = plane.id;
                option.textContent = `${plane.registration || plane.id} (${plane.airframeIcao || 'A321'})`;
                aircraftSelect.appendChild(option);
            });
            
            // Populate routes dropdown
            const routeSelect = document.getElementById('route-select');
            routeSelect.innerHTML = '<option value="">Select Route</option>';
            
            routes.forEach(route => {
                const option = document.createElement('option');
                option.value = route.id;
                option.textContent = `${route.departure_airport} → ${route.arrival_airport} (${route.distance_nm} nm)`;
                routeSelect.appendChild(option);
            });
            
            // Display existing route assignments (using both fleet and owned aircraft for lookup)
            // Combine fleet and owned aircraft for better lookup
            const allAircraft = [...fleetAircraft];
            
            // Add owned aircraft that might not be in fleet yet
            ownedAircraft.forEach(owned => {
                if (!fleetAircraft.find(fleet => fleet.id === owned.id)) {
                    // Convert owned aircraft format to fleet format
                    allAircraft.push({
                        id: owned.id,
                        registration: owned.registration || owned.id,
                        airframeIcao: owned.airframeIcao || owned.model || 'A321',
                        model: owned.model
                    });
                }
            });
            
            this.displayRouteAssignments(assignments, allAircraft, routes);
            
            // Add route analysis functionality
            this.setupRouteAnalysis();
            
            // Setup flight history P&L
            this.setupFlightHistoryPnL();
            
        } catch (error) {
            console.error('❌ Error loading routes data:', error);
        }
    }

    async loadFleetData() {
        try {
            console.log('🚁 Loading fleet data...');
            console.log('🔄 Fleet refresh timestamp:', new Date().toISOString());
            
            // Try to get owned aircraft from the marketplace API
            const response = await fetch('/api/owned_aircraft');
            let ownedAircraft = [];
            
            if (response.ok) {
                ownedAircraft = await response.json();
                console.log('📡 Received aircraft data from /api/owned_aircraft:', ownedAircraft.length);
                console.log('📋 Aircraft IDs:', ownedAircraft.map(a => a.id));
            } else {
                console.log('❌ Failed to fetch from /api/owned_aircraft, using fallback');
                // Fallback: get from regular aircraft API
                const allAircraft = await this.fetchAPI('/api/aircraft');
                ownedAircraft = allAircraft; // Show all aircraft as owned for now
            }
            
            console.log('✈️ Owned aircraft:', ownedAircraft.length);
            
            const fleetList = document.getElementById('fleet-list');
            
            if (ownedAircraft.length === 0) {
                fleetList.innerHTML = '<div class="no-data">No aircraft in fleet. Purchase aircraft from the marketplace!</div>';
                return;
            }
            
            fleetList.innerHTML = ownedAircraft.map(aircraft => {
                const isParked = aircraft.status === 'Parked' || aircraft.status === 'Active';
                const hasRoutes = aircraft.route_assignments && aircraft.route_assignments.length > 0;
                const canSell = true; // Temporarily allow all aircraft to be sold for testing
                
                console.log(`✈️ Aircraft ${aircraft.id}: status=${aircraft.status}, isParked=${isParked}, hasRoutes=${hasRoutes}, canSell=${canSell}`);
                
                return `
                <div class="fleet-item">
                    <h5>${aircraft.registration || aircraft.id}</h5>
                    <div class="aircraft-details">
                        <p><strong>Model:</strong> ${aircraft.airframeIcao || aircraft.model || 'A321'}</p>
                        <p><strong>Location:</strong> ${aircraft.logLocation || aircraft.location || 'JFK'}</p>
                        <p><strong>Status:</strong> ${aircraft.status || 'Active'}</p>
                        ${aircraft.purchase_price ? `<p><strong>Value:</strong> $${aircraft.purchase_price.toFixed(1)}M</p>` : ''}
                        ${aircraft.current_value ? `<p><strong>Current Value:</strong> $${aircraft.current_value.toFixed(1)}M</p>` : ''}
                        ${aircraft.monthly_payment ? `<p><strong>Monthly Payment:</strong> $${aircraft.monthly_payment.toFixed(1)}k</p>` : ''}
                        ${hasRoutes ? `<p><strong>Routes:</strong> ${aircraft.route_assignments.length} assigned</p>` : ''}
                    </div>
                    <div class="fleet-actions">
                        ${canSell ? 
                            `<button class="btn btn-danger btn-sm sell-aircraft" data-aircraft-id="${aircraft.id}">
                                <i class="fas fa-dollar-sign"></i> Sell Aircraft
                            </button>` : 
                            `<button class="btn btn-secondary btn-sm" disabled title="${!isParked ? 'Aircraft must be parked' : 'Remove from routes first'}">
                                <i class="fas fa-ban"></i> Cannot Sell
                            </button>`
                        }
                        <button class="btn btn-info btn-sm view-resale-value" data-aircraft-id="${aircraft.id}">
                            <i class="fas fa-calculator"></i> Resale Value
                        </button>
                    </div>
                </div>
                `;
            }).join('');
            
            // Add event listeners for sell buttons
            document.querySelectorAll('.sell-aircraft').forEach(button => {
                button.addEventListener('click', (e) => {
                    console.log('🖱️ Sell button clicked');
                    const aircraftId = e.target.dataset.aircraftId || e.target.closest('button').dataset.aircraftId;
                    console.log('📋 Aircraft ID:', aircraftId);
                    console.log('🔧 this context:', this);
                    if (this.sellAircraft) {
                        this.sellAircraft(aircraftId);
                    } else {
                        console.error('❌ sellAircraft method not found on this context');
                    }
                });
            });
            
            // Add event listeners for resale value buttons
            document.querySelectorAll('.view-resale-value').forEach(button => {
                button.addEventListener('click', (e) => {
                    const aircraftId = e.target.dataset.aircraftId || e.target.closest('button').dataset.aircraftId;
                    this.showResaleValue(aircraftId);
                });
            });
            
        } catch (error) {
            console.error('❌ Error loading fleet data:', error);
            const fleetList = document.getElementById('fleet-list');
            fleetList.innerHTML = '<div class="no-data">Error loading fleet data</div>';
        }
    }

    displayRouteAssignments(assignments, aircraft, routes) {
        const assignmentsList = document.getElementById('assignments-list');
        
        // Safety check - element may not exist in enhanced aircraft system
        if (!assignmentsList) {
            console.log('ℹ️ assignments-list element not found - skipping route assignments display');
            return;
        }
        
        if (assignments.length === 0) {
            assignmentsList.innerHTML = '<div class="no-data">No route assignments yet</div>';
            return;
        }
        
        // Create a map for quick aircraft and route lookups
        const aircraftMap = new Map(aircraft.map(a => [String(a.id), a])); // Ensure string keys
        const routesMap = new Map(routes.map(r => [r.id, r]));
        
        // Debug logging
        console.log('🔍 Debug - Aircraft IDs in map:', Array.from(aircraftMap.keys()));
        console.log('🔍 Debug - Assignment aircraft IDs:', assignments.map(a => String(a.aircraft_id)));
        
        assignmentsList.innerHTML = assignments.map(assignment => {
            const aircraftIdStr = String(assignment.aircraft_id);
            const aircraftInfo = aircraftMap.get(aircraftIdStr) || { 
                registration: `Aircraft-${assignment.aircraft_id}`, 
                airframeIcao: 'Unknown',
                id: assignment.aircraft_id
            };
            
            // Debug log for missing aircraft
            if (!aircraftMap.get(aircraftIdStr)) {
                console.warn(`⚠️ Aircraft ID ${aircraftIdStr} not found in fleet data. Available IDs:`, Array.from(aircraftMap.keys()));
                console.info('💡 Tip: Click "Sync Aircraft Fleet" button to synchronize owned aircraft to fleet database');
            }
            
            // Check if aircraft is currently flying (simplified check)
            const isFlying = this.isAircraftFlying(assignment.aircraft_id);
            const canDelete = !isFlying;
            
            return `
                <div class="assignment-item">
                    <div class="assignment-header">
                        <div class="assignment-title">
                            ${aircraftInfo.registration || aircraftInfo.id} → ${assignment.departure_airport}-${assignment.arrival_airport}
                        </div>
                        <div class="assignment-actions">
                            ${canDelete ? 
                                `<button class="btn btn-danger btn-sm" onclick="tracker.removeAssignment('${assignment.aircraft_id}', '${assignment.route_id}')">
                                    <i class="fas fa-trash"></i> Remove
                                </button>` :
                                `<button class="btn btn-secondary btn-sm" disabled title="Cannot remove while aircraft is flying">
                                    <i class="fas fa-plane"></i> Flying
                                </button>`
                            }
                        </div>
                    </div>
                    <div class="assignment-details">
                        <p><strong>Aircraft:</strong> ${aircraftInfo.airframeIcao || aircraftInfo.model || 'Unknown Model'} ${aircraftInfo.airframeIcao === 'Unknown' ? '(⚠️ Sync Fleet)' : ''}</p>
                        <p><strong>Distance:</strong> ${assignment.distance_nm || 'N/A'} nm</p>
                        <p><strong>Frequency:</strong> ${assignment.frequency_weekly}/week</p>
                        <p><strong>Economy:</strong> $${assignment.fare_economy}</p>
                        <p><strong>Business:</strong> $${assignment.fare_business}</p>
                        <p><strong>Status:</strong> ${isFlying ? '✈️ In Flight' : '🏠 At Gate'}</p>
                    </div>
                </div>
            `;
        }).join('');
    }

    selectFlight(flightId) {
        console.log(`🖱️ CLICK: User clicked flight ${flightId}`);
        console.log(`🔍 DEBUG: Current selectedFlight = ${this.selectedFlight}`);
        console.log(`🔍 DEBUG: Clicked flight ID = ${flightId}`);
        console.log(`🔍 DEBUG: Are they equal? ${this.selectedFlight === flightId}`);
        
        // Toggle flight selection
        if (this.selectedFlight === flightId) {
            // Deselect if already selected - switch to free camera
            this.selectedFlight = null;
            console.log(`📹 FREE CAMERA: Deselected flight ${flightId}, camera is now free to move`);
        } else {
            // Select new flight - lock camera to this flight
            this.selectedFlight = flightId;
            console.log(`📹 CAMERA LOCKED: Selected flight ${flightId}, camera will follow this aircraft`);
        }
        
        console.log(`🔍 DEBUG: After toggle, selectedFlight = ${this.selectedFlight}`);
        
        // Immediately update visual state without waiting for full refresh
        this.updateFlightSelectionVisuals();
    }
    
    updateFlightSelectionVisuals() {
        console.log(`🎨 UPDATE VISUALS: selectedFlight = ${this.selectedFlight}`);
        
        const allFlightItems = document.querySelectorAll('.flight-item');
        allFlightItems.forEach(item => {
            const flightId = item.getAttribute('data-flight-id');
            const titleDiv = item.querySelector('.flight-title');
            const icon = item.querySelector('.flight-title i');
            
            if (flightId === this.selectedFlight) {
                // Make this flight selected
                console.log(`🎨 SELECTING: ${flightId}`);
                item.classList.add('selected');
                if (icon) icon.className = 'fas fa-video';
                
                // Add camera indicator if not present
                let cameraIndicator = item.querySelector('.camera-indicator');
                if (!cameraIndicator && titleDiv) {
                    cameraIndicator = document.createElement('span');
                    cameraIndicator.className = 'camera-indicator';
                    cameraIndicator.textContent = '📹 Camera Locked';
                    titleDiv.appendChild(cameraIndicator);
                }
            } else {
                // Make this flight unselected
                console.log(`🎨 DESELECTING: ${flightId}`);
                item.classList.remove('selected');
                if (icon) icon.className = 'fas fa-plane';
                
                // Remove camera indicator if present
                const cameraIndicator = item.querySelector('.camera-indicator');
                if (cameraIndicator) {
                    cameraIndicator.remove();
                }
            }
        });
    }

    isAircraftFlying(aircraftId) {
        // Check if the aircraft is currently in flight
        if (!this.currentFlights || this.currentFlights.length === 0) {
            return false;
        }
        
        // Look for active flights using this aircraft
        const activeFlights = this.currentFlights.filter(flight => 
            flight.aircraft_id == aircraftId && 
            (flight.status === 'en_route' || flight.status === 'departing' || flight.status === 'arriving')
        );
        
        return activeFlights.length > 0;
    }


    async removeAssignment(aircraftId, routeId, showConfirm = true) {
        // Check if aircraft is currently flying
        if (this.isAircraftFlying(aircraftId)) {
            alert('❌ Cannot remove route assignment while aircraft is in flight. Please wait for the aircraft to land.');
            return;
        }
        
        if (showConfirm && !confirm('Are you sure you want to remove this route assignment?')) {
            return;
        }
        
        try {
            console.log(`🗑️ Removing assignment: Aircraft ${aircraftId}, Route ${routeId}`);
            
            const response = await fetch('/api/remove_assignment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    aircraft_id: aircraftId,
                    route_id: routeId
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                if (showConfirm) {
                    alert(`✅ ${result.message}`);
                }
                // Refresh the routes data
                this.loadRoutesData();
                this.loadEconomics();
            } else {
                alert(`❌ ${result.message || 'Failed to remove assignment'}`);
            }
            
        } catch (error) {
            console.error('❌ Error removing assignment:', error);
            if (showConfirm) {
                alert('❌ Error removing assignment');
            }
        }
    }

    resetAssignmentForm() {
        document.getElementById('aircraft-select').value = '';
        document.getElementById('route-select').value = '';
        document.getElementById('frequency-input').value = 7;
        document.getElementById('fare-input').value = 250;
        
        // Hide analysis
        document.getElementById('route-analysis').style.display = 'none';
    }

    async assignRoute() {
        // Prevent duplicate calls
        if (this.isAssigningRoute) {
            console.log('❌ Route assignment already in progress, ignoring duplicate call');
            return;
        }
        
        const aircraftId = document.getElementById('aircraft-select').value;
        const routeId = document.getElementById('route-select').value;
        const frequency = parseInt(document.getElementById('frequency-input').value) || 7;
        const economyFare = parseInt(document.getElementById('fare-input').value) || 250;
        const businessFare = Math.round(economyFare * 3.5);
        
        if (!aircraftId || !routeId) {
            alert('Please select both aircraft and route');
            return;
        }
        
        this.isAssigningRoute = true;
        const assignButton = document.getElementById('assign-route');
        const originalText = assignButton.innerHTML;
        assignButton.disabled = true;
        assignButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Assigning...';
        
        try {
            // First check if aircraft is already assigned
            const existingAssignments = await this.fetchAPI('/api/assignments');
            const existingAssignment = existingAssignments.find(a => 
                a.aircraft_id == aircraftId && a.active === 1
            );
            
            if (existingAssignment) {
                alert(`❌ Aircraft is already assigned to route ${existingAssignment.departure_airport} → ${existingAssignment.arrival_airport}. Please remove the existing assignment first.`);
                return;
            }
            
            console.log(`🛩️ Assigning aircraft ${aircraftId} to route ${routeId}`);
            
            const response = await fetch('/api/assign_route', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    aircraft_id: aircraftId,
                    route_id: routeId,
                    frequency: frequency,
                    economy_fare: economyFare,
                    business_fare: businessFare
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                alert(`✅ ${result.message}`);
                // Refresh routes data and economics
                this.loadRoutesData();
                this.loadEconomics();
                // Reset form
                this.resetAssignmentForm();
            } else {
                alert(`❌ ${result.message || 'Assignment failed'}`);
            }
            
        } catch (error) {
            console.error('❌ Route assignment error:', error);
            alert('❌ Route assignment failed');
        } finally {
            this.isAssigningRoute = false;
            assignButton.disabled = false;
            assignButton.innerHTML = originalText;
        }
    }

    setupRouteAnalysis() {
        const routeSelect = document.getElementById('route-select');
        const frequencyInput = document.getElementById('frequency-input');
        const fareInput = document.getElementById('fare-input');
        const analysisDiv = document.getElementById('route-analysis');
        const assignButton = document.getElementById('assign-route');
        
        // Show analysis when route is selected
        const showAnalysis = async () => {
            const routeId = routeSelect.value;
            const frequency = parseInt(frequencyInput.value) || 7;
            const economyFare = parseInt(fareInput.value) || 250;
            
            if (!routeId) {
                analysisDiv.style.display = 'none';
                return;
            }
            
            try {
                const analysis = await fetch('/api/route_analysis', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        route_id: routeId,
                        frequency: frequency,
                        economy_fare: economyFare,
                        business_fare: economyFare * 3.5 // Standard business class multiplier
                    })
                }).then(r => r.json());
                
                // Update analysis display
                document.getElementById('analysis-revenue').textContent = `$${analysis.revenue?.monthly_revenue?.toFixed(0) || 0}`;
                document.getElementById('analysis-costs').textContent = `$${analysis.costs?.monthly_total?.toFixed(0) || 0}`;
                document.getElementById('analysis-profit').textContent = `$${analysis.profitability?.monthly_profit?.toFixed(0) || 0}`;
                document.getElementById('analysis-margin').textContent = `${analysis.profitability?.profit_margin?.toFixed(1) || 0}%`;
                
                const indicator = document.getElementById('profitability-indicator');
                const profit = analysis.profitability?.monthly_profit || 0;
                
                if (profit > 50000) {
                    indicator.textContent = '💰 Highly Profitable';
                    indicator.className = 'profitability-indicator profitable';
                } else if (profit > 0) {
                    indicator.textContent = '📈 Profitable';
                    indicator.className = 'profitability-indicator profitable';
                } else if (profit > -25000) {
                    indicator.textContent = '⚠️ Marginal';
                    indicator.className = 'profitability-indicator marginal';
                } else {
                    indicator.textContent = '📉 Unprofitable';
                    indicator.className = 'profitability-indicator unprofitable';
                }
                
                analysisDiv.style.display = 'block';
                
            } catch (error) {
                console.error('❌ Route analysis error:', error);
            }
        };
        
        // Add event listeners
        routeSelect.addEventListener('change', showAnalysis);
        frequencyInput.addEventListener('input', showAnalysis);
        fareInput.addEventListener('input', showAnalysis);
        
        // Handle route assignment (prevent multiple event listeners)
        assignButton.removeEventListener('click', this.assignRoute);
        assignButton.addEventListener('click', () => {
            this.assignRoute();
        });
        
        // Handle aircraft sync
        const syncButton = document.getElementById('sync-aircraft');
        if (syncButton) {
            syncButton.addEventListener('click', () => {
                this.syncAircraftFleet();
            });
        }
    }
    
    async syncAircraftFleet() {
        try {
            const syncButton = document.getElementById('sync-aircraft');
            syncButton.disabled = true;
            syncButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Syncing...';
            
            const response = await fetch('/api/sync_aircraft', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            
            const result = await response.json();
            
            if (result.success) {
                alert(`✅ ${result.message}`);
                // Reload routes data to show synced aircraft
                this.loadRoutesData();
            } else {
                alert(`❌ ${result.message}`);
            }
            
        } catch (error) {
            console.error('❌ Aircraft sync error:', error);
            alert('❌ Error syncing aircraft fleet');
        } finally {
            const syncButton = document.getElementById('sync-aircraft');
            syncButton.disabled = false;
            syncButton.innerHTML = '<i class="fas fa-sync"></i> Sync Aircraft Fleet';
        }
    }

    calculateProperHeading(flight) {
        // Use the new curved path heading calculation
        const heading = this.calculateRouteHeading(flight);
        
        console.log(`🧭 Curved path heading for ${flight.name} (${flight.route}): ${heading.toFixed(1)}°`);
        
        return heading;
    }

    calculateAircraftScale(flight, altitudeMeters) {
        // 🛫 REALISTIC 3D TAKEOFF & LANDING ANIMATIONS WITH AUTO-ZOOM! 🛬
        
        const status = flight.status;
        const progress = flight.progress / 100; // Convert to 0-1
        const cruiseAltitudeMeters = 10668; // 35,000 feet in meters
        
        let scale, visualAltitude, cameraZoom;
        
        if (status === 'parked') {
            // 🅿️ PARKED: Aircraft is resting at airport - extremely tiny size on ground
            scale = 0.1; // MICROSCOPIC for parked aircraft (like real airplane from space)
            visualAltitude = 5; // On the ground at airport
            cameraZoom = 20; // MAXIMUM ZOOM to see microscopic parked aircraft
            
            console.log(`🅿️ PARKED: scale=${scale} (MICROSCOPIC parked aircraft), alt=${visualAltitude}m, zoom=${cameraZoom}`);
            
        } else if (status === 'departing') {
            // 🛫 TAKEOFF: Aircraft starts TINY (realistic airplane size on runway) and gets BIGGER as it climbs towards space
            const takeoffProgress = Math.min(progress / 0.05, 1.0); // 0 to 1 during first 5%
            
            // Aircraft gets BIGGER as it climbs higher (closer to space camera perspective)
            scale = 0.1 + (99.9 * takeoffProgress); // 0.1 → 100 (EXTREME size increase climbing to space)
            visualAltitude = 5 + (cruiseAltitudeMeters - 5) * takeoffProgress; // Climb from runway to cruise
            
            // 📹 AUTO-ZOOM: Zoom out as aircraft gets bigger to maintain apparent size
            cameraZoom = 20 - (10 * takeoffProgress); // 20 → 10 (zoom out as aircraft gets bigger)
            
            console.log(`🛫 TAKEOFF: progress=${(progress*100).toFixed(1)}%, scale=${scale.toFixed(1)} (tiny→big), alt=${visualAltitude.toFixed(0)}m, zoom=${cameraZoom.toFixed(1)}`);
            
        } else if (status === 'arriving') {
            // 🛬 LANDING: Aircraft starts BIG (high altitude, close to space camera) and gets TINY as it descends to runway
            const landingProgress = (progress - 0.95) / 0.05; // 0 to 1 during last 5%
            const safeLandingProgress = Math.max(0, Math.min(1, landingProgress));
            
            // Aircraft gets TINY as it descends farther from space camera (realistic space perspective!)
            scale = 100 - (99.9 * safeLandingProgress); // 100 → 0.1 (EXTREME size decrease landing on runway)
            visualAltitude = cruiseAltitudeMeters - (cruiseAltitudeMeters - 5) * safeLandingProgress; // Descend to runway
            
            // 📹 AUTO-ZOOM: Zoom in as aircraft gets smaller to maintain apparent size
            cameraZoom = 10 + (10 * safeLandingProgress); // 10 → 20 (zoom in as aircraft gets smaller)
            
            console.log(`🛬 LANDING: progress=${(progress*100).toFixed(1)}%, scale=${scale.toFixed(1)} (big→tiny), alt=${visualAltitude.toFixed(0)}m, zoom=${cameraZoom.toFixed(1)}`);
            
        } else {
            // ✈️ CRUISE: Large size at high altitude (close to space camera)
            scale = 100; // Maximum scale for high altitude cruise (close to space camera)
            visualAltitude = cruiseAltitudeMeters; // High cruise altitude
            cameraZoom = 10; // Wide zoom for cruise
            
            console.log(`✈️ CRUISE: scale=${scale} (HUGE - close to space camera), alt=${visualAltitude.toFixed(0)}m, zoom=${cameraZoom}`);
        }
        
        // Ensure reasonable scale bounds - allow extremely tiny aircraft on ground
        scale = Math.max(0.1, Math.min(150, scale)); // Allow much smaller aircraft on ground
        
        // Ensure aircraft land/park properly on runway with extreme zoom
        if (status === 'arriving' && progress > 99.8) {
            visualAltitude = 5; // ACTUALLY ON THE RUNWAY
            scale = 0.1; // MICROSCOPIC realistic airplane size
            cameraZoom = 20; // MAXIMUM ZOOM to see microscopic aircraft
        } else if (status === 'departing' && progress < 0.2) {
            visualAltitude = 5; // STARTING ON THE RUNWAY
            scale = 0.1; // MICROSCOPIC realistic airplane size
            cameraZoom = 20; // MAXIMUM ZOOM to see microscopic aircraft
        } else {
            visualAltitude = Math.max(5, visualAltitude); // Allow runway altitude
        }
        
        return { scale, visualAltitude, cameraZoom };
    }

    followAircraftIfLandingOrTakeoff(flight) {
        // 📹 DRAMATIC CAMERA FOLLOWING during critical phases
        if (!this.globeMap || !flight) return;
        
        // 🎥 SKIP CAMERA FOLLOWING if no flight is selected (free camera mode)
        if (!this.selectedFlight) {
            console.log(`🎥 SKIP: No flight selected, camera is free`);
            return;
        }
        
        // 🎥 ONLY FOLLOW if this flight matches the selected flight
        console.log(`🎥 CHECK: flight.id="${flight.id}", selectedFlight="${this.selectedFlight}", match=${flight.id === this.selectedFlight}`);
        if (flight.id !== this.selectedFlight) {
            return;
        }
        
        console.log(`🎥 FOLLOWING: Camera will follow flight ${flight.id} (${flight.status})`);
        
        const status = flight.status;
        const progress = flight.progress;
        
        // Follow aircraft during ALL phases when selected (not just critical phases)
        if (status === 'parked') {
            // 🅿️ PARKED FOLLOWING: Zoom in very close to see microscopic parked aircraft
            console.log(`📹 Following PARKED aircraft ${flight.id} - MAXIMUM ZOOM to see microscopic aircraft`);
            this.globeMap.flyTo({
                center: [flight.lon, flight.lat],
                zoom: 20, // MAXIMUM zoom to see microscopic parked aircraft
                pitch: 45, // Good angle to see parked aircraft
                bearing: 0,
                duration: 800 // Quick zoom
            });
            
        } else if (status === 'departing' && progress <= 5) {
            // 🛫 TAKEOFF FOLLOWING: Watch aircraft climb from runway
            console.log(`📹 Following takeoff of ${flight.id} at ${progress.toFixed(1)}% progress`);
            this.globeMap.flyTo({
                center: [flight.lon, flight.lat],
                zoom: 16, // Close zoom for takeoff detail
                pitch: 60, // Angled view to see climbing aircraft
                bearing: 0,
                duration: 1500 // Smooth camera movement
            });
            
        } else if (status === 'arriving' && progress >= 95) {
            // 🛬 LANDING FOLLOWING: Watch aircraft approach and land on runway
            console.log(`📹 Following landing of ${flight.id} at ${progress.toFixed(1)}% progress`);
            this.globeMap.flyTo({
                center: [flight.lon, flight.lat],
                zoom: 17, // Very close zoom for landing detail
                pitch: 65, // Steep angle to see descent to runway
                bearing: 0,
                duration: 1200 // Quick camera movement for landing
            });
            
        } else if (status === 'en_route') {
            // ✈️ CRUISE FOLLOWING: Follow aircraft during cruise with wider view
            console.log(`📹 Following CRUISE aircraft ${flight.id} at ${progress.toFixed(1)}% progress`);
            this.globeMap.flyTo({
                center: [flight.lon, flight.lat],
                zoom: 8, // Wider zoom for cruise flight
                pitch: 45, // Moderate angle for cruise view
                bearing: 0,
                duration: 2000 // Slower, smoother movement for cruise
            });
            
        } else {
            // 🌐 DEFAULT FOLLOWING: Follow any other status
            console.log(`📹 Following aircraft ${flight.id} (${status}) at ${progress.toFixed(1)}% progress`);
            this.globeMap.flyTo({
                center: [flight.lon, flight.lat],
                zoom: 10, // Medium zoom for general following
                pitch: 50,
                bearing: 0,
                duration: 1500
            });
        }
        
        // Store the followed aircraft for reference
        this.currentlyFollowing = flight.id;
    }

    autoZoomForAircraft(flight, targetZoom) {
        // 📹 AUTO-ZOOM: Automatically adjust camera zoom to maintain aircraft visibility
        if (!this.globeMap || !flight || !targetZoom) return;
        
        // 🎥 SKIP AUTO-ZOOM if no flight is selected (free camera mode)
        if (!this.selectedFlight) {
            return;
        }
        
        // 🎥 ONLY AUTO-ZOOM if this flight matches the selected flight
        console.log(`🔍 ZOOM CHECK: flight.id="${flight.id}", selectedFlight="${this.selectedFlight}", match=${flight.id === this.selectedFlight}`);
        if (flight.id !== this.selectedFlight) {
            return;
        }
        
        console.log(`🔍 AUTO-ZOOM: Will auto-zoom for flight ${flight.id}`);
        
        // Only auto-zoom for aircraft in critical phases (parked, takeoff, landing)
        const criticalPhases = ['parked', 'departing', 'arriving'];
        if (!criticalPhases.includes(flight.status)) {
            return; // Skip auto-zoom for cruising aircraft
        }
        
        const currentZoom = this.globeMap.getZoom();
        const zoomDifference = Math.abs(currentZoom - targetZoom);
        
        // More aggressive zoom threshold for critical phases
        if (zoomDifference > 0.3) {
            console.log(`📹 AUTO-ZOOM (${flight.status}): Aircraft ${flight.id} - zoom ${currentZoom.toFixed(1)} → ${targetZoom} (scale: ${(targetZoom === 20 ? 'TINY' : 'BIG')})`);
            
            // Immediate zoom change for critical phases
            this.globeMap.flyTo({
                center: [flight.lon, flight.lat], // Center on aircraft
                zoom: targetZoom,
                pitch: 45, // Better angle to see aircraft
                bearing: this.globeMap.getBearing(),
                duration: 800 // Fast zoom transition
            });
        }
    }

    toggleRouteLines() {
        this.routeLinesVisible = !this.routeLinesVisible;
        const button = document.getElementById('toggle-routes');
        
        if (this.routeLinesVisible) {
            button.classList.add('active');
            button.innerHTML = '<i class="fas fa-route"></i> Hide Routes';
            console.log('📍 Route lines enabled');
            
            // Add route lines for all current flights
            if (this.currentFlights && this.currentFlights.length > 0) {
                this.currentFlights.forEach(flight => {
                    this.addRouteLineForFlight(flight);
                });
            } else {
                // If no active flights, show available routes from database
                console.log('📍 No active flights, showing available routes');
                this.showAvailableRoutes();
            }
        } else {
            button.classList.remove('active');
            button.innerHTML = '<i class="fas fa-route"></i> Routes';
            console.log('📍 Route lines disabled');
            
            // Remove all route lines
            this.routeLines.forEach(line => {
                this.map.removeLayer(line);
            });
            this.routeLines.clear();
            
            // Also clear route network if showing
            this.clearRouteNetwork();
        }
    }

    async toggleAIRouteLines() {
        console.log('🤖 AI routes toggle clicked!');
        this.aiRouteLinesVisible = !this.aiRouteLinesVisible;
        const button = document.getElementById('toggle-ai-routes');
        
        if (this.aiRouteLinesVisible) {
            button.classList.add('active');
            console.log('🤖 AI route lines enabled - loading routes...');
            
            // Load AI routes if not already loaded
            if (this.aiRoutes.length === 0) {
                console.log('🔄 Loading AI routes for first time...');
                await this.loadAIRoutes();
            } else {
                console.log(`🔄 Using cached AI routes (${this.aiRoutes.length} routes)`);
            }
            
            console.log(`📍 Adding ${this.aiRoutes.length} AI route lines to map...`);
            // Add route lines for all AI routes
            this.aiRoutes.forEach((route, index) => {
                console.log(`📍 Adding route ${index + 1}: ${route.route_name} (${route.airline_name})`);
                this.addAIRouteLineForRoute(route);
            });
            
            console.log(`✅ Added ${this.aiRouteLines.size} AI route lines to map`);
            
        } else {
            button.classList.remove('active');
            console.log('🤖 AI route lines disabled');
            
            // Remove all AI route lines
            console.log(`🗑️ Removing ${this.aiRouteLines.size} AI route lines...`);
            this.aiRouteLines.forEach(line => {
                this.map.removeLayer(line);
            });
            this.aiRouteLines.clear();
            console.log('✅ All AI route lines removed');
        }
    }

    async loadAIRoutes() {
        try {
            console.log('📡 Fetching AI routes from /api/ai_routes...');
            const response = await fetch('/api/ai_routes');
            console.log('📡 Response status:', response.status, response.statusText);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            console.log('📡 Raw API response:', data);
            
            if (data.success) {
                this.aiRoutes = data.routes || [];
                console.log(`✅ Successfully loaded ${this.aiRoutes.length} AI routes`);
                
                if (this.aiRoutes.length > 0) {
                    console.log('📊 Sample AI route:', this.aiRoutes[0]);
                    console.log('📊 All AI airlines found:', [...new Set(this.aiRoutes.map(r => r.airline_name))]);
                } else {
                    console.warn('⚠️ No AI routes found in database');
                }
            } else {
                console.error('❌ API returned success: false. Message:', data.message);
                this.aiRoutes = [];
            }
        } catch (error) {
            console.error('❌ Error loading AI routes:', error);
            console.error('❌ Error details:', error.stack);
            this.aiRoutes = [];
        }
    }

    addAIRouteLineForRoute(route) {
        const routeId = `ai_${route.route_id}`;
        
        console.log(`🔍 Adding AI route: ${routeId}`, route);
        
        // Don't add if already exists
        if (this.aiRouteLines.has(routeId)) {
            console.log(`⚠️ Route ${routeId} already exists, skipping`);
            return;
        }
        
        // Validate coordinates
        if (!route.origin_coords || !route.dest_coords) {
            console.error(`❌ Missing coordinates for route ${routeId}:`, route);
            return;
        }
        
        if (!this.map) {
            console.error(`❌ Map not initialized for route ${routeId}`);
            return;
        }
        
        // Get strategy-based color
        const strategyColors = {
            'aggressive': '#FF4444',    // Red for aggressive
            'premium': '#9C27B0',       // Purple for premium  
            'budget': '#FF9800',        // Orange for budget
            'balanced': '#2196F3'       // Blue for balanced
        };
        
        const lineColor = strategyColors[route.strategy] || '#666666';
        console.log(`🎨 Using color ${lineColor} for strategy ${route.strategy}`);
        
        // Create curved route line using the proper function that returns coordinates
        console.log(`🔄 About to call createAICurvedRoute with:`, route.origin_coords, route.dest_coords);
        const latlngs = this.createAICurvedRoute(route.origin_coords, route.dest_coords);
        console.log(`📍 createAICurvedRoute returned:`, latlngs);
        if (latlngs && latlngs.length > 0) {
            console.log(`📍 Created ${latlngs.length} curve points:`, latlngs[0], '→', latlngs[latlngs.length-1]);
        } else {
            console.error(`❌ createAICurvedRoute returned invalid data:`, latlngs);
        }
        
        const routeLine = L.polyline(latlngs, {
            color: lineColor,
            weight: 2,
            opacity: 0.7,
            dashArray: '5, 10'  // Dashed line to distinguish from player routes
        }).addTo(this.map);
        
        console.log(`✅ AI route line added to map:`, routeLine);
        
        // Add popup with route information
        const popupContent = `
            <div class="ai-route-popup">
                <h4>${route.airline_name} (${route.iata_code})</h4>
                <div><strong>Route:</strong> ${route.route_name}</div>
                <div><strong>Strategy:</strong> ${route.strategy}</div>
                <div><strong>Frequency:</strong> ${route.frequency_weekly}/week</div>
                <div><strong>Fare:</strong> $${route.fare_economy}</div>
                <div><strong>Aircraft:</strong> ${route.aircraft_type}</div>
                <div><strong>Load Factor:</strong> ${route.load_factor}%</div>
            </div>
        `;
        
        // Route lines don't use popups anymore - info available via info panel
        
        // Store the route line
        this.aiRouteLines.set(routeId, routeLine);
    }

    createAICurvedRoute(originCoords, destCoords) {
        console.log(`🔍 Creating AI curve from:`, originCoords, 'to:', destCoords);
        
        // Validate input coordinates
        if (!originCoords || !destCoords || originCoords.length !== 2 || destCoords.length !== 2) {
            console.error(`❌ Invalid coordinates for AI curve:`, originCoords, destCoords);
            return [[0, 0], [0, 0]]; // Return fallback coordinates
        }
        
        // Create a curved path between two points for visual appeal
        const [lat1, lon1] = originCoords;
        const [lat2, lon2] = destCoords;
        
        console.log(`🔍 AI Curve coordinates: (${lat1}, ${lon1}) → (${lat2}, ${lon2})`);
        
        // For very short distances, just return a straight line
        const distance = Math.sqrt(Math.pow(lat2 - lat1, 2) + Math.pow(lon2 - lon1, 2));
        if (distance < 1) {
            console.log(`📏 Short distance (${distance}), using straight line`);
            return [[lat1, lon1], [lat2, lon2]];
        }
        
        // Calculate midpoint
        const midLat = (lat1 + lat2) / 2;
        const midLon = (lon1 + lon2) / 2;
        
        // Calculate curve offset based on distance
        const curveOffset = Math.min(distance * 0.2, 10); // Max 10 degree offset
        
        // Create curve perpendicular to the line
        const deltaLat = lat2 - lat1;
        const deltaLon = lon2 - lon1;
        const perpLat = -deltaLon * (curveOffset / distance);
        const perpLon = deltaLat * (curveOffset / distance);
        
        // Control point for the curve
        const controlLat = midLat + perpLat;
        const controlLon = midLon + perpLon;
        
        // Generate points along the curve
        const points = [];
        const numPoints = 20;
        
        for (let i = 0; i <= numPoints; i++) {
            const t = i / numPoints;
            
            // Quadratic Bezier curve formula
            const lat = (1 - t) * (1 - t) * lat1 + 2 * (1 - t) * t * controlLat + t * t * lat2;
            const lon = (1 - t) * (1 - t) * lon1 + 2 * (1 - t) * t * controlLon + t * t * lon2;
            
            points.push([lat, lon]);
        }
        
        console.log(`✅ Created AI curve with ${points.length} points:`, points[0], '→', points[points.length-1]);
        return points;
    }

    async showAvailableRoutes() {
        try {
            // Load routes if not already loaded
            if (!this.availableRoutes) {
                console.log('📊 Loading routes for visualization...');
                this.availableRoutes = await this.fetchAPI('/api/routes');
            }
            
            // Display a sample of routes (first 30 to avoid clutter)
            const sampleRoutes = this.availableRoutes.slice(0, 30);
            console.log(`🗺️ Showing ${sampleRoutes.length} available routes`);
            
            sampleRoutes.forEach((route, index) => {
                const depAirport = this.AIRPORTS[route.departure_airport];
                const arrAirport = this.AIRPORTS[route.arrival_airport];
                
                if (depAirport && arrAirport) {
                    // Create curved route line
                    const routeLine = this.createCurvedRoute(
                        [depAirport.lat, depAirport.lon], 
                        [arrAirport.lat, arrAirport.lon], 
                        {
                            color: '#2196F3',
                            weight: 2,
                            opacity: 0.6,
                            interactive: true
                        }
                    );
                    
                    // Route lines don't use popups anymore - info available via info panel
                    
                    routeLine.addTo(this.map);
                    
                    // Store in routeLines for cleanup
                    this.routeLines.set(`route_${index}`, routeLine);
                }
            });
            
        } catch (error) {
            console.error('❌ Error showing available routes:', error);
        }
    }

    addRouteLineForFlight(flight) {
        // Remove existing route line for this flight
        if (this.routeLines.has(flight.id)) {
            this.map.removeLayer(this.routeLines.get(flight.id));
        }
        
        // Extract departure and arrival airports from route string
        const routeParts = flight.route?.split(' → ') || ['', ''];
        const depAirport = routeParts[0];
        const arrAirport = routeParts[1];
        
        // Use the expanded AIRPORTS object that now contains 66+ airports
        const dep = this.AIRPORTS[depAirport];
        const arr = this.AIRPORTS[arrAirport];
        
        if (!dep || !arr) {
            console.warn(`Route visualization: Missing airport data for ${depAirport} → ${arrAirport}`);
            return;
        }
        
        // Create curved route line for better visualization
        const routeLine = this.createCurvedRoute([dep.lat, dep.lon], [arr.lat, arr.lon], {
            color: flight.color || '#FF6B35',
            weight: 2,
            opacity: 0.7,
            interactive: false
        }).addTo(this.map);
        
        // Store the route line
        this.routeLines.set(flight.id, routeLine);
    }

    createCurvedRoute(start, end, options) {
        // Create curved route optimized for 2D flat map projection
        const [lat1, lon1] = start;
        const [lat2, lon2] = end;
        
        // Calculate distance and direction
        const deltaLat = lat2 - lat1;
        const deltaLon = lon2 - lon1;
        const distance = Math.sqrt(deltaLat * deltaLat + deltaLon * deltaLon);
        
        // For very short routes, use straight line
        if (distance < 5) {
            return L.polyline([start, end], options);
        }
        
        // Calculate curve parameters for 2D map
        const midLat = (lat1 + lat2) / 2;
        const midLon = (lon1 + lon2) / 2;
        
        // Curve offset based on distance - smaller for 2D map
        const curveOffset = Math.min(distance * 0.15, 15); // Max 15 degree offset
        
        // Calculate perpendicular direction for curve
        const perpLat = -deltaLon * (curveOffset / distance);
        const perpLon = deltaLat * (curveOffset / distance);
        
        // Control point for curve
        const controlLat = midLat + perpLat;
        const controlLon = midLon + perpLon;
        
        // Create smooth curved path
        const points = [];
        const numPoints = 15; // Fewer points for smoother performance
        
        for (let i = 0; i <= numPoints; i++) {
            const t = i / numPoints;
            
            // Quadratic Bezier curve formula
            const lat = (1 - t) * (1 - t) * lat1 + 2 * (1 - t) * t * controlLat + t * t * lat2;
            const lon = (1 - t) * (1 - t) * lon1 + 2 * (1 - t) * t * controlLon + t * t * lon2;
            
            points.push([lat, lon]);
        }
        
        return L.polyline(points, {
            ...options,
            smoothFactor: 0.5 // Better smoothing for 2D map
        });
    }

    displayRouteNetwork(routes) {
        // Clear existing route network
        if (this.routeNetworkLayer) {
            this.map.removeLayer(this.routeNetworkLayer);
        }
        
        // Create new layer group for route network
        this.routeNetworkLayer = L.layerGroup();
        
        console.log(`🗺️ Displaying ${routes.length} routes on map`);
        
        routes.forEach(route => {
            const depAirport = this.AIRPORTS[route.departure_airport];
            const arrAirport = this.AIRPORTS[route.arrival_airport];
            
            if (depAirport && arrAirport) {
                // Create curved route line
                const routeLine = this.createCurvedRoute(
                    [depAirport.lat, depAirport.lon], 
                    [arrAirport.lat, arrAirport.lon], 
                    {
                        color: '#4CAF50',
                        weight: 1.5,
                        opacity: 0.6,
                        interactive: true
                    }
                );
                
                // Route lines don't use popups anymore - info available via info panel
                
                this.routeNetworkLayer.addLayer(routeLine);
            }
        });
        
        // Add route network to map
        this.routeNetworkLayer.addTo(this.map);
        
        console.log('✅ Route network displayed on map');
    }

    clearRouteNetwork() {
        if (this.routeNetworkLayer) {
            this.map.removeLayer(this.routeNetworkLayer);
            this.routeNetworkLayer = null;
            console.log('🗺️ Route network cleared');
        }
    }

    clearAllRouteVisualizations() {
        // Clear both route network and route lines
        this.clearRouteNetwork();
        
        // Clear route lines (from toggle button)
        this.routeLines.forEach(line => {
            this.map.removeLayer(line);
        });
        this.routeLines.clear();
        
        // Reset toggle button state
        const button = document.getElementById('toggle-routes');
        if (button) {
            button.classList.remove('active');
            button.innerHTML = '<i class="fas fa-route"></i> Routes';
        }
        this.routeLinesVisible = false;
        
        console.log('🧹 All route visualizations cleared');
    }

    initWeatherSystem() {
        console.log('🌦️ Initializing weather system...');
        
        // Generate initial weather for all airports
        this.generateRandomWeather();
        
        // Update weather every 2-5 minutes
        setInterval(() => {
            this.updateWeather();
        }, (2 + Math.random() * 3) * 60000); // 2-5 minutes
        
        console.log('✅ Weather system initialized');
    }

    generateRandomWeather() {
        const airports = ['KJFK', 'KLAX', 'EGLL', 'EDDF', 'RJTT', 'OMDB', 'KATL', 'KORD', 'KBOS', 'KDCA', 'KLAS', 'KMCO', 'KSFO', 'YSSY'];
        
        airports.forEach(airportCode => {
            const weather = this.generateWeatherForAirport(airportCode);
            this.weatherSystem.currentWeather.set(airportCode, weather);
            this.addWeatherLayer(airportCode, weather);
        });
        
        console.log(`🌤️ Generated weather for ${airports.length} airports`);
    }

    generateWeatherForAirport(airportCode) {
        // Weight weather types based on realism
        const weatherChances = {
            'clear': 0.4,      // 40% chance - most common
            'rain': 0.25,      // 25% chance
            'fog': 0.15,       // 15% chance
            'wind': 0.1,       // 10% chance - strong winds
            'storm': 0.07,     // 7% chance
            'snow': 0.03       // 3% chance - rare except winter
        };
        
        // Adjust based on location (simplified)
        if (['YSSY', 'OMDB'].includes(airportCode)) {
            weatherChances.snow = 0; // No snow in warm climates
            weatherChances.clear = 0.6;
        }
        
        const random = Math.random();
        let cumulative = 0;
        
        for (const [type, chance] of Object.entries(weatherChances)) {
            cumulative += chance;
            if (random <= cumulative) {
                return {
                    type: type,
                    intensity: this.getWeatherIntensity(type),
                    visibility: this.getVisibility(type),
                    windSpeed: Math.floor(Math.random() * 30) + 5, // 5-35 knots
                    temperature: Math.floor(Math.random() * 40) + 10, // 10-50°C
                    pressure: Math.floor(Math.random() * 50) + 990, // 990-1040 hPa
                    timestamp: Date.now(),
                    duration: (Math.random() * 60 + 30) * 60000 // 30-90 minutes
                };
            }
        }
        
        // Fallback to clear weather
        return {
            type: 'clear',
            intensity: 'light',
            visibility: 10,
            windSpeed: 8,
            temperature: 22,
            pressure: 1013,
            timestamp: Date.now(),
            duration: 60 * 60000
        };
    }

    getWeatherIntensity(type) {
        const intensities = {
            'clear': 'none',
            'rain': ['light', 'moderate', 'heavy'][Math.floor(Math.random() * 3)],
            'storm': ['moderate', 'severe'][Math.floor(Math.random() * 2)],
            'snow': ['light', 'moderate', 'heavy'][Math.floor(Math.random() * 3)],
            'fog': ['light', 'dense'][Math.floor(Math.random() * 2)],
            'wind': ['moderate', 'strong', 'severe'][Math.floor(Math.random() * 3)]
        };
        
        return intensities[type] || 'light';
    }

    getVisibility(type) {
        const visibilityRanges = {
            'clear': 10,
            'rain': Math.random() * 3 + 4,      // 4-7 km
            'storm': Math.random() * 2 + 2,     // 2-4 km
            'snow': Math.random() * 3 + 3,      // 3-6 km
            'fog': Math.random() * 1 + 0.5,     // 0.5-1.5 km
            'wind': Math.random() * 3 + 6       // 6-9 km
        };
        
        return Math.round((visibilityRanges[type] || 10) * 10) / 10;
    }

    addWeatherLayer(airportCode, weather) {
        // Check if map is initialized
        if (!this.map) {
            console.warn('⚠️ Map not initialized, skipping weather layer');
            return;
        }

        const airport = this.AIRPORTS[airportCode];
        if (!airport) {
            console.warn(`⚠️ Airport ${airportCode} not found`);
            return;
        }

        // Remove existing weather layer
        if (this.weatherSystem.weatherLayers.has(airportCode)) {
            this.map.removeLayer(this.weatherSystem.weatherLayers.get(airportCode));
        }

        const weatherLayer = this.createWeatherVisualization(airport, weather);
        if (weatherLayer) {
            weatherLayer.addTo(this.map);
            this.weatherSystem.weatherLayers.set(airportCode, weatherLayer);
        }

        console.log(`🌧️ Added ${weather.type} weather at ${airportCode} (${weather.intensity})`);
    }

    createWeatherVisualization(airport, weather) {
        const radius = this.getWeatherRadius(weather);
        const color = this.getWeatherColor(weather);
        const opacity = this.getWeatherOpacity(weather);

        switch (weather.type) {
            case 'rain':
                return this.createRainLayer(airport, radius, weather.intensity);
            
            case 'storm':
                return this.createStormLayer(airport, radius, weather.intensity);
            
            case 'snow':
                return this.createSnowLayer(airport, radius, weather.intensity);
            
            case 'fog':
                return this.createFogLayer(airport, radius, weather.intensity);
            
            case 'wind':
                return this.createWindLayer(airport, radius, weather.intensity);
            
            default:
                return null; // Clear weather - no visualization
        }
    }

    getWeatherRadius(weather) {
        const baseRadius = {
            'rain': 15000,    // 15km
            'storm': 25000,   // 25km
            'snow': 20000,    // 20km
            'fog': 10000,     // 10km
            'wind': 30000     // 30km
        };

        const intensityMultiplier = {
            'light': 0.7,
            'moderate': 1.0,
            'heavy': 1.4,
            'severe': 1.8,
            'dense': 1.2,
            'strong': 1.3
        };

        const base = baseRadius[weather.type] || 15000;
        const multiplier = intensityMultiplier[weather.intensity] || 1.0;
        
        return base * multiplier;
    }

    getWeatherColor(weather) {
        const colors = {
            'rain': '#4A90E2',
            'storm': '#8B4E8C',
            'snow': '#E8F4FD',
            'fog': '#B0BEC5',
            'wind': '#FFC107'
        };
        
        return colors[weather.type] || '#CCCCCC';
    }

    getWeatherOpacity(weather) {
        const opacities = {
            'light': 0.3,
            'moderate': 0.5,
            'heavy': 0.7,
            'severe': 0.8,
            'dense': 0.6,
            'strong': 0.4
        };
        
        return opacities[weather.intensity] || 0.3;
    }

    createRainLayer(airport, radius, intensity) {
        const opacity = this.getWeatherOpacity({ intensity });
        
        const rainLayer = L.layerGroup();
        
        // Main rain area
        const rainCircle = L.circle([airport.lat, airport.lon], {
            radius: radius,
            fillColor: '#4A90E2',
            color: '#2E5C8A',
            weight: 2,
            opacity: 0.8,
            fillOpacity: opacity,
            className: 'weather-rain'
        });
        
        // Add animated rain effect
        const rainMarker = L.divIcon({
            className: 'weather-icon rain-icon',
            html: `<div class="rain-animation ${intensity}">
                      <i class="fas fa-cloud-rain" style="color: #4A90E2; font-size: 20px;"></i>
                      <div class="rain-drops"></div>
                   </div>`,
            iconSize: [40, 40],
            iconAnchor: [20, 20]
        });
        
        const rainIconMarker = L.marker([airport.lat, airport.lon], { icon: rainMarker });
        
        rainLayer.addLayer(rainCircle);
        rainLayer.addLayer(rainIconMarker);
        
        return rainLayer;
    }

    createStormLayer(airport, radius, intensity) {
        const opacity = this.getWeatherOpacity({ intensity });
        
        const stormLayer = L.layerGroup();
        
        // Main storm area with pulsing effect
        const stormCircle = L.circle([airport.lat, airport.lon], {
            radius: radius,
            fillColor: '#8B4E8C',
            color: '#5A2D5C',
            weight: 3,
            opacity: 0.9,
            fillOpacity: opacity,
            className: 'weather-storm pulsing'
        });
        
        // Lightning effect marker
        const stormMarker = L.divIcon({
            className: 'weather-icon storm-icon',
            html: `<div class="storm-animation ${intensity}">
                      <i class="fas fa-bolt" style="color: #FFD700; font-size: 24px;"></i>
                      <div class="lightning-flash"></div>
                   </div>`,
            iconSize: [50, 50],
            iconAnchor: [25, 25]
        });
        
        const stormIconMarker = L.marker([airport.lat, airport.lon], { icon: stormMarker });
        
        stormLayer.addLayer(stormCircle);
        stormLayer.addLayer(stormIconMarker);
        
        return stormLayer;
    }

    createSnowLayer(airport, radius, intensity) {
        const opacity = this.getWeatherOpacity({ intensity });
        
        const snowLayer = L.layerGroup();
        
        const snowCircle = L.circle([airport.lat, airport.lon], {
            radius: radius,
            fillColor: '#E8F4FD',
            color: '#B3D9F2',
            weight: 2,
            opacity: 0.7,
            fillOpacity: opacity,
            className: 'weather-snow'
        });
        
        const snowMarker = L.divIcon({
            className: 'weather-icon snow-icon',
            html: `<div class="snow-animation ${intensity}">
                      <i class="fas fa-snowflake" style="color: #E8F4FD; font-size: 20px;"></i>
                      <div class="snow-particles"></div>
                   </div>`,
            iconSize: [40, 40],
            iconAnchor: [20, 20]
        });
        
        const snowIconMarker = L.marker([airport.lat, airport.lon], { icon: snowMarker });
        
        snowLayer.addLayer(snowCircle);
        snowLayer.addLayer(snowIconMarker);
        
        return snowLayer;
    }

    createFogLayer(airport, radius, intensity) {
        const opacity = this.getWeatherOpacity({ intensity });
        
        const fogLayer = L.layerGroup();
        
        const fogCircle = L.circle([airport.lat, airport.lon], {
            radius: radius,
            fillColor: '#B0BEC5',
            color: '#78909C',
            weight: 1,
            opacity: 0.6,
            fillOpacity: opacity,
            className: 'weather-fog'
        });
        
        const fogMarker = L.divIcon({
            className: 'weather-icon fog-icon',
            html: `<div class="fog-animation ${intensity}">
                      <i class="fas fa-smog" style="color: #B0BEC5; font-size: 18px;"></i>
                      <div class="fog-particles"></div>
                   </div>`,
            iconSize: [35, 35],
            iconAnchor: [17, 17]
        });
        
        const fogIconMarker = L.marker([airport.lat, airport.lon], { icon: fogMarker });
        
        fogLayer.addLayer(fogCircle);
        fogLayer.addLayer(fogIconMarker);
        
        return fogLayer;
    }

    createWindLayer(airport, radius, intensity) {
        const opacity = this.getWeatherOpacity({ intensity });
        
        const windLayer = L.layerGroup();
        
        const windCircle = L.circle([airport.lat, airport.lon], {
            radius: radius,
            fillColor: '#FFC107',
            color: '#FF8F00',
            weight: 2,
            opacity: 0.6,
            fillOpacity: opacity * 0.5, // Lower opacity for wind
            className: 'weather-wind'
        });
        
        const windMarker = L.divIcon({
            className: 'weather-icon wind-icon',
            html: `<div class="wind-animation ${intensity}">
                      <i class="fas fa-wind" style="color: #FFC107; font-size: 20px;"></i>
                      <div class="wind-lines"></div>
                   </div>`,
            iconSize: [40, 40],
            iconAnchor: [20, 20]
        });
        
        const windIconMarker = L.marker([airport.lat, airport.lon], { icon: windMarker });
        
        windLayer.addLayer(windCircle);
        windLayer.addLayer(windIconMarker);
        
        return windLayer;
    }

    updateWeather() {
        console.log('🌦️ Updating weather conditions...');
        
        // 30% chance to change weather at each airport
        this.weatherSystem.currentWeather.forEach((weather, airportCode) => {
            if (Math.random() < 0.3) {
                const newWeather = this.generateWeatherForAirport(airportCode);
                this.weatherSystem.currentWeather.set(airportCode, newWeather);
                this.addWeatherLayer(airportCode, newWeather);
                
                console.log(`🌤️ ${airportCode}: ${weather.type} → ${newWeather.type}`);
            }
        });
        
        // Broadcast weather update to show notifications
        this.showWeatherNotification();
    }

    showWeatherNotification() {
        // Show a brief notification about weather changes
        const notification = document.createElement('div');
        notification.className = 'weather-notification';
        notification.innerHTML = `
            <i class="fas fa-cloud"></i>
            Weather conditions updated
        `;
        notification.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: rgba(45, 45, 45, 0.95);
            color: white;
            padding: 10px 15px;
            border-radius: 5px;
            z-index: 2000;
            font-size: 14px;
            border-left: 4px solid #4CAF50;
        `;
        
        document.body.appendChild(notification);
        
        // Remove after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }

    toggleWeather() {
        this.weatherSystem.enabled = !this.weatherSystem.enabled;
        const button = document.getElementById('toggle-weather');
        
        if (this.weatherSystem.enabled) {
            button.classList.add('active');
            button.innerHTML = '<i class="fas fa-cloud"></i> Weather';
            console.log('🌦️ Weather system enabled');
            
            // Show all weather layers
            this.weatherSystem.weatherLayers.forEach((layer, airportCode) => {
                layer.addTo(this.map);
            });
            
            // Generate weather if none exists
            if (this.weatherSystem.currentWeather.size === 0) {
                this.generateRandomWeather();
            }
        } else {
            button.classList.remove('active');
            button.innerHTML = '<i class="fas fa-cloud-off"></i> Weather';
            console.log('🌦️ Weather system disabled');
            
            // Hide all weather layers
            this.weatherSystem.weatherLayers.forEach((layer, airportCode) => {
                this.map.removeLayer(layer);
            });
        }
    }

    toggleLegend() {
        this.legendVisible = !this.legendVisible;
        const button = document.getElementById('toggle-legend');
        const legend = document.querySelector('.legend');
        
        if (this.legendVisible) {
            button.classList.add('active');
            legend.style.display = 'block';
            console.log('📋 Legend shown');
        } else {
            button.classList.remove('active');
            legend.style.display = 'none';
            console.log('📋 Legend hidden');
        }
    }

    showInfoPanel(type, data) {
        const panel = document.getElementById('info-panel');
        const title = document.getElementById('info-panel-title');
        const image = document.getElementById('info-image');
        const imageLoading = document.getElementById('image-loading');
        const details = document.getElementById('info-panel-details');
        
        // Show panel
        panel.style.display = 'flex';
        
        // Reset image
        image.style.display = 'none';
        imageLoading.style.display = 'block';
        
        if (type === 'airport') {
            this.showAirportInfo(data, title, image, imageLoading, details);
        } else if (type === 'aircraft') {
            this.showAircraftInfo(data, title, image, imageLoading, details);
        }
    }

    showAirportInfo(airport, title, image, imageLoading, details) {
        title.textContent = `${airport.name} (${airport.code})`;
        
        // Load satellite image
        const satelliteUrl = `https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/${airport.lon},${airport.lat},15,0/400x200@2x?access_token=pk.eyJ1IjoibWFwYm94IiwiYSI6ImNpejY4NXVycTA2emYycXBndHRqcmZ3N3gifQ.rJcFIG214AriISLbB6B5aw`;
        
        image.src = satelliteUrl;
        image.alt = `Satellite view of ${airport.name}`;
        image.onload = () => {
            imageLoading.style.display = 'none';
            image.style.display = 'block';
        };
        
        // Generate details HTML
        details.innerHTML = `
            <h4><i class="fas fa-plane"></i> Airport Information</h4>
            <div class="info-detail-item">
                <span class="info-detail-label">ICAO Code:</span>
                <span class="info-detail-value">${airport.code}</span>
            </div>
            <div class="info-detail-item">
                <span class="info-detail-label">City:</span>
                <span class="info-detail-value">${airport.city}</span>
            </div>
            <div class="info-detail-item">
                <span class="info-detail-label">Country:</span>
                <span class="info-detail-value">${airport.country}</span>
            </div>
            <div class="info-detail-item">
                <span class="info-detail-label">Coordinates:</span>
                <span class="info-detail-value">${airport.lat.toFixed(4)}, ${airport.lon.toFixed(4)}</span>
            </div>
        `;
    }

    showAircraftInfo(aircraft, title, image, imageLoading, details) {
        title.textContent = aircraft.name || aircraft.registration || 'Aircraft Information';
        
        // Load aircraft image
        const aircraftModel = aircraft.model || aircraft.airframeIcao || 'A321';
        const aircraftImageUrl = `https://aircraft-database.vercel.app/api/aircraft/${aircraftModel.toLowerCase()}/image`;
        
        image.src = aircraftImageUrl;
        image.alt = `${aircraftModel} aircraft`;
        image.onload = () => {
            imageLoading.style.display = 'none';
            image.style.display = 'block';
        };
        image.onerror = () => {
            // Fallback to a generic aircraft image
            image.src = 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=400&h=200&fit=crop';
            image.onload();
        };
        
        // Generate details HTML based on aircraft type
        let detailsHTML = `<h4><i class="fas fa-plane"></i> Aircraft Information</h4>`;
        
        if (aircraft.status) {
            // In-flight aircraft
            const compassHeading = ((aircraft.heading || 0) + 360) % 360;
            const weatherImpact = this.checkWeatherImpact(aircraft);
            
            detailsHTML += `
                <div class="info-detail-item">
                    <span class="info-detail-label">Registration:</span>
                    <span class="info-detail-value">${aircraft.name || 'N/A'}</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Route:</span>
                    <span class="info-detail-value">${aircraft.route || 'N/A'}</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Status:</span>
                    <span class="info-detail-value status ${aircraft.status.toLowerCase()}">${aircraft.status}</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Progress:</span>
                    <span class="info-detail-value">${aircraft.progress?.toFixed(1) || 0}%</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Speed:</span>
                    <span class="info-detail-value">${aircraft.ground_speed || 0} knots</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Altitude:</span>
                    <span class="info-detail-value">${aircraft.altitude || 0} ft</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Heading:</span>
                    <span class="info-detail-value">${compassHeading.toFixed(0)}°</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Passengers:</span>
                    <span class="info-detail-value">${aircraft.passengers_on_flight || 'N/A'}</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Load Factor:</span>
                    <span class="info-detail-value">${aircraft.load_factor_percent || 'N/A'}%</span>
                </div>
            `;
            
            if (weatherImpact.message) {
                detailsHTML += `
                    <div class="info-detail-item">
                        <span class="info-detail-label">Weather:</span>
                        <span class="info-detail-value" style="color: ${weatherImpact.color};">⚠️ ${weatherImpact.message}</span>
                    </div>
                `;
            }
        } else {
            // Resting aircraft
            detailsHTML += `
                <div class="info-detail-item">
                    <span class="info-detail-label">Registration:</span>
                    <span class="info-detail-value">${aircraft.registration || 'N/A'}</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Status:</span>
                    <span class="info-detail-value status parked">Resting</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Location:</span>
                    <span class="info-detail-value">${aircraft.departure_airport || 'N/A'}</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Aircraft Type:</span>
                    <span class="info-detail-value">${aircraft.airframeIcao || 'Unknown'}</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Route:</span>
                    <span class="info-detail-value">${aircraft.departure_airport} → ${aircraft.arrival_airport}</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Frequency:</span>
                    <span class="info-detail-value">${aircraft.frequency_weekly || 0}/week</span>
                </div>
            `;
        }
        
        details.innerHTML = detailsHTML;
    }

    hideInfoPanel() {
        document.getElementById('info-panel').style.display = 'none';
    }

    checkWeatherImpact(flight) {
        if (!this.weatherSystem.enabled) {
            return { message: null, color: 'white' };
        }

        // Check weather at nearby airports (simplified impact calculation)
        const nearbyWeather = this.findNearbyWeather(flight.lat, flight.lon);
        if (!nearbyWeather) {
            return { message: null, color: 'white' };
        }

        const { weather, distance } = nearbyWeather;
        
        // Weather affects flights within range
        if (distance > this.getWeatherRadius(weather) / 1000) {
            return { message: null, color: 'white' };
        }

        switch (weather.type) {
            case 'storm':
                return { 
                    message: weather.intensity === 'severe' ? 'SEVERE WEATHER - DIVERTING' : 'Storm affecting flight',
                    color: '#8B4E8C'
                };
            case 'fog':
                return { 
                    message: weather.intensity === 'dense' ? 'Low visibility - Reduced speed' : 'Light fog conditions',
                    color: '#B0BEC5'
                };
            case 'wind':
                if (weather.intensity === 'severe') {
                    return { message: 'Strong winds - Turbulence expected', color: '#FFC107' };
                }
                break;
            case 'snow':
                if (weather.intensity === 'heavy') {
                    return { message: 'Heavy snow - Approach delays possible', color: '#E8F4FD' };
                }
                break;
            case 'rain':
                if (weather.intensity === 'heavy') {
                    return { message: 'Heavy rain - Reduced visibility', color: '#4A90E2' };
                }
                break;
        }

        return { message: null, color: 'white' };
    }

    findNearbyWeather(lat, lon) {
        let closestWeather = null;
        let minDistance = Infinity;

        this.weatherSystem.currentWeather.forEach((weather, airportCode) => {
            const airports = {
                'KJFK': { lat: 40.6413, lon: -73.7781 },
                'KLAX': { lat: 33.9425, lon: -118.4081 },
                'EGLL': { lat: 51.4700, lon: -0.4543 },
                'EDDF': { lat: 50.0379, lon: 8.5622 },
                'RJTT': { lat: 35.7653, lon: 140.3864 },
                'OMDB': { lat: 25.2532, lon: 55.3657 },
                'KATL': { lat: 33.6407, lon: -84.4277 },
                'KORD': { lat: 41.9742, lon: -87.9073 },
                'KBOS': { lat: 42.3656, lon: -71.0096 },
                'KDCA': { lat: 38.8512, lon: -77.0402 },
                'KLAS': { lat: 36.0840, lon: -115.1537 },
                'KMCO': { lat: 28.4312, lon: -81.3081 },
                'KSFO': { lat: 37.6213, lon: -122.3790 },
                'YSSY': { lat: -33.9399, lon: 151.1753 }
            };

            const airport = airports[airportCode];
            if (!airport) return;

            // Calculate distance using Haversine formula (simplified)
            const deltaLat = (airport.lat - lat) * Math.PI / 180;
            const deltaLon = (airport.lon - lon) * Math.PI / 180;
            const a = Math.sin(deltaLat/2) * Math.sin(deltaLat/2) +
                     Math.cos(lat * Math.PI / 180) * Math.cos(airport.lat * Math.PI / 180) *
                     Math.sin(deltaLon/2) * Math.sin(deltaLon/2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
            const distance = 6371 * c; // Earth radius in km

            if (distance < minDistance) {
                minDistance = distance;
                closestWeather = { weather, distance };
            }
        });

        return closestWeather;
    }

    // Tutorial System Methods
    checkTutorialCompleted() {
        return localStorage.getItem('tutorialCompleted') === 'true';
    }

    initTutorial() {
        console.log('🎓 Initializing tutorial system...');
        
        // Show tutorial if not completed
        if (!this.tutorialCompleted) {
            this.showTutorial();
        } else {
            this.hideTutorial();
        }
        
        // Setup tutorial navigation
        document.getElementById('tutorial-next').addEventListener('click', () => {
            this.nextTutorialStep();
        });
        
        document.getElementById('tutorial-prev').addEventListener('click', () => {
            this.prevTutorialStep();
        });
        
        document.getElementById('tutorial-finish').addEventListener('click', () => {
            this.completeTutorial();
        });
        
        document.getElementById('skip-tutorial').addEventListener('click', () => {
            this.skipTutorial();
        });
        
        // Help button to restart tutorial
        document.getElementById('help-tutorial').addEventListener('click', () => {
            this.restartTutorial();
        });
        
        console.log('✅ Tutorial system initialized');
    }

    showTutorial() {
        document.getElementById('tutorial-overlay').style.display = 'flex';
        this.updateTutorialStep();
    }

    hideTutorial() {
        document.getElementById('tutorial-overlay').style.display = 'none';
    }

    nextTutorialStep() {
        if (this.tutorialStep < this.tutorialMaxSteps) {
            this.tutorialStep++;
            this.updateTutorialStep();
        }
    }

    prevTutorialStep() {
        if (this.tutorialStep > 1) {
            this.tutorialStep--;
            this.updateTutorialStep();
        }
    }

    updateTutorialStep() {
        // Hide all steps
        document.querySelectorAll('.tutorial-step').forEach(step => {
            step.classList.remove('active');
        });
        
        // Show current step
        document.querySelector(`[data-step="${this.tutorialStep}"]`).classList.add('active');
        
        // Update progress bar
        const progressPercent = (this.tutorialStep / this.tutorialMaxSteps) * 100;
        document.getElementById('tutorial-progress').style.width = `${progressPercent}%`;
        
        // Update step counter
        document.getElementById('step-counter').textContent = `${this.tutorialStep} / ${this.tutorialMaxSteps}`;
        
        // Update navigation buttons
        const prevBtn = document.getElementById('tutorial-prev');
        const nextBtn = document.getElementById('tutorial-next');
        const finishBtn = document.getElementById('tutorial-finish');
        
        prevBtn.disabled = this.tutorialStep === 1;
        
        if (this.tutorialStep === this.tutorialMaxSteps) {
            nextBtn.style.display = 'none';
            finishBtn.style.display = 'inline-block';
        } else {
            nextBtn.style.display = 'inline-block';
            finishBtn.style.display = 'none';
        }
        
        console.log(`📖 Tutorial step: ${this.tutorialStep}/${this.tutorialMaxSteps}`);
    }

    completeTutorial() {
        localStorage.setItem('tutorialCompleted', 'true');
        this.tutorialCompleted = true;
        this.hideTutorial();
        
        // Show completion message
        this.showTutorialCompletionMessage();
        
        console.log('🎉 Tutorial completed!');
    }

    skipTutorial() {
        if (confirm('Are you sure you want to skip the tutorial? You can always access help later.')) {
            this.completeTutorial();
        }
    }

    showTutorialCompletionMessage() {
        const notification = document.createElement('div');
        notification.className = 'tutorial-completion-notification';
        notification.innerHTML = `
            <div class="completion-content">
                <i class="fas fa-graduation-cap"></i>
                <h3>Welcome to Your Airline Empire!</h3>
                <p>Tutorial completed successfully. You're now ready to build the world's greatest airline!</p>
                <div class="completion-stats">
                    <div class="stat">
                        <i class="fas fa-dollar-sign"></i>
                        <span>$100M Starting Capital</span>
                    </div>
                    <div class="stat">
                        <i class="fas fa-globe"></i>
                        <span>14 Global Airports</span>
                    </div>
                    <div class="stat">
                        <i class="fas fa-plane"></i>
                        <span>12+ Aircraft Models</span>
                    </div>
                </div>
                <button onclick="this.parentElement.parentElement.remove()" class="btn btn-success">
                    <i class="fas fa-rocket"></i> Let's Fly!
                </button>
            </div>
        `;
        
        notification.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.9);
            z-index: 15000;
            display: flex;
            align-items: center;
            justify-content: center;
            animation: fadeIn 0.5s ease-out;
        `;
        
        const style = document.createElement('style');
        style.textContent = `
            .completion-content {
                background: linear-gradient(135deg, #2d2d2d 0%, #3a3a3a 100%);
                border-radius: 15px;
                padding: 40px;
                text-align: center;
                max-width: 500px;
                border: 2px solid #4CAF50;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.8);
            }
            .completion-content i.fa-graduation-cap {
                font-size: 4rem;
                color: #4CAF50;
                margin-bottom: 20px;
                text-shadow: 0 0 20px rgba(76, 175, 80, 0.5);
            }
            .completion-content h3 {
                color: #4CAF50;
                margin-bottom: 15px;
                font-size: 1.8rem;
            }
            .completion-content p {
                color: #cccccc;
                margin-bottom: 25px;
                font-size: 1.1rem;
                line-height: 1.5;
            }
            .completion-stats {
                display: flex;
                justify-content: space-around;
                margin: 25px 0;
                gap: 15px;
                flex-wrap: wrap;
            }
            .completion-stats .stat {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 8px;
                padding: 15px;
                background: rgba(76, 175, 80, 0.1);
                border-radius: 8px;
                border: 1px solid rgba(76, 175, 80, 0.3);
                flex: 1;
                min-width: 120px;
            }
            .completion-stats .stat i {
                color: #4CAF50;
                font-size: 1.5rem;
            }
            .completion-stats .stat span {
                color: white;
                font-size: 0.9rem;
                font-weight: 500;
                text-align: center;
            }
        `;
        
        document.head.appendChild(style);
        document.body.appendChild(notification);
        
        // Auto-remove after 8 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
                style.remove();
            }
        }, 8000);
    }

    // Helper method to restart tutorial (for testing or if user wants to see it again)
    restartTutorial() {
        localStorage.removeItem('tutorialCompleted');
        this.tutorialCompleted = false;
        this.tutorialStep = 1;
        this.showTutorial();
    }

    // Cesium Flight Simulator Methods
    async startFlightSimulator() {
        console.log('🛩️ Starting Cesium Flight Simulator...');
        
        this.isCesiumMode = true;
        
        // Hide other elements and show cesium simulator, respect legend toggle preference
        document.getElementById('map').style.display = 'none';
        document.getElementById('flight-3d-viewer').style.display = 'none';
        document.getElementById('globe-flight-viewer').style.display = 'none';
        document.getElementById('sidebar').style.display = 'none';
        // Legend visibility controlled by user toggle preference, not automatically hidden
        document.getElementById('cesium-flight-simulator').style.display = 'block';
        
        // Initialize Cesium viewer if not already done
        if (!this.cesiumViewer) {
            await this.initCesiumViewer();
        }
        
        console.log('✅ Cesium Flight Simulator activated');
    }

    async initCesiumViewer() {
        try {
            console.log('🌍 Initializing Cesium Viewer...');
            
            // Check if Cesium is available
            if (typeof Cesium === 'undefined') {
                throw new Error('Cesium library not loaded');
            }
            
            // Set Cesium Ion access token for Google services
            Cesium.Ion.defaultAccessToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiIxNmRkMTQ1Zi1hYzEyLTRjM2EtYjkwYi1hMWZhNDQwM2ZkODciLCJpZCI6OTAyNiwic2NvcGVzIjpbImFzciIsImdjIl0sImlhdCI6MTU1MzIzNjIyMX0.wTEQnUzRurGzzNiuaxaXl2QVPq1T5vY2LeCh_I4-RAc";

            // Create Cesium viewer with basic configuration first
            this.cesiumViewer = new Cesium.Viewer('cesium-container', {
                baseLayerPicker: false,
                vrButton: false,
                geocoder: Cesium.IonGeocodeProviderType.GOOGLE,
                homeButton: false,
                sceneModePicker: false,
                navigationHelpButton: false,
                animation: false,
                timeline: false,
                fullscreenButton: false
            });

            // Enable 3D terrain and NYC buildings asynchronously
            try {
                // Add terrain provider using newer async method
                const terrainProvider = await Cesium.createWorldTerrainAsync({
                    requestWaterMask: true,
                    requestVertexNormals: true
                });
                this.cesiumViewer.terrainProvider = terrainProvider;
                console.log('✅ 3D terrain enabled');

                // Load NYC Buildings tileset from Cesium Ion
                try {
                    const nycBuildingsTileset = await Cesium.Cesium3DTileset.fromIonAssetId(75343);
                    this.cesiumViewer.scene.primitives.add(nycBuildingsTileset);
                    
                    // Optional: Add styling to the buildings
                    const buildingStyle = new Cesium.Cesium3DTileStyle({
                        meta: {
                            description: "'Building ${BIN} has height ${Height} meters.'"
                        },
                        color: {
                            conditions: [
                                ["${Height} >= 300", "rgba(45, 0, 75, 0.5)"],
                                ["${Height} >= 200", "rgba(102, 71, 151, 0.5)"],
                                ["${Height} >= 100", "rgba(170, 162, 204, 0.5)"],
                                ["${Height} >= 50", "rgba(224, 226, 238, 0.5)"],
                                ["true", "rgba(252, 230, 200, 0.5)"]
                            ]
                        }
                    });
                    nycBuildingsTileset.style = buildingStyle;
                    
                    console.log('✅ NYC 3D Buildings tileset loaded successfully');
                } catch (buildingsError) {
                    console.warn('⚠️ Could not load NYC buildings tileset:', buildingsError);
                    // Fall back to OSM Buildings if available
                    if (Cesium.createOsmBuildings) {
                        this.cesiumViewer.scene.primitives.add(Cesium.createOsmBuildings());
                        console.log('✅ Fallback to OSM Buildings');
                    }
                }
                
            } catch (terrainError) {
                console.warn('⚠️ Could not load 3D terrain:', terrainError);
                // Continue without 3D features - flight simulator will still work
            }

            // Hide the loading indicator
            const loadingDiv = document.querySelector('.cesium-loading');
            if (loadingDiv) {
                loadingDiv.style.display = 'none';
            }

            // Initialize the tutorial flight simulator
            if (window.initTutorialFlightSimulator) {
                window.initTutorialFlightSimulator(this.cesiumViewer);
            } else {
                console.error('❌ Tutorial flight simulator function not found');
            }

            console.log('✅ Cesium Viewer initialized');
            
        } catch (error) {
            console.error('❌ Error initializing Cesium viewer:', error);
        }
    }

    exitFlightSimulator() {
        console.log('🚪 Exiting Cesium Flight Simulator...');
        
        this.isCesiumMode = false;
        
        // Hide cesium simulator and show main interface, respect legend toggle preference
        document.getElementById('cesium-flight-simulator').style.display = 'none';
        document.getElementById('map').style.display = 'block';
        document.getElementById('sidebar').style.display = 'block';
        // Legend visibility controlled by user toggle preference, not automatically shown
        
        // Clean up cesium viewer if needed
        if (this.cesiumViewer) {
            this.cesiumViewer.destroy();
            this.cesiumViewer = null;
        }
        
        console.log('✅ Returned to main interface');
    }
    
    // AI Competition Functions
    async loadAICompetition() {
        console.log('🤖 Loading AI competition data...');
        
        try {
            const response = await fetch('/api/ai_competition');
            const data = await response.json();
            
            if (data.success) {
                this.displayAICompetition(data);
                this.showNotification('📊 Market competition updated', 'info');
            } else {
                this.showNotification(`❌ ${data.message}`, 'error');
            }
            
        } catch (error) {
            console.error('❌ Error loading AI competition:', error);
            this.showNotification('❌ Error loading competition data', 'error');
        }
    }
    
    displayAICompetition(data) {
        const competitionList = document.getElementById('ai-competition-list');
        
        if (!data.ai_airlines || data.ai_airlines.length === 0) {
            competitionList.innerHTML = '<div class="no-data">No competitor airlines found</div>';
            return;
        }
        
        competitionList.innerHTML = data.ai_airlines.map(airline => {
            const strategyIcon = {
                'budget': 'fas fa-piggy-bank',
                'premium': 'fas fa-crown',
                'balanced': 'fas fa-balance-scale',
                'aggressive': 'fas fa-fighter-jet'
            }[airline.strategy] || 'fas fa-plane';
            
            const marketShareWidth = Math.max(airline.market_share * 100, 5); // Minimum 5% for visibility
            const reputationStars = '★'.repeat(Math.round(airline.reputation * 5));
            
            return `
                <div class="ai-airline-item">
                    <div class="airline-header">
                        <div class="airline-name">
                            <i class="${strategyIcon}"></i>
                            <strong>${airline.name}</strong>
                            <span class="airline-code">(${airline.iata_code})</span>
                        </div>
                        <div class="airline-reputation" title="Reputation: ${(airline.reputation * 100).toFixed(0)}%">
                            ${reputationStars}
                        </div>
                    </div>
                    <div class="airline-details">
                        <div class="detail-row">
                            <span>Strategy:</span>
                            <span class="strategy-${airline.strategy}">${airline.strategy.charAt(0).toUpperCase() + airline.strategy.slice(1)}</span>
                        </div>
                        <div class="detail-row">
                            <span>Hub:</span>
                            <span>${airline.hub_airport}</span>
                        </div>
                        <div class="detail-row">
                            <span>Fleet Size:</span>
                            <span>${airline.fleet_size} aircraft</span>
                        </div>
                        <div class="detail-row">
                            <span>Routes:</span>
                            <span>${airline.route_count} routes</span>
                        </div>
                    </div>
                    <div class="market-share-bar">
                        <div class="market-share-label">Market Share: ${(airline.market_share * 100).toFixed(1)}%</div>
                        <div class="market-share-background">
                            <div class="market-share-fill" style="width: ${marketShareWidth}%"></div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
        
        // Add summary
        const summaryDiv = document.createElement('div');
        summaryDiv.className = 'competition-summary';
        summaryDiv.innerHTML = `
            <div class="summary-header">
                <h6><i class="fas fa-chart-bar"></i> Market Activity</h6>
            </div>
            <div class="summary-stats">
                <div class="summary-stat">
                    <span class="stat-label">Competitors:</span>
                    <span class="stat-value">${data.ai_airlines.length}</span>
                </div>
                <div class="summary-stat">
                    <span class="stat-label">Market Activity:</span>
                    <span class="stat-value">${data.market_activity || 0} recent moves</span>
                </div>
            </div>
            <div class="competition-impact-section">
                <h6><i class="fas fa-exclamation-triangle"></i> Competitive Impact on Your Routes</h6>
                <div id="route-competition-impact">
                    <div class="loading-indicator">
                        <i class="fas fa-spinner fa-spin"></i> Analyzing route competition...
                    </div>
                </div>
            </div>
        `;
        
        competitionList.appendChild(summaryDiv);
        
        console.log(`✅ Loaded ${data.ai_airlines.length} competitor airlines`);
        
        // Load route-specific competition impact
        this.loadRouteCompetitionImpact();
    }
    
    async loadRouteCompetitionImpact() {
        try {
            // Get current route assignments
            const response = await fetch('/api/assignments');
            const assignments = await response.json();
            
            if (!assignments || assignments.length === 0) {
                document.getElementById('route-competition-impact').innerHTML = 
                    '<div class="no-data">No active routes to analyze</div>';
                return;
            }
            
            console.log(`🔍 Found ${assignments.length} route assignments to analyze:`, assignments);
            const competitionResults = [];
            
            // Analyze competition for each active route
            for (const assignment of assignments) {
                try {
                    console.log(`🔍 Analyzing competition for route: ${assignment.departure_airport} → ${assignment.arrival_airport}`);
                    const compResponse = await fetch(`/api/route_competition/${assignment.departure_airport}/${assignment.arrival_airport}`);
                    const compData = await compResponse.json();
                    
                    console.log(`📊 Competition data for ${assignment.departure_airport}-${assignment.arrival_airport}:`, compData);
                    
                    if (compData.success) {
                        competitionResults.push({
                            route: `${assignment.departure_airport} → ${assignment.arrival_airport}`,
                            ...compData,
                            assignment: assignment
                        });
                        console.log(`✅ Added competition result for ${assignment.departure_airport}-${assignment.arrival_airport}`);
                    } else {
                        console.warn(`❌ Competition API failed for ${assignment.departure_airport}-${assignment.arrival_airport}:`, compData.message);
                    }
                } catch (e) {
                    console.error(`Error loading competition for route ${assignment.departure_airport}-${assignment.arrival_airport}:`, e);
                }
            }
            
            // Display competition impact results
            console.log(`📈 Final competition results to display (${competitionResults.length} routes):`, competitionResults);
            this.displayRouteCompetitionImpact(competitionResults);
            
        } catch (error) {
            console.error('Error loading route competition impact:', error);
            document.getElementById('route-competition-impact').innerHTML = 
                '<div class="error-message">Failed to load route competition data</div>';
        }
    }
    
    displayRouteCompetitionImpact(competitionResults) {
        const container = document.getElementById('route-competition-impact');
        
        console.log(`🖥️ Displaying ${competitionResults.length} competition results:`, competitionResults);
        
        if (competitionResults.length === 0) {
            container.innerHTML = '<div class="no-data">No competition data available</div>';
            return;
        }
        
        const impactHtml = competitionResults.map(result => {
            const competitionLevel = result.competition_level || 0;  // This is a number 0-10
            const competitorCount = result.competitors ? result.competitors.length : 0;
            const avgFare = result.avg_fare || 0;  // Fixed: was 'average_fare', should be 'avg_fare'
            const yourFare = result.assignment.fare_economy || 0;
            
            // Determine competition intensity color based on competition_level (0-10) and competitor count
            let intensityColor = '#4CAF50'; // Green for low competition
            let intensityText = 'Low';
            if (competitionLevel >= 6 || competitorCount >= 3) {
                intensityColor = '#F44336'; // Red for high competition
                intensityText = 'High';
            } else if (competitionLevel >= 3 || competitorCount >= 2) {
                intensityColor = '#FF9800'; // Orange for medium competition
                intensityText = 'Medium';
            }
            
            // Price comparison
            let priceAdvantage = 'Equal';
            let priceColor = '#666';
            if (yourFare > 0 && avgFare > 0) {
                if (yourFare < avgFare * 0.9) {
                    priceAdvantage = 'Competitive';
                    priceColor = '#4CAF50';
                } else if (yourFare > avgFare * 1.1) {
                    priceAdvantage = 'Premium';
                    priceColor = '#FF9800';
                }
            }
            
            return `
                <div class="route-competition-item">
                    <div class="route-header">
                        <div class="route-name">${result.route}</div>
                        <div class="competition-intensity" style="color: ${intensityColor};">
                            <i class="fas fa-circle"></i> ${intensityText} Competition
                        </div>
                    </div>
                    <div class="competition-details">
                        <div class="competition-stat">
                            <span class="stat-label">Competitors:</span>
                            <span class="stat-value">${competitorCount}</span>
                        </div>
                        <div class="competition-stat">
                            <span class="stat-label">Your Fare:</span>
                            <span class="stat-value">$${yourFare}</span>
                        </div>
                        <div class="competition-stat">
                            <span class="stat-label">Market Avg:</span>
                            <span class="stat-value">$${avgFare.toFixed(0)}</span>
                        </div>
                        <div class="competition-stat">
                            <span class="stat-label">Position:</span>
                            <span class="stat-value" style="color: ${priceColor};">${priceAdvantage}</span>
                        </div>
                    </div>
                    ${result.competitors && result.competitors.length > 0 ? `
                        <div class="competitors-list">
                            <div class="competitors-label">Competing Airlines:</div>
                            <div class="competitors">${result.competitors.map(comp => `<span class="competitor-tag" title="Strategy: ${comp.strategy || 'Unknown'}">${comp.name || comp}</span>`).join('')}</div>
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');
        
        container.innerHTML = impactHtml;
    }
    
    // Aircraft Selling Functions
    async sellAircraft(aircraftId) {
        console.log(`💰 Attempting to sell aircraft: ${aircraftId}`);
        console.log(`📋 Aircraft ID type: ${typeof aircraftId}`);
        console.log(`📋 Aircraft ID value: "${aircraftId}"`);
        
        try {
            // Confirm sale with user
            if (!confirm('Are you sure you want to sell this aircraft? This action cannot be undone.')) {
                return;
            }
            
            const response = await fetch('/api/sell_aircraft', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    aircraft_id: aircraftId
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.showNotification(`✅ ${result.message}`, 'success');
                
                // Refresh fleet display with a small delay to ensure DB transaction is complete
                setTimeout(() => {
                    console.log('🔄 Refreshing fleet after aircraft sale...');
                    this.loadFleetData();
                }, 500);
                
                // Update financial displays
                this.loadEconomics();
                
                console.log(`✅ Aircraft sold successfully for $${result.sale_price}M`);
            } else {
                this.showNotification(`❌ ${result.message}`, 'error');
                console.error('❌ Failed to sell aircraft:', result.message);
            }
            
        } catch (error) {
            console.error('❌ Error selling aircraft:', error);
            this.showNotification('❌ Error selling aircraft', 'error');
        }
    }
    
    async showResaleValue(aircraftId) {
        console.log(`📊 Getting resale value for: ${aircraftId}`);
        
        try {
            const response = await fetch(`/api/aircraft_resale_value/${aircraftId}`);
            const result = await response.json();
            
            if (result.success) {
                const modal = document.createElement('div');
                modal.className = 'resale-value-modal';
                modal.innerHTML = `
                    <div class="modal-content">
                        <div class="modal-header">
                            <h3><i class="fas fa-calculator"></i> Aircraft Resale Value</h3>
                            <button class="close-modal">&times;</button>
                        </div>
                        <div class="modal-body">
                            <div class="value-breakdown">
                                <div class="value-item">
                                    <span class="label">Current Book Value:</span>
                                    <span class="value">$${result.current_value.toFixed(1)}M</span>
                                </div>
                                <div class="value-item">
                                    <span class="label">Estimated Sale Price:</span>
                                    <span class="value estimated">$${result.estimated_sale_price.toFixed(1)}M</span>
                                </div>
                                <div class="value-item total">
                                    <span class="label">Net Proceeds:</span>
                                    <span class="value">$${result.net_proceeds.toFixed(1)}M</span>
                                </div>
                            </div>
                            <div class="sale-note">
                                <i class="fas fa-info-circle"></i>
                                Actual sale price may vary by ±10% due to market conditions
                            </div>
                        </div>
                    </div>
                `;
                
                // Add modal styles
                modal.style.cssText = `
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0,0,0,0.7);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    z-index: 2000;
                `;
                
                document.body.appendChild(modal);
                
                // Close modal handlers
                modal.querySelector('.close-modal').addEventListener('click', () => {
                    modal.remove();
                });
                
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) {
                        modal.remove();
                    }
                });
                
            } else {
                this.showNotification(`❌ ${result.message}`, 'error');
            }
            
        } catch (error) {
            console.error('❌ Error getting resale value:', error);
            this.showNotification('❌ Error getting resale value', 'error');
        }
    }
    
    setupFlightHistoryPnL() {
        console.log('📊 Setting up flight history P&L...');
        
        const refreshButton = document.getElementById('refresh-flight-history');
        console.log('📊 Refresh button found:', !!refreshButton);
        if (refreshButton) {
            refreshButton.addEventListener('click', () => {
                console.log('📊 Refresh P&L button clicked');
                this.loadFlightHistory();
            });
        }
        
        // Load flight history when Economics tab is opened
        const economicsTab = document.querySelector('[data-tab="economics"]');
        console.log('📊 Economics tab found:', !!economicsTab);
        if (economicsTab) {
            economicsTab.addEventListener('click', () => {
                console.log('📊 Economics tab clicked');
                setTimeout(() => this.loadFlightHistory(), 100);
            });
        }
    }
    
    async loadFlightHistory() {
        try {
            console.log('📊 Loading flight history...');
            const response = await this.fetchAPI('/api/flight_history');
            console.log('📊 Flight history response:', response);
            console.log(`📊 Number of flights: ${response.flights ? response.flights.length : 0}`);
            this.displayFlightHistory(response.flights);
        } catch (error) {
            console.error('❌ Error loading flight history:', error);
            const historyList = document.getElementById('flight-history-list');
            if (historyList) {
                historyList.innerHTML = '<div class="no-data">Error loading flight history</div>';
            }
        }
    }
    
    displayFlightHistory(flights) {
        const historyList = document.getElementById('flight-history-list');
        console.log('📊 displayFlightHistory called with:', flights);
        console.log('📊 historyList element found:', !!historyList);
        
        if (!historyList) {
            console.error('❌ flight-history-list element not found!');
            return;
        }
        
        if (!flights || flights.length === 0) {
            console.log('📊 No flights to display');
            historyList.innerHTML = '<div class="no-data">No completed flights yet. Complete flights to see P&L analysis.</div>';
            return;
        }
        
        console.log(`📊 Displaying ${flights.length} flights`);
        
        // Calculate totals
        const totalRevenue = flights.reduce((sum, f) => sum + (f.revenue || 0), 0);
        const totalProfit = flights.reduce((sum, f) => sum + (f.profit || 0), 0);
        const avgMargin = flights.length > 0 ? totalProfit / totalRevenue * 100 : 0;
        
        const historyHTML = `
            <div class="pnl-summary">
                <div class="pnl-metric">
                    <div class="pnl-label">Total Revenue</div>
                    <div class="pnl-value positive">$${totalRevenue.toLocaleString()}</div>
                </div>
                <div class="pnl-metric">
                    <div class="pnl-label">Total Profit</div>
                    <div class="pnl-value ${totalProfit >= 0 ? 'positive' : 'negative'}">$${totalProfit.toLocaleString()}</div>
                </div>
                <div class="pnl-metric">
                    <div class="pnl-label">Avg Margin</div>
                    <div class="pnl-value ${avgMargin >= 0 ? 'positive' : 'negative'}">${avgMargin.toFixed(1)}%</div>
                </div>
            </div>
            <div class="flight-history-table">
                <div class="flight-header">
                    <div>Flight</div>
                    <div>Route</div>
                    <div>Revenue</div>
                    <div>Profit</div>
                    <div>Margin</div>
                    <div>Date</div>
                </div>
                ${flights.map(flight => `
                    <div class="flight-row">
                        <div class="flight-number">${flight.flight_number}</div>
                        <div class="flight-route">${flight.origin} → ${flight.destination}</div>
                        <div class="flight-revenue">$${(flight.revenue || 0).toLocaleString()}</div>
                        <div class="flight-profit ${(flight.profit || 0) >= 0 ? 'positive' : 'negative'}">
                            $${(flight.profit || 0).toLocaleString()}
                        </div>
                        <div class="flight-margin ${(flight.margin || 0) >= 0 ? 'positive' : 'negative'}">
                            ${(flight.margin || 0).toFixed(1)}%
                        </div>
                        <div class="flight-date">${new Date(flight.completed_date).toLocaleDateString()}</div>
                    </div>
                `).join('')}
            </div>
        `;
        
        historyList.innerHTML = historyHTML;
    }
}

// Initialize the app when page loads
let tracker;
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Initializing Aircraft Tracker...');
    tracker = new AircraftTracker();
});

// Global functions for onclick handlers
window.tracker = tracker;