// Enhanced Cesium Flight Simulator over Manhattan, NYC
// Based on https://sandcastle.cesium.com/?src=HeadingPitchRoll.html
// Features: 3D buildings, terrain, starting position above Manhattan skyline

function initTutorialFlightSimulator(viewer) {
    console.log('🛩️ Initializing Manhattan Flight Simulator with Google Photorealistic 3D Tiles...');

    // Set Cesium Ion access token for Google Photorealistic 3D Tiles
    Cesium.Ion.defaultAccessToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiIxNmRkMTQ1Zi1hYzEyLTRjM2EtYjkwYi1hMWZhNDQwM2ZkODciLCJpZCI6OTAyNiwic2NvcGVzIjpbImFzciIsImdjIl0sImlhdCI6MTU1MzIzNjIyMX0.wTEQnUzRurGzzNiuaxaXl2QVPq1T5vY2LeCh_I4-RAc";

    // Configure viewer settings and load Google 3D Tiles
    try {
        // Load Google Photorealistic 3D Tiles
        loadGoogle3DTiles(viewer);
        
        console.log('🌤️ Using Google Photorealistic 3D Tiles for realistic terrain');
        
        // Verify scene is ready
        if (!viewer.scene) {
            throw new Error('Cesium scene not available');
        }
    } catch (error) {
        console.warn('⚠️ Scene configuration warning:', error);
    }

    // Load Google Photorealistic 3D Tiles with collision detection
    async function loadGoogle3DTiles(viewer) {
        try {
            const tileset = await Cesium.Cesium3DTileset.fromIonAssetId(2275207);
            
            // Enable physics meshes for collision detection
            tileset.enableCollision = true;
            
            viewer.scene.primitives.add(tileset);
            console.log('✅ Google Photorealistic 3D Tiles loaded with collision detection');
        } catch (error) {
            console.error('❌ Error loading Google 3D Tiles:', error);
        }
    }

    const canvas = viewer.canvas;
    canvas.setAttribute("tabindex", "0"); // needed to put focus on the canvas
    canvas.addEventListener("click", function () {
        canvas.focus();
    });
    canvas.focus();

    const scene = viewer.scene;
    let planePrimitive = null;  // Store aircraft model reference

    const pathPosition = new Cesium.SampledPositionProperty();
    const entityPath = viewer.entities.add({
        position: pathPosition,
        name: "path",
        path: {
            show: true,
            leadTime: 0,
            trailTime: 60,
            width: 10,
            resolution: 1,
            material: new Cesium.PolylineGlowMaterialProperty({
                glowPower: 0.3,
                taperPower: 0.3,
                color: Cesium.Color.PALEGOLDENROD,
            }),
        },
    });

    const camera = viewer.camera;
    const controller = scene.screenSpaceCameraController;
    let r = 0;

    // Start with aircraft facing southeast over Manhattan for best skyline view
    const hpRoll = new Cesium.HeadingPitchRoll(
        Cesium.Math.toRadians(135.0), // heading (southeast)
        Cesium.Math.toRadians(0.0),   // pitch (level)
        Cesium.Math.toRadians(0.0)    // roll (level)
    );
    const hpRange = new Cesium.HeadingPitchRange();
    let speed = 10;
    const deltaRadians = Cesium.Math.toRadians(3.0);
    
    // Acceleration controls
    let acceleration = 0; // Current acceleration
    const maxAcceleration = 2.0; // Maximum acceleration rate
    const accelerationDecay = 0.95; // How quickly acceleration decays when no input
    const minSpeed = 1;
    const maxSpeed = 200;
    
    // Track which keys are currently pressed
    const keysPressed = new Set();

    // Start above Manhattan, NYC with good view of skyline
    let position = Cesium.Cartesian3.fromDegrees(-73.9851, 40.7589, 3000.0);
    let speedVector = new Cesium.Cartesian3();
    const fixedFrameTransform = Cesium.Transforms.localFrameToFixedFrameGenerator(
        "north",
        "west",
    );

    const headingSpan = document.getElementById("heading");
    const pitchSpan = document.getElementById("pitch");
    const rollSpan = document.getElementById("roll");
    const speedSpan = document.getElementById("speed");
    const fromBehind = document.getElementById("fromBehind");

    // Load aircraft model and set up controls
    loadAircraftModel();

    async function loadAircraftModel() {
        try {
            planePrimitive = scene.primitives.add(
                await Cesium.Model.fromGltfAsync({
                    url: "/static/models/aircraft/Cesium_Air.glb",
                    modelMatrix: Cesium.Transforms.headingPitchRollToFixedFrame(
                        position,
                        hpRoll,
                        Cesium.Ellipsoid.WGS84,
                        fixedFrameTransform,
                    ),
                    minimumPixelSize: 128,
                }),
            );

            planePrimitive.readyEvent.addEventListener(() => {
                // Play and loop all animations at half-speed
                planePrimitive.activeAnimations.addAll({
                    multiplier: 0.5,
                    loop: Cesium.ModelAnimationLoop.REPEAT,
                });

                // Set up camera for Manhattan flyover view
                r = 2.0 * Math.max(planePrimitive.boundingSphere.radius, camera.frustum.near);
                controller.minimumZoomDistance = r * 0.5;
                const center = planePrimitive.boundingSphere.center;
                // Face southeast for good Manhattan skyline view
                const heading = Cesium.Math.toRadians(135.0);
                const pitch = Cesium.Math.toRadians(-15.0);
                hpRange.heading = heading;
                hpRange.pitch = pitch;
                hpRange.range = r * 30.0; // Closer view for better building detail
                camera.lookAt(center, hpRange);
            });

            // Enhanced keyboard controls with W/S acceleration
            document.addEventListener("keydown", function (e) {
                // Add key to pressed set for continuous input
                keysPressed.add(e.code);
                
                switch (e.code) {
                    case "KeyW":
                        // Accelerate forward - handled in animation loop for smooth acceleration
                        console.log("🚀 W pressed - accelerating");
                        break;
                    case "KeyS":
                        // Decelerate/brake - handled in animation loop for smooth deceleration  
                        console.log("🛑 S pressed - decelerating");
                        break;
                    case "ArrowDown":
                        if (e.shiftKey) {
                            // speed down (instant)
                            speed = Math.max(--speed, minSpeed);
                        } else {
                            // pitch down
                            hpRoll.pitch -= deltaRadians;
                            if (hpRoll.pitch < -Cesium.Math.TWO_PI) {
                                hpRoll.pitch += Cesium.Math.TWO_PI;
                            }
                        }
                        break;
                    case "ArrowUp":
                        if (e.shiftKey) {
                            // speed up (instant)
                            speed = Math.min(++speed, maxSpeed);
                        } else {
                            // pitch up
                            hpRoll.pitch += deltaRadians;
                            if (hpRoll.pitch > Cesium.Math.TWO_PI) {
                                hpRoll.pitch -= Cesium.Math.TWO_PI;
                            }
                        }
                        break;
                    case "ArrowRight":
                        if (e.shiftKey) {
                            // roll right
                            hpRoll.roll += deltaRadians;
                            if (hpRoll.roll > Cesium.Math.TWO_PI) {
                                hpRoll.roll -= Cesium.Math.TWO_PI;
                            }
                        } else {
                            // turn right
                            hpRoll.heading += deltaRadians;
                            if (hpRoll.heading > Cesium.Math.TWO_PI) {
                                hpRoll.heading -= Cesium.Math.TWO_PI;
                            }
                        }
                        break;
                    case "ArrowLeft":
                        if (e.shiftKey) {
                            // roll left
                            hpRoll.roll -= deltaRadians;
                            if (hpRoll.roll < 0.0) {
                                hpRoll.roll += Cesium.Math.TWO_PI;
                            }
                        } else {
                            // turn left
                            hpRoll.heading -= deltaRadians;
                            if (hpRoll.heading < 0.0) {
                                hpRoll.heading += Cesium.Math.TWO_PI;
                            }
                        }
                        break;
                    default:
                }
            });

            // Track key releases for smooth acceleration/deceleration
            document.addEventListener("keyup", function (e) {
                keysPressed.delete(e.code);
                
                if (e.code === "KeyW") {
                    console.log("🔄 W released - reducing acceleration");
                } else if (e.code === "KeyS") {
                    console.log("🔄 S released - reducing deceleration");
                }
            });

            // Enhanced animation loop with smooth acceleration/deceleration
            viewer.scene.preUpdate.addEventListener(function (scene, time) {
                // Skip if aircraft model isn't loaded yet
                if (!planePrimitive || !planePrimitive.modelMatrix) {
                    return;
                }
                // Handle continuous W/S acceleration
                if (keysPressed.has("KeyW")) {
                    // Accelerate forward
                    acceleration = Math.min(acceleration + 0.1, maxAcceleration);
                } else if (keysPressed.has("KeyS")) {
                    // Decelerate/brake
                    acceleration = Math.max(acceleration - 0.15, -maxAcceleration);
                } else {
                    // Natural deceleration when no input
                    acceleration *= accelerationDecay;
                    if (Math.abs(acceleration) < 0.01) {
                        acceleration = 0;
                    }
                }
                
                // Apply acceleration to speed
                speed += acceleration;
                speed = Math.max(minSpeed, Math.min(speed, maxSpeed));
                
                // Update movement (restored original logic)
                speedVector = Cesium.Cartesian3.multiplyByScalar(
                    Cesium.Cartesian3.UNIT_X,
                    speed / 10,
                    speedVector,
                );
                position = Cesium.Matrix4.multiplyByPoint(
                    planePrimitive.modelMatrix,
                    speedVector,
                    position,
                );
                
                // Simple terrain collision detection (lightweight)
                const cartographic = Cesium.Cartographic.fromCartesian(position);
                const terrainHeight = scene.globe.getHeight(cartographic) || 0;
                const minAltitude = terrainHeight + 50;
                
                // Check for crash conditions
                if (cartographic.height < minAltitude) {
                    console.log('💥 CRASH! Terrain collision detected!');
                    showCrashModal('terrain');
                    return; // Stop animation loop
                }
                
                // Check for high-speed ground impact
                if (cartographic.height < terrainHeight + 10 && speed > 50) {
                    console.log('💥 CRASH! High-speed ground impact!');
                    showCrashModal('impact');
                    return; // Stop animation loop
                }
                
                pathPosition.addSample(Cesium.JulianDate.now(), position);
                Cesium.Transforms.headingPitchRollToFixedFrame(
                    position,
                    hpRoll,
                    Cesium.Ellipsoid.WGS84,
                    fixedFrameTransform,
                    planePrimitive.modelMatrix,
                );

                if (fromBehind && fromBehind.checked && planePrimitive.boundingSphere) {
                    // Zoom to model (only if bounding sphere is available)
                    const center = planePrimitive.boundingSphere.center;
                    hpRange.heading = hpRoll.heading;
                    hpRange.pitch = hpRoll.pitch;
                    camera.lookAt(center, hpRange);
                }
            });

            // Enhanced HUD updates with acceleration info
            viewer.scene.preRender.addEventListener(function (scene, time) {
                if (headingSpan) headingSpan.innerHTML = Cesium.Math.toDegrees(hpRoll.heading).toFixed(1);
                if (pitchSpan) pitchSpan.innerHTML = Cesium.Math.toDegrees(hpRoll.pitch).toFixed(1);
                if (rollSpan) rollSpan.innerHTML = Cesium.Math.toDegrees(hpRoll.roll).toFixed(1);
                if (speedSpan) {
                    // Show speed with acceleration indicator
                    const accelIndicator = acceleration > 0.1 ? " 🚀" : (acceleration < -0.1 ? " 🛑" : "");
                    speedSpan.innerHTML = speed.toFixed(1) + accelIndicator;
                }
            });

            console.log('✅ Tutorial Flight Simulator loaded successfully');
            console.log('🎮 Controls:');
            console.log('   W - Accelerate forward (hold for continuous acceleration)');
            console.log('   S - Decelerate/brake (hold for continuous deceleration)');
            console.log('   Arrow Keys - Pitch/Roll/Turn (Shift+Arrow for speed/roll)');
            console.log('   Speed Range: 1-200, Smooth acceleration with decay');

        } catch (error) {
            console.log(`Error loading model: ${error}`);
        }
    }

    // Crash detection and modal functions
    function showCrashModal(crashType) {
        // Pause the simulation
        viewer.clock.shouldAnimate = false;
        
        // Show crash modal
        const crashModal = document.getElementById('crash-modal');
        if (crashModal) {
            crashModal.style.display = 'flex';
            
            // Update crash message based on type
            const crashMessage = crashModal.querySelector('p');
            if (crashType === 'terrain') {
                crashMessage.textContent = 'Your aircraft flew too low and crashed into the terrain!';
            } else if (crashType === 'impact') {
                crashMessage.textContent = 'Your aircraft hit the ground at high speed!';
            } else {
                crashMessage.textContent = 'Your aircraft has crashed!';
            }
        }
    }

    // Set up crash modal event handlers
    function setupCrashHandlers() {
        const restartBtn = document.getElementById('restart-flight');
        const exitBtn = document.getElementById('exit-after-crash');
        
        if (restartBtn) {
            restartBtn.addEventListener('click', function() {
                restartFlight();
            });
        }
        
        if (exitBtn) {
            exitBtn.addEventListener('click', function() {
                exitFlightSimulator();
            });
        }
    }

    function restartFlight() {
        // Hide crash modal
        const crashModal = document.getElementById('crash-modal');
        if (crashModal) {
            crashModal.style.display = 'none';
        }
        
        // Reset aircraft position to initial Manhattan position
        const initialPosition = Cesium.Cartesian3.fromDegrees(-74.006, 40.7589, 1000); // Above Manhattan
        position = initialPosition;
        
        // Reset flight parameters
        speed = 1;
        acceleration = 0;
        hpRoll.heading = Cesium.Math.toRadians(135.0); // Southeast
        hpRoll.pitch = Cesium.Math.toRadians(0.0);
        hpRoll.roll = Cesium.Math.toRadians(0.0);
        
        // Clear path
        pathPosition._property._values = [];
        
        // Resume simulation
        viewer.clock.shouldAnimate = true;
        
        console.log('🔄 Flight restarted!');
    }

    function exitFlightSimulator() {
        // Hide crash modal
        const crashModal = document.getElementById('crash-modal');
        if (crashModal) {
            crashModal.style.display = 'none';
        }
        
        // Exit flight simulator
        if (window.aircraftTracker && window.aircraftTracker.exitFlightSimulator) {
            window.aircraftTracker.exitFlightSimulator();
        }
    }

    // Set up crash handlers when initialized
    setupCrashHandlers();
}

// Make function globally available
window.initTutorialFlightSimulator = initTutorialFlightSimulator;