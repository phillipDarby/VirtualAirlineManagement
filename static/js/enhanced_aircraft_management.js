/**
 * Enhanced Aircraft Management JavaScript
 * Handles manual flight control, base airport management, and detailed aircraft tracking
 */

class EnhancedAircraftManager {
    constructor() {
        this.playerProfile = null;
        this.aircraftList = [];
        this.baseAirports = [];
        this.activeFlights = [];
        this.selectedAircraft = null;
        this.airports = {};
        
        this.init();
    }
    
    init() {
        this.bindEventListeners();
        this.loadInitialData();
        this.setupSocketListeners();
        this.startAutoRefresh();
    }
    
    bindEventListeners() {
        // Base airport management
        document.getElementById('change-base-airport').addEventListener('click', () => {
            this.showBaseAirportModal();
        });
        
        // Flights tab click (active flights monitoring)
        document.querySelector('[data-tab="flights"]').addEventListener('click', () => {
            // Load initial data from API, then real-time updates will come via socket
            this.loadActiveFlights();
        });
        
        // Routes tab click (manual flight control)
        document.querySelector('[data-tab="routes"]').addEventListener('click', () => {
            this.loadRoutesTab();
        });
        
        // Fleet tab click (simplified fleet management)
        document.querySelector('[data-tab="fleet"]').addEventListener('click', () => {
            this.loadEnhancedFleet();
        });
        
        // Manual flight form submission
        document.getElementById('manual-flight-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createManualFlight();
        });
        
        // Clear flight form
        document.getElementById('clear-flight-form').addEventListener('click', () => {
            this.clearFlightForm();
        });
        
        // Aircraft selection change
        document.getElementById('flight-aircraft-select').addEventListener('change', () => {
            this.updateOriginAirports();
            this.updatePassengerCapacity();
            this.updateFlightAnalysis();
        });
        
        // Origin selection change
        document.getElementById('flight-origin-select').addEventListener('change', () => {
            this.updateFlightAnalysis();
        });
        
        // Destination selection change
        document.getElementById('flight-destination-select').addEventListener('change', () => {
            this.updateFlightAnalysis();
        });
        
        // Passenger/price changes
        document.getElementById('flight-passengers').addEventListener('input', () => {
            this.updateFlightAnalysis();
        });
        
        document.getElementById('flight-ticket-price').addEventListener('input', () => {
            this.updateFlightAnalysis();
        });
        
        // Route Memory & Bulk Operations
        document.getElementById('start-all-parked-flights').addEventListener('click', () => {
            this.startAllParkedFlights();
        });
        
        document.getElementById('show-parked-aircraft').addEventListener('click', () => {
            this.loadParkedAircraftWithRoutes();
        });
    }
    
    async loadRoutesTab() {
        try {
            // Load player profile for base airport display
            await this.loadPlayerProfile();
            this.updatePlayerProfileDisplay();
            
            // Load aircraft for flight creation
            await this.loadAircraftForFlights();
            
            // Load airports for origin/destination selection
            await this.loadAirportsForFlights();
            
            // Load available aircraft list
            await this.loadAvailableAircraftList();
            
        } catch (error) {
            console.error('Error loading routes tab:', error);
        }
    }
    
    async loadInitialData() {
        try {
            // Load player profile
            await this.loadPlayerProfile();
            
            // Load airports
            await this.loadAirports();
            
            // Load base airports
            await this.loadBaseAirports();
            
            // Update UI
            this.updatePlayerProfileDisplay();
            
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    }
    
    async loadPlayerProfile() {
        try {
            const response = await fetch('/api/player_profile');
            const data = await response.json();
            
            if (data.success) {
                this.playerProfile = data.profile;
            } else {
                console.error('Failed to load player profile:', data.message);
            }
        } catch (error) {
            console.error('Error loading player profile:', error);
        }
    }
    
    async loadAirports() {
        try {
            const response = await fetch('/api/airports');
            this.airports = await response.json();
        } catch (error) {
            console.error('Error loading airports:', error);
        }
    }
    
    async loadBaseAirports() {
        try {
            const response = await fetch('/api/base_airports');
            const data = await response.json();
            
            if (data.success) {
                this.baseAirports = data.airports;
            }
        } catch (error) {
            console.error('Error loading base airports:', error);
        }
    }
    
    async loadEnhancedFleet() {
        try {
            const response = await fetch('/api/enhanced_aircraft');
            const data = await response.json();
            
            if (data.success) {
                this.aircraftList = data.aircraft;
                this.renderEnhancedFleet();
                this.updateFleetSummary();
            } else {
                console.error('Failed to load enhanced fleet:', data.message);
            }
        } catch (error) {
            console.error('Error loading enhanced fleet:', error);
        }
    }
    
    updatePlayerProfileDisplay() {
        if (!this.playerProfile) return;
        
        // Update base airport display
        document.getElementById('current-base-airport').textContent = 
            this.playerProfile.base_airport;
        document.getElementById('base-airport-cost').textContent = 
            (this.playerProfile.base_airport_cost / 1000).toFixed(0) + 'K';
    }
    
    updateFleetSummary() {
        const totalAircraft = this.aircraftList.length;
        const parkedAircraft = this.aircraftList.filter(a => a.state === 'parked').length;
        const flyingAircraft = this.aircraftList.filter(a => a.state === 'flying').length;
        const averageFuel = totalAircraft > 0 ? 
            this.aircraftList.reduce((sum, a) => sum + a.fuel_percent, 0) / totalAircraft : 0;
        
        document.getElementById('total-aircraft').textContent = totalAircraft;
        document.getElementById('parked-aircraft').textContent = parkedAircraft;
        document.getElementById('flying-aircraft').textContent = flyingAircraft;
        document.getElementById('average-fuel').textContent = averageFuel.toFixed(1) + '%';
    }
    
    renderEnhancedFleet() {
        const fleetList = document.getElementById('fleet-list');
        if (!fleetList) return;
        
        if (this.aircraftList.length === 0) {
            fleetList.innerHTML = '<div class="no-data">No aircraft in your fleet. Visit the Marketplace to purchase aircraft.</div>';
            return;
        }
        
        fleetList.innerHTML = this.aircraftList.map(aircraft => this.createAircraftCard(aircraft)).join('');
        
        // Bind action buttons
        this.bindAircraftActions();
    }
    
    createAircraftCard(aircraft) {
        const stateClass = aircraft.state.toLowerCase();
        const statusClass = aircraft.state.toLowerCase();
        
        return `
            <div class="aircraft-card ${stateClass}" data-aircraft-id="${aircraft.id}">
                <div class="aircraft-header">
                    <div class="aircraft-title">
                        ${aircraft.registration} - ${aircraft.model}
                    </div>
                    <div class="aircraft-status ${statusClass}">
                        ${aircraft.state}
                    </div>
                </div>
                
                <div class="aircraft-stats">
                    <div class="stat-item">
                        <span class="stat-label">Location</span>
                        <span class="stat-value">${aircraft.current_airport}</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Fuel</span>
                        <span class="stat-value">${aircraft.fuel_percent}%</span>
                        <div class="fuel-bar">
                            <div class="fuel-fill" style="width: ${aircraft.fuel_percent}%"></div>
                        </div>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Condition</span>
                        <span class="stat-value">${aircraft.condition_percent.toFixed(1)}%</span>
                        <div class="condition-bar">
                            <div class="condition-fill" style="width: ${aircraft.condition_percent}%"></div>
                        </div>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Passengers</span>
                        <span class="stat-value">${aircraft.current_passengers}/${aircraft.passenger_capacity}</span>
                    </div>
                </div>
                
                <div class="aircraft-actions">
                    ${this.getAircraftActionButtons(aircraft)}
                </div>
            </div>
        `;
    }
    
    getAircraftActionButtons(aircraft) {
        const buttons = [];
        
        // Refuel button always available
        buttons.push(`
            <button class="btn btn-warning btn-refuel" data-aircraft-id="${aircraft.id}">
                <i class="fas fa-gas-pump"></i> Refuel
            </button>
        `);
        
        // Repair button always available
        buttons.push(`
            <button class="btn btn-info btn-repair" data-aircraft-id="${aircraft.id}">
                <i class="fas fa-wrench"></i> Repair
            </button>
        `);
        
        if (aircraft.state === 'parked') {
            
            buttons.push(`
                <button class="btn btn-danger btn-sell" data-aircraft-id="${aircraft.id}">
                    <i class="fas fa-dollar-sign"></i> Sell
                </button>
            `);
        } else if (aircraft.state === 'flying' && aircraft.current_flight_id) {
            buttons.push(`
                <button class="btn btn-warning btn-cancel-flight" data-flight-id="${aircraft.current_flight_id}">
                    <i class="fas fa-times"></i> Cancel Flight
                </button>
            `);
        }
        
        buttons.push(`
            <button class="btn btn-secondary btn-details" data-aircraft-id="${aircraft.id}">
                <i class="fas fa-info-circle"></i> Details
            </button>
        `);
        
        // Add note to direct users to Routes tab for flight creation
        if (aircraft.state === 'parked') {
            buttons.push(`
                <div class="flight-note">
                    <i class="fas fa-info-circle"></i> Create flights in the <strong>Routes</strong> tab
                </div>
            `);
        }
        
        return buttons.join('');
    }
    
    bindAircraftActions() {
        // Refuel buttons
        document.querySelectorAll('.btn-refuel').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const aircraftId = e.target.closest('button').dataset.aircraftId;
                this.refuelAircraft(aircraftId);
            });
        });
        
        // Repair buttons
        document.querySelectorAll('.btn-repair').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const aircraftId = e.target.closest('button').dataset.aircraftId;
                this.repairAircraft(aircraftId);
            });
        });
        
        // Sell buttons
        document.querySelectorAll('.btn-sell').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const aircraftId = e.target.closest('button').dataset.aircraftId;
                this.sellAircraft(aircraftId);
            });
        });
        
        // Cancel flight buttons
        document.querySelectorAll('.btn-cancel-flight').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const flightId = e.target.closest('button').dataset.flightId;
                this.cancelFlight(flightId);
            });
        });
        
        // Details buttons
        document.querySelectorAll('.btn-details').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const aircraftId = e.target.closest('button').dataset.aircraftId;
                this.showAircraftDetails(aircraftId);
            });
        });
    }
    
    showFlightCreationModal(preselectedAircraftId = null) {
        const modal = document.getElementById('flight-creation-modal');
        
        // Populate aircraft dropdown
        this.populateAircraftDropdown(preselectedAircraftId);
        
        // Populate airport dropdowns
        this.populateAirportDropdowns();
        
        modal.style.display = 'flex';
    }
    
    populateAircraftDropdown(preselectedAircraftId = null) {
        const select = document.getElementById('aircraft-select');
        const parkedAircraft = this.aircraftList.filter(a => a.state === 'parked');
        
        select.innerHTML = '<option value="">Select Aircraft...</option>';
        
        parkedAircraft.forEach(aircraft => {
            const option = document.createElement('option');
            option.value = aircraft.id;
            option.textContent = `${aircraft.registration} - ${aircraft.model} (${aircraft.current_airport})`;
            if (aircraft.id === preselectedAircraftId) {
                option.selected = true;
            }
            select.appendChild(option);
        });
    }
    
    populateAirportDropdowns() {
        const originSelect = document.getElementById('origin-select');
        const destinationSelect = document.getElementById('destination-select');
        
        const airportOptions = Object.entries(this.airports).map(([code, airport]) => {
            return `<option value="${code}">${code} - ${airport.name}, ${airport.city}</option>`;
        }).join('');
        
        originSelect.innerHTML = '<option value="">Select Origin Airport...</option>' + airportOptions;
        destinationSelect.innerHTML = '<option value="">Select Destination Airport...</option>' + airportOptions;
    }
    
    async createFlight() {
        const aircraftId = document.getElementById('aircraft-select').value;
        const origin = document.getElementById('origin-select').value;
        const destination = document.getElementById('destination-select').value;
        const passengers = parseInt(document.getElementById('passenger-count').value);
        const ticketPrice = parseFloat(document.getElementById('ticket-price').value);
        
        if (!aircraftId || !origin || !destination) {
            alert('Please fill in all required fields');
            return;
        }
        
        if (origin === destination) {
            alert('Origin and destination cannot be the same');
            return;
        }
        
        try {
            const response = await fetch('/api/create_flight', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    aircraft_id: aircraftId,
                    origin: origin,
                    destination: destination,
                    passengers: passengers,
                    ticket_price: ticketPrice
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                alert(`Flight created and started successfully! Your aircraft is now flying.`);
                this.closeFlightModal();
                this.loadEnhancedFleet(); // Refresh fleet display
            } else {
                alert(`Failed to create flight: ${data.message}`);
            }
        } catch (error) {
            console.error('Error creating flight:', error);
            alert('Error creating flight. Please try again.');
        }
    }
    
    async startFlight(flightId) {
        try {
            const response = await fetch('/api/start_flight', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ flight_id: flightId })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.loadEnhancedFleet(); // Refresh fleet display
                return true;
            } else {
                console.error(`Failed to start flight: ${data.message}`);
                return false;
            }
        } catch (error) {
            console.error('Error starting flight:', error);
            return false;
        }
    }
    
    async cancelFlight(flightId) {
        if (!confirm('Are you sure you want to cancel this flight? The aircraft will return to its origin.')) {
            return;
        }
        
        try {
            const response = await fetch('/api/cancel_flight', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ flight_id: flightId })
            });
            
            const data = await response.json();
            
            if (data.success) {
                alert('Flight cancelled successfully!');
                this.loadEnhancedFleet(); // Refresh fleet display
            } else {
                alert(`Failed to cancel flight: ${data.message}`);
            }
        } catch (error) {
            console.error('Error cancelling flight:', error);
            alert('Error cancelling flight. Please try again.');
        }
    }
    
    async refuelAircraft(aircraftId) {
        const aircraft = this.aircraftList.find(a => a.id === aircraftId);
        if (!aircraft) return;
        
        const maxFuel = aircraft.fuel_capacity - aircraft.fuel_gallons;
        const fuelAmount = prompt(`How many gallons of fuel to add? (Max: ${maxFuel.toFixed(0)} gallons)\nCost: $6 per gallon`);
        
        if (!fuelAmount || isNaN(fuelAmount) || fuelAmount <= 0) return;
        
        const fuelToAdd = Math.min(parseFloat(fuelAmount), maxFuel);
        
        try {
            const response = await fetch('/api/refuel_aircraft', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    aircraft_id: aircraftId,
                    fuel_amount: fuelToAdd
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                alert(`Aircraft refueled with ${fuelToAdd} gallons!`);
                this.loadEnhancedFleet(); // Refresh fleet display
            } else {
                alert(`Failed to refuel aircraft: ${data.message}`);
            }
        } catch (error) {
            console.error('Error refueling aircraft:', error);
            alert('Error refueling aircraft. Please try again.');
        }
    }
    
    async repairAircraft(aircraftId) {
        const aircraft = this.aircraftList.find(a => a.id === aircraftId);
        if (!aircraft) return;
        
        const currentCondition = aircraft.condition_percent || 100;
        if (currentCondition >= 99.9) {
            alert('Aircraft is already in excellent condition!');
            return;
        }
        
        // Calculate estimated repair cost (1% of aircraft value per 1% condition)
        const conditionToRepair = 100 - currentCondition;
        const estimatedCost = (aircraft.current_value || 50000000) * 0.01 * (conditionToRepair / 100);
        
        const targetCondition = prompt(
            `Current condition: ${currentCondition.toFixed(1)}%\n` +
            `Estimated cost to repair to 100%: $${estimatedCost.toLocaleString()}\n\n` +
            `Enter target condition (${currentCondition.toFixed(1)} - 100):`
        );
        
        if (!targetCondition || isNaN(targetCondition)) return;
        
        const target = Math.max(currentCondition, Math.min(100, parseFloat(targetCondition)));
        
        try {
            const response = await fetch('/api/repair_aircraft', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    aircraft_id: aircraftId,
                    target_condition: target
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                alert(`${data.message}`);
                this.loadEnhancedFleet(); // Refresh fleet display
            } else {
                alert(`Failed to repair aircraft: ${data.message}`);
            }
        } catch (error) {
            console.error('Error repairing aircraft:', error);
            alert('Error repairing aircraft. Please try again.');
        }
    }
    
    async sellAircraft(aircraftId) {
        const aircraft = this.aircraftList.find(a => a.id === aircraftId);
        if (!aircraft) return;
        
        // Get selling price first
        try {
            const priceResponse = await fetch(`/api/aircraft_selling_price/${aircraftId}/${aircraft.current_airport}`);
            const priceData = await priceResponse.json();
            
            if (!priceData.success) {
                alert('Error getting selling price');
                return;
            }
            
            const sellingPrice = priceData.selling_price;
            
            if (!confirm(`Sell ${aircraft.registration} for $${sellingPrice.toLocaleString()}.00?`)) {
                return;
            }
            
            const response = await fetch('/api/enhanced_sell_aircraft', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ aircraft_id: aircraftId })
            });
            
            const data = await response.json();
            
            if (data.success) {
                alert(data.message);
                this.loadEnhancedFleet(); // Refresh fleet display
            } else {
                alert(`Failed to sell aircraft: ${data.message}`);
            }
        } catch (error) {
            console.error('Error selling aircraft:', error);
            alert('Error selling aircraft. Please try again.');
        }
    }
    
    showAircraftDetails(aircraftId) {
        // This would show detailed aircraft information
        // For now, just show basic info
        const aircraft = this.aircraftList.find(a => a.id === aircraftId);
        if (!aircraft) return;
        
        alert(`Aircraft Details:\n\nRegistration: ${aircraft.registration}\nModel: ${aircraft.model}\nState: ${aircraft.state}\nLocation: ${aircraft.current_airport}\nFuel: ${aircraft.fuel_percent}%\nCondition: ${aircraft.condition_percent.toFixed(1)}%`);
    }
    
    async showBaseAirportModal() {
        // Ensure base airports are loaded
        if (!this.baseAirports || this.baseAirports.length === 0) {
            await this.loadBaseAirports();
        }
        
        const modal = document.getElementById('base-airport-modal');
        const grid = document.getElementById('airport-grid');
        
        if (!this.baseAirports || this.baseAirports.length === 0) {
            grid.innerHTML = '<div class="no-data">No base airports available</div>';
            modal.style.display = 'block';
            return;
        }
        
        // Populate airport grid with IATA codes prominently displayed
        grid.innerHTML = this.baseAirports.map(airport => `
            <div class="airport-option" data-airport-code="${airport.airport_code}">
                <div class="airport-name">
                    <span class="iata-code">${airport.iata_code || 'N/A'}</span>
                    <span class="icao-code">(${airport.airport_code})</span>
                </div>
                <div class="airport-location">${airport.display_name || airport.description}</div>
                <div class="airport-cost">$${(airport.monthly_cost / 1000).toFixed(0)}K/month</div>
                <div class="airport-details">
                    <small>🏢 ${airport.city || 'Unknown'}, ${airport.country || 'Unknown'}</small>
                </div>
            </div>
        `).join('');
        
        // Bind click events
        grid.querySelectorAll('.airport-option').forEach(option => {
            option.addEventListener('click', () => {
                const airportCode = option.dataset.airportCode;
                this.changeBaseAirport(airportCode);
            });
        });
        
        modal.style.display = 'flex';
    }
    
    async changeBaseAirport(airportCode) {
        // Find the airport's monthly cost from loaded base airports
        const airport = this.baseAirports.find(a => a.airport_code === airportCode);
        if (!airport) {
            alert('Airport data not found. Please try again.');
            return;
        }
        
        const airportDisplay = airport.iata_code ? `${airport.iata_code} (${airportCode})` : airportCode;
        if (!confirm(`Change base airport to ${airportDisplay}? This will cost $${(airport.monthly_cost / 1000).toFixed(0)}K monthly.`)) {
            return;
        }
        
        try {
            const response = await fetch('/api/change_base_airport', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                    airport_code: airportCode,
                    monthly_cost: airport.monthly_cost
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                alert(data.message);
                this.closeBaseAirportModal();
                this.loadPlayerProfile(); // Refresh profile
                this.updatePlayerProfileDisplay();
            } else {
                alert(`Failed to change base airport: ${data.message}`);
            }
        } catch (error) {
            console.error('Error changing base airport:', error);
            alert('Error changing base airport. Please try again.');
        }
    }
    
    setupSocketListeners() {
        // Wait for aircraftTracker to be initialized, then set up socket listeners
        const checkSocket = () => {
            if (typeof window.aircraftTracker !== 'undefined' && window.aircraftTracker.socket) {
                const socket = window.aircraftTracker.socket;
                
                // Listen for aircraft updates and display active flights
                socket.on('aircraft_update', (data) => {
                    if (data.flights) {
                        // Update active flights if on flights tab (all flights are now unified)
                        if (document.querySelector('[data-tab="flights"]').classList.contains('active')) {
                            this.activeFlights = data.flights.map(flight => ({
                                id: flight.id,
                                flight_number: flight.flight_number,
                                origin_airport: flight.departure_airport || flight.origin,
                                destination_airport: flight.arrival_airport || flight.destination,
                                progress_percent: flight.progress,
                                status: flight.status,
                                aircraft_registration: flight.registration,
                                route: flight.route,
                                ground_speed: flight.ground_speed,
                                altitude: flight.altitude
                            }));
                            this.displayActiveFlights();
                        }
                    }
                });
                
                console.log('✅ Enhanced Aircraft Manager: Socket listeners established');
            } else {
                // Retry after 500ms if aircraftTracker not ready yet
                setTimeout(checkSocket, 500);
            }
        };
        
        // Start checking for socket availability
        checkSocket();
    }
    
    startAutoRefresh() {
        // Refresh enhanced fleet every 30 seconds
        setInterval(() => {
            if (document.querySelector('[data-tab="fleet"]').classList.contains('active')) {
                this.loadEnhancedFleet();
            }
            
            // Refresh routes tab (manual flight control) - reduced frequency since we have sockets
            if (document.querySelector('[data-tab="routes"]').classList.contains('active')) {
                this.loadAvailableAircraftList(); // Still need API for aircraft list
            }
        }, 30000);
        
        // Refresh player profile every 60 seconds
        setInterval(() => {
            this.loadPlayerProfile();
            this.updatePlayerProfileDisplay();
        }, 60000);
    }
    
    // Modal close functions
    closeFlightModal() {
        document.getElementById('flight-creation-modal').style.display = 'none';
    }
    
    closeBaseAirportModal() {
        document.getElementById('base-airport-modal').style.display = 'none';
    }
    
    // Routes Tab Methods
    async loadAircraftForFlights() {
        try {
            const response = await fetch('/api/enhanced_aircraft');
            const data = await response.json();
            
            if (data.success) {
                this.aircraftList = data.aircraft;
                this.populateAircraftSelect();
            } else {
                console.error('Enhanced aircraft API failed, trying to sync data...');
                // Try to sync owned aircraft to enhanced table
                await this.syncOwnedAircraftToEnhanced();
                // Retry enhanced aircraft API
                const retryResponse = await fetch('/api/enhanced_aircraft');
                const retryData = await retryResponse.json();
                if (retryData.success) {
                    this.aircraftList = retryData.aircraft;
                    this.populateAircraftSelect();
                }
            }
        } catch (error) {
            console.error('Error loading aircraft for flights:', error);
        }
    }
    
    async syncOwnedAircraftToEnhanced() {
        try {
            // This is a workaround to sync owned_aircraft to aircraft table
            const response = await fetch('/api/sync_owned_aircraft', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            
            if (response.ok) {
                console.log('Successfully synced owned aircraft to enhanced table');
            }
        } catch (error) {
            console.error('Error syncing owned aircraft:', error);
        }
    }
    
    async loadAirportsForFlights() {
        try {
            const response = await fetch('/api/airports');
            const data = await response.json();
            
            if (data.success) {
                this.airports = data.airports;
                // Load country-organized airports for enhanced selection
                await this.loadAirportsByCountry();
            }
        } catch (error) {
            console.error('Error loading airports for flights:', error);
        }
    }
    
    async populateAircraftSelect() {
        const select = document.getElementById('flight-aircraft-select');
        select.innerHTML = '<option value="">Select Aircraft</option>';
        
        // Only show parked aircraft
        const parkedAircraft = this.aircraftList.filter(aircraft => aircraft.state === 'parked');
        
        parkedAircraft.forEach(aircraft => {
            const option = document.createElement('option');
            option.value = aircraft.id;
            option.textContent = `${aircraft.registration} (${aircraft.model}) - ${aircraft.current_airport}`;
            // Store passenger capacity as data attribute for dynamic updates
            option.dataset.passengerCapacity = aircraft.passenger_capacity;
            select.appendChild(option);
        });
    }
    
    updateOriginAirports() {
        const aircraftSelect = document.getElementById('flight-aircraft-select');
        const originSelect = document.getElementById('flight-origin-select');
        
        originSelect.innerHTML = '<option value="">Select Origin</option>';
        
        if (aircraftSelect.value) {
            const selectedAircraft = this.aircraftList.find(a => a.id === aircraftSelect.value);
            if (selectedAircraft) {
                const option = document.createElement('option');
                option.value = selectedAircraft.current_airport;
                option.textContent = selectedAircraft.current_airport;
                option.selected = true;
                originSelect.appendChild(option);
            }
        }
    }
    
    updatePassengerCapacity() {
        const aircraftSelect = document.getElementById('flight-aircraft-select');
        const passengersInput = document.getElementById('flight-passengers');
        
        if (aircraftSelect.value) {
            const selectedAircraft = this.aircraftList.find(a => a.id === aircraftSelect.value);
            if (selectedAircraft) {
                // Update passenger input max to match aircraft capacity
                passengersInput.max = selectedAircraft.passenger_capacity;
                
                // Set default to 80% capacity
                const defaultPassengers = Math.floor(selectedAircraft.passenger_capacity * 0.8);
                passengersInput.value = defaultPassengers;
                
                // Update the placeholder to show capacity
                passengersInput.placeholder = `Max: ${selectedAircraft.passenger_capacity}`;
                
                console.log(`Updated passenger capacity for ${selectedAircraft.model}: max ${selectedAircraft.passenger_capacity}`);
            }
        } else {
            // Reset to default when no aircraft selected
            passengersInput.max = 220;
            passengersInput.value = 150;
            passengersInput.placeholder = '';
        }
    }
    
    async loadAirportsByCountry() {
        try {
            const response = await fetch('/api/airports_by_country');
            const data = await response.json();
            
            if (data.success) {
                this.airportsByCountry = data.airports_by_country;
                this.populateCountrySelects();
                console.log(`✈️ Loaded ${data.total_airports} airports from ${data.total_countries} countries`);
            } else {
                console.error('Failed to load airports by country:', data.message);
                // Fallback to original system
                this.populateDestinationSelect();
            }
        } catch (error) {
            console.error('Error loading airports by country:', error);
            // Fallback to original system
            this.populateDestinationSelect();
        }
    }

    populateCountrySelects() {
        const originCountrySelect = document.getElementById('flight-origin-country-select');
        const destinationCountrySelect = document.getElementById('flight-destination-country-select');
        
        if (!this.airportsByCountry) {
            console.warn('No airports by country data available');
            return;
        }
        
        // Clear existing options
        originCountrySelect.innerHTML = '<option value="">Select Country</option>';
        destinationCountrySelect.innerHTML = '<option value="">Select Country</option>';
        
        // Create country options organized by continent
        const continents = Object.keys(this.airportsByCountry).sort();
        
        continents.forEach(continent => {
            const countries = this.airportsByCountry[continent];
            const countryNames = Object.keys(countries).sort();
            
            if (countryNames.length > 0) {
                // Add continent header (optgroup)
                const originOptgroup = document.createElement('optgroup');
                originOptgroup.label = `${continent} (${countryNames.length} countries)`;
                
                const destinationOptgroup = document.createElement('optgroup');
                destinationOptgroup.label = `${continent} (${countryNames.length} countries)`;
                
                countryNames.forEach(country => {
                    const airportCount = countries[country].length;
                    
                    // Origin country option
                    const originOption = document.createElement('option');
                    originOption.value = `${continent}|${country}`;
                    originOption.textContent = `${country} (${airportCount} airports)`;
                    originOption.setAttribute('data-continent', continent);
                    originOptgroup.appendChild(originOption);
                    
                    // Destination country option
                    const destinationOption = document.createElement('option');
                    destinationOption.value = `${continent}|${country}`;
                    destinationOption.textContent = `${country} (${airportCount} airports)`;
                    destinationOption.setAttribute('data-continent', continent);
                    destinationOptgroup.appendChild(destinationOption);
                });
                
                originCountrySelect.appendChild(originOptgroup);
                destinationCountrySelect.appendChild(destinationOptgroup);
            }
        });
        
        // Add event listeners for country selection
        originCountrySelect.addEventListener('change', () => {
            this.populateAirportSelect('origin', originCountrySelect.value);
        });
        
        destinationCountrySelect.addEventListener('change', () => {
            this.populateAirportSelect('destination', destinationCountrySelect.value);
        });
    }

    populateAirportSelect(type, countryValue) {
        const airportSelect = document.getElementById(`flight-${type}-select`);
        
        // Reset and disable airport select
        airportSelect.innerHTML = '<option value="">Select Airport</option>';
        airportSelect.disabled = !countryValue;
        
        if (!countryValue || !this.airportsByCountry) {
            return;
        }
        
        // Parse country value (format: "continent|country")
        const [continent, country] = countryValue.split('|');
        
        if (this.airportsByCountry[continent] && this.airportsByCountry[continent][country]) {
            const airports = this.airportsByCountry[continent][country];
            
            // Sort airports by name
            airports.sort((a, b) => a.name.localeCompare(b.name));
            
            // Add airport options
            airports.forEach(airport => {
                const option = document.createElement('option');
                option.value = airport.icao;
                option.textContent = `${airport.icao} - ${airport.name}, ${airport.city}`;
                option.title = `${airport.name} (${airport.city}, ${airport.country}) - Hub: ${airport.hub_size}`;
                airportSelect.appendChild(option);
            });
            
            // Enable the airport select
            airportSelect.disabled = false;
        }
    }

    populateDestinationSelect() {
        // Legacy fallback method
        const select = document.getElementById('flight-destination-select');
        select.innerHTML = '<option value="">Select Destination</option>';
        
        Object.keys(this.airports).forEach(icao => {
            const airport = this.airports[icao];
            const option = document.createElement('option');
            option.value = icao;
            option.textContent = `${icao} - ${airport.name}, ${airport.city}`;
            select.appendChild(option);
        });
    }
    
    async updateFlightAnalysis() {
        const aircraftId = document.getElementById('flight-aircraft-select').value;
        const origin = document.getElementById('flight-origin-select').value;
        const destination = document.getElementById('flight-destination-select').value;
        const passengers = parseInt(document.getElementById('flight-passengers').value) || 0;
        const ticketPrice = parseFloat(document.getElementById('flight-ticket-price').value) || 0;
        
        const analysisDiv = document.getElementById('flight-analysis');
        
        if (!aircraftId || !origin || !destination) {
            analysisDiv.style.display = 'none';
            return;
        }
        
        const aircraft = this.aircraftList.find(a => a.id === aircraftId);
        if (!aircraft) return;
        
        try {
            // Get real-time distance and price cap from API
            const distanceResponse = await fetch(`/api/flight_distance/${origin}/${destination}`);
            const distanceData = await distanceResponse.json();
            
            let distance = 800; // Default fallback
            let priceCap = 1000; // Default fallback
            
            if (distanceData.success) {
                distance = distanceData.distance_nm;
                priceCap = distanceData.price_cap;
                
                // Update ticket price field max based on distance
                const ticketPriceInput = document.getElementById('flight-ticket-price');
                ticketPriceInput.max = priceCap;
                
                // Show price cap warning if current price exceeds cap
                if (ticketPrice > priceCap) {
                    ticketPriceInput.value = priceCap;
                    alert(`Ticket price capped at $${priceCap.toLocaleString()} for ${distanceData.flight_type} flights (${distance} nm)`);
                }
            }
            
            // Calculate flight parameters
            const duration = 20.0 / 3600.0; // Fixed 20 seconds converted to hours
            const fuelRequired = duration * (aircraft.fuel_burn_per_hour || 750);
            const actualTicketPrice = Math.min(ticketPrice, priceCap); // Apply price cap
            const revenue = passengers * actualTicketPrice;
            const fuelCost = fuelRequired * 6; // $6 per gallon
            const otherCosts = 1500; // Crew, airport fees, etc.
            const profit = revenue - fuelCost - otherCosts;
            
            // Update analysis display
            document.getElementById('flight-distance').textContent = `${distance} nm`;
            document.getElementById('flight-duration').textContent = `${Math.floor(duration)}h ${Math.round((duration % 1) * 60)}m`;
            document.getElementById('fuel-required').textContent = `${Math.round(fuelRequired)} gal`;
            document.getElementById('flight-revenue').textContent = `$${revenue.toLocaleString()}`;
            document.getElementById('flight-profit').textContent = `$${Math.round(profit).toLocaleString()}`;
            
            // Check feasibility
            const feasibilityDiv = document.getElementById('flight-feasibility');
            if (fuelRequired > aircraft.fuel_gallons) {
                feasibilityDiv.innerHTML = '<span style="color: red;"><i class="fas fa-exclamation-triangle"></i> Insufficient fuel - refuel aircraft first</span>';
            } else if (passengers > aircraft.passenger_capacity) {
                feasibilityDiv.innerHTML = '<span style="color: red;"><i class="fas fa-exclamation-triangle"></i> Too many passengers for aircraft capacity</span>';
            } else if (profit < 0) {
                feasibilityDiv.innerHTML = '<span style="color: orange;"><i class="fas fa-exclamation-triangle"></i> Flight will lose money</span>';
            } else {
                const priceCapWarning = ticketPrice > priceCap ? ` (Price capped at $${priceCap.toLocaleString()})` : '';
                feasibilityDiv.innerHTML = `<span style="color: green;"><i class="fas fa-check"></i> Flight is feasible and profitable${priceCapWarning}</span>`;
            }
            
            analysisDiv.style.display = 'block';
            
        } catch (error) {
            console.error('Error updating flight analysis:', error);
            // Fallback to existing calculation if API fails
            const distance = 800;
            const duration = 20.0 / 3600.0; // Fixed 20 seconds converted to hours
            const fuelRequired = duration * (aircraft.fuel_burn_per_hour || 750);
            const revenue = passengers * ticketPrice;
            const fuelCost = fuelRequired * 6;
            const otherCosts = 1500;
            const profit = revenue - fuelCost - otherCosts;
            
            document.getElementById('flight-distance').textContent = `${distance} nm`;
            document.getElementById('flight-duration').textContent = `${Math.floor(duration)}h ${Math.round((duration % 1) * 60)}m`;
            document.getElementById('fuel-required').textContent = `${Math.round(fuelRequired)} gal`;
            document.getElementById('flight-revenue').textContent = `$${revenue.toLocaleString()}`;
            document.getElementById('flight-profit').textContent = `$${Math.round(profit).toLocaleString()}`;
            
            analysisDiv.style.display = 'block';
        }
    }
    
    async createManualFlight() {
        const aircraftId = document.getElementById('flight-aircraft-select').value;
        const origin = document.getElementById('flight-origin-select').value;
        const destination = document.getElementById('flight-destination-select').value;
        const passengers = parseInt(document.getElementById('flight-passengers').value) || 0;
        const ticketPrice = parseFloat(document.getElementById('flight-ticket-price').value) || 0;
        
        if (!aircraftId || !origin || !destination) {
            alert('Please select aircraft, origin, and destination');
            return;
        }
        
        try {
            const response = await fetch('/api/create_flight', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    aircraft_id: aircraftId,
                    origin: origin,
                    destination: destination,
                    passengers: passengers,
                    ticket_price: ticketPrice
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Automatically start the flight after creation
                const flightId = data.flight_id;
                if (flightId) {
                    const startResult = await this.startFlight(flightId);
                    if (startResult) {
                        alert('Flight created and started successfully!');
                    } else {
                        alert('Flight created but failed to start. Please try manually.');
                    }
                } else {
                    alert('Flight created successfully!');
                }
                this.clearFlightForm();
                this.loadActiveFlights();
                this.loadAvailableAircraftList();
            } else {
                alert(`Failed to create flight: ${data.message}`);
            }
        } catch (error) {
            console.error('Error creating flight:', error);
            alert('Error creating flight. Please try again.');
        }
    }
    
    clearFlightForm() {
        document.getElementById('manual-flight-form').reset();
        document.getElementById('flight-analysis').style.display = 'none';
        document.getElementById('flight-origin-select').innerHTML = '<option value="">Select Origin</option>';
    }
    
    async loadActiveFlights() {
        try {
            const response = await fetch('/api/active_flights');
            const data = await response.json();
            
            if (data.success) {
                this.activeFlights = data.flights;
                this.displayActiveFlights();
            }
        } catch (error) {
            console.error('Error loading active flights:', error);
        }
    }
    
    displayActiveFlights() {
        const container = document.getElementById('flights-list');
        
        if (this.activeFlights.length === 0) {
            container.innerHTML = '<div class="no-data">No active flights</div>';
            return;
        }
        
        container.innerHTML = this.activeFlights.map(flight => `
            <div class="flight-card">
                <div class="flight-header">
                    <h6><i class="fas fa-plane"></i> ${flight.flight_number}</h6>
                    <span class="flight-status status-active">${flight.status || 'Active'}</span>
                </div>
                <div class="flight-details">
                    <div class="flight-route">
                        <span>Route: ${flight.route || `${flight.origin_airport || flight.origin} → ${flight.destination_airport || flight.destination}`}</span>
                    </div>
                    <div class="flight-progress">
                        <span>${(flight.progress_percent || flight.progress || 0).toFixed(1)}% complete</span>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${(flight.progress_percent || flight.progress || 0)}%"></div>
                        </div>
                    </div>
                    <div class="flight-stats">
                        <span>Speed: ${flight.ground_speed || 'N/A'} kt</span>
                        <span>Alt: ${flight.altitude || 'N/A'} ft</span>
                    </div>
                </div>
                <div class="flight-actions">
                    <button class="btn btn-warning btn-sm" onclick="enhancedAircraftManager.cancelFlight('${flight.id}')">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                </div>
            </div>
        `).join('');
    }
    
    async loadAvailableAircraftList() {
        try {
            const response = await fetch('/api/enhanced_aircraft');
            const data = await response.json();
            
            if (data.success) {
                this.displayAvailableAircraft(data.aircraft);
            }
        } catch (error) {
            console.error('Error loading available aircraft:', error);
        }
    }
    
    displayAvailableAircraft(aircraftList) {
        const container = document.getElementById('available-aircraft-list');
        
        if (aircraftList.length === 0) {
            container.innerHTML = '<div class="no-data">No aircraft available</div>';
            return;
        }
        
        // Group by state
        const parked = aircraftList.filter(a => a.state === 'parked');
        const flying = aircraftList.filter(a => a.state === 'flying');
        const others = aircraftList.filter(a => !['parked', 'flying'].includes(a.state));
        
        let html = '';
        
        if (parked.length > 0) {
            html += '<h6><i class="fas fa-parking"></i> Available for Flights</h6>';
            html += parked.map(aircraft => this.renderAircraftSummary(aircraft)).join('');
        }
        
        if (flying.length > 0) {
            html += '<h6><i class="fas fa-plane"></i> Currently Flying</h6>';
            html += flying.map(aircraft => this.renderAircraftSummary(aircraft)).join('');
        }
        
        if (others.length > 0) {
            html += '<h6><i class="fas fa-wrench"></i> Other States</h6>';
            html += others.map(aircraft => this.renderAircraftSummary(aircraft)).join('');
        }
        
        container.innerHTML = html;
    }
    
    renderAircraftSummary(aircraft) {
        const fuelPercent = (aircraft.fuel_gallons / aircraft.fuel_capacity * 100).toFixed(1);
        const stateIcon = {
            'parked': 'fas fa-parking',
            'flying': 'fas fa-plane',
            'refueling': 'fas fa-gas-pump',
            'maintenance': 'fas fa-wrench'
        }[aircraft.state] || 'fas fa-question';
        
        // Generate crew assignments for this specific aircraft
        const crew = this.generateAircraftCrew(aircraft);
        
        return `
            <div class="aircraft-summary">
                <div class="aircraft-info">
                    <span class="aircraft-reg">${aircraft.registration}</span>
                    <span class="aircraft-model">${aircraft.model}</span>
                    <span class="aircraft-location">${aircraft.current_airport}</span>
                </div>
                <div class="aircraft-status">
                    <span class="aircraft-state">
                        <i class="${stateIcon}"></i> ${aircraft.state}
                    </span>
                    <span class="fuel-level">⛽ ${fuelPercent}%</span>
                    <span class="condition">🔧 ${aircraft.condition_percent.toFixed(1)}%</span>
                </div>
                <div class="aircraft-crew">
                    <span class="crew-info">
                        <i class="fas fa-user-tie"></i> ${crew.captain} (Capt.) | 
                        <i class="fas fa-user"></i> ${crew.firstOfficer} (F/O) | 
                        <i class="fas fa-users"></i> ${crew.cabinCrew.join(', ')}
                    </span>
                </div>
            </div>
        `;
    }
    
    // Generate consistent crew assignments based on aircraft registration
    generateAircraftCrew(aircraft) {
        // Generate consistent crew based on aircraft registration (hash-based)
        const seed = this.hashCode(aircraft.registration + aircraft.model);
        const pilotNames = [
            'James Wilson', 'Sarah Johnson', 'Michael Brown', 'Emily Davis', 'David Miller',
            'Jessica Garcia', 'Christopher Martinez', 'Amanda Rodriguez', 'Matthew Anderson',
            'Ashley Taylor', 'Joshua Thomas', 'Stephanie Jackson', 'Andrew White', 'Melissa Harris',
            'Daniel Martin', 'Jennifer Thompson', 'Joseph Garcia', 'Laura Martinez', 'Brian Robinson',
            'Michelle Clark', 'Kevin Rodriguez', 'Elizabeth Lewis', 'Steven Lee', 'Lisa Walker',
            'Mark Hall', 'Nancy Allen', 'Paul Young', 'Betty King', 'Timothy Wright', 'Sandra Lopez'
        ];
        
        const cabinCrewNames = [
            'Emma Stone', 'Olivia Chen', 'Sophia Kim', 'Isabella Lopez', 'Mia Rodriguez',
            'Charlotte Davis', 'Amelia Wilson', 'Harper Miller', 'Evelyn Taylor', 'Abigail Garcia',
            'Emily Johnson', 'Elizabeth Brown', 'Mila Anderson', 'Ella Thomas', 'Avery Jackson',
            'Sofia Martinez', 'Camila White', 'Aria Harris', 'Scarlett Martin', 'Victoria Clark'
        ];
        
        // Generate crew based on aircraft type and consistent hashing
        const captain = pilotNames[this.seededRandom(seed, 0, pilotNames.length)];
        const firstOfficer = pilotNames[this.seededRandom(seed + 1, 0, pilotNames.length)];
        
        // Number of cabin crew based on aircraft size
        const cabinCrewCount = this.getCabinCrewCount(aircraft.model);
        const cabinCrew = [];
        for (let i = 0; i < cabinCrewCount; i++) {
            cabinCrew.push(cabinCrewNames[this.seededRandom(seed + 2 + i, 0, cabinCrewNames.length)]);
        }
        
        return {
            captain,
            firstOfficer,
            cabinCrew
        };
    }
    
    // Hash function for consistent randomization
    hashCode(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash);
    }
    
    // Seeded random number generator
    seededRandom(seed, min, max) {
        const x = Math.sin(seed) * 10000;
        return Math.floor((x - Math.floor(x)) * (max - min)) + min;
    }
    
    // Get cabin crew count based on aircraft model
    getCabinCrewCount(model) {
        const cabinCrewCounts = {
            'A220-100': 2, 'A220-300': 2,
            'A319': 2, 'A320': 3, 'A321': 3, 'A321neo': 3, 'A321XLR': 3,
            'A330-200': 4, 'A330-900neo': 4,
            'A340-200': 4, 'A340-300': 5, 'A340-500': 5, 'A340-600': 6,
            'A350-900': 5, 'A350-1000': 6,
            'A380': 8,
            'A390': 9,
            'B737-700': 2, 'B737-800': 3, 'B737-900': 3,
            'B737 MAX 7': 2, 'B737 MAX 8': 3, 'B737 MAX 9': 3, 'B737 MAX 10': 3,
            'B747-8': 6,
            'B767-200': 3, 'B767-300': 4,
            'B777-300ER': 5, 'B777-8': 4,
            'B787-8': 3, 'B787-9': 4, 'B787-10': 4
        };
        
        return cabinCrewCounts[model] || 3;
    }
    
    closeAircraftDetailsModal() {
        document.getElementById('aircraft-details-modal').style.display = 'none';
    }
    
    closeFlightControlModal() {
        document.getElementById('flight-control-modal').style.display = 'none';
    }
    
    // Route Memory & Bulk Operations
    async loadParkedAircraftWithRoutes() {
        try {
            const response = await fetch('/api/parked_aircraft_with_routes');
            const data = await response.json();
            
            if (data.success) {
                this.displayParkedAircraftWithRoutes(data.aircraft);
            } else {
                console.error('Failed to load parked aircraft with routes:', data.message);
            }
        } catch (error) {
            console.error('Error loading parked aircraft with routes:', error);
        }
    }
    
    displayParkedAircraftWithRoutes(aircraft) {
        const container = document.getElementById('route-memory-status');
        
        if (aircraft.length === 0) {
            container.innerHTML = '<div class="no-data">No parked aircraft with remembered routes found</div>';
            return;
        }
        
        container.innerHTML = aircraft.map(a => `
            <div class="route-memory-aircraft">
                <div class="aircraft-route-info">
                    <div class="info-item">
                        <div class="info-label">Aircraft</div>
                        <div class="info-value">${a.registration} - ${a.model}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">Location</div>
                        <div class="info-value">${a.current_airport}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">Fuel Level</div>
                        <div class="info-value">${Math.round(a.fuel_gallons)} gal</div>
                    </div>
                </div>
                <div class="route-details">
                    <div class="route-path">${a.last_origin_airport} → ${a.last_destination_airport}</div>
                    <div class="last-flight">Last: ${new Date(a.last_flight_date).toLocaleDateString()}</div>
                </div>
            </div>
        `).join('');
    }
    
    async startAllParkedFlights() {
        const button = document.getElementById('start-all-parked-flights');
        const originalText = button.innerHTML;
        
        try {
            // Disable button and show loading
            button.disabled = true;
            button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Starting Flights...';
            
            const response = await fetch('/api/start_all_parked_flights', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Show progress
                this.displayBulkOperationResults(data);
                
                // Refresh aircraft lists
                await this.loadEnhancedFleet();
                await this.loadAvailableAircraftList();
                await this.loadActiveFlights();
                
                // Show success message
                alert(`✅ Bulk operation completed!\n${data.flights_started}/${data.total_aircraft} flights started successfully`);
                
                // Refresh the route memory display
                await this.loadParkedAircraftWithRoutes();
                
            } else {
                alert(`❌ Failed to start flights: ${data.message}`);
            }
            
        } catch (error) {
            console.error('Error starting all parked flights:', error);
            alert('❌ Error starting flights. Please try again.');
        } finally {
            // Re-enable button
            button.disabled = false;
            button.innerHTML = originalText;
        }
    }
    
    displayBulkOperationResults(data) {
        const container = document.getElementById('route-memory-status');
        
        let progressHTML = `
            <div class="bulk-operation-progress">
                <div class="progress-info">
                    <span>Flights Started: ${data.flights_started}/${data.total_aircraft}</span>
                    <span>${Math.round((data.flights_started / data.total_aircraft) * 100)}%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${(data.flights_started / data.total_aircraft) * 100}%"></div>
                </div>
            </div>
        `;
        
        if (data.errors && data.errors.length > 0) {
            progressHTML += `
                <div class="bulk-operation-errors">
                    <h6><i class="fas fa-exclamation-triangle"></i> Issues Encountered:</h6>
                    ${data.errors.map(error => `<div class="error-item">${error}</div>`).join('')}
                </div>
            `;
        }
        
        container.innerHTML = progressHTML;
    }
}

// Modal close functions (global scope for onclick handlers)
function closeFlightModal() {
    document.getElementById('flight-creation-modal').style.display = 'none';
}

function closeBaseAirportModal() {
    document.getElementById('base-airport-modal').style.display = 'none';
}

function closeAircraftDetailsModal() {
    document.getElementById('aircraft-details-modal').style.display = 'none';
}

function closeFlightControlModal() {
    document.getElementById('flight-control-modal').style.display = 'none';
}

// Initialize enhanced aircraft manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.enhancedAircraftManager = new EnhancedAircraftManager();
});