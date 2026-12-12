// WARRIOR STRIKER : menu pause (scène 'pause')
// Fichier chargé par index.html, dans l'ordre (voir la liste des scripts) : les variables et fonctions
// sont globales et partagées entre tous les fichiers.

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// MENU PAUSE : scène 'pause', lancée par-dessus le jeu (Échap au clavier, Start à la manette)
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
var pausedAt = 0;               // moment de la mise en pause (performance.now) : le chrono ne compte pas la pause
var pauseScene = null;
var pauseView = 'main';         // 'main' ou 'controls'
var pauseIndex = 0;
var pauseWaitAction = null;     // action dont on attend la nouvelle touche
var pauseMessage = '';          // message ponctuel (touche réservée)
var pauseLabels = [], pauseValues = [], pauseTitle, pauseHint;
var pausePadPrev = null;        // état précédent de la manette dans le menu (détection des appuis)

var pauseOpen = false;          // évite d'ouvrir / fermer deux fois (deux appuis dans la même frame)
var CONTROL_HELP_PAUSE_FRAME = 21;  // avant-dernière frame de controlHelp.png (voile sombre) : fond du menu

// Texture 'controlHelpBg' : la frame 21 rendue opaque (elle est à 65 % d'opacité dans l'image)
function buildOpaqueBackground(scene){
    if(scene.textures.exists('controlHelpBg')){ return; }
    var img = scene.textures.get('controlHelp').getSourceImage();
    var W = CONTROL_HELP_W, H = img.height;
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, CONTROL_HELP_PAUSE_FRAME * W, 0, W, H, 0, 0, W, H);
    var data = ctx.getImageData(0, 0, W, H);
    for(var i = 3; i < data.data.length; i += 4){ data.data[i] = 255; }
    ctx.putImageData(data, 0, 0);
    scene.textures.addImage('controlHelpBg', canvas);
}
// En partie, à l'écran d'accueil et sur le tableau des scores (pas pendant la mort ni sur les écrans de fin)
function canPause(){
    return currentScene && !pauseOpen && !GameOver && !gameIsFinish && endScreen === null &&
           player && player.data.list.health > 0;
}
function openPause(){
    if(!canPause()){ return; }
    pauseOpen = true;
    pausedAt = performance.now();
    currentScene.sound.pauseAll();
    currentScene.scene.pause();
    currentScene.scene.launch('pause');
}
function closePause(){
    if(!pauseOpen){ return; }
    pauseOpen = false;
    var paused = performance.now() - pausedAt;              // décale les minuteries de la durée de la pause
    if(runStartTime !== null){ runStartTime += paused; }
    lastHitTime += paused;
    dashStartTime += paused;
    dashLastGhost += paused;
    if(attackBufferUntil > 0){ attackBufferUntil += paused; }
    if(titleShownAt !== null){ titleShownAt += paused; }                // écran d'accueil : délai avant les scores
    if(boardPhaseStart !== null){ boardPhaseStart += paused; }          // défilement du tableau des scores
    if(boardEndReachedAt !== null){ boardEndReachedAt += paused; }
    currentScene.input.keyboard.resetKeys();               // touches relâchées pendant la pause
    currentScene.scene.resume();
    currentScene.sound.resumeAll();
    pauseScene.scene.stop();
}

function pauseRows(){
    if(pauseView === 'main'){
        var main = [{ id: 'resume', label: 'RESUME', value: '' }];
        if(!startGame){                                     // en partie seulement (pas à l'écran d'accueil)
            main.push({ id: 'restart', label: pauseRestartArmed ? 'RESTART : SURE ?' : 'RESTART', value: '' });
        }
        return main.concat([
            { id: 'music',    label: 'MUSIC',    value: audioSettings.music ? 'ON' : 'OFF' },
            { id: 'fx',       label: 'SOUND FX', value: audioSettings.fx ? 'ON' : 'OFF' },
            { id: 'controls', label: 'CONTROLS', value: '' },
        ]);
    }
    var rows = KEY_ACTION_LIST.map(function(a){
        return { id: a, label: KEY_ACTION_LABELS[a], value: pauseWaitAction === a ? '...' : bindingLabel(a) };
    });
    rows.push({ id: 'reset', label: 'RESET DEFAULTS', value: '' });
    rows.push({ id: 'back',  label: 'BACK',           value: '' });
    return rows;
}

function renderPause(){
    var rows = pauseRows();
    var top = pauseView === 'main' ? 300 : 240;
    var step = pauseView === 'main' ? 56 : 46;
    pauseTitle.setText(pauseView === 'main' ? 'OPTIONS' : 'CONTROLS (KEYBOARD)');
    for(var i = 0; i < pauseLabels.length; i++){
        var row = rows[i];
        var selected = i === pauseIndex;
        var color = selected ? css(PALETTE.gold) : '#ffffff';
        pauseLabels[i].setVisible(!!row);
        pauseValues[i].setVisible(!!row);
        if(!row){ continue; }
        if(row.id === 'restart' && pauseRestartArmed){ color = css(PALETTE.red); }
        pauseLabels[i].setText((selected ? '> ' : '  ') + row.label).setY(top + i * step).setColor(color);
        pauseValues[i].setText(row.value).setY(top + i * step).setColor(row.value === 'OFF' ? css(PALETTE.red) : color);
    }
    var pad = inputDevice === 'gamepad';
    var hint;
    if(pauseWaitAction){ hint = 'PRESS A KEY FOR ' + KEY_ACTION_LABELS[pauseWaitAction] + '    ESC : CANCEL'; }
    else if(pad){ hint = 'D-PAD : SELECT    A : CONFIRM    B : BACK'; }
    else{ hint = 'UP / DOWN : SELECT    ENTER : CONFIRM    ESC : BACK'; }
    pauseHint.setText(pauseMessage || hint);
}

function pauseMove(dir){
    var n = pauseRows().length;
    pauseIndex = (pauseIndex + dir + n) % n;
    pauseRestartArmed = false;                              // la confirmation du restart ne vaut que sur place
}
function pauseRowIndex(id){
    var rows = pauseRows();
    for(var i = 0; i < rows.length; i++){ if(rows[i].id === id){ return i; } }
    return 0;
}
function pauseConfirm(){
    var row = pauseRows()[pauseIndex];
    if(pauseView === 'main'){
        if(row.id === 'resume'){ closePause(); return; }
        if(row.id === 'restart'){                           // 1er appui : demande confirmation ; 2e : relance
            if(pauseRestartArmed){ restartFromPause(); return; }
            pauseRestartArmed = true;
        }
        if(row.id === 'music'){ audioSettings.music = !audioSettings.music; applyAudioSettings(); }
        if(row.id === 'fx'){ audioSettings.fx = !audioSettings.fx; applyAudioSettings(); }
        if(row.id === 'controls'){ pauseView = 'controls'; pauseIndex = 0; }
    }else{
        if(row.id === 'back'){ pauseBack(); return; }
        if(row.id === 'reset'){ resetKeyBindings(); }
        else{ pauseWaitAction = row.id; }
    }
    renderPause();
}
function pauseBack(){
    if(pauseView === 'controls'){ pauseView = 'main'; pauseIndex = pauseRowIndex('controls'); renderPause(); }
    else if(pauseRestartArmed){ pauseRestartArmed = false; renderPause(); }   // annule la confirmation
    else{ closePause(); }
}

// RESTART (menu des options) : relance une partie neuve directement, sans repasser par l'écran d'accueil
var pauseRestartArmed = false;
var skipTitleOnCreate = false;
var runStartPending = false;
function restartFromPause(){
    pauseOpen = false;
    pauseRestartArmed = false;
    pauseScene.scene.stop();
    currentScene.sound.stopAll();
    currentScene.scene.resume();
    skipTitleOnCreate = true;                               // create() lancera la partie tout de suite
    restartGame();
}

// Nom de la technique spéciale (tel qu'écrit dans les bulles d'aide), affiché quand elle part
var SPECIAL_LABELS = { ultra: 'ULTRA SLASH', shield: 'SHIELD TACKLE', spinning: 'TORNADO SLASH' };
var specialNameText = null, optionsHintText = null;
function specialMoveLabel(name, inAir){
    if(name === 'tornado'){ return inAir ? 'PHOENIX SLASH' : 'DRAGON SLASH'; }
    return SPECIAL_LABELS[name] || null;                    // dash : pas de nom
}
function showSpecialName(label){
    if(!label || !specialNameText || !specialNameText.active){ return; }
    var scene = specialNameText.scene;
    scene.tweens.killTweensOf(specialNameText);
    specialNameText.setText(label).setVisible(true).setAlpha(1).setScale(1.3);
    scene.tweens.add({ targets: specialNameText, scale: 1, duration: 150, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: specialNameText, alpha: 0, delay: 900, duration: 350,
        onComplete: function(){ specialNameText.setVisible(false); } });
}

// Écran d'accueil : « ESC : OPTIONS » (ou START à la manette)
function updateOptionsHint(){
    if(!optionsHintText || !optionsHintText.active){ return; }
    var onTitle = startGame === true && !scoreView && !touchActive();   // en tactile : le bouton OPTIONS est à l'écran
    optionsHintText.setVisible(onTitle);
    if(onTitle){ optionsHintText.setText(inputDevice === 'gamepad' ? 'START : OPTIONS' : 'ESC : OPTIONS'); }
}

function pauseKeyDown(event){
    if(!pauseOpen){ return; }                               // menu en train de se fermer
    inputDevice = 'keyboard';
    if(event.repeat){ return; }
    var code = event.keyCode;
    pauseMessage = '';
    if(pauseWaitAction){                                    // attente de la nouvelle touche
        if(code === PAUSE_KEY){ pauseWaitAction = null; }
        else if(RESERVED_KEYS.indexOf(code) >= 0){ pauseMessage = keyName(code) + ' IS RESERVED, CHOOSE ANOTHER KEY'; }
        else{ setKeyBinding(pauseWaitAction, code); pauseWaitAction = null; }
        renderPause();
        return;
    }
    var action = keyActionFor(code);
    if(code === PAUSE_KEY){ pauseBack(); return; }
    if(action === 'UP'){ pauseMove(-1); }
    else if(action === 'DOWN'){ pauseMove(1); }
    else if(code === 13 || code === 32 || action === 'ATTACK'){ pauseConfirm(); return; }
    renderPause();
}

// Manette dans le menu : lue directement (A / X valider, B retour, Start reprendre, croix ou stick)
function pausePadState(){
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for(var i = 0; i < pads.length; i++){
        var p = pads[i];
        if(p && p.connected){
            var btn = function(n){ return !!(p.buttons[n] && p.buttons[n].pressed); };
            var sy = p.axes.length > 1 ? p.axes[1] : 0;
            return { a: btn(0) || btn(2), b: btn(1), start: btn(9), up: btn(12) || sy <= -0.5, down: btn(13) || sy >= 0.5 };
        }
    }
    return null;
}

function pauseCreate(){
    pauseScene = this;
    pauseView = 'main';
    pauseIndex = 0;
    pauseWaitAction = null;
    pauseMessage = '';
    pauseRestartArmed = false;
    var style = function(size, color){ return { fontFamily: 'PixelFont', fontSize: size, color: color || '#ffffff' }; };
    this.add.image(750, 445, 'controlHelpBg').setScale(3);     // fond : avant-dernière frame de controlHelp.png, opaque
    pauseTitle = this.add.text(750, 175, 'PAUSE', style('40px')).setOrigin(0.5);
    pauseLabels = []; pauseValues = [];
    for(var i = 0; i < 9; i++){
        pauseLabels.push(this.add.text(470, 0, '', style('22px')).setOrigin(0, 0.5));
        pauseValues.push(this.add.text(1030, 0, '', style('22px')).setOrigin(1, 0.5));
    }
    pauseHint = this.add.text(750, 735, '', style('14px', css(PALETTE.bluePale))).setOrigin(0.5);
    pausePadPrev = pausePadState();                         // Start encore enfoncé : ne compte pas
    this.add.sprite(750, 445, 'controlHelp', 22).setScale(3).setAlpha(SCREEN_FILTER_ALPHA);   // filtre de l'écran titre
    this.input.keyboard.on('keydown', pauseKeyDown);
    renderPause();
}

function pauseUpdate(){
    if(!pauseOpen){ return; }
    var now = pausePadState();
    if(now === null){ pausePadPrev = null; return; }
    var prev = pausePadPrev || now;
    pausePadPrev = now;
    var pressed = function(k){ return now[k] && !prev[k]; };
    if(!(pressed('a') || pressed('b') || pressed('start') || pressed('up') || pressed('down'))){ return; }
    inputDevice = 'gamepad';
    pauseMessage = '';
    if(pauseWaitAction){                                    // touche clavier attendue : B annule
        if(pressed('b')){ pauseWaitAction = null; }
        renderPause();
        return;
    }
    if(pressed('start')){ closePause(); return; }
    if(pressed('b')){ pauseBack(); return; }
    if(pressed('a')){ pauseConfirm(); return; }
    if(pressed('up')){ pauseMove(-1); }
    if(pressed('down')){ pauseMove(1); }
    renderPause();
}
