// Game State
let gameState = {
    powerChoice: null,
    logsChoice: null,
    signalChoice: null,
    examineChoice: null,
    finalChoice: null,
    startTime: null,
    endTime: null,
    unlockedEndings: new Set(),
    isMuted: false,
    volume: 0.7,
    textSpeed: 'medium',
    visualIntensity: 'high'
};

// Audio context
let audioContext = null;
let audioNodes = {};
let currentOscillators = [];

// Load settings from memory
function loadSettings() {
    // Settings are stored in memory only
    return gameState;
}

// Save settings to memory
function saveSettings() {
    // Settings persist in gameState for the session
}

// Text typing speeds
const TEXT_SPEEDS = {
    fast: 15,
    medium: 30,
    slow: 50
};

// Initialize game
function initGame() {
    console.log('The Last Signal - Game Initialized');
    loadSettings();
    setupAudio();
    setupEventListeners();
    updateSettingsDisplay();
    loadEndingGallery();
}

// Setup Web Audio API
function setupAudio() {
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        // Create ambient sound nodes
        createAmbientSound();
    } catch (e) {
        console.log('Web Audio API not supported');
    }
}

// Create ambient soundscape
function createAmbientSound() {
    if (!audioContext || gameState.isMuted) return;
    
    // Low frequency hull groan
    const hullOsc = audioContext.createOscillator();
    const hullGain = audioContext.createGain();
    hullOsc.type = 'sine';
    hullOsc.frequency.setValueAtTime(60, audioContext.currentTime);
    hullGain.gain.setValueAtTime(0.05 * gameState.volume, audioContext.currentTime);
    hullOsc.connect(hullGain);
    hullGain.connect(audioContext.destination);
    hullOsc.start();
    currentOscillators.push(hullOsc);
    
    // Electrical hum
    const elecOsc = audioContext.createOscillator();
    const elecGain = audioContext.createGain();
    elecOsc.type = 'sawtooth';
    elecOsc.frequency.setValueAtTime(120, audioContext.currentTime);
    elecGain.gain.setValueAtTime(0.02 * gameState.volume, audioContext.currentTime);
    elecOsc.connect(elecGain);
    elecGain.connect(audioContext.destination);
    elecOsc.start();
    currentOscillators.push(elecOsc);
}

// Play alert sound
function playAlertSound() {
    if (!audioContext || gameState.isMuted) return;
    
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, audioContext.currentTime);
    gain.gain.setValueAtTime(0.1 * gameState.volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start();
    osc.stop(audioContext.currentTime + 0.2);
}

// Play signal corruption sound
function playCorruptionSound() {
    if (!audioContext || gameState.isMuted) return;
    
    const noise = audioContext.createBufferSource();
    const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 0.5, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    noise.buffer = buffer;
    
    const filter = audioContext.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2000, audioContext.currentTime);
    
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0.05 * gameState.volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioContext.destination);
    noise.start();
    noise.stop(audioContext.currentTime + 0.5);
}

// Setup event listeners
function setupEventListeners() {
    // Mute button
    const muteBtn = document.getElementById('muteButton');
    muteBtn.addEventListener('click', toggleMute);
    
    // Settings sliders
    const volumeSlider = document.getElementById('volumeSlider');
    volumeSlider.addEventListener('input', updateVolume);
    
    const textSpeed = document.getElementById('textSpeed');
    textSpeed.addEventListener('change', updateTextSpeed);
    
    const visualIntensity = document.getElementById('visualIntensity');
    visualIntensity.addEventListener('change', updateVisualIntensity);
    
    // Keyboard support
    document.addEventListener('keydown', handleKeyPress);
}

// Handle keyboard input
function handleKeyPress(e) {
    if (e.key === ' ' || e.key === 'Enter') {
        const continueBtn = document.querySelector('.scene.active .continue-button');
        if (continueBtn && continueBtn.offsetParent !== null) {
            continueBtn.click();
            e.preventDefault();
        }
    }
}

// Start new game
function startGame() {
    gameState.startTime = Date.now();
    gameState.powerChoice = null;
    gameState.logsChoice = null;
    gameState.signalChoice = null;
    gameState.examineChoice = null;
    gameState.finalChoice = null;
    
    // Hide menu UI completely
    const mainMenu = document.getElementById('main-menu');
    mainMenu.classList.add('hidden');
    
    // Switch from decorative menu background to plain gameplay background
    const background = document.getElementById('background');
    background.classList.remove('menu-background');
    background.classList.add('gameplay-background');
    
    // Hide stars for clean, plain background during gameplay
    const stars = document.querySelector('.stars');
    stars.classList.add('hidden');
    
    // Show status bar
    document.getElementById('statusBar').style.display = 'flex';
    
    // Start life support timer
    startLifeSupportTimer();
    
    // Resume audio context
    if (audioContext && audioContext.state === 'suspended') {
        audioContext.resume();
    }
    
    transitionToScene('scene-opening', 'ORBITAL STATION AETHEL');
    hideRadio();
}

// Decision: Power Management
function makePowerDecision(choice) {
    gameState.powerChoice = choice;
    
    event.target.classList.add('selected');
    document.querySelectorAll('#powerChoiceContainer .choice-button').forEach(btn => {
        btn.disabled = true;
    });
    
    playAlertSound();
    
    setTimeout(() => {
        let rhysResponse = '';
        
        if (choice === 'life-support') {
            rhysResponse = 'Good call, Elara. At least we\'ll have time to... *coughs* to think this through. Life support is holding steady.';
        } else {
            rhysResponse = 'You\'re gambling with our lives for a signal that might not even exist. I hope you know what you\'re doing.';
        }
        
        showRadio(rhysResponse);
        
        setTimeout(() => {
            hideRadio();
            transitionToScene('scene-logs', 'DATA ARCHIVES');
        }, 4000);
    }, 1000);
}

// Decision: Station Logs
function makeLogsDecision(choice) {
    gameState.logsChoice = choice;
    
    event.target.classList.add('selected');
    document.querySelectorAll('#logsChoiceContainer .choice-button').forEach(btn => {
        btn.disabled = true;
    });
    
    playAlertSound();
    
    setTimeout(() => {
        let rhysResponse = '';
        
        if (choice === 'tell-rhys') {
            rhysResponse = 'Project Exodus? I\'ve... I\'ve heard rumors. They were planning something before the DecLine. Elara, if this is real... maybe we weren\'t abandoned after all.';
        } else {
            rhysResponse = 'Elara? You there? You\'ve been quiet. Everything okay with the systems?';
        }
        
        showRadio(rhysResponse);
        
        setTimeout(() => {
            hideRadio();
            transitionToScene('scene-prep', 'COMMUNICATIONS HUB');
        }, 4500);
    }, 1000);
}

// Life support timer
let lifeSupportInterval = null;
let lifeSupportSeconds = 1200; // 20 minutes

function startLifeSupportTimer() {
    lifeSupportSeconds = 1200;
    
    if (lifeSupportInterval) clearInterval(lifeSupportInterval);
    
    lifeSupportInterval = setInterval(() => {
        lifeSupportSeconds--;
        
        const minutes = Math.floor(lifeSupportSeconds / 60);
        const seconds = lifeSupportSeconds % 60;
        const timeStr = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        document.getElementById('lifeTimer').textContent = `LIFE SUPPORT: ${timeStr}`;
        
        if (lifeSupportSeconds <= 0) {
            clearInterval(lifeSupportInterval);
        }
    }, 1000);
}

// Toggle settings modal
function toggleSettings() {
    const modal = document.getElementById('settingsModal');
    modal.classList.toggle('active');
}

// Update volume
function updateVolume(e) {
    gameState.volume = e.target.value / 100;
    document.getElementById('volumeValue').textContent = `${e.target.value}%`;
    
    // Update all audio nodes
    if (audioContext && currentOscillators.length > 0) {
        stopAllAudio();
        createAmbientSound();
    }
    
    saveSettings();
}

// Update text speed
function updateTextSpeed(e) {
    gameState.textSpeed = e.target.value;
    document.getElementById('speedValue').textContent = e.target.value.charAt(0).toUpperCase() + e.target.value.slice(1);
    saveSettings();
}

// Update visual intensity
function updateVisualIntensity(e) {
    gameState.visualIntensity = e.target.value;
    document.getElementById('intensityValue').textContent = e.target.value.charAt(0).toUpperCase() + e.target.value.slice(1);
    
    const vignette = document.getElementById('vignette');
    const particles = document.getElementById('particles');
    
    if (e.target.value === 'low') {
        vignette.style.display = 'none';
        particles.style.display = 'none';
    } else {
        vignette.style.display = 'block';
        particles.style.display = 'block';
    }
    
    saveSettings();
}

// Update settings display
function updateSettingsDisplay() {
    document.getElementById('volumeSlider').value = gameState.volume * 100;
    document.getElementById('volumeValue').textContent = `${Math.round(gameState.volume * 100)}%`;
    document.getElementById('textSpeed').value = gameState.textSpeed;
    document.getElementById('speedValue').textContent = gameState.textSpeed.charAt(0).toUpperCase() + gameState.textSpeed.slice(1);
    document.getElementById('visualIntensity').value = gameState.visualIntensity;
    document.getElementById('intensityValue').textContent = gameState.visualIntensity.charAt(0).toUpperCase() + gameState.visualIntensity.slice(1);
}

// Toggle mute
function toggleMute() {
    gameState.isMuted = !gameState.isMuted;
    const btn = document.getElementById('muteButton');
    
    if (gameState.isMuted) {
        btn.textContent = '🔇';
        btn.classList.add('muted');
        stopAllAudio();
    } else {
        btn.textContent = '🔊';
        btn.classList.remove('muted');
        createAmbientSound();
    }
}

// Stop all audio
function stopAllAudio() {
    currentOscillators.forEach(osc => {
        try {
            osc.stop();
        } catch (e) {}
    });
    currentOscillators = [];
}

// Scene management with transitions
function showScene(sceneId) {
    const scenes = document.querySelectorAll('.scene');
    scenes.forEach(scene => scene.classList.remove('active'));
    
    const targetScene = document.getElementById(sceneId);
    if (targetScene) {
        targetScene.classList.add('active');
        typewriteScene(targetScene);
    }
}

function transitionToScene(sceneId, title = null) {
    playAlertSound();
    
    const overlay = document.getElementById('transitionOverlay');
    const sceneTitle = document.getElementById('sceneTitle');
    
    // Fade to black
    overlay.classList.add('active');
    
    setTimeout(() => {
        // Show scene title
        if (title) {
            sceneTitle.textContent = title;
            sceneTitle.classList.add('show');
        }
        
        // Change scene
        showScene(sceneId);
        
        // Fade from black
        setTimeout(() => {
            overlay.classList.remove('active');
            
            if (title) {
                setTimeout(() => {
                    sceneTitle.classList.remove('show');
                }, 2500);
            }
        }, 500);
    }, 500);
}

// Typewriter effect for scene text
function typewriteScene(sceneElement) {
    const textElements = sceneElement.querySelectorAll('.scene-text');
    const speed = TEXT_SPEEDS[gameState.textSpeed];
    let delay = 0;
    
    textElements.forEach((element, index) => {
        const text = element.getAttribute('data-text') || element.textContent;
        element.textContent = '';
        element.classList.add('typed');
        
        setTimeout(() => {
            typeText(element, text, speed, () => {
                // Show continue button after last text
                if (index === textElements.length - 1) {
                    showContinueButton(sceneElement);
                }
            });
        }, delay);
        
        // Stagger text animations
        delay += text.length * speed + 300;
    });
}

// Type individual text
function typeText(element, text, speed, callback) {
    let index = 0;
    
    // Handle HTML tags
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = text;
    const plainText = tempDiv.textContent;
    
    element.innerHTML = '';
    
    function typeChar() {
        if (index < plainText.length) {
            // Get character
            const char = plainText.charAt(index);
            
            // For HTML content, we need to reconstruct it
            element.textContent = plainText.substring(0, index + 1);
            
            index++;
            setTimeout(typeChar, speed);
        } else {
            // Restore HTML formatting
            element.innerHTML = text;
            if (callback) callback();
        }
    }
    
    typeChar();
}

// Show continue button
function showContinueButton(sceneElement) {
    const continueContainer = sceneElement.querySelector('[id$="Continue"]');
    if (continueContainer) {
        continueContainer.style.display = 'flex';
    }
}

// Radio monitor functions with effects
function showRadio(text, nextSceneId = null, delay = 3000) {
    const radioMonitor = document.getElementById('radioMonitor');
    const radioText = document.getElementById('radioText');
    
    radioMonitor.classList.remove('active');
    
    // Play radio static
    playAlertSound();
    
    setTimeout(() => {
        radioText.classList.add('static-effect');
        typeText(radioText, text, TEXT_SPEEDS[gameState.textSpeed] * 0.8);
        radioMonitor.classList.add('active');
        
        setTimeout(() => {
            radioText.classList.remove('static-effect');
        }, 500);
        
        if (nextSceneId) {
            setTimeout(() => {
                transitionToScene(nextSceneId);
            }, delay);
        }
    }, 800); // Radio latency delay
}

function showRadioWithDelay(text, nextSceneId) {
    showRadio(text, nextSceneId, 4000);
}

function hideRadio() {
    const radioMonitor = document.getElementById('radioMonitor');
    radioMonitor.classList.remove('active');
}

// Create particle effects
function createParticles() {
    if (gameState.visualIntensity === 'low') return;
    
    const container = document.getElementById('particles');
    container.innerHTML = '';
    container.classList.add('active');
    
    for (let i = 0; i < 15; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.animationDelay = `${Math.random() * 3}s`;
        particle.style.animationDuration = `${3 + Math.random() * 2}s`;
        container.appendChild(particle);
    }
}

function removeParticles() {
    const container = document.getElementById('particles');
    container.classList.remove('active');
    setTimeout(() => {
        container.innerHTML = '';
    }, 1000);
}

// Signal flash effect with particles
function triggerSignalFlash() {
    const flash = document.getElementById('signalFlash');
    flash.classList.add('active');
    
    playCorruptionSound();
    createParticles();
    
    setTimeout(() => {
        flash.classList.remove('active');
    }, 1000);
    
    setTimeout(() => {
        removeParticles();
    }, 3000);
}

// Decision: Signal Choice
function triggerDecision1() {
    triggerSignalFlash();
    
    const vignette = document.getElementById('vignette');
    const warningLight = document.getElementById('warningLight');
    
    if (gameState.visualIntensity !== 'low') {
        vignette.classList.add('active');
    }
    warningLight.classList.add('decision');
    
    showRadio('What was that?! Elara, is it REAL? Is it REAL?! *coughs* The oxygen... tell me it\'s real!');
    
    setTimeout(() => {
        transitionToScene('scene-decision1');
    }, 4500);
}

// Make Decision 1
function makeDecision1(choice) {
    gameState.signalChoice = choice;
    
    // Mark choice as selected
    event.target.classList.add('selected');
    document.querySelectorAll('#choice1Container .choice-button').forEach(btn => {
        btn.disabled = true;
    });
    
    playAlertSound();
    
    setTimeout(() => {
        const vignette = document.getElementById('vignette');
        const warningLight = document.getElementById('warningLight');
        vignette.classList.remove('active');
        warningLight.classList.remove('decision');
        
        let rhysResponse = '';
        
        // Rhys's response varies based on trust (logs decision)
        if (choice === 'hopeful') {
            if (gameState.logsChoice === 'tell-rhys') {
                rhysResponse = 'Project Exodus! It\'s REAL! They\'re coming back! Elara, we did it! We... *voice breaking* we survived long enough!';
            } else {
                rhysResponse = 'Yes! YES! Oh god, we\'re saved! We\'re actually saved! Elara, I... *breathing heavily* I need to understand this signal!';
            }
        } else {
            if (gameState.logsChoice === 'tell-rhys') {
                rhysResponse = 'But... but what about Project Exodus? You told me about the logs. Are you saying it was all for nothing?';
            } else {
                rhysResponse = '*long pause* You\'ve been hiding something. I can hear it in your voice. Fine. Just... just keep moving.';
            }
        }
        
        showRadio(rhysResponse);
        
        setTimeout(() => {
            hideRadio();
            transitionToScene('scene-examine', 'COMMUNICATIONS HUB');
        }, 5000);
    }, 1000);
}

// Decision: Signal Examination
function makeExamineDecision(choice) {
    gameState.examineChoice = choice;
    
    event.target.classList.add('selected');
    document.querySelectorAll('#examineChoiceContainer .choice-button').forEach(btn => {
        btn.disabled = true;
    });
    
    playAlertSound();
    
    setTimeout(() => {
        let rhysResponse = '';
        
        if (choice === 'risk') {
            if (gameState.powerChoice === 'life-support') {
                rhysResponse = 'Wait, life support is dropping fast! What are you doing?! *alarm sounds* We\'re losing oxygen at twice the rate!';
            } else {
                rhysResponse = 'Systems are straining... but I\'m getting better readings. Elara, the signal... it\'s fragmenting but there\'s definitely a pattern!';
            }
        } else {
            rhysResponse = 'Playing it safe? After everything? *frustrated sigh* Fine. Maybe you\'re right. Maybe we don\'t need to know.';
        }
        
        showRadio(rhysResponse);
        
        setTimeout(() => {
            hideRadio();
            transitionToScene('scene-breach', 'HULL BREACH ALERT');
            setTimeout(() => {
                updateBreachScene();
            }, 2000);
        }, 4500);
    }, 1000);
}

// Transition from scene-breach which shows automatically
function initBreachScene() {
    updateBreachScene();
}

// Update breach scene based on choices
function updateBreachScene() {
    let contextText = '';
    let rhysMessage = '';
    
    // Context varies based on power and examination choices
    if (gameState.examineChoice === 'risk' && gameState.powerChoice === 'life-support') {
        contextText = 'The power drain from the signal boost has accelerated the station\'s decay. You can feel the structure failing around you.';
        rhysMessage = 'The station can\'t take much more! We need to get to that pod NOW!';
    } else if (gameState.examineChoice === 'risk') {
        contextText = 'The boosted signal has revealed something in the data... but at what cost? The station groans in protest.';
        rhysMessage = 'I\'m reading massive structural damage! Elara, we\'re out of time!';
    } else {
        contextText = 'The breach was inevitable. The station has been dying for years. This is just the final failure.';
        rhysMessage = 'Hull breach confirmed. This is it, Elara. We need to make our final call.';
    }
    
    document.getElementById('breachContext').setAttribute('data-text', contextText);
    
    showRadio(rhysMessage);
    
    setTimeout(() => {
        const continueBtn = document.getElementById('breachContinue');
        if (continueBtn) {
            continueBtn.style.display = 'flex';
        }
    }, 4000);
}

// Proceed after breach scene
function proceedAfterBreach() {
    let transitText = '';
    
    // Set transit text based on signal choice
    if (gameState.signalChoice === 'hopeful') {
        transitText = 'Rhys\'s hope echoes in your mind. Despite the chaos, despite the dying station, he still believes.';
    } else {
        transitText = 'The cold reality settles over you. This station is a tomb. You\'re just trying to escape it.';
    }
    
    document.getElementById('transitText').setAttribute('data-text', transitText);
    
    transitionToScene('scene-pod', 'ESCAPE POD BAY');
}

// Decision 2 trigger
function triggerDecision2() {
    const vignette = document.getElementById('vignette');
    const warningLight = document.getElementById('warningLight');
    
    if (gameState.visualIntensity !== 'low') {
        vignette.classList.add('critical');
    }
    warningLight.classList.add('decision');
    
    let contextText = '';
    let rhysMessage = '';
    
    // Complex branching based on all previous choices
    if (gameState.signalChoice === 'hopeful') {
        if (gameState.logsChoice === 'tell-rhys') {
            rhysMessage = 'Elara, you go! Complete Project Exodus! Get Earth to come back! *coughing* I trust you. I believe in you!';
            contextText = 'Rhys is full of hope and trust. He believes in the signal, in you, in everything. His faith is absolute.';
        } else {
            rhysMessage = 'You have to survive! Boost that signal! *gasping* I don\'t know what you\'re not telling me, but... you have to make it!';
            contextText = 'Rhys is hopeful but uncertain. There\'s a distance between you now, secrets creating walls.';
        }
    } else {
        if (gameState.logsChoice === 'tell-rhys') {
            rhysMessage = 'You told me about Exodus, then said it was fake. I don\'t... *voice breaking* I don\'t know what to believe anymore.';
            contextText = 'Rhys is confused and hurt. Your contradictions have shaken his trust in everything.';
        } else {
            rhysMessage = '*long silence* One of us lives. That\'s all that matters now. Make your choice, Elara.';
            contextText = 'Rhys is resigned and cold. The weight of unspoken truths hangs between you like a void.';
        }
    }
    
    document.getElementById('decision2Context').setAttribute('data-text', contextText);
    
    showRadio(rhysMessage);
    
    setTimeout(() => {
        transitionToScene('scene-decision2');
    }, 5500);
}

// Make Decision 2 and show ending
function makeDecision2(choice) {
    gameState.finalChoice = choice;
    gameState.endTime = Date.now();
    
    // Mark choice as selected
    event.target.classList.add('selected');
    document.querySelectorAll('#choice2Container .choice-button').forEach(btn => {
        btn.disabled = true;
    });
    
    playAlertSound();
    
    setTimeout(() => {
        const vignette = document.getElementById('vignette');
        const warningLight = document.getElementById('warningLight');
        vignette.classList.remove('active');
        vignette.classList.remove('critical');
        warningLight.classList.remove('decision');
        
        // Stop life support timer
        if (lifeSupportInterval) {
            clearInterval(lifeSupportInterval);
        }
        
        let endingData = getEnding();
        
        showRadio(endingData.radioMessage);
        
        setTimeout(() => {
            hideRadio();
            transitionToScene('scene-ending', endingData.title.toUpperCase());
            
            setTimeout(() => {
                displayEnding(endingData);
            }, 1500);
        }, 6000);
    }, 1000);
}

// Get ending based on all 5 decisions
function getEnding() {
    const power = gameState.powerChoice;
    const logs = gameState.logsChoice;
    const signal = gameState.signalChoice;
    const examine = gameState.examineChoice;
    const final = gameState.finalChoice;
    
    // 8 distinct ending paths based on key decision combinations
    
    // Path 1: Trusted Hope (tell + hopeful + survive)
    if (logs === 'tell-rhys' && signal === 'hopeful' && final === 'survive') {
        return {
            endingId: 'trusted-hope',
            title: 'Trusted Hope',
            text: 'The pod launches. Through the window, Rhys salutes you with tears streaming down his face. You shared everything with him—the logs, the hope, the dream of Project Exodus. As you reach the transport hub, you amplify the signal across every frequency, broadcasting humanity\'s last beacon into the void. The stars watch in silence. You don\'t know if Earth will answer, but you trusted each other until the end. That trust was the real signal. That connection was what mattered.',
            radioMessage: 'Go! Broadcast Project Exodus! I trust you, Elara! *voice breaking* Bring them home for both of us! Thank you for believing!',
            tone: 'hopeful'
        };
    }
    
    // Path 2: Shared Sacrifice (tell + hopeful + sacrifice)
    else if (logs === 'tell-rhys' && signal === 'hopeful' && final === 'sacrifice') {
        return {
            endingId: 'shared-sacrifice',
            title: 'Shared Sacrifice',
            text: 'You force Rhys into the pod as he screams in protest. "Complete Project Exodus," you tell him, sealing the lock. You shared the truth with him, trusted him with everything. Now you give him the final gift: life. The pod launches into the dark. Rhys pounds on the glass, but you\'re already turning away, walking back into the dying station. You face the darkness alone, but your sacrifice has meaning. He will remember. He will tell your story. That is enough.',
            radioMessage: 'NO! Elara, please! We were supposed to do this together! *sobbing* I\'ll tell them about you! I promise! I\'ll make them remember!',
            tone: 'tragic'
        };
    }
    
    // Path 3: Hopeful Burden (hide + hopeful + survive)
    else if (logs === 'hide' && signal === 'hopeful' && final === 'survive') {
        return {
            endingId: 'hopeful-burden',
            title: 'Hopeful Burden',
            text: 'The pod launches. Rhys watches you leave, hope still burning in his eyes despite your secrets. You carry the weight of Project Exodus alone—the knowledge you never shared, the truth you kept hidden. As you boost the signal into space, you wonder: was your hope real, or were you just trying to believe? The stars offer no answers. You survived, but the secrets you carried will haunt you forever. Hope has a price, and you\'re paying it.',
            radioMessage: 'Go, Elara! Boost that signal! *coughing* I believe... I believe they\'re coming back! Whatever you\'re not telling me... I hope it was worth it.',
            tone: 'bittersweet'
        };
    }
    
    // Path 4: Secrets and Sacrifice (hide + hopeful + sacrifice)
    else if (logs === 'hide' && signal === 'hopeful' && final === 'sacrifice') {
        return {
            endingId: 'secrets-sacrifice',
            title: 'Secrets and Sacrifice',
            text: 'You shove Rhys into the pod, your secret about Project Exodus dying with you. "Go. Just go." His confusion turns to understanding as the launch sequence begins. You kept the truth from him to protect him—or maybe to protect yourself. Now you\'ll never know if the signal was real. The pod disappears into darkness. You stand alone in the station, your secrets consuming you. You chose hope for him, but never trusted him with the truth. That distance defines your end.',
            radioMessage: 'Elara?! What are you— *realization* You knew something. You always knew! Tell me! TELL ME! *pod launches* No...',
            tone: 'tragic'
        };
    }
    
    // Path 5: Shared Pragmatism (tell + reset + survive)
    else if (logs === 'tell-rhys' && signal === 'reset' && final === 'survive') {
        return {
            endingId: 'shared-pragmatism',
            title: 'Shared Pragmatism',
            text: 'The pod launches. Rhys\'s face is a mask of confusion—you told him about Project Exodus, then called the signal fake. As you drift through space, surrounded by dead machinery, you understand: the truth is complicated. Maybe the signal was real once. Maybe it could have been. But pragmatism demanded you call it what it was—a ghost. You survived by facing reality, even when reality hurt. You shared your burden with him, and now you both carry it.',
            radioMessage: '*long pause* I don\'t understand, Elara. Exodus was real, but the signal isn\'t? *resigned* Maybe it doesn\'t matter anymore. Just... survive.',
            tone: 'realistic'
        };
    }
    
    // Path 6: Pragmatic Redemption (tell + reset + sacrifice)
    else if (logs === 'tell-rhys' && signal === 'reset' && final === 'sacrifice') {
        return {
            endingId: 'pragmatic-redemption',
            title: 'Pragmatic Redemption',
            text: 'You force Rhys into the pod despite his protests. You told him the truth about Project Exodus, then shattered his hope by calling the signal false. Now you give him the only truth that matters: survival. The pod launches. Rhys\'s face twists with emotion—anger, gratitude, grief. You turn back to the dying station. You were pragmatic until the end, but your final choice was anything but practical. It was human. It was love. That contradiction defines you.',
            radioMessage: 'You tell me the truth, then take away hope, then... *voice breaking* then you do this? Elara, I don\'t— Thank you. Damn you. Thank you.',
            tone: 'redemptive'
        };
    }
    
    // Path 7: Lonely Truth (hide + reset + survive)
    else if (logs === 'hide' && signal === 'reset' && final === 'survive') {
        return {
            endingId: 'lonely-truth',
            title: 'Lonely Truth',
            text: 'The pod launches. Rhys turns away, unable to face you. You kept secrets, rejected hope, and chose survival. You drift through the void alone, the knowledge of Project Exodus locked in your mind forever. You were right about the signal—it was nothing. But being right doesn\'t ease the loneliness. You survived by accepting hard truths, but you\'ll carry those truths alone for whatever time you have left. Victory tastes like ash.',
            radioMessage: '*barely audible* You never trusted me. Fine. Survive, Elara. That\'s what you wanted, right? *transmission ends*',
            tone: 'bleak'
        };
    }
    
    // Path 8: Final Understanding (hide + reset + sacrifice)
    else {
        return {
            endingId: 'final-understanding',
            title: 'Final Understanding',
            text: 'You force Rhys into the pod. He fights you, screaming questions about secrets you never shared. The launch sequence engages. As the pod disappears into darkness, you finally understand: you kept secrets to maintain control, rejected hope to avoid disappointment, but chose sacrifice because some part of you still believed in something. You face the dying station alone. Your contradictions, your walls, your fears—they all end here. And somehow, that ending feels like peace.',
            radioMessage: 'What are you hiding?! Why won\'t you— *struggles* Elara! I don\'t understand you! I never understood you! Why are you doing this?!',
            tone: 'contemplative'
        };
    }
}

// Display ending
function displayEnding(endingData) {
    const timeElapsed = Math.round((gameState.endTime - gameState.startTime) / 1000 / 60 * 10) / 10;
    
    document.getElementById('endingTitle').textContent = endingData.title;
    const endingTextElement = document.getElementById('endingText');
    endingTextElement.setAttribute('data-text', endingData.text);
    
    // Type out ending text
    setTimeout(() => {
        typeText(endingTextElement, endingData.text, TEXT_SPEEDS[gameState.textSpeed]);
    }, 500);
    
    // Display all 5 decisions
    const d1Text = gameState.powerChoice === 'life-support' 
        ? 'Power Choice: Prioritized life support systems'
        : 'Power Choice: Enhanced communications detection';
    
    const d2Text = gameState.logsChoice === 'tell-rhys'
        ? 'Trust Choice: Told Rhys about Project Exodus logs'
        : 'Trust Choice: Kept the information hidden';
    
    const d3Text = gameState.signalChoice === 'hopeful'
        ? 'Signal Choice: "It\'s real. I\'m decoding it now." (Hopeful)'
        : 'Signal Choice: "It\'s a ghost. A corrupted file." (Pragmatic)';
    
    const d4Text = gameState.examineChoice === 'risk'
        ? 'Examination Choice: Risked life support for signal clarity'
        : 'Examination Choice: Accepted the corrupted signal as-is';
    
    const d5Text = gameState.finalChoice === 'survive'
        ? 'Final Choice: Entered the pod - chose survival'
        : 'Final Choice: Sabotaged the lock - chose sacrifice';
    
    document.getElementById('decision1Display').textContent = d1Text;
    document.getElementById('decision2Display').textContent = d2Text;
    document.getElementById('decision3Display').textContent = d3Text;
    document.getElementById('decision4Display').textContent = d4Text;
    document.getElementById('decision5Display').textContent = d5Text;
    document.getElementById('timeDisplay').textContent = `Time to completion: ${timeElapsed} minutes`;
    
    // Unlock ending
    unlockEnding(endingData.endingId);
    updateEndingGallery();
    
    // Play ending audio
    playEndingAudio(endingData.tone);
}

// Play ending audio
function playEndingAudio(tone) {
    if (!audioContext || gameState.isMuted) return;
    
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    
    if (tone === 'hopeful') {
        osc.frequency.setValueAtTime(440, audioContext.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, audioContext.currentTime + 2);
    } else if (tone === 'tragic') {
        osc.frequency.setValueAtTime(440, audioContext.currentTime);
        osc.frequency.exponentialRampToValueAtTime(220, audioContext.currentTime + 2);
    } else {
        osc.frequency.setValueAtTime(330, audioContext.currentTime);
    }
    
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.05 * gameState.volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 2);
    
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start();
    osc.stop(audioContext.currentTime + 2);
}

// Ending gallery management
function unlockEnding(endingId) {
    gameState.unlockedEndings.add(endingId);
}

function loadEndingGallery() {
    // Endings persist in memory for session
}

function updateEndingGallery() {
    const endings = [
        { id: 'trusted-hope', element: 'ending1' },
        { id: 'shared-sacrifice', element: 'ending2' },
        { id: 'hopeful-burden', element: 'ending3' },
        { id: 'secrets-sacrifice', element: 'ending4' },
        { id: 'shared-pragmatism', element: 'ending5' },
        { id: 'pragmatic-redemption', element: 'ending6' },
        { id: 'lonely-truth', element: 'ending7' },
        { id: 'final-understanding', element: 'ending8' }
    ];
    
    endings.forEach(ending => {
        const element = document.getElementById(ending.element);
        if (gameState.unlockedEndings.has(ending.id)) {
            element.classList.add('unlocked');
            element.classList.remove('locked');
        } else {
            element.classList.add('locked');
            element.classList.remove('unlocked');
        }
    });
}

// Reset game
function resetGame() {
    // Stop life support timer
    if (lifeSupportInterval) {
        clearInterval(lifeSupportInterval);
    }
    
    // Reset background to decorative menu state
    const background = document.getElementById('background');
    background.classList.remove('gameplay-background');
    background.classList.add('menu-background');
    
    // Show stars again for menu
    const stars = document.querySelector('.stars');
    stars.classList.remove('hidden');
    
    // Show menu UI
    const mainMenu = document.getElementById('main-menu');
    mainMenu.classList.remove('hidden');
    
    // Hide status bar
    document.getElementById('statusBar').style.display = 'none';
    
    // Reset visual effects
    const vignette = document.getElementById('vignette');
    vignette.classList.remove('active', 'critical');
    
    const warningLight = document.getElementById('warningLight');
    warningLight.classList.remove('decision');
    
    removeParticles();
    
    // Preserve settings and unlocked endings
    const preservedSettings = {
        unlockedEndings: gameState.unlockedEndings,
        isMuted: gameState.isMuted,
        volume: gameState.volume,
        textSpeed: gameState.textSpeed,
        visualIntensity: gameState.visualIntensity
    };
    
    // Reset game state
    gameState = {
        powerChoice: null,
        logsChoice: null,
        signalChoice: null,
        examineChoice: null,
        finalChoice: null,
        startTime: null,
        endTime: null,
        ...preservedSettings
    };
    
    // Return to main menu
    hideRadio();
    transitionToScene('main-menu');
}

// Initialize on load
window.addEventListener('DOMContentLoaded', initGame);

// Cleanup on unload
window.addEventListener('beforeunload', () => {
    stopAllAudio();
    if (lifeSupportInterval) {
        clearInterval(lifeSupportInterval);
    }
});