class WhackAMoleGame {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.raycaster = null;
        this.mouse = null;
        
        this.holes = [];
        this.moles = [];
        this.collisionSpheres = [];
        this.activeMole = null;
        
        // Hammer properties
        this.hammer = null;
        this.hammerVisible = false;
        this.hammerAnimation = null;
        
        this.score = 0;
        this.timeLeft = 60;
        this.gameRunning = false;
        this.isPaused = false;
        this.gameTimer = null;
        this.moleTimer = null;
        this.pauseStartTime = 0;
        this.totalPausedTime = 0;
        
        this.init();
        this.setupEventListeners();
    }
    
    init() {
        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB); // Sky blue background
        
        // Camera setup
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.set(0, 5, 10);
        this.camera.lookAt(0, 0, 0);
        
        // Renderer setup
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        document.getElementById('gameContainer').appendChild(this.renderer.domElement);
        
        // Raycaster for mouse interaction
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        
        // Lighting
        this.setupLighting();
        
        // Create game board
        this.createGameBoard();
        
        // Animated background particles
        this.createBackgroundParticles();
        
        // Create hammer
        this.createHammer();
        
        // Start render loop
        this.animate();
    }
    
    setupLighting() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);
        
        // Directional light (sun)
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 10, 5);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);
        
        // Point light for dramatic effect
        const pointLight = new THREE.PointLight(0xff6b6b, 1, 20);
        pointLight.position.set(-5, 5, 5);
        this.scene.add(pointLight);
    }
    
    createGameBoard() {
        // Create ground
        const groundGeometry = new THREE.PlaneGeometry(20, 20);
        const groundMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x8B4513,
            transparent: true,
            opacity: 0.9
        });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -2;
        ground.receiveShadow = true;
        this.scene.add(ground);
        
        // Create 3x3 grid of holes
        const holeRadius = 0.8;
        const spacing = 3;
        
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
                const x = (col - 1) * spacing;
                const z = (row - 1) * spacing;
                
                // Create hole (cylinder)
                const holeGeometry = new THREE.CylinderGeometry(holeRadius, holeRadius, 0.5, 32);
                const holeMaterial = new THREE.MeshLambertMaterial({ color: 0x2F4F4F });
                const hole = new THREE.Mesh(holeGeometry, holeMaterial);
                hole.position.set(x, -1.75, z);
                hole.castShadow = true;
                hole.receiveShadow = true;
                this.scene.add(hole);
                
                // Create mole with larger collision area for better hit detection
                const moleGeometry = new THREE.SphereGeometry(holeRadius * 0.9, 32, 32);
                const moleMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
                const mole = new THREE.Mesh(moleGeometry, moleMaterial);
                mole.position.set(x, -2.5, z);
                mole.castShadow = true;
                mole.userData = { holeIndex: row * 3 + col, isActive: false };
                this.scene.add(mole);
                
                // Create invisible collision sphere for better hit detection
                const collisionGeometry = new THREE.SphereGeometry(holeRadius * 1.5, 16, 16);
                const collisionMaterial = new THREE.MeshBasicMaterial({ 
                    transparent: true, 
                    opacity: 0.1, // Slightly visible for debugging
                    color: 0xff0000 
                });
                const collisionSphere = new THREE.Mesh(collisionGeometry, collisionMaterial);
                collisionSphere.position.set(x, -2.5, z);
                collisionSphere.userData = { 
                    holeIndex: row * 3 + col, 
                    isActive: false,
                    parentMole: mole 
                };
                this.scene.add(collisionSphere);
                
                // Store reference to collision sphere in mole
                mole.userData.collisionSphere = collisionSphere;
                
                this.holes.push(hole);
                this.moles.push(mole);
                this.collisionSpheres.push(collisionSphere);
            }
        }
    }
    
    createBackgroundParticles() {
        const particleCount = 100;
        const particles = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        
        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 50;
            positions[i * 3 + 1] = Math.random() * 30;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 50;
            
            colors[i * 3] = Math.random();
            colors[i * 3 + 1] = Math.random();
            colors[i * 3 + 2] = Math.random();
        }
        
        particles.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        particles.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        
        const particleMaterial = new THREE.PointsMaterial({
            size: 0.5,
            vertexColors: true,
            transparent: true,
            opacity: 0.6
        });
        
        this.particleSystem = new THREE.Points(particles, particleMaterial);
        this.scene.add(this.particleSystem);
    }
    
    createHammer() {
        // Create hammer group
        this.hammer = new THREE.Group();
        
        // Hammer handle (cylinder)
        const handleGeometry = new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8);
        const handleMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
        const handle = new THREE.Mesh(handleGeometry, handleMaterial);
        handle.position.y = 0.75;
        this.hammer.add(handle);
        
        // Hammer head (cube)
        const headGeometry = new THREE.BoxGeometry(0.4, 0.3, 0.2);
        const headMaterial = new THREE.MeshLambertMaterial({ color: 0x696969 });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.y = 1.5;
        this.hammer.add(head);
        
        // Hammer grip (small cylinder)
        const gripGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.3, 8);
        const gripMaterial = new THREE.MeshLambertMaterial({ color: 0x654321 });
        const grip = new THREE.Mesh(gripGeometry, gripMaterial);
        grip.position.y = 0.15;
        this.hammer.add(grip);
        
        // Position hammer initially off-screen
        this.hammer.position.set(0, 0, -20);
        this.hammer.visible = false;
        this.scene.add(this.hammer);
    }
    
    updateHammerPosition() {
        if (!this.hammer || !this.gameRunning) return;
        
        // Convert mouse position to world coordinates
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
        const intersection = new THREE.Vector3();
        this.raycaster.ray.intersectPlane(plane, intersection);
        
        // Update hammer position
        this.hammer.position.x = intersection.x;
        this.hammer.position.z = intersection.z;
        this.hammer.position.y = 2; // Keep hammer above ground
        
        // Make hammer visible when game is running
        if (!this.hammer.visible) {
            this.hammer.visible = true;
        }
    }
    
    animateHammerWhack(targetPosition = null) {
        if (this.hammerAnimation) return; // Prevent multiple animations
        
        const originalRotation = this.hammer.rotation.x;
        const originalY = this.hammer.position.y;
        const originalX = this.hammer.position.x;
        const originalZ = this.hammer.position.z;
        
        // If we have a target position (mole), move hammer to it
        let targetX = originalX;
        let targetZ = originalZ;
        let targetY = -1.5; // Mole's Y position when it's up
        if (targetPosition) {
            targetX = targetPosition.x;
            targetZ = targetPosition.z;
            targetY = targetPosition.y; // Use the mole's actual Y position
        }
        
        this.hammerAnimation = {
            startTime: Date.now(),
            duration: 300,
            originalRotation: originalRotation,
            originalY: originalY,
            originalX: originalX,
            originalZ: originalZ,
            targetX: targetX,
            targetZ: targetZ,
            targetY: targetY,
            hasTarget: !!targetPosition
        };
        
        const animate = () => {
            const elapsed = Date.now() - this.hammerAnimation.startTime;
            const progress = Math.min(elapsed / this.hammerAnimation.duration, 1);
            
            // Hammer swing animation (down and up)
            if (progress < 0.5) {
                // Swing down
                const swingProgress = progress * 2;
                this.hammer.rotation.x = originalRotation + Math.PI * 0.3 * swingProgress;
                
                // Move hammer down to actually touch the mole
                if (this.hammerAnimation.hasTarget) {
                    this.hammer.position.y = originalY - (originalY - targetY + 0.5) * swingProgress; // +0.5 to go slightly below mole surface
                    this.hammer.position.x = originalX + (targetX - originalX) * swingProgress;
                    this.hammer.position.z = originalZ + (targetZ - originalZ) * swingProgress;
                } else {
                    this.hammer.position.y = originalY - 1 * swingProgress;
                }
            } else {
                // Swing back up
                const swingProgress = (progress - 0.5) * 2;
                this.hammer.rotation.x = originalRotation + Math.PI * 0.3 * (1 - swingProgress);
                
                // Move hammer back up to original position
                if (this.hammerAnimation.hasTarget) {
                    this.hammer.position.y = targetY + 0.5 + (originalY - targetY - 0.5) * swingProgress;
                    this.hammer.position.x = targetX + (originalX - targetX) * swingProgress;
                    this.hammer.position.z = targetZ + (originalZ - targetZ) * swingProgress;
                } else {
                    this.hammer.position.y = originalY - 1 * (1 - swingProgress);
                }
            }
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                // Reset hammer position
                this.hammer.rotation.x = originalRotation;
                this.hammer.position.y = originalY;
                this.hammer.position.x = originalX;
                this.hammer.position.z = originalZ;
                this.hammerAnimation = null;
            }
        };
        
        animate();
    }
    
    setupEventListeners() {
        // Mouse move event for hammer following
        this.renderer.domElement.addEventListener('mousemove', (event) => {
            if (!this.gameRunning) return;
            
            this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
            
            this.updateHammerPosition();
        });
        
        // Mouse click event
        this.renderer.domElement.addEventListener('click', (event) => {
            if (!this.gameRunning) return;
            
            this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
            
            this.raycaster.setFromCamera(this.mouse, this.camera);
            // Check both moles and collision spheres for better hit detection
            const allClickableObjects = [...this.moles, ...this.collisionSpheres];
            const intersects = this.raycaster.intersectObjects(allClickableObjects);
            
            if (intersects.length > 0) {
                const clickedObject = intersects[0].object;
                let targetMole = null;
                
                // Determine which mole was clicked
                if (clickedObject.userData.parentMole) {
                    // Clicked on collision sphere
                    targetMole = clickedObject.userData.parentMole;
                } else {
                    // Clicked directly on mole
                    targetMole = clickedObject;
                }
                
                if (targetMole && targetMole.userData.isActive) {
                    // Animate hammer whack with mole position
                    this.animateHammerWhack(targetMole.position);
                    this.whackMole(targetMole);
                } else {
                    // Animate hammer whack without target (miss)
                    this.animateHammerWhack();
                }
            } else {
                // Animate hammer whack without target (miss)
                this.animateHammerWhack();
            }
        });
        
        // Add touch support for mobile devices
        this.renderer.domElement.addEventListener('touchstart', (event) => {
            if (!this.gameRunning) return;
            event.preventDefault();
            
            const touch = event.touches[0];
            this.mouse.x = (touch.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(touch.clientY / window.innerHeight) * 2 + 1;
            
            this.raycaster.setFromCamera(this.mouse, this.camera);
            // Check both moles and collision spheres for better hit detection
            const allClickableObjects = [...this.moles, ...this.collisionSpheres];
            const intersects = this.raycaster.intersectObjects(allClickableObjects);
            
            if (intersects.length > 0) {
                const clickedObject = intersects[0].object;
                let targetMole = null;
                
                // Determine which mole was clicked
                if (clickedObject.userData.parentMole) {
                    // Clicked on collision sphere
                    targetMole = clickedObject.userData.parentMole;
                } else {
                    // Clicked directly on mole
                    targetMole = clickedObject;
                }
                
                if (targetMole && targetMole.userData.isActive) {
                    // Animate hammer whack with mole position
                    this.animateHammerWhack(targetMole.position);
                    this.whackMole(targetMole);
                } else {
                    // Animate hammer whack without target (miss)
                    this.animateHammerWhack();
                }
            } else {
                // Animate hammer whack without target (miss)
                this.animateHammerWhack();
            }
        });
        
        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
        
        // Start button
        document.getElementById('startBtn').addEventListener('click', () => {
            this.startGame();
        });
        
        // Restart button
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.restartGame();
        });
        
        // Pause button
        document.getElementById('pauseBtn').addEventListener('click', () => {
            this.togglePause();
        });
        
        // Resume button
        document.getElementById('resumeBtn').addEventListener('click', () => {
            this.resumeGame();
        });
    }
    
    startGame() {
        document.getElementById('startScreen').style.display = 'none';
        this.gameRunning = true;
        this.score = 0;
        this.timeLeft = 60;
        this.updateUI();
        
        // Show hammer when game starts
        if (this.hammer) {
            this.hammer.visible = true;
        }
        
        // Start game timer
        this.gameTimer = setInterval(() => {
            this.timeLeft--;
            this.updateUI();
            
            if (this.timeLeft <= 0) {
                this.endGame();
            }
        }, 1000);
        
        // Start spawning moles
        this.spawnMole();
    }
    
    spawnMole() {
        if (!this.gameRunning || this.isPaused) return;
        
        // Hide current mole if exists
        if (this.activeMole) {
            this.activeMole.userData.isActive = false;
            this.activeMole.position.y = -2.5;
            // Clear any existing hide timer
            if (this.activeMole.userData.hideTimer) {
                clearTimeout(this.activeMole.userData.hideTimer);
                this.activeMole.userData.hideTimer = null;
            }
            
            // Clear any stored remaining hide time
            if (this.activeMole.userData.remainingHideTime) {
                delete this.activeMole.userData.remainingHideTime;
            }
            // Also hide the collision sphere
            if (this.activeMole.userData.collisionSphere) {
                this.activeMole.userData.collisionSphere.userData.isActive = false;
                this.activeMole.userData.collisionSphere.position.y = -2.5;
            }
        }
        
        // Select random hole
        const randomIndex = Math.floor(Math.random() * this.moles.length);
        this.activeMole = this.moles[randomIndex];
        this.activeMole.userData.isActive = true;
        // Also activate the collision sphere
        if (this.activeMole.userData.collisionSphere) {
            this.activeMole.userData.collisionSphere.userData.isActive = true;
        }
        
        // Animate mole popping up
        const targetY = -1.5;
        const duration = 500; // 0.5 seconds
        const startTime = Date.now();
        
        const animateUp = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            this.activeMole.position.y = -2.5 + (targetY + 2.5) * progress;
            // Also animate the collision sphere
            if (this.activeMole.userData.collisionSphere) {
                this.activeMole.userData.collisionSphere.position.y = -2.5 + (targetY + 2.5) * progress;
            }
            
            if (progress < 1) {
                requestAnimationFrame(animateUp);
            } else {
                // Mole is up, schedule it to go down after minimum 1 second
                const hideDelay = Math.random() * 2000 + 1000; // Minimum 1 second + random 0-2 seconds = 1-3 seconds total
                this.activeMole.userData.hideDelay = hideDelay;
                this.activeMole.userData.hideStartTime = Date.now();
                this.activeMole.userData.hideTimer = setTimeout(() => {
                    if (this.activeMole && this.activeMole.userData.isActive) {
                        this.hideMole();
                    }
                }, hideDelay);
            }
        };
        
        animateUp();
        
        // Schedule next mole spawn
        this.moleTimer = setTimeout(() => {
            this.spawnMole();
        }, Math.random() * 2000 + 1500); // 1.5-3.5 seconds
    }
    
    hideMole() {
        if (this.activeMole && this.activeMole.userData.isActive) {
            this.activeMole.userData.isActive = false;
            
            // Clear the hide timer
            if (this.activeMole.userData.hideTimer) {
                clearTimeout(this.activeMole.userData.hideTimer);
                this.activeMole.userData.hideTimer = null;
            }
            
            // Clear any stored remaining hide time
            if (this.activeMole.userData.remainingHideTime) {
                delete this.activeMole.userData.remainingHideTime;
            }
            
            const duration = 300; // 0.3 seconds
            const startTime = Date.now();
            const startY = this.activeMole.position.y;
            
            const animateDown = () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / duration, 1);
                
                this.activeMole.position.y = startY - (startY + 2.5) * progress;
                // Also animate the collision sphere down
                if (this.activeMole.userData.collisionSphere) {
                    this.activeMole.userData.collisionSphere.position.y = startY - (startY + 2.5) * progress;
                }
                
                if (progress < 1) {
                    requestAnimationFrame(animateDown);
                }
            };
            
            animateDown();
        }
    }
    
    whackMole(mole) {
        if (!mole.userData.isActive) return;
        
        // If game is paused, just whack the mole without spawning a new one
        if (this.isPaused) {
            // Increase score
            this.score += 10;
            this.updateUI();
            
            // Clear the hide timer if it exists
            if (mole.userData.hideTimer) {
                clearTimeout(mole.userData.hideTimer);
                mole.userData.hideTimer = null;
            }
            
            // Clear any stored remaining hide time
            if (mole.userData.remainingHideTime) {
                delete mole.userData.remainingHideTime;
            }
            
            // Visual feedback
            mole.material.color.setHex(0xff0000);
            setTimeout(() => {
                mole.material.color.setHex(0x8B4513);
            }, 200);
            
            // Hide the mole immediately
            mole.userData.isActive = false;
            mole.position.y = -2.5;
            // Also hide the collision sphere
            if (mole.userData.collisionSphere) {
                mole.userData.collisionSphere.userData.isActive = false;
                mole.userData.collisionSphere.position.y = -2.5;
            }
            
            // Create particle effect
            this.createWhackEffect(mole.position);
            
            // Clear the active mole reference since it's been whacked
            if (this.activeMole === mole) {
                this.activeMole = null;
            }
            
            return;
        }
        
        // Increase score
        this.score += 10;
        this.updateUI();
        
        // Clear the hide timer if it exists
        if (mole.userData.hideTimer) {
            clearTimeout(mole.userData.hideTimer);
            mole.userData.hideTimer = null;
        }
        
        // Clear any stored remaining hide time
        if (mole.userData.remainingHideTime) {
            delete mole.userData.remainingHideTime;
        }
        
        // Visual feedback
        mole.material.color.setHex(0xff0000);
        setTimeout(() => {
            mole.material.color.setHex(0x8B4513);
        }, 200);
        
        // Hide the mole immediately
        mole.userData.isActive = false;
        mole.position.y = -2.5;
        // Also hide the collision sphere
        if (mole.userData.collisionSphere) {
            mole.userData.collisionSphere.userData.isActive = false;
            mole.userData.collisionSphere.position.y = -2.5;
        }
        
        // Create particle effect
        this.createWhackEffect(mole.position);
    }
    
    createWhackEffect(position) {
        const particleCount = 20;
        const particles = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const velocities = [];
        
        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = position.x;
            positions[i * 3 + 1] = position.y;
            positions[i * 3 + 2] = position.z;
            
            velocities.push({
                x: (Math.random() - 0.5) * 0.2,
                y: Math.random() * 0.3,
                z: (Math.random() - 0.5) * 0.2
            });
        }
        
        particles.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        const particleMaterial = new THREE.PointsMaterial({
            size: 0.1,
            color: 0xffd700,
            transparent: true,
            opacity: 1
        });
        
        const particleSystem = new THREE.Points(particles, particleMaterial);
        particleSystem.userData = { velocities, life: 1.0 };
        this.scene.add(particleSystem);
        
        // Animate particles
        const animateParticles = () => {
            const positions = particleSystem.geometry.attributes.position.array;
            
            for (let i = 0; i < particleCount; i++) {
                positions[i * 3] += velocities[i].x;
                positions[i * 3 + 1] += velocities[i].y;
                positions[i * 3 + 2] += velocities[i].z;
                
                velocities[i].y -= 0.01; // Gravity
            }
            
            particleSystem.geometry.attributes.position.needsUpdate = true;
            particleSystem.material.opacity = particleSystem.userData.life;
            
            particleSystem.userData.life -= 0.02;
            
            if (particleSystem.userData.life > 0) {
                requestAnimationFrame(animateParticles);
            } else {
                this.scene.remove(particleSystem);
            }
        };
        
        animateParticles();
    }
    
    updateUI() {
        document.getElementById('score').textContent = `Score: ${this.score}`;
        document.getElementById('timer').textContent = `Time: ${this.timeLeft}s`;
    }
    
    endGame() {
        this.gameRunning = false;
        this.isPaused = false;
        clearInterval(this.gameTimer);
        clearTimeout(this.moleTimer);
        
        // Hide any active mole
        if (this.activeMole) {
            this.activeMole.userData.isActive = false;
            this.activeMole.position.y = -2.5;
            // Also hide the collision sphere
            if (this.activeMole.userData.collisionSphere) {
                this.activeMole.userData.collisionSphere.userData.isActive = false;
                this.activeMole.userData.collisionSphere.position.y = -2.5;
            }
        }
        
        // Hide hammer when game ends
        if (this.hammer) {
            this.hammer.visible = false;
        }
        
        // Reset pause button
        document.getElementById('pauseBtn').textContent = '⏸️ Pause';
        document.getElementById('pauseBtn').classList.remove('paused');
        document.getElementById('pauseScreen').style.display = 'none';
        
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('gameOver').style.display = 'block';
    }
    
    togglePause() {
        if (!this.gameRunning) return;
        
        if (this.isPaused) {
            this.resumeGame();
        } else {
            this.pauseGame();
        }
    }
    
    pauseGame() {
        if (!this.gameRunning || this.isPaused) return;
        
        this.isPaused = true;
        this.pauseStartTime = Date.now();
        
        // Pause the game timer
        if (this.gameTimer) {
            clearInterval(this.gameTimer);
            this.gameTimer = null;
        }
        
        // Pause mole spawning
        if (this.moleTimer) {
            clearTimeout(this.moleTimer);
            this.moleTimer = null;
        }
        
        // Pause mole hide timer if active, but keep the mole visible
        if (this.activeMole && this.activeMole.userData.hideTimer) {
            clearTimeout(this.activeMole.userData.hideTimer);
            this.activeMole.userData.hideTimer = null;
            // Store the remaining time for when we resume
            this.activeMole.userData.remainingHideTime = this.activeMole.userData.hideDelay - (Date.now() - this.activeMole.userData.hideStartTime);
        }
        
        // Hide hammer when paused
        if (this.hammer) {
            this.hammer.visible = false;
        }
        
        // Update UI
        document.getElementById('pauseBtn').textContent = '▶️ Resume';
        document.getElementById('pauseBtn').classList.add('paused');
        document.getElementById('pauseScreen').style.display = 'block';
    }
    
    resumeGame() {
        if (!this.gameRunning || !this.isPaused) return;
        
        this.isPaused = false;
        
        // Calculate total paused time
        if (this.pauseStartTime > 0) {
            this.totalPausedTime += Date.now() - this.pauseStartTime;
            this.pauseStartTime = 0;
        }
        
        // Resume the game timer
        this.gameTimer = setInterval(() => {
            this.timeLeft--;
            this.updateUI();
            
            if (this.timeLeft <= 0) {
                this.endGame();
            }
        }, 1000);
        
        // Resume mole spawning
        this.spawnMole();
        
        // Resume hide timer for active mole if it was paused
        if (this.activeMole && this.activeMole.userData.isActive && this.activeMole.userData.remainingHideTime) {
            const remainingTime = Math.max(0, this.activeMole.userData.remainingHideTime);
            this.activeMole.userData.hideTimer = setTimeout(() => {
                if (this.activeMole && this.activeMole.userData.isActive) {
                    this.hideMole();
                }
            }, remainingTime);
            // Clear the stored remaining time
            delete this.activeMole.userData.remainingHideTime;
        }
        
        // Show hammer when resuming
        if (this.hammer) {
            this.hammer.visible = true;
        }
        
        // Update UI
        document.getElementById('pauseBtn').textContent = '⏸️ Pause';
        document.getElementById('pauseBtn').classList.remove('paused');
        document.getElementById('pauseScreen').style.display = 'none';
    }
    
    restartGame() {
        document.getElementById('gameOver').style.display = 'none';
        this.isPaused = false;
        this.pauseStartTime = 0;
        this.totalPausedTime = 0;
        this.startGame();
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        // Rotate particle system
        if (this.particleSystem) {
            this.particleSystem.rotation.y += 0.001;
        }
        
        // Animate camera slightly
        const time = Date.now() * 0.0001;
        this.camera.position.x = Math.sin(time) * 0.5;
        this.camera.position.z = 10 + Math.cos(time) * 0.5;
        this.camera.lookAt(0, 0, 0);
        
        this.renderer.render(this.scene, this.camera);
    }
}

// Initialize game when page loads
window.addEventListener('load', () => {
    new WhackAMoleGame();
});
