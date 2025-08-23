/**
 * Real-Time Aircraft Tracking App - MINIMAL WORKING VERSION
 */

class AircraftTracker {
    constructor() {
        this.map = null;
        this.socket = null;
        this.aircraftMarkers = new Map();
        this.airportMarkers = new Map();
        this.aircraft3DModels = new Map();
        this.currentFlights = [];
        this.timeSpeed = 1;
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
        this.selectedFlight = null; // Track selected flight for camera control
        this.maptilerApiKey = 'icLNtmi1FuvbINsiGgdt'; // Demo API key for testing
        this.currentTileLayer = null; // Track current tile layer for style switching
        
        // Cesium Flight Simulator
        this.cesiumViewer = null;
        this.isCesiumMode = false;
        
        // Airports will be loaded from API
        this.AIRPORTS = {};
        
        
        // Tutorial system
        this.tutorialStep = 1;
        this.tutorialMaxSteps = 11; // Expanded for airline tycoon features
        this.tutorialCompleted = this.checkTutorialCompleted();
        
        this.init();
    }

    init() {
        this.initMap();
        this.initSocket();
        this.initUI();
        this.initTutorial();
        // loadInitialData is now called after map is ready
    }

    initMap() {
        try {
            // Wait for DOM to be ready and container to have dimensions
            setTimeout(() => {
                // Initialize Leaflet map with dark theme
                this.map = L.map('map', {
                    center: [40.6413, -73.7781], // JFK
                    zoom: 3,
                    minZoom: 3,  // Higher minimum zoom to prevent white areas
                    maxZoom: 10, // Reduced max zoom to ensure better tile coverage
                    zoomControl: true,
                    preferCanvas: true, // Better performance on Mac
                    renderer: L.canvas(), // Use canvas renderer for Mac compatibility
                    worldCopyJump: false, // Disable world copy jump to handle edge wrapping manually
                    maxBounds: [[-55, -180], [60, 180]], // Ultra-conservative bounds - zero gray areas guaranteed
                    maxBoundsViscosity: 1.0 // Strict bounds to prevent gray areas
                });

                // Add MapTiler tile layer with fallback
                console.log('🗺️ Initializing MapTiler tiles...');
                this.currentTileLayer = this.createMapTilerLayer('streets-v2');
                
                // Track tile errors to trigger fallback if too many fail
                let tileErrorCount = 0;
                this.currentTileLayer.on('tileerror', (e) => {
                    tileErrorCount++;
                    console.warn(`Tile error ${tileErrorCount}:`, e);
                    
                    // If too many tiles fail, switch to reliable fallback
                    if (tileErrorCount > 5) {
                        console.warn('🔄 Too many tile errors, switching to CartoDB fallback');
                        this.map.removeLayer(this.currentTileLayer);
                        this.currentTileLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
                            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
                            subdomains: 'abcd',
                            minZoom: 3,     // Match map settings to prevent white areas
                            maxZoom: 10,    // Match map settings
                            noWrap: true,
                            bounds: [[-75, -180], [75, 180]] // Ensure coverage within our bounds
                        });
                        this.currentTileLayer.addTo(this.map);
                        tileErrorCount = 0; // Reset counter
                    }
                });
                
                this.currentTileLayer.on('tileload', () => {
                    console.log('🗺️ MapTiler tiles loaded successfully');
                });
                
                this.currentTileLayer.addTo(this.map);

                // Force map to invalidate size after initialization (Mac fix)
                setTimeout(() => {
                    this.map.invalidateSize();
                    
                    // Initialize data after map is ready
                    this.loadInitialData();
                    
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
                minZoom: 3,     // Match map settings to prevent white areas
                maxZoom: 10,    // Match map settings
                noWrap: true,   // Prevent infinite horizontal repetition
                bounds: [[-55, -180], [60, 180]] // Ensure coverage within map bounds - zero gray areas
            });
        }
        
        if (style === 'openstreetmap') {
            // Use regular OpenStreetMap
            console.log(`🗺️ Using OpenStreetMap style`);
            return L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
                minZoom: 3,     // Match map settings to prevent white areas
                maxZoom: 10,    // Match map settings
                noWrap: true,   // Prevent infinite horizontal repetition
                bounds: [[-55, -180], [60, 180]] // Ensure coverage within map bounds - zero gray areas
            });
        }
        
        // Use MapTiler for other styles
        console.log(`🗺️ Using MapTiler style: ${style}`);
        
        // Use standard 256x256 tiles with proper bounds
        return L.tileLayer(`https://api.maptiler.com/maps/${style}/{z}/{x}/{y}@2x.png?key=${this.maptilerApiKey}`, {
            tileSize: 256,  // Standard tile size
            zoomOffset: 0,  // Standard zoom offset
            minZoom: 3,     // Match map settings to prevent white areas
            maxZoom: 12,    // Match map settings
            attribution: '<a href="https://www.maptiler.com/copyright/" target="_blank">&copy; MapTiler</a> <a href="https://www.openstreetmap.org/copyright" target="_blank">&copy; OpenStreetMap contributors</a>',
            crossOrigin: true,
            noWrap: true,   // Prevent infinite horizontal repetition
            bounds: [[-60, -160], [60, 160]] // Ensure coverage within map bounds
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
            console.error('Style change tile error details:', e);
            this.map.removeLayer(this.currentTileLayer);
            this.currentTileLayer = this.createMapTilerLayer('openstreetmap');
            this.currentTileLayer.addTo(this.map);
            this.updateNotification(notification, `❌ ${styleName} failed, using OpenStreetMap`);
        });
        
        this.currentTileLayer.on('tileload', () => {
            console.log(`🗺️ ${styleName} style loaded successfully`);
            this.updateNotification(notification, `✅ ${styleName} style loaded`);
        });
        
        this.currentTileLayer.on('loading', () => {
            console.log(`🔄 Loading ${styleName} tiles...`);
        });
        
        this.currentTileLayer.on('load', () => {
            console.log(`✅ All ${styleName} tiles loaded`);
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

        // Marketplace - with retry mechanism
        const setupMarketplaceButton = () => {
            const loadMarketplaceBtn = document.getElementById('load-marketplace');
            if (loadMarketplaceBtn) {
                console.log('✅ Marketplace button found, setting up event listener');
                // Remove any existing listeners
                loadMarketplaceBtn.replaceWith(loadMarketplaceBtn.cloneNode(true));
                const newBtn = document.getElementById('load-marketplace');
                newBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('🛒 Load Marketplace button clicked');
                    newBtn.disabled = true;
                    newBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
                    this.loadMarketplace().finally(() => {
                        newBtn.disabled = false;
                        newBtn.innerHTML = '<i class="fas fa-sync"></i> Refresh';
                    });
                });
                return true;
            } else {
                console.error('❌ Load Marketplace button not found in DOM');
                return false;
            }
        };
        
        // Try setting up the button immediately
        if (!setupMarketplaceButton()) {
            // If button not found, retry after a short delay
            setTimeout(() => {
                console.log('🔄 Retrying marketplace button setup...');
                setupMarketplaceButton();
            }, 1000);
        }

        // AI Competition - removed completely

        // Reset Game
        document.getElementById('reset-game').addEventListener('click', () => {
            this.resetGame();
        });


        document.getElementById('toggle-globe-mode').addEventListener('click', () => {
            this.toggleGlobeFlightMode();
        });

        document.getElementById('toggle-2d-map').addEventListener('click', () => {
            this.toggle2DMapMode();
        });

        // Handle flight simulator dropdown
        const dropdownToggle = document.getElementById('flight-simulator-dropdown');
        const dropdownMenu = dropdownToggle.nextElementSibling;
        
        dropdownToggle.addEventListener('click', (e) => {
            e.preventDefault();
            dropdownMenu.classList.toggle('show');
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!dropdownToggle.contains(e.target) && !dropdownMenu.contains(e.target)) {
                dropdownMenu.classList.remove('show');
            }
        });
        
        // Handle flight simulator dropdown clicks
        document.querySelectorAll('#flight-simulator-dropdown + .dropdown-menu .dropdown-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const cityName = item.textContent.trim();
                const longitude = parseFloat(item.dataset.lon);
                const latitude = parseFloat(item.dataset.lat);
                const altitude = parseFloat(item.dataset.alt);
                dropdownMenu.classList.remove('show'); // Close dropdown
                this.startFlightSimulator(cityName, longitude, latitude, altitude);
            });
        });

        document.getElementById('exit-globe-mode').addEventListener('click', () => {
            this.toggle2DMapMode();
        });


        document.getElementById('exit-cesium-mode').addEventListener('click', () => {
            this.exitFlightSimulator();
        });

        // Route lines toggle
        document.getElementById('toggle-routes').addEventListener('click', () => {
            this.toggleRouteLines();
        });

        // AI routes toggle
        // AI routes button removed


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
        // AI routes debug code removed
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
            console.log('DEBUG: baseAirports array:', baseAirports);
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
                <div class="airport-option mandatory-selection" data-airport-code="${airport.airport_code}" data-airport-cost="${airport.monthly_cost}">
                    <div class="airport-name">${airport.airport_code}</div>
                    <div class="airport-location">${airport.description}</div>
                    <div class="airport-cost">$${(airport.monthly_cost / 1000).toFixed(0)}K/month</div>
                </div>
            `).join('');
            
            // Bind click events for mandatory selection
            grid.querySelectorAll('.airport-option').forEach(option => {
                option.addEventListener('click', (e) => {
                    const target = e.currentTarget;
                    const airportCode = target.getAttribute('data-airport-code');
                    const airportCost = target.getAttribute('data-airport-cost');
                    this.selectMandatoryBaseAirport(airportCode, airportCost);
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

    async selectMandatoryBaseAirport(airportCode, airportCost) {
        console.log('🏠 Selecting base airport:', airportCode, 'with cost:', airportCost);
        console.log('DEBUG: Type of airportCost before parseFloat:', typeof airportCost, 'value:', airportCost);
        const parsedCost = parseFloat(airportCost);
        console.log('DEBUG: Type of parsedCost after parseFloat:', typeof parsedCost, 'value:', parsedCost);
        try {
            const response = await fetch('/api/change_base_airport', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ airport_code: airportCode, monthly_cost: parsedCost })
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
        // Store airports for use by other functions
        this.AIRPORTS = airports;
        console.log(`📍 Loaded ${Object.keys(airports).length} airports from API`);
        console.log(`📍 DEBUG - First 10 airports:`, Object.keys(airports).slice(0, 10));
        console.log(`📍 DEBUG - ZUUU included?`, 'ZUUU' in airports);
        if ('ZUUU' in airports) {
            console.log(`📍 DEBUG - ZUUU coordinates:`, airports['ZUUU']);
        }
        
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
        console.log(`💰 Updating cash balance: $${economics.cash_balance.toLocaleString()}M (from economics.cash_balance: ${economics.cash_balance})`);
        cashBalanceElement.textContent = `$${Math.round(economics.cash_balance).toLocaleString()}M`;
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
        
        // Update premium points display
        const premiumPointsElement = document.getElementById('premium-points');
        if (premiumPointsElement) {
            const points = economics.premium_points || 0;
            const flights = economics.total_flights_completed || 0;
            const nextPointFlights = 1000 - (flights % 1000);
            premiumPointsElement.textContent = `${points} ⭐`;
            premiumPointsElement.title = `Premium Points: ${points} | Flights: ${flights} | Next point in ${nextPointFlights} flights`;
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

    async setTimeSpeed(speed) {
        // Skip cost for 1x speed (normal speed)
        if (speed === 1) {
            this.applyTimeSpeed(speed);
            return;
        }
        
        try {
            // Check current points before changing speed
            const economics = await this.fetchAPI('/api/economics');
            const points = economics.premium_points || 0;
            
            if (points < 1) {
                alert(`❌ Insufficient Premium Points!\n\nSpeed changes require 1 point but you only have ${points} points.\n\nEarn points by:\n• Completing 1000 flights = 1 point\n• Purchase points for $1B each`);
                
                // Reset dropdown to current speed
                const speedSelect = document.getElementById('time-speed');
                if (speedSelect) {
                    speedSelect.value = this.timeSpeed;
                }
                return;
            }
            
            // Confirm speed change with cost
            const confirmed = confirm(`⚡ Change Time Speed\n\nChange speed to ${speed}x for 1 Premium Point?\n\nYour Points: ${points}\nAfter Change: ${points - 1}\n\nNote: Returning to 1x speed is free`);
            
            if (!confirmed) {
                // Reset dropdown to current speed
                const speedSelect = document.getElementById('time-speed');
                if (speedSelect) {
                    speedSelect.value = this.timeSpeed;
                }
                return;
            }
            
            // Deduct point and apply speed
            const response = await fetch('/api/use_speed_point', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ new_speed: speed })
            });
            
            const data = await response.json();
            
            if (data.success) {
                console.log(`✅ Speed changed to ${speed}x for 1 point. Remaining: ${data.remaining_points}`);
                this.applyTimeSpeed(speed);
                
                // Refresh economics to show updated points
                this.loadEconomics();
            } else {
                alert(`❌ Speed change failed: ${data.message}`);
                
                // Reset dropdown to current speed
                const speedSelect = document.getElementById('time-speed');
                if (speedSelect) {
                    speedSelect.value = this.timeSpeed;
                }
            }
            
        } catch (error) {
            console.error('Error changing speed:', error);
            alert(`❌ Speed change failed: ${error.message}`);
            
            // Reset dropdown to current speed
            const speedSelect = document.getElementById('time-speed');
            if (speedSelect) {
                speedSelect.value = this.timeSpeed;
            }
        }
    }
    
    applyTimeSpeed(speed) {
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
        const tabContent = document.getElementById(`${tabName}-tab`);
        const tabButton = document.querySelector(`[data-tab="${tabName}"]`);
        
        if (tabContent) {
            tabContent.classList.add('active');
        } else {
            console.error(`❌ Tab content not found: ${tabName}-tab`);
        }
        
        if (tabButton) {
            tabButton.classList.add('active');
        } else {
            console.error(`❌ Tab button not found: [data-tab="${tabName}"]`);
        }
        
        // Load tab-specific data
        if (tabName === 'marketplace') {
            this.loadMarketplace();
        } else if (tabName === 'routes') {
            this.loadRoutesData();
        } else if (tabName === 'fleet') {
            // Use enhanced aircraft management system
            if (window.enhancedAircraftManager) {
                window.enhancedAircraftManager.loadEnhancedFleet();
            } else {
                // Fallback to legacy system if enhanced not available
                this.loadFleetData();
            }
        } else if (tabName === 'economics') {
            this.loadEconomics();
            // Ensure flight history is set up when economics tab is opened
            setTimeout(() => this.setupFlightHistoryPnL(), 100);
        }
    }

    // Helper function to parse price input in various formats
    parsePriceInput(input) {
        if (!input || typeof input !== 'string') return 0;
        
        const cleanInput = input.toString().toLowerCase().trim();
        
        // Handle formats like "444m", "50M", "100m"
        if (cleanInput.includes('m')) {
            const numberPart = parseFloat(cleanInput.replace(/[^\d.]/g, ''));
            return numberPart; // Already in millions
        }
        
        // Handle large numbers (assume they're in actual dollars)
        const numValue = parseFloat(cleanInput);
        if (numValue > 1000000) {
            return numValue / 1000000; // Convert to millions
        }
        
        // Handle small numbers (assume they're already in millions)
        return numValue;
    }

    async loadMarketplace(refresh = false) {
        console.log(`🛒 loadMarketplace() function called ${refresh ? '(with refresh)' : ''}`);
        const container = document.getElementById('marketplace-list');
        
        if (!container) {
            console.error('❌ Marketplace list container not found');
            return;
        }
        
        // Show loading message
        container.innerHTML = `<div class="loading-message"><i class="fas fa-spinner fa-spin"></i> ${refresh ? 'Generating new aircraft...' : 'Loading aircraft...'}</div>`;
        
        try {
            // Build query parameters
            const params = new URLSearchParams();
            
            if (refresh) {
                params.append('refresh', 'true');
            }
            
            // Get filter values from UI (if filter controls exist)
            try {
                const minPriceEl = document.getElementById('filter-min-price');
                const maxPriceEl = document.getElementById('filter-max-price');
                const minAgeEl = document.getElementById('filter-min-age');
                const maxAgeEl = document.getElementById('filter-max-age');
                const minRangeEl = document.getElementById('filter-min-range');
                const maxRangeEl = document.getElementById('filter-max-range');
                const manufacturerEl = document.getElementById('filter-manufacturer');
                const aircraftTypeEl = document.getElementById('filter-aircraft-type');
                
                if (minPriceEl && minPriceEl.value) params.append('min_price', this.parsePriceInput(minPriceEl.value));
                if (maxPriceEl && maxPriceEl.value) params.append('max_price', this.parsePriceInput(maxPriceEl.value));
                if (minAgeEl && minAgeEl.value) params.append('min_age', minAgeEl.value);
                if (maxAgeEl && maxAgeEl.value) params.append('max_age', maxAgeEl.value);
                if (minRangeEl && minRangeEl.value) params.append('min_range', minRangeEl.value);
                if (maxRangeEl && maxRangeEl.value) params.append('max_range', maxRangeEl.value);
                if (manufacturerEl && manufacturerEl.value) params.append('manufacturer', manufacturerEl.value);
                if (aircraftTypeEl && aircraftTypeEl.value) params.append('aircraft_type', aircraftTypeEl.value);
            } catch (filterError) {
                console.log('ℹ️ Filter controls not found or not ready, proceeding without filters');
            }
            
            const url = `/api/marketplace${params.toString() ? '?' + params.toString() : ''}`;
            console.log('📡 Fetching marketplace data from:', url);
            
            const aircraft = await this.fetchAPI(url);
            console.log('📊 Marketplace data received:', aircraft);
            
            if (!Array.isArray(aircraft)) {
                throw new Error(`Expected array, got ${typeof aircraft}`);
            }
            
            console.log(`✅ Found ${aircraft.length} aircraft in marketplace`);
            this.updateMarketplaceList(aircraft);
            
            // Show success message briefly
            const refreshBtn = document.getElementById('load-marketplace');
            if (refreshBtn) {
                const originalText = refreshBtn.innerHTML;
                refreshBtn.innerHTML = refresh ? '<i class="fas fa-check"></i> Refreshed!' : '<i class="fas fa-check"></i> Loaded!';
                refreshBtn.classList.add('btn-success');
                refreshBtn.classList.remove('btn-primary');
                setTimeout(() => {
                    refreshBtn.innerHTML = originalText;
                    refreshBtn.classList.remove('btn-success');
                    refreshBtn.classList.add('btn-primary');
                }, 2000);
            }
            
        } catch (error) {
            console.error('❌ Error loading marketplace:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                type: error.constructor.name
            });
            container.innerHTML = `
                <div class="error-message">
                    ❌ Error loading marketplace: ${error.message}<br>
                    <small>Check browser console for details</small><br>
                    <button onclick="tracker.loadMarketplace()" class="btn btn-primary" style="margin-top: 10px;">
                        <i class="fas fa-redo"></i> Try Again
                    </button>
                </div>
            `;
        }
    }

    updateMarketplaceList(aircraft) {
        const container = document.getElementById('marketplace-list');
        
        if (aircraft.length === 0) {
            container.innerHTML = '<div class="no-data">No aircraft available</div>';
            return;
        }

        container.innerHTML = aircraft.slice(0, 20).map((plane, index) => {
            const aircraftId = plane.id || `aircraft_${index}_${Date.now()}`;
            console.log(`🛩️ Aircraft ${index}:`, plane);
            const isA380 = plane.model === 'A380';
            const isA390 = plane.model === 'A390';
            const capacityText = isA390 ? '1M' : (plane.capacity >= 999999999 ? `${(plane.capacity / 1000000).toFixed(0)}M` : (plane.capacity || 220).toLocaleString());
            return `
            <div class="aircraft-item ${isA380 ? 'super-aircraft' : ''} ${isA390 ? 'ultra-aircraft' : ''}">
                <h5>${plane.model || 'A321'} ${isA380 ? '🌟' : ''} ${isA390 ? '🔥' : ''}</h5>
                <p><strong>Capacity:</strong> ${capacityText} passengers</p>
                <p><strong>Range:</strong> ${(plane.range || 3200).toLocaleString()} nm</p>
                <p><strong>Age:</strong> ${(plane.age || 0).toFixed(1)} years</p>
                <p class="price"><strong>Price:</strong> $${((plane.price || 100) * 1000000).toLocaleString()}.00</p>
                <div class="aircraft-actions">
                    ${isA390 ? `
                        <button class="btn btn-warning" onclick="tracker.purchasePremiumAircraft('${aircraftId}')" 
                                title="Ultra-Premium A390 - Purchase with 100 Premium Points">
                            ⭐ 100 Points
                        </button>
                        <div style="margin-top: 8px; font-size: 12px; color: #666;">
                            <strong>Premium Purchase:</strong> 100 points<br>
                            <em>Exclusive ultra-capacity aircraft</em>
                        </div>
                    ` : `
                        <button class="btn btn-success" onclick="tracker.purchaseAircraft('${aircraftId}', 'CASH')">
                            💰 Buy
                        </button>
                        <button class="btn btn-primary" onclick="tracker.purchaseAircraft('${aircraftId}', 'LEASE')">
                            📋 Lease
                        </button>
                    `}
                </div>
            </div>
        `;
        }).join('');
    }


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

    async purchasePremiumAircraft(aircraftId) {
        console.log(`⭐ Attempting to purchase premium aircraft with points: ${aircraftId}`);
        
        if (!aircraftId || aircraftId === 'undefined') {
            alert('❌ Invalid aircraft ID');
            return;
        }
        
        try {
            // First check if player has enough points
            const economics = await this.fetchAPI('/api/economics');
            const points = economics.premium_points || 0;
            
            if (points < 100) {
                alert(`❌ Insufficient Premium Points!\n\nYou need 100 points but only have ${points} points.\n\nEarn points by:\n• Completing 1000 flights = 1 point\n• Purchase points for $1B each`);
                return;
            }
            
            // Confirm purchase
            const confirmed = confirm(`🌟 Premium Aircraft Purchase\n\nPurchase A390 Ultra for 100 Premium Points?\n\nYour Points: ${points}\nAfter Purchase: ${points - 100}\n\nThis exclusive aircraft has:\n• 1M passenger capacity\n• 15,000nm range\n• Unlimited cargo capacity`);
            
            if (!confirmed) return;
            
            const requestData = { 
                aircraft_id: aircraftId, 
                financing_type: 'PREMIUM_POINTS'
            };
            console.log('📤 Premium purchase request:', requestData);
            
            const response = await fetch('/api/purchase_premium', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestData)
            });
            
            const data = await response.json();
            console.log('📥 Premium purchase response:', data);
            
            if (data.success) {
                alert(`✅ ${data.message}\n\n⭐ Points Used: 100\n⭐ Remaining Points: ${data.remaining_points}`);
                
                // Refresh marketplace and economics
                this.loadMarketplace(false);
                this.loadEconomics();
                
                // Load enhanced fleet if available
                if (typeof window.enhancedAircraftManager?.loadEnhancedFleet === 'function') {
                    window.enhancedAircraftManager.loadEnhancedFleet();
                }
            } else {
                alert(`❌ Premium purchase failed: ${data.message}`);
            }
        } catch (error) {
            console.error('❌ Premium purchase error:', error);
            alert(`❌ Premium purchase failed: ${error.message}`);
        }
    }

    updateAircraft(data) {
        // Always store current flights regardless of mode
        if (data.flights) {
            this.currentFlights = data.flights;
        }
        
        // Store parked aircraft data
        if (data.parked_aircraft) {
            console.log('📡 DEBUG - Received parked aircraft data:', data.parked_aircraft);
            this.parkedAircraft = data.parked_aircraft;
        } else {
            console.log('📡 DEBUG - No parked_aircraft field in data:', Object.keys(data));
        }
        
        if (this.isGlobeMode && this.globeLayer3D) {
            this.updateGlobeAircraft(data);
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
                // Handle edge wrapping for trans-Pacific flights
                const wrappedPosition = this.handleAircraftEdgeWrapping(flight);
                
                if (wrappedPosition) {
                    // Update existing marker position with edge wrapping
                    existingMarker.setLatLng([wrappedPosition.lat, wrappedPosition.lon]);
                    
                    // Make sure marker is visible
                    if (!this.map.hasLayer(existingMarker)) {
                        existingMarker.addTo(this.map);
                    }
                } else {
                    // Aircraft is crossing edge - hide it temporarily
                    if (this.map.hasLayer(existingMarker)) {
                        this.map.removeLayer(existingMarker);
                    }
                    return; // Skip icon update for this flight
                }
                
                // Update icon rotation
                const planeIcon = L.divIcon({
                    className: 'aircraft-marker',
                    html: `<i class="fas fa-plane" style="color: ${color}; font-size: 16px; transform: rotate(${cssRotation}deg);"></i>`,
                    iconSize: [20, 20],
                    iconAnchor: [10, 10]
                });
                existingMarker.setIcon(planeIcon);
            } else {
                // Handle edge wrapping for new markers
                const wrappedPosition = this.handleAircraftEdgeWrapping(flight);
                
                if (wrappedPosition) {
                    // Create new marker with edge wrapping
                    const planeIcon = L.divIcon({
                        className: 'aircraft-marker',
                        html: `<i class="fas fa-plane" style="color: ${color}; font-size: 16px; transform: rotate(${cssRotation}deg);"></i>`,
                        iconSize: [20, 20],
                        iconAnchor: [10, 10]
                    });
                    
                    const marker = L.marker([wrappedPosition.lat, wrappedPosition.lon], {
                        icon: planeIcon
                    }).addTo(this.map);

                    marker.on('click', () => {
                        console.log('🖱️ Aircraft clicked - flight data:', flight);
                        this.showInfoPanel('aircraft', flight);
                    });

                    this.aircraftMarkers.set(flight.id, marker);
                } else {
                    // Aircraft is crossing edge - don't create marker yet
                    return; // Skip this flight
                }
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


    toggle2DMapMode() {
        console.log('🗺️ Switching to 2D map mode...');
        
        this.isGlobeMode = false;
        
        // Show 2D map, hide globe viewer, respect legend toggle preference
        document.getElementById('map').style.display = 'block';
        document.getElementById('globe-flight-viewer').style.display = 'none';
        // Legend visibility controlled by user toggle preference, not automatically shown
        
        // Toggle button visibility
        document.getElementById('toggle-globe-mode').style.display = 'inline-block';
        document.getElementById('toggle-2d-map').style.display = 'none';
        
        console.log('✅ 2D map mode activated');
    }

    async toggleGlobeFlightMode() {
        console.log('🌍 Switching to Globe Flight mode...');
        
        // Set mode flags first
        this.isGlobeMode = true;
        
        // Always update UI regardless of globe initialization success
        // Hide 2D map, show globe viewer, respect legend toggle preference
        document.getElementById('map').style.display = 'none';
        document.getElementById('globe-flight-viewer').style.display = 'block';
        // Legend visibility controlled by user toggle preference, not automatically hidden
        
        // Toggle button visibility
        document.getElementById('toggle-globe-mode').style.display = 'none';
        document.getElementById('toggle-2d-map').style.display = 'inline-block';
        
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
        
        console.log('✅ Globe Flight mode activated');
    }


    async initGlobeMap() {
        try {
            console.log('🌍 Initializing Globe Flight Map...');
            
            // Check if MapTiler SDK is available
            if (typeof maptilersdk === 'undefined') {
                throw new Error('MapTiler SDK not loaded');
            }
            
            // Remove loading indicator
            const loadingElement = document.querySelector('.globe-loading');
            if (loadingElement) {
                loadingElement.remove();
            }
            
            // Configure MapTiler SDK with error checking
            if (maptilersdk.config) {
                maptilersdk.config.apiKey = this.maptilerApiKey;
            } else {
                console.warn('⚠️ MapTiler SDK config object not available');
            }
            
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
            if (typeof maptiler3d !== 'undefined') {
                this.globeLayer3D = new maptiler3d.Layer3D("globe-aircraft-layer");
                this.globeMap.addLayer(this.globeLayer3D);
            } else {
                console.warn('⚠️ MapTiler 3D SDK not loaded, 3D aircraft features disabled');
            }
            
            // Configure lighting exactly like tutorial
            if (this.globeLayer3D) {
                this.globeLayer3D.setAmbientLight({intensity: 2});
                this.globeLayer3D.addPointLight("point-light", {intensity: 30});
            }
            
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
        if (!this.globeLayer3D) return;

        // Remove loading indicator when we have real flights or parked aircraft
        const loadingElement = document.querySelector('.globe-loading');
        if (loadingElement && (data.flights?.length > 0 || this.parkedAircraft?.length > 0)) {
            loadingElement.remove();
        }
        
        // Early return if no data to process
        if ((!data.flights || data.flights.length === 0) && 
            (!this.parkedAircraft || this.parkedAircraft.length === 0)) {
            console.log('🌍 No aircraft to display in globe mode');
            return;
        }

        try {
            console.log(`🌍 GLOBE UPDATE: Processing ${data.flights?.length || 0} flying + ${this.parkedAircraft?.length || 0} parked aircraft - selectedFlight: ${this.selectedFlight}`);
            
            // DEBUG: Log parked aircraft data
            if (this.parkedAircraft && this.parkedAircraft.length > 0) {
                console.log('🏠 DEBUG - Parked aircraft data:', this.parkedAircraft);
                this.parkedAircraft.forEach(aircraft => {
                    console.log(`🏠 DEBUG - Aircraft ${aircraft.id}: location=${aircraft.location || aircraft.current_airport}, state=${aircraft.state}`);
                });
            } else {
                console.log('🏠 DEBUG - No parked aircraft data available');
                console.log('🏠 DEBUG - Current this.parkedAircraft:', this.parkedAircraft);
                console.log('🏠 DEBUG - Type of this.parkedAircraft:', typeof this.parkedAircraft);
                console.log('🏠 DEBUG - Is array?', Array.isArray(this.parkedAircraft));
            }
            
            // Update flying aircraft
            if (data.flights) {
                for (const flight of data.flights) {
                    const aircraftId = `globe-aircraft-${flight.id}`;
                    console.log(`🌍 PROCESSING: Flight ID ${flight.id} -> Aircraft ID ${aircraftId}`);
                    
                    // Validate flight coordinates
                    if (!flight.lat || !flight.lon || 
                        isNaN(flight.lat) || isNaN(flight.lon)) {
                        console.warn(`⚠️ Invalid coordinates for flight ${flight.id}: [${flight.lon}, ${flight.lat}]`);
                        continue;
                    }
                    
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
                        
                        if (this.globeLayer3D) {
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
                        }
                        
                        // 📹 AUTO-ZOOM: Adjust camera zoom to maintain aircraft visibility
                        this.autoZoomForAircraft(flight, cameraZoom);
                        
                        this.aircraft3DModels.set(aircraftId, {
                            flight: flight,
                            lastUpdate: Date.now()
                        });
                        
                        console.log(`✈️ Added flying aircraft ${flight.id} to globe at ${flight.lat}, ${flight.lon}`);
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
                        if (this.globeLayer3D) {
                            this.globeLayer3D.modifyMesh(aircraftId, {
                                lngLat: [flight.lon, flight.lat],
                                heading: globeHeading,
                                scale: scale, // Dynamic scale based on altitude
                                altitude: visualAltitude // Realistic altitude for 3D positioning
                            });
                        }
                        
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
            }

            // Update parked aircraft
            if (this.parkedAircraft && Array.isArray(this.parkedAircraft)) {
                console.log(`🏠 DEBUG - Processing ${this.parkedAircraft.length} parked aircraft for globe display`);
                
                for (const aircraft of this.parkedAircraft) {
                    const aircraftId = `globe-parked-${aircraft.id}`;
                    console.log(`🏠 DEBUG - Processing parked aircraft: ${aircraft.id} -> ${aircraftId}`);
                    
                    // Get airport coordinates
                    const airport = this.AIRPORTS[aircraft.location || aircraft.current_airport];
                    if (!airport) {
                        console.warn(`⚠️ Airport not found for parked aircraft ${aircraft.id}: ${aircraft.location || aircraft.current_airport}`);
                        console.log('🏠 DEBUG - Available airports count:', Object.keys(this.AIRPORTS).length);
                        console.log('🏠 DEBUG - Looking for airport:', aircraft.location || aircraft.current_airport);
                        console.log('🏠 DEBUG - Airport keys starting with Z:', Object.keys(this.AIRPORTS).filter(k => k.startsWith('Z')));
                        console.log('🏠 DEBUG - Sample airports:', Object.keys(this.AIRPORTS).slice(0, 10));
                        continue;
                    }
                    
                    console.log(`🏠 DEBUG - Airport found for ${aircraft.id}: ${aircraft.location || aircraft.current_airport} at [${airport.longitude || airport.lon}, ${airport.latitude || airport.lat}]`);
                    
                    // Validate coordinates (handle both lon/lat and longitude/latitude formats)
                    const longitude = airport.longitude || airport.lon;
                    const latitude = airport.latitude || airport.lat;
                    
                    if (!longitude || !latitude || isNaN(longitude) || isNaN(latitude)) {
                        console.warn(`⚠️ Invalid coordinates for airport ${aircraft.location || aircraft.current_airport}: [${longitude}, ${latitude}] (raw: ${JSON.stringify(airport)})`);
                        continue;
                    }
                    
                    // Check if parked aircraft already exists or if there's a transitioning flying aircraft
                    const existingAircraft = this.aircraft3DModels.has(aircraftId);
                    const transitioningFlying = this.aircraft3DModels.has(`globe-aircraft-${aircraft.id}`);
                    
                    if (!existingAircraft && !transitioningFlying) {
                        console.log(`🏠 DEBUG - Creating new parked aircraft ${aircraft.id} at ${aircraft.location || aircraft.current_airport}`);
                        
                        try {
                            console.log(`🏠 DEBUG - About to call addMeshFromURL for ${aircraftId} at [${longitude}, ${latitude}]`);
                            
                            if (this.globeLayer3D) {
                                await this.globeLayer3D.addMeshFromURL(
                                    aircraftId,
                                    "/static/models/aircraft/a340.glb", // Your local file
                                {
                                    lngLat: [longitude, latitude],
                                    heading: Math.random() * 360, // Random parking orientation
                                    scale: 10, // Airport-appropriate scale for parked aircraft
                                    altitude: 5, // On the ground at airport
                                    altitudeReference: maptiler3d.AltitudeReference.MEAN_SEA_LEVEL,
                                }
                            );
                            
                                console.log(`🏠 DEBUG - addMeshFromURL completed for ${aircraftId}`);
                                
                                this.aircraft3DModels.set(aircraftId, {
                                    aircraft: aircraft,
                                    isParked: true,
                                    location: airport,
                                    lastUpdate: Date.now()
                                });
                            }
                            
                            console.log(`✅ Successfully added parked aircraft ${aircraft.id} to globe at ${aircraft.location || aircraft.current_airport} [${longitude}, ${latitude}]`);
                            console.log(`🏠 DEBUG - Total aircraft in 3D models now:`, this.aircraft3DModels.size);
                        } catch (error) {
                            console.error(`❌ Error adding parked aircraft ${aircraft.id} to globe:`, error);
                            console.error(`❌ Error details:`, error.message, error.stack);
                        }
                    } else {
                        console.log(`🏠 DEBUG - Skipping aircraft ${aircraft.id}: existingAircraft=${existingAircraft}, transitioningFlying=${transitioningFlying}`);
                    }
                }
            }

            // Handle aircraft transitions and cleanup
            const currentFlightIds = new Set(data.flights?.map(f => `globe-aircraft-${f.id}`) || []);
            const currentParkedIds = new Set(this.parkedAircraft?.map(p => `globe-parked-${p.id}`) || []);
            
            for (const [aircraftId, aircraftData] of this.aircraft3DModels.entries()) {
                let shouldRemove = false;
                let shouldTransform = false;
                
                if (aircraftId.startsWith('globe-aircraft-') && !currentFlightIds.has(aircraftId)) {
                    // Check if this flying aircraft has become a parked aircraft
                    const aircraftNumber = aircraftId.replace('globe-aircraft-', '');
                    const correspondingParkedId = `globe-parked-${aircraftNumber}`;
                    
                    if (currentParkedIds.has(correspondingParkedId)) {
                        // Aircraft landed - transform from flying to parked
                        shouldTransform = true;
                        console.log(`🛬 Aircraft ${aircraftNumber} landed - transforming to parked state`);
                        
                        try {
                            // Find the parked aircraft data
                            const parkedAircraft = this.parkedAircraft?.find(p => p.id === aircraftNumber);
                            if (parkedAircraft) {
                                const airport = this.AIRPORTS[parkedAircraft.location || parkedAircraft.current_airport];
                                if (airport) {
                                    // Animate the aircraft landing at the airport
                                    console.log(`🛬 Aircraft ${aircraftNumber} landing at ${parkedAircraft.location || parkedAircraft.current_airport} - showing landing animation`);
                                    
                                    // Position aircraft at airport but slightly elevated for landing effect
                                    const landingLon = airport.longitude || airport.lon;
                                    const landingLat = airport.latitude || airport.lat;
                                    if (this.globeLayer3D) {
                                        this.globeLayer3D.modifyMesh(aircraftId, {
                                            lngLat: [landingLon, landingLat],
                                            heading: Math.random() * 360, // Random approach heading
                                            scale: 10, // Airport-appropriate scale for parked aircraft
                                            altitude: 500, // Low altitude for approach/landing
                                            altitudeReference: maptiler3d.AltitudeReference.MEAN_SEA_LEVEL,
                                        });
                                    }
                                    
                                    // Mark this aircraft for delayed removal (it will become parked in next cycle)
                                    this.aircraft3DModels.set(aircraftId, {
                                        ...aircraftData,
                                        transitioningToParked: true,
                                        landingAirport: airport,
                                        lastUpdate: Date.now()
                                    });
                                    
                                    shouldRemove = false; // Don't remove yet
                                    shouldTransform = false;
                                } else {
                                    console.warn(`⚠️ Airport not found for landing aircraft ${aircraftNumber}: ${parkedAircraft.location || parkedAircraft.current_airport}`);
                                    shouldRemove = true;
                                }
                            } else {
                                console.warn(`⚠️ Parked aircraft data not found for ${aircraftNumber}`);
                                shouldRemove = true;
                            }
                        } catch (error) {
                            console.error(`❌ Error transforming aircraft ${aircraftNumber} to parked:`, error);
                            shouldRemove = true;
                        }
                    } else {
                        // Aircraft truly disappeared (sold, etc.)
                        shouldRemove = true;
                    }
                } else if (aircraftId.startsWith('globe-parked-') && !currentParkedIds.has(aircraftId)) {
                    // Parked aircraft was sold or took off
                    shouldRemove = true;
                } else if (aircraftData.transitioningToParked) {
                    // Aircraft is transitioning to parked state - check if parked version exists
                    const aircraftNumber = aircraftId.replace('globe-aircraft-', '');
                    const correspondingParkedId = `globe-parked-${aircraftNumber}`;
                    
                    if (this.aircraft3DModels.has(correspondingParkedId)) {
                        // Parked version now exists, remove the transitioning flying version
                        shouldRemove = true;
                        console.log(`🏁 Removing transitioning aircraft ${aircraftNumber} - parked version now active`);
                    }
                }
                
                if (shouldRemove && !shouldTransform) {
                    try {
                        if (this.globeLayer3D) {
                            this.globeLayer3D.removeMesh(aircraftId);
                        }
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
                    // Use continuous following (preserves user zoom/pitch)
                    this.followFlightOnGlobe(updatedFlight, false);
                }
            }

        } catch (error) {
            console.error('❌ Error updating globe aircraft:', error);
        }
    }
    
    setupGlobeClickHandler() {
        console.log('✅ Globe click handlers setup');
    }
    
    followFlightOnGlobe(flight, initialSelection = false) {
        if (!flight || !this.globeMap) return;
        
        console.log(`📹 Following flight ${flight.id} on globe (initial: ${initialSelection})`);
        
        if (initialSelection) {
            // Only set zoom and pitch on initial selection
            this.globeMap.flyTo({
                center: [flight.lon, flight.lat],
                pitch: 45, // Less aggressive pitch
                zoom: 6,   // More reasonable zoom level
                duration: 1500
            });
        } else {
            // For continuous following, only update center position
            // Preserve user's current zoom and pitch settings
            this.globeMap.setCenter([flight.lon, flight.lat]);
        }
        
        // Store the followed flight for continued tracking
        this.followingFlight = flight;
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

    handleAircraftEdgeWrapping(flight) {
        // Handle aircraft edge wrapping for trans-Pacific flights
        const { lat, lon } = flight;
        
        let wrappedLon = lon;
        
        // Simple edge wrapping algorithm - only wrap at actual map edges
        // Don't use map viewport bounds to prevent position jumping on drag
        
        if (lon > 180) {
            // Aircraft past the eastern edge (International Date Line)
            wrappedLon = lon - 360;
            console.log(`🌏 EDGE WRAP: ${lon}° → ${wrappedLon}° (crossing date line east→west)`);
        } else if (lon < -180) {
            // Aircraft past the western edge
            wrappedLon = lon + 360;
            console.log(`🌏 EDGE WRAP: ${lon}° → ${wrappedLon}° (crossing date line west→east)`);
        }
        
        // Debug logging for edge cases
        if (Math.abs(lon) > 165) {
            console.log(`📍 Aircraft position: ${lat.toFixed(2)}°, ${lon.toFixed(2)}° → wrapped: ${wrappedLon.toFixed(2)}°`);
        }
        
        return { lat, lon: wrappedLon };
    }

    calculateCurvedPathHeading(lat1, lon1, lat2, lon2, progress) {
        // Calculate heading along curved path (tangent to the curve)
        // Handle trans-Pacific longitude wrapping for great circle routes
        let adjustedLon2 = lon2;
        
        // Fix trans-Pacific routes (KLAX to ZUUU, etc.)
        if (Math.abs(lon2 - lon1) > 180) {
            if (lon2 > lon1) {
                adjustedLon2 = lon2 - 360; // Going westward across Pacific
            } else {
                adjustedLon2 = lon2 + 360; // Going eastward across Pacific
            }
        }
        
        const deltaLat = lat2 - lat1;
        const deltaLon = adjustedLon2 - lon1;
        const distance = Math.sqrt(deltaLat * deltaLat + deltaLon * deltaLon);
        
        // For very short routes, use direct heading
        if (distance < 5) {
            let heading = Math.atan2(deltaLon, deltaLat) * 180 / Math.PI;
            if (heading < 0) heading += 360;
            return heading;
        }
        
        // Calculate curve parameters (same as route visualization)
        const midLat = (lat1 + lat2) / 2;
        const midLon = (lon1 + adjustedLon2) / 2;
        const curveOffset = Math.min(distance * 0.15, 15);
        const perpLat = -deltaLon * (curveOffset / distance);
        const perpLon = deltaLat * (curveOffset / distance);
        const controlLat = midLat + perpLat;
        const controlLon = midLon + perpLon;
        
        // Calculate tangent to curve at current progress
        const t = progress;
        
        // Derivative of Bezier curve for tangent direction
        const tangentLat = 2 * (1 - t) * (controlLat - lat1) + 2 * t * (lat2 - controlLat);
        const tangentLon = 2 * (1 - t) * (controlLon - lon1) + 2 * t * (adjustedLon2 - controlLon);
        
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
                        <div>Speed: ${flight.ground_speed || flight.speed || flight.groundspeed || 'N/A'} kt</div>
                        <div>Alt: ${flight.altitude || flight.altitude_ft || Math.round((flight.altitude_meters || 0) * 3.28084) || 'N/A'} ft</div>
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
            // Globe mode: follow flight (initial selection)
            this.followFlightOnGlobe(flight, true);
            console.log(`🌍 Focused on flight: ${flightId} in globe mode`);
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
            
            // Populate routes dropdown (if it exists)
            const routeSelect = document.getElementById('route-select');
            if (routeSelect) {
                routeSelect.innerHTML = '<option value="">Select Route</option>';
                
                routes.forEach(route => {
                    const option = document.createElement('option');
                    option.value = route.id;
                    option.textContent = `${route.departure_airport} → ${route.arrival_airport} (${route.distance_nm} nm)`;
                    routeSelect.appendChild(option);
                });
            }
            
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
                        ${aircraft.purchase_price ? `<p><strong>Value:</strong> $${(aircraft.purchase_price * 1000000).toLocaleString()}.00</p>` : ''}
                        ${aircraft.current_value ? `<p><strong>Current Value:</strong> $${(aircraft.current_value * 1000000).toLocaleString()}.00</p>` : ''}
                        ${aircraft.monthly_payment ? `<p><strong>Monthly Payment:</strong> $${(aircraft.monthly_payment * 1000).toLocaleString()}.00</p>` : ''}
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
            this.followingFlight = null; // Stop following
            console.log(`📹 FREE CAMERA: Deselected flight ${flightId}, camera is now free to move`);
        } else {
            // Select new flight - lock camera to this flight
            this.selectedFlight = flightId;
            console.log(`📹 CAMERA LOCKED: Selected flight ${flightId}, camera will follow this aircraft`);
            
            // Focus camera on the selected flight
            this.focusOnFlight(flightId);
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
            if (!routeSelect || !frequencyInput || !fareInput || !analysisDiv) {
                return; // Skip if elements don't exist
            }
            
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
        
        // Add event listeners (only if elements exist)
        if (routeSelect) {
            routeSelect.addEventListener('change', showAnalysis);
        }
        if (frequencyInput) {
            frequencyInput.addEventListener('input', showAnalysis);
        }
        if (fareInput) {
            fareInput.addEventListener('input', showAnalysis);
        }
        
        // Handle route assignment (prevent multiple event listeners)
        if (assignButton) {
            assignButton.removeEventListener('click', this.assignRoute);
            assignButton.addEventListener('click', () => {
                this.assignRoute();
            });
        }
        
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
            // 🅿️ PARKED: Aircraft is resting at airport - airport-sized scale on ground
            scale = 10; // Airport-appropriate size for parked aircraft
            visualAltitude = 5; // On the ground at airport
            cameraZoom = 20; // MAXIMUM ZOOM to see microscopic parked aircraft
            
            console.log(`🅿️ PARKED: scale=${scale} (ULTRA-MICROSCOPIC parked aircraft), alt=${visualAltitude}m, zoom=${cameraZoom}`);
            
        } else if (status === 'departing') {
            // 🛫 TAKEOFF: Aircraft starts TINY (realistic airplane size on runway) and gets BIGGER as it climbs towards space
            const takeoffProgress = Math.min(progress / 0.05, 1.0); // 0 to 1 during first 5%
            
            // Aircraft gets BIGGER as it climbs higher (closer to space camera perspective)
            scale = 10 + (90 * takeoffProgress); // 10 → 100 (size increase climbing to space)
            visualAltitude = 5 + (cruiseAltitudeMeters - 5) * takeoffProgress; // Climb from runway to cruise
            
            // 📹 AUTO-ZOOM: Zoom out as aircraft gets bigger to maintain apparent size
            cameraZoom = 20 - (10 * takeoffProgress); // 20 → 10 (zoom out as aircraft gets bigger)
            
            console.log(`🛫 TAKEOFF: progress=${(progress*100).toFixed(1)}%, scale=${scale.toFixed(1)} (tiny→big), alt=${visualAltitude.toFixed(0)}m, zoom=${cameraZoom.toFixed(1)}`);
            
        } else if (status === 'arriving') {
            // 🛬 LANDING: Aircraft starts BIG (high altitude, close to space camera) and gets TINY as it descends to runway
            const landingProgress = (progress - 0.95) / 0.05; // 0 to 1 during last 5%
            const safeLandingProgress = Math.max(0, Math.min(1, landingProgress));
            
            // Aircraft gets TINY as it descends farther from space camera (realistic space perspective!)
            scale = 100 - (90 * safeLandingProgress); // 100 → 10 (size decrease landing on runway)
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
        scale = Math.max(10, Math.min(150, scale)); // Allow appropriately sized aircraft on ground
        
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

    // AI route functions removed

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
        console.log(`🔍 Creating AI great circle route from:`, originCoords, 'to:', destCoords);
        
        // Validate input coordinates
        if (!originCoords || !destCoords || originCoords.length !== 2 || destCoords.length !== 2) {
            console.error(`❌ Invalid coordinates for AI curve:`, originCoords, destCoords);
            return [[0, 0], [0, 0]]; // Return fallback coordinates
        }
        
        // Use great circle route (same as aircraft flight paths) for realistic navigation
        const [lat1, lon1] = originCoords;
        const [lat2, lon2] = destCoords;
        
        console.log(`🔍 AI Great Circle route: (${lat1}, ${lon1}) → (${lat2}, ${lon2})`);
        
        // Generate points along great circle route
        const points = [];
        const distanceNm = this.calculateGreatCircleDistance(lat1, lon1, lat2, lon2);
        const numPoints = Math.max(20, Math.floor(distanceNm / 100)); // Point every ~100nm
        
        for (let i = 0; i <= numPoints; i++) {
            const progress = i / numPoints;
            const [lat, lon] = this.calculateGreatCirclePosition(lat1, lon1, lat2, lon2, progress);
            points.push([lat, lon]);
        }
        
        console.log(`✅ Created AI great circle route with ${points.length} points (${distanceNm}nm):`, points[0], '→', points[points.length-1]);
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
        // Use the same great circle calculation as aircraft flight paths for consistency
        const [lat1, lon1] = start;
        const [lat2, lon2] = end;
        
        // Generate points along great circle route (same as backend aircraft positioning)
        const points = [];
        const distanceNm = this.calculateGreatCircleDistance(lat1, lon1, lat2, lon2);
        const numPoints = Math.max(20, Math.floor(distanceNm / 100)); // Point every ~100nm
        
        for (let i = 0; i <= numPoints; i++) {
            const progress = i / numPoints;
            const [lat, lon] = this.calculateGreatCirclePosition(lat1, lon1, lat2, lon2, progress);
            points.push([lat, lon]);
        }
        
        return L.polyline(points, options);
    }

    calculateGreatCirclePosition(lat1, lon1, lat2, lon2, progress) {
        // JavaScript implementation matching the Python backend calculate_great_circle_position()
        
        // Convert degrees to radians
        const lat1Rad = lat1 * Math.PI / 180;
        const lon1Rad = lon1 * Math.PI / 180;
        const lat2Rad = lat2 * Math.PI / 180;
        const lon2Rad = lon2 * Math.PI / 180;
        
        // Handle longitude wrapping for trans-Pacific flights (choose shorter path)
        let dlon = lon2Rad - lon1Rad;
        if (Math.abs(dlon) > Math.PI) {
            if (dlon > 0) {
                dlon = dlon - 2 * Math.PI;
            } else {
                dlon = dlon + 2 * Math.PI;
            }
        }
        
        // Calculate great circle distance
        const greatCircleDistance = Math.acos(
            Math.sin(lat1Rad) * Math.sin(lat2Rad) + 
            Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.cos(Math.abs(dlon))
        );
        
        // For very short distances, use linear interpolation
        if (greatCircleDistance < 0.001) {
            const lat = lat1 + (lat2 - lat1) * progress;
            let lon = lon1 + (lon2 - lon1) * progress;
            
            // Handle longitude wrapping for display
            if (lon > 180) lon -= 360;
            else if (lon < -180) lon += 360;
            
            return [lat, lon];
        }
        
        // Spherical interpolation along great circle
        const A = Math.sin((1 - progress) * greatCircleDistance) / Math.sin(greatCircleDistance);
        const B = Math.sin(progress * greatCircleDistance) / Math.sin(greatCircleDistance);
        
        const x = A * Math.cos(lat1Rad) * Math.cos(lon1Rad) + B * Math.cos(lat2Rad) * Math.cos(lon2Rad);
        const y = A * Math.cos(lat1Rad) * Math.sin(lon1Rad) + B * Math.cos(lat2Rad) * Math.sin(lon2Rad);
        const z = A * Math.sin(lat1Rad) + B * Math.sin(lat2Rad);
        
        // Convert back to lat/lon in degrees
        const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) * 180 / Math.PI;
        const lon = Math.atan2(y, x) * 180 / Math.PI;
        
        return [lat, lon];
    }

    calculateGreatCircleDistance(lat1, lon1, lat2, lon2) {
        // Haversine formula for great circle distance in nautical miles
        const lat1Rad = lat1 * Math.PI / 180;
        const lon1Rad = lon1 * Math.PI / 180;
        const lat2Rad = lat2 * Math.PI / 180;
        const lon2Rad = lon2 * Math.PI / 180;
        
        const dlat = lat2Rad - lat1Rad;
        const dlon = lon2Rad - lon1Rad;
        
        const a = Math.sin(dlat/2)**2 + Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.sin(dlon/2)**2;
        const c = 2 * Math.asin(Math.sqrt(a));
        
        // Earth radius in nautical miles
        const distanceNm = 3440.065 * c;
        return distanceNm;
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
        
        // Load aircraft image - use generic aircraft image
        const aircraftModel = aircraft.model || aircraft.airframeIcao || 'A321';
        
        // Use a reliable generic aircraft image instead of external API
        image.src = 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=400&h=200&fit=crop';
        image.alt = `${aircraftModel} aircraft`;
        image.onload = () => {
            imageLoading.style.display = 'none';
            image.style.display = 'block';
        };
        image.onerror = () => {
            // If even the fallback fails, hide image loading
            imageLoading.style.display = 'none';
            image.style.display = 'none';
        };
        
        // Generate details HTML based on aircraft type
        let detailsHTML = `<h4><i class="fas fa-plane"></i> Aircraft Information</h4>`;
        
        console.log('📊 Info panel aircraft data:', aircraft);
        
        if (aircraft.status) {
            // In-flight aircraft
            const compassHeading = ((aircraft.heading || 0) + 360) % 360;
            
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
                    <span class="info-detail-value">${aircraft.current_airport || aircraft.location || aircraft.departure_airport || 'N/A'}</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Aircraft Type:</span>
                    <span class="info-detail-value">${aircraft.model || 'Unknown'}</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Fuel Level:</span>
                    <span class="info-detail-value">${aircraft.fuel_gallons ? Math.round(aircraft.fuel_gallons) + ' gallons' : (aircraft.fuel_percent ? aircraft.fuel_percent.toFixed(1) + '%' : 'N/A')}</span>
                </div>
                <div class="info-detail-item">
                    <span class="info-detail-label">Condition:</span>
                    <span class="info-detail-value">${aircraft.condition_percent ? aircraft.condition_percent.toFixed(1) + '%' : 'N/A'}</span>
                </div>
            `;
        }
        
        details.innerHTML = detailsHTML;
    }

    hideInfoPanel() {
        document.getElementById('info-panel').style.display = 'none';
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
    async startFlightSimulator(cityName = 'Manhattan, NYC', longitude = -73.9851, latitude = 40.7589, altitude = 3000) {
        console.log(`🛩️ Starting Cesium Flight Simulator over ${cityName}...`);
        
        this.isCesiumMode = true;
        
        // Hide ALL elements for full screen flight simulator (with null checks)
        const elementsToHide = ['map', 'flight-3d-viewer', 'globe-flight-viewer', 'sidebar', 'header', 'legend'];
        elementsToHide.forEach(elementId => {
            const element = document.getElementById(elementId);
            if (element) {
                element.style.display = 'none';
            }
        });
        
        // Show flight simulator in full screen
        const cesiumElement = document.getElementById('cesium-flight-simulator');
        if (cesiumElement) {
            cesiumElement.style.display = 'block';
            cesiumElement.style.position = 'fixed';
            cesiumElement.style.top = '0';
            cesiumElement.style.left = '0';
            cesiumElement.style.width = '100vw';
            cesiumElement.style.height = '100vh';
            cesiumElement.style.zIndex = '9999';
        }
        
        // Initialize Cesium viewer if not already done
        if (!this.cesiumViewer) {
            await this.initCesiumViewer(cityName, longitude, latitude, altitude);
        } else {
            // Reinitialize the flight simulator with new city coordinates
            if (window.initTutorialFlightSimulator) {
                window.initTutorialFlightSimulator(this.cesiumViewer, cityName, longitude, latitude, altitude);
            } else {
                console.error('❌ Tutorial flight simulator function not found');
            }
        }
        
        console.log('✅ Cesium Flight Simulator activated');
    }

    async initCesiumViewer(cityName = 'Manhattan, NYC', longitude = -73.9851, latitude = 40.7589, altitude = 3000) {
        try {
            console.log('🌍 Initializing Cesium Viewer...');
            
            // Check if Cesium is available
            if (typeof Cesium === 'undefined') {
                throw new Error('Cesium library not loaded');
            }
            
            // Set Cesium Ion access token for Google services
            Cesium.Ion.defaultAccessToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiIxNmRkMTQ1Zi1hYzEyLTRjM2EtYjkwYi1hMWZhNDQwM2ZkODciLCJpZCI6OTAyNiwic2NvcGVzIjpbImFzciIsImdjIl0sImlhdCI6MTU1MzIzNjIyMX0.wTEQnUzRurGzzNiuaxaXl2QVPq1T5vY2LeCh_I4-RAc";

            // Create Cesium viewer optimized for Google Photorealistic 3D Tiles
            this.cesiumViewer = new Cesium.Viewer('cesium-container', {
                timeline: false,
                animation: false,
                sceneModePicker: false,
                baseLayerPicker: false,
                geocoder: Cesium.IonGeocodeProviderType.GOOGLE,
                // The globe does not need to be displayed since Photorealistic 3D Tiles include terrain
                globe: false,
                homeButton: false,
                navigationHelpButton: false,
                vrButton: false,
                fullscreenButton: false
            });
            
            // Enable rendering the sky atmosphere (required for photorealistic tiles)
            this.cesiumViewer.scene.skyAtmosphere.show = true;
            
            // Enable visual enhancements
            this.cesiumViewer.scene.postProcessStages.fxaa.enabled = true;

            // Add Google Photorealistic 3D Tiles (includes terrain and buildings)
            try {
                const tileset = await Cesium.createGooglePhotorealistic3DTileset({
                    // Only the Google Geocoder can be used with Google Photorealistic 3D Tiles
                    onlyUsingWithGoogleGeocoder: true,
                });
                this.cesiumViewer.scene.primitives.add(tileset);
                console.log(`✅ Google Photorealistic 3D Tiles loaded for ${cityName}`);
            } catch (error) {
                console.warn(`⚠️ Error loading Google Photorealistic 3D Tiles for ${cityName}:`, error);
                
                // Fallback to traditional terrain + OSM buildings
                try {
                    // Re-enable globe for traditional rendering
                    this.cesiumViewer.scene.globe.show = true;
                    
                    const terrainProvider = await Cesium.createWorldTerrainAsync({
                        requestWaterMask: true,
                        requestVertexNormals: true
                    });
                    this.cesiumViewer.terrainProvider = terrainProvider;
                    this.cesiumViewer.scene.globe.enableLighting = true;
                    this.cesiumViewer.scene.globe.depthTestAgainstTerrain = true;
                    
                    if (Cesium.createOsmBuildings) {
                        this.cesiumViewer.scene.primitives.add(Cesium.createOsmBuildings());
                        console.log(`✅ Fallback: Traditional terrain + OSM Buildings loaded for ${cityName}`);
                    }
                } catch (fallbackError) {
                    console.warn('⚠️ Fallback terrain loading also failed:', fallbackError);
                }
            }

            // Hide the loading indicator
            const loadingDiv = document.querySelector('.cesium-loading');
            if (loadingDiv) {
                loadingDiv.style.display = 'none';
            }

            // Initialize the tutorial flight simulator
            if (window.initTutorialFlightSimulator) {
                window.initTutorialFlightSimulator(this.cesiumViewer, cityName, longitude, latitude, altitude);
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
        
        // Exit full screen and restore all interface elements (with null checks)
        const cesiumElement = document.getElementById('cesium-flight-simulator');
        if (cesiumElement) {
            cesiumElement.style.display = 'none';
            cesiumElement.style.position = 'relative';
            cesiumElement.style.top = 'auto';
            cesiumElement.style.left = 'auto';
            cesiumElement.style.width = 'auto';
            cesiumElement.style.height = 'auto';
            cesiumElement.style.zIndex = 'auto';
        }
        
        // Restore all interface elements
        const elementsToRestore = [
            { id: 'map', display: 'block' },
            { id: 'sidebar', display: 'block' },
            { id: 'header', display: 'flex' },
            { id: 'legend', display: 'block' }
        ];
        
        elementsToRestore.forEach(item => {
            const element = document.getElementById(item.id);
            if (element) {
                element.style.display = item.display;
            }
        });
        
        // Restore correct map mode button visibility
        const globeBtn = document.getElementById('toggle-globe-mode');
        const mapBtn = document.getElementById('toggle-2d-map');
        if (globeBtn) globeBtn.style.display = 'inline-block';
        if (mapBtn) mapBtn.style.display = 'none';
        
        // Clean up cesium viewer if needed
        if (this.cesiumViewer) {
            this.cesiumViewer.destroy();
            this.cesiumViewer = null;
        }
        
        console.log('✅ Returned to main interface');
    }
    
    // AI Competition - removed completely
    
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
    // Make tracker globally available after initialization
    window.tracker = tracker;
    
    // Also add a global function for marketplace loading
    window.loadMarketplace = (refresh = false) => {
        if (tracker && tracker.loadMarketplace) {
            console.log(`🌐 Global loadMarketplace function called ${refresh ? '(with refresh)' : ''}`);
            tracker.loadMarketplace(refresh);
        } else {
            console.error('❌ Tracker not available for marketplace loading');
        }
    };
    
    // Global function to clear marketplace filters
    window.clearMarketplaceFilters = () => {
        console.log('🧹 Clearing marketplace filters');
        
        // Clear all filter inputs
        const filterElements = [
            'filter-min-price', 'filter-max-price',
            'filter-min-age', 'filter-max-age', 
            'filter-min-range', 'filter-max-range',
            'filter-manufacturer', 'filter-aircraft-type'
        ];
        
        filterElements.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.value = '';
            }
        });
        
        // Reload marketplace without filters
        if (tracker && tracker.loadMarketplace) {
            tracker.loadMarketplace(false);
        }
    };
    
    // Load airline name on startup
    loadAirlineName();
    
    // Initialize fleet navigation arrows
    initializeFleetNavigation();
    
    // Initialize tab navigation arrows
    initializeTabNavigation();
});

// ============ AIRLINE NAME FUNCTIONALITY ============
async function loadAirlineName() {
    try {
        const response = await fetch('/api/airline_name');
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('airline-name-text').textContent = data.airline_name;
        }
    } catch (error) {
        console.error('Error loading airline name:', error);
    }
}

async function editAirlineName() {
    const currentName = document.getElementById('airline-name-text').textContent;
    
    // Show the modal
    const modal = document.getElementById('airline-name-modal');
    const input = document.getElementById('airline-name-input');
    
    input.value = currentName;
    modal.style.display = 'block';
    
    // Focus on input and select text
    setTimeout(() => {
        input.focus();
        input.select();
    }, 100);
}

function closeAirlineNameModal() {
    document.getElementById('airline-name-modal').style.display = 'none';
}

async function saveAirlineName() {
    const newName = document.getElementById('airline-name-input').value.trim();
    const currentName = document.getElementById('airline-name-text').textContent;
    
    if (!newName) {
        alert('❌ Please enter an airline name');
        return;
    }
    
    if (newName === currentName) {
        closeAirlineNameModal();
        return;
    }
    
    try {
        const response = await fetch('/api/airline_name', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name: newName })
        });
        
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('airline-name-text').textContent = data.airline_name;
            closeAirlineNameModal();
            
            // Show success message with better formatting for Unicode
            const successMsg = `✅ Airline name updated to:\n"${data.airline_name}"`;
            alert(successMsg);
        } else {
            alert(`❌ Error: ${data.message}`);
        }
    } catch (error) {
        console.error('Error updating airline name:', error);
        alert('❌ Error updating airline name. Please try again.');
    }
}

// ============ FLEET NAVIGATION FUNCTIONALITY ============
function initializeFleetNavigation() {
    const fleetScrollUp = document.getElementById('fleet-scroll-up');
    const fleetScrollDown = document.getElementById('fleet-scroll-down');
    
    if (fleetScrollUp && fleetScrollDown) {
        fleetScrollUp.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent tab switch
            scrollFleetContent(-150);
        });
        
        fleetScrollDown.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent tab switch
            scrollFleetContent(150);
        });
        
        // Update arrow states when fleet tab content changes
        updateFleetNavigationState();
    }
}

function scrollFleetContent(deltaY) {
    const fleetContent = document.querySelector('#fleet .enhanced-aircraft-list, #fleet .fleet-list');
    
    if (fleetContent) {
        fleetContent.scrollBy({ top: deltaY, behavior: 'smooth' });
        setTimeout(updateFleetNavigationState, 100);
    }
}

function updateFleetNavigationState() {
    const fleetContent = document.querySelector('#fleet .enhanced-aircraft-list, #fleet .fleet-list');
    const scrollUpBtn = document.getElementById('fleet-scroll-up');
    const scrollDownBtn = document.getElementById('fleet-scroll-down');
    
    if (fleetContent && scrollUpBtn && scrollDownBtn) {
        const hasScroll = fleetContent.scrollHeight > fleetContent.clientHeight;
        const scrollTop = fleetContent.scrollTop;
        const scrollHeight = fleetContent.scrollHeight - fleetContent.clientHeight;
        
        if (hasScroll) {
            scrollUpBtn.disabled = scrollTop <= 0;
            scrollDownBtn.disabled = scrollTop >= scrollHeight;
            scrollUpBtn.style.opacity = scrollTop <= 0 ? '0.5' : '1';
            scrollDownBtn.style.opacity = scrollTop >= scrollHeight ? '0.5' : '1';
        } else {
            scrollUpBtn.disabled = true;
            scrollDownBtn.disabled = true;
            scrollUpBtn.style.opacity = '0.5';
            scrollDownBtn.style.opacity = '0.5';
        }
    }
}

// ============ TAB NAVIGATION FUNCTIONALITY ============
function initializeTabNavigation() {
    const tabsContainer = document.getElementById('tabs-container');
    const scrollLeftBtn = document.getElementById('tabs-scroll-left');
    const scrollRightBtn = document.getElementById('tabs-scroll-right');
    const leftArrows = document.getElementById('tabs-nav-left');
    const rightArrows = document.getElementById('tabs-nav-right');
    
    if (tabsContainer && scrollLeftBtn && scrollRightBtn) {
        scrollLeftBtn.addEventListener('click', () => {
            tabsContainer.scrollBy({ left: -120, behavior: 'smooth' });
            setTimeout(updateTabNavigationState, 200);
        });
        
        scrollRightBtn.addEventListener('click', () => {
            tabsContainer.scrollBy({ left: 120, behavior: 'smooth' });
            setTimeout(updateTabNavigationState, 200);
        });
        
        // Listen for scroll events to update arrow states
        tabsContainer.addEventListener('scroll', updateTabNavigationState);
        
        // Check if arrows are needed on resize
        window.addEventListener('resize', updateTabNavigationState);
        
        // Initial check
        setTimeout(updateTabNavigationState, 100);
    }
}

function updateTabNavigationState() {
    const tabsContainer = document.getElementById('tabs-container');
    const leftArrows = document.getElementById('tabs-nav-left');
    const rightArrows = document.getElementById('tabs-nav-right');
    const scrollLeftBtn = document.getElementById('tabs-scroll-left');
    const scrollRightBtn = document.getElementById('tabs-scroll-right');
    
    if (tabsContainer && leftArrows && rightArrows && scrollLeftBtn && scrollRightBtn) {
        const hasScroll = tabsContainer.scrollWidth > tabsContainer.clientWidth;
        const scrollLeft = tabsContainer.scrollLeft;
        const maxScrollLeft = tabsContainer.scrollWidth - tabsContainer.clientWidth;
        
        if (hasScroll) {
            leftArrows.style.display = 'flex';
            rightArrows.style.display = 'flex';
            
            // Update button states
            scrollLeftBtn.disabled = scrollLeft <= 0;
            scrollRightBtn.disabled = scrollLeft >= maxScrollLeft;
            
            // Update opacity
            scrollLeftBtn.style.opacity = scrollLeft <= 0 ? '0.5' : '1';
            scrollRightBtn.style.opacity = scrollLeft >= maxScrollLeft ? '0.5' : '1';
        } else {
            leftArrows.style.display = 'none';
            rightArrows.style.display = 'none';
        }
    }
}

// ============ GAME INSTRUCTIONS FUNCTIONALITY ============
function showGameInstructions() {
    alert(`✈️ VIRTUAL AIRLINE MANAGEMENT - GAME INSTRUCTIONS ✈️

🎯 OBJECTIVE (UPDATED):
Build and manage a global airline empire starting with $50M capital (reduced for realistic challenge). Purchase aircraft, hire crew, and operate profitable routes across 125 airports in 43 countries worldwide.

🛫 GETTING STARTED (NEW FEATURES):
1. Visit the AIRCRAFT MARKET tab - now unified with Used/New toggle buttons
2. Choose "Used Aircraft" for budget deals or "New Aircraft" for pristine condition
4. Navigate to FLEET tab and create flights using new country-first selection
5. Monitor your finances in the ECONOMICS tab - cash management is critical!

🌍 NEW: COUNTRY-FIRST AIRPORT SELECTION:
• Like Airline Manager 4: Select Country → Select Airport
• 125 airports organized by 43 countries across 8 continents
• Color-coded by region: Europe (blue), North America (yellow), Asia (red)
• Continent grouping: Europe, North America, Asia, Africa, South America, Oceania, Middle East

🛒 NEW: UNIFIED AIRCRAFT MARKET:
• Combined Used and New aircraft markets in single tab
• Toggle between "Used Aircraft" (second-hand deals) and "New Aircraft" (factory fresh)
• Advanced filtering by manufacturer (Airbus/Boeing), model, price range
• Used market: varied conditions and competitive prices
• New market: premium aircraft direct from manufacturers

✈️ AIRCRAFT-SPECIFIC CREW SYSTEM:
• Each aircraft type requires SPECIFIC certified crew
• A320 needs A320 Family Pilots & Cabin Crew
• A380 needs A380 Pilots & Cabin Crew (highest training costs)
• B777 needs B777 Family Pilots & Ground Crew
• Different aircraft = Different crew requirements & costs

👥 IMPROVED EMPLOYEE MANAGEMENT:
• Auto-Management analyzes your fleet and requests permission to hire
• Each request shows: Position, Justification, Costs, Fleet Analysis
• You approve or reject each hiring decision

💰 FINANCIAL MANAGEMENT (MORE CHALLENGING):
• Starting cash reduced to $50M - every decision matters!
• Monitor cash flow and aircraft profitability carefully
• Larger aircraft = Higher crew costs + More revenue potential
• Consider training costs when diversifying fleet
• Type-rating training ranges from $20K-$75K per pilot

🗺️ ENHANCED FLIGHT OPERATIONS:
• Create flights manually using country-first airport selection
• Choose from 7,715+ realistic commercial routes
• Monitor flight progress on real-time map with great circle paths
• Trans-Pacific routing with proper longitude wrapping
• Different viewing modes: 2D, 3D, Globe, Flight Simulator

🎮 CONTROLS:
• ⚡ Time Speed: Accelerate game time (up to 10,000x)
• 🗺️ Map Styles: Streets, Satellite, 3D Terrain, Globe
• ✈️ Flight Simulator: Full Cesium integration with WASD controls
• 🌍 Country Selection: Continental organization for easy navigation

💰 EXTREME BANKING SYSTEM (NEW!):
• NEVER borrow money unless absolutely necessary!
• Interest rate: 50% PER HOUR (not annual) - $1000 becomes $1500 in 1 hour
• Example: Borrow $100M → After 24 hours = $6.3 TRILLION debt!
• Bankruptcy trigger: >$1000M debt + $0 cash = AUTOMATIC GAME RESET
• Banking tab: Apply for loans, make payments, check bankruptcy status
• Pro tip: Only use loans for emergency aircraft purchases with immediate ROI

💡 STRATEGIC TIPS (UPDATED FOR $100B START + EXTREME BANKING):
• Start with 2-3 wide-body aircraft for high-revenue long-haul routes
• AVOID LOANS AT ALL COSTS - 50% hourly interest will bankrupt you instantly
• Focus on profitable transcontinental routes (LAX-LHR, JFK-NRT)
• Aircraft have no crew requirements - pure profit optimization
• Monitor cash flow constantly - bankruptcy happens FAST with loans
• Use the Economics tab to track flight profitability
• Sell unprofitable aircraft immediately to maintain liquidity

🎯 SUCCESS METRICS:
• Survive the initial cash crunch and achieve profitability
• Build sustainable positive cash flow before fleet expansion
• Master the new country-based airport selection system
• Expand to international routes across all 8 continents
• Achieve airline tycoon status with smart financial management

🆕 LATEST FEATURES SUMMARY:
• $100B starting capital for building aviation empire
• Enhanced Aircraft Management: Manual flight control with real-time tracking
• 66 major airports with great circle navigation and trans-Pacific wrapping
• EXTREME Banking System: 50% hourly interest + bankruptcy at >$1000M debt
• NO Employee Management: Aircraft operate without crew requirements
• Airport-specific aircraft values with regional pricing variations
• Real-time flight progress with cancellation capability
• Base airport selection with monthly costs and maintenance benefits

Good luck building your aviation empire! 🌍✈️`);
}

// Market switching function
function switchMarketType(marketType) {
    const usedBtn = document.getElementById('used-market-btn');
    const newBtn = document.getElementById('new-market-btn');
    const usedSection = document.getElementById('used-market-section');
    const newSection = document.getElementById('new-market-section');
    
    if (marketType === 'used') {
        // Show used market
        usedBtn.classList.add('active');
        usedBtn.classList.remove('btn-outline-primary');
        usedBtn.classList.add('btn-primary');
        
        newBtn.classList.remove('active');
        newBtn.classList.remove('btn-success');
        newBtn.classList.add('btn-outline-success');
        
        usedSection.style.display = 'block';
        newSection.style.display = 'none';
        
        // Auto-refresh used market if empty
        const marketplaceList = document.getElementById('marketplace-list');
        if (marketplaceList && marketplaceList.innerHTML.includes('Click "Refresh"')) {
            loadMarketplace(true);
        }
    } else if (marketType === 'new') {
        // Show new market
        newBtn.classList.add('active');
        newBtn.classList.remove('btn-outline-success');
        newBtn.classList.add('btn-success');
        
        usedBtn.classList.remove('active');
        usedBtn.classList.remove('btn-primary');
        usedBtn.classList.add('btn-outline-primary');
        
        usedSection.style.display = 'none';
        newSection.style.display = 'block';
        
        // Auto-load new aircraft if not loaded
        const marketGrid = document.getElementById('aircraft-market-grid');
        if (marketGrid && marketGrid.innerHTML.includes('Click "Load All Aircraft"')) {
            loadAllAircraft();
        }
    }
}

// Premium Points Purchase Function
async function purchasePremiumPoints() {
    try {
        // Get current economics data
        const response = await fetch('/api/economics');
        const economics = await response.json();
        
        const currentPoints = economics.premium_points || 0;
        const currentCash = economics.cash_balance || 0; // In millions
        const pointCost = 1000; // $1B = 1000M
        
        if (currentCash < pointCost) {
            alert(`❌ Insufficient Funds!\n\nYou need $${pointCost.toLocaleString()}M ($1B) but only have $${Math.round(currentCash).toLocaleString()}M.\n\nEarn more money through profitable flight operations!`);
            return;
        }
        
        // Ask how many points to buy
        const pointsToBuy = prompt(`💰 Purchase Premium Points\n\nHow many points would you like to buy?\n(1 point = $1B)\n\nYour Cash: $${Math.round(currentCash).toLocaleString()}M\nYour Points: ${currentPoints}`, '1');
        
        if (!pointsToBuy || pointsToBuy.trim() === '') return;
        
        const pointsNum = parseInt(pointsToBuy);
        if (isNaN(pointsNum) || pointsNum < 1 || pointsNum > 1000) {
            alert('❌ Please enter a valid number between 1 and 1000');
            return;
        }
        
        const totalCost = pointsNum * pointCost;
        
        if (currentCash < totalCost) {
            alert(`❌ Insufficient Funds!\n\nYou need $${(totalCost/1000).toLocaleString()}M but only have $${Math.round(currentCash).toLocaleString()}M.`);
            return;
        }
        
        // Confirm bulk purchase
        const confirmed = confirm(`💰 Purchase ${pointsNum} Premium Points\n\nTotal Cost: $${(totalCost/1000).toLocaleString()}M\n\nYour Cash: $${Math.round(currentCash).toLocaleString()}M\nAfter Purchase: $${Math.round(currentCash - totalCost/1000).toLocaleString()}M\n\nYour Points: ${currentPoints}\nAfter Purchase: ${currentPoints + pointsNum}`);
        
        if (!confirmed) return;
        
        // Make purchase
        const purchaseResponse = await fetch('/api/purchase_points', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ points: pointsNum })
        });
        
        const data = await purchaseResponse.json();
        
        if (data.success) {
            alert(`✅ ${data.message}\n\n💰 Spent: $${(data.cost/1000000).toLocaleString()}M\n⭐ Points Gained: ${pointsNum}\n⭐ Total Points: ${data.new_points}`);
            
            // Refresh economics display
            if (typeof tracker?.loadEconomics === 'function') {
                tracker.loadEconomics();
            }
        } else {
            alert(`❌ Purchase failed: ${data.message}`);
        }
        
    } catch (error) {
        console.error('Error purchasing premium points:', error);
        alert(`❌ Purchase failed: ${error.message}`);
    }
}

// Make functions globally available
window.editAirlineName = editAirlineName;
window.purchasePremiumPoints = purchasePremiumPoints;
window.loadAirlineName = loadAirlineName;
window.updateTabNavigationState = updateTabNavigationState;
window.showGameInstructions = showGameInstructions;
window.switchMarketType = switchMarketType;