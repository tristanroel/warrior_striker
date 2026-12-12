// WARRIOR STRIKER : réglages : touches configurables, potion, son
// Fichier chargé par index.html, dans l'ordre (voir la liste des scripts) : les variables et fonctions
// sont globales et partagées entre tous les fichiers.

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// TOUCHES CONFIGURABLES (localStorage 'keyBindings' : { action: [keyCodes] })
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Par défaut : ZQSD (AZERTY) et WASD (QWERTY), J attaque, I garde, K potion. Les flèches restent toujours
// actives pour les directions (sauf si une flèche a été donnée à une autre action).
var KEY_ACTION_LIST = ['LEFT', 'RIGHT', 'UP', 'DOWN', 'ATTACK', 'GUARD', 'POTION'];
var KEY_ACTION_LABELS = { LEFT: 'MOVE LEFT', RIGHT: 'MOVE RIGHT', UP: 'JUMP / UP', DOWN: 'DOWN',
                          ATTACK: 'ATTACK', GUARD: 'GUARD', POTION: 'POTION' };
var DEFAULT_KEY_BINDINGS = { LEFT: [81, 65], RIGHT: [68], UP: [90, 87], DOWN: [83], ATTACK: [74], GUARD: [73], POTION: [75] };
var ARROW_KEYS = { LEFT: 37, RIGHT: 39, UP: 38, DOWN: 40 };
var SPACE_KEY = 32;                                         // attaque, en plus de la touche choisie
var spaceAttackKey = null;
var PAUSE_KEY = 27;                                         // Échap
// Échap, et touches du mode admin 0 à 5, 8, 9 (+ pavé numérique)
var RESERVED_KEYS = [27, 48, 49, 50, 51, 52, 53, 56, 57, 96, 97, 98, 99, 100, 101, 104, 105];
var keyBindings = loadKeyBindings();

function copyBindings(src){
    var out = {};
    KEY_ACTION_LIST.forEach(function(a){ out[a] = src[a].slice(); });
    return out;
}
function loadKeyBindings(){
    try{
        var data = JSON.parse(localStorage.getItem('keyBindings'));
        var ok = data && KEY_ACTION_LIST.every(function(a){
            return Array.isArray(data[a]) && data[a].length > 0 && data[a].every(function(c){ return typeof c === 'number'; });
        });
        if(ok){ return copyBindings(data); }
    }catch(e){}
    return copyBindings(DEFAULT_KEY_BINDINGS);
}
function saveKeyBindings(){ localStorage.setItem('keyBindings', JSON.stringify(keyBindings)); }

// Action d'une touche (undefined si aucune) : les touches choisies d'abord, puis les flèches
function keyActionFor(code){
    for(var i = 0; i < KEY_ACTION_LIST.length; i++){
        if(keyBindings[KEY_ACTION_LIST[i]].indexOf(code) >= 0){ return KEY_ACTION_LIST[i]; }
    }
    for(var dir in ARROW_KEYS){ if(ARROW_KEYS[dir] === code){ return dir; } }
    if(code === SPACE_KEY){ return 'ATTACK'; }                  // Espace = attaque (sauf si elle sert à une autre action)
    return undefined;
}
// Espace : vient d'être enfoncée et sert d'attaque (mêmes conditions que la touche d'attaque)
function spaceAttackJustDown(){
    if(!spaceAttackKey){ return false; }
    var pressed = Phaser.Input.Keyboard.JustDown(spaceAttackKey);        // toujours lue (JustDown se consomme)
    return pressed && touchesAttack.enabled && keyActionFor(SPACE_KEY) === 'ATTACK';
}

// Donne la touche 'code' à 'action'. Si elle servait à une autre action, celle-ci la perd ; si elle n'a
// plus de touche, elle récupère l'ancienne touche de 'action' (échange).
function setKeyBinding(action, code){
    var old = keyBindings[action].slice();
    KEY_ACTION_LIST.forEach(function(other){
        if(other === action){ return; }
        var i = keyBindings[other].indexOf(code);
        if(i >= 0){
            keyBindings[other].splice(i, 1);
            if(keyBindings[other].length === 0){ keyBindings[other] = [old[0]]; }
        }
    });
    keyBindings[action] = [code];
    saveKeyBindings();
    applyKeyBindings();
}
function resetKeyBindings(){
    keyBindings = copyBindings(DEFAULT_KEY_BINDINGS);
    saveKeyBindings();
    applyKeyBindings();
}

// Recrée les objets Key de la scène de jeu (directions, attaque, garde) à partir de keyBindings
function applyKeyBindings(){
    if(!currentScene || !currentScene.input || !currentScene.input.keyboard){ return; }
    var kb = currentScene.input.keyboard;
    var attackEnabled = touchesAttack ? touchesAttack.enabled : false;
    var all = [];
    dirKeys = {};
    ['LEFT', 'RIGHT', 'UP', 'DOWN'].forEach(function(dir){
        var codes = keyBindings[dir].slice();
        if(keyActionFor(ARROW_KEYS[dir]) === dir){ codes.push(ARROW_KEYS[dir]); }
        dirKeys[dir] = codes.map(function(c){ return kb.addKey(c); });
        all = all.concat(dirKeys[dir]);
    });
    touchesGuard = kb.addKey(keyBindings.GUARD[0]);
    touchesAttack = kb.addKey(keyBindings.ATTACK[0]);
    spaceAttackKey = kb.addKey(SPACE_KEY);
    all.push(touchesGuard);
    all.forEach(function(k){ k.enabled = true; });          // une touche a pu être désactivée quand elle servait à l'attaque
    touchesAttack.enabled = attackEnabled;
    refreshKeyHelpGlyphs();                                 // aides : lettres des touches choisies
    if(scoreBoardHint && scoreBoardHint.active){ scoreBoardHint.setText('PRESS ' + hintAttack()); }
}

var KEY_NAMES = null;
function keyName(code){
    var special = { 37: 'ARROW LEFT', 38: 'ARROW UP', 39: 'ARROW RIGHT', 40: 'ARROW DOWN', 32: 'SPACE', 13: 'ENTER' };
    if(special[code]){ return special[code]; }
    if(KEY_NAMES === null){
        KEY_NAMES = {};
        var codes = Phaser.Input.Keyboard.KeyCodes;
        for(var name in codes){ if(KEY_NAMES[codes[name]] === undefined){ KEY_NAMES[codes[name]] = name; } }
    }
    return (KEY_NAMES[code] || ('KEY ' + code)).replace(/_/g, ' ');
}
function bindingLabel(action){ return keyBindings[action].map(keyName).join(' / '); }

function drinkPotion(){
    if(player && player.data.list.Potion === true){
        player.data.list.Potion = false;
        player.data.list.health = 10;
        itembar.setFrame(11);
    }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// SON (localStorage 'audioSettings' : { music, fx })
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
var audioSettings = loadAudioSettings();
function loadAudioSettings(){
    try{
        var data = JSON.parse(localStorage.getItem('audioSettings'));
        if(data && typeof data.music === 'boolean' && typeof data.fx === 'boolean'){ return data; }
    }catch(e){}
    return { music: true, fx: true };
}
function applyAudioSettings(){
    [themeSong, gameoverSong].forEach(function(s){ if(s){ s.setMute(!audioSettings.music); } });
    [coinImpact, swordImpact, swordImpact2, swordAir].forEach(function(s){ if(s){ s.setMute(!audioSettings.fx); } });
    localStorage.setItem('audioSettings', JSON.stringify(audioSettings));
}

