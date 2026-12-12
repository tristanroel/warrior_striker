// WARRIOR STRIKER : variables globales, palette, réglages, manette, tactile, mode admin, aides d'entrée
// Fichier chargé par index.html, dans l'ordre (voir la liste des scripts) : les variables et fonctions
// sont globales et partagées entre tous les fichiers.


var cameraPlayer;

var startGame; //Boolean
var scoreView; //Boolean
var controlHelp;
// PALETTE : couleurs relevées dans le décor (assets/levelOne/Decor2.png), utilisées pour l'interface
// et les effets ajoutés, pour que tout reste cohérent avec les sprites.
var PALETTE = {
    white:      0xFFFFFF,
    ink:        0x353535,   // gris très sombre
    slate:      0x424858,   // ardoise sombre
    grey:       0x46494D,   // gris neutre sombre
    blueDark:   0x314379,   // bleu nuit
    bluePale:   0xAABBEE,
    blueIce:    0xC6D3FB,
    goldDark:   0x494108,   // rampe dorée, du plus sombre au plus clair
    goldShadow: 0x70630B,
    goldMid:    0x97850F,
    goldWarm:   0xF5BC60,
    gold:       0xFEE761,
    red:        0xE4533B,
};
// Rampe de l'ennemi doré : à partir de goldShadow (goldDark rendait les armures sombres olive)
var GOLD_RAMP = [PALETTE.goldShadow, PALETTE.goldMid, PALETTE.goldWarm, PALETTE.gold, PALETTE.white];
function css(color){ return '#' + ('000000' + color.toString(16)).slice(-6); }   // 0xRRGGBB -> '#rrggbb' (textes)

var dirKeys = {};      // touches de direction : AZERTY (ZQSD), QWERTY (WASD) et flèches
var touchesGuard;
var touchesAttack;
var hitSparkEmitter;   // étincelles à l'impact des attaques
var hitStopTimer = null;
// DASH : même côté 2 fois (→ → ou ← ←), au sol
var DASH_STATE = 40;        // valeur de counterMovePlayer pendant le dash
// (calés sur l'animation 'dash' : 101 pendant 187,5 ms, 136 pendant 62,5 ms, 92 pendant 62,5 ms)
var DASH_MOVE_MS = 250;     // course à pleine vitesse dès le départ (frames 101 ×3 et 136)
var DASH_TOTAL_MS = 312;    // glissade qui ralentit jusqu'à l'arrêt (frame 92)
var DASH_SPEED = 2.5;       // × la vitesse de marche (distance ≈ 76 px × DASH_SPEED)
var dashStartTime = 0, dashDir = 1, dashLastGhost = 0;
var DASH_ATTACK_STATE = 41; // attaque en dash : J pendant le dash
// ENNEMI DORÉ : à chaque quart du parcours (départ -> arène du boss), le prochain ennemi qui sort
// d'un spawner devient doré : plus rapide, plus résistant, mieux récompensé.
var LEVEL_START_X = 680;            // départ du joueur
var LEVEL_BOSS_X = 40100;           // entrée de l'arène du boss
var GOLDEN_TYPES = ['Enemy1', 'Assassin', 'SpearMan', 'PoleAxe', 'RunMan', 'Skeleton'];   // pas d'arbalétrier, caisse ni boss
var GOLDEN_ANIM_SPEED = 1.4;        // animations 40 % plus rapides (attaques, reculs, rétablissements)
var GOLDEN_MOVE_SPEED = 1.5;        // déplacements 50 % plus rapides
var GOLDEN_HEALTH_MULT = 2;         // 2x plus de vie
var GOLDEN_COIN_MULT = 3;           // 3x plus de pièces
var BOX_COIN_MIN = 35, BOX_COIN_MAX = 55;   // pièces d'un coffre (avant : 6 à 25 ; ~1000 pièces au 1er marchand)
var RED_COINS_FOR_RAGE = 7;         // les 7 pièces rouges réunies : rage mode permanent
var permanentRage = false;
var GOLDEN_SCORE_BONUS = 500;       // points en le battant
var GOLDEN_AURA_OFFSET = { x: -10, y: -10 };   // position de l'aura par rapport à l'ennemi (comme l'aura de rage du joueur)
var goldenMarksPassed = 0;          // quarts déjà franchis (0 à 3)
var goldenQueued = 0;               // ennemis dorés en attente du prochain spawner
// Attaques au sol que le dash peut interrompre (dash cancel) : chaîne J,J,J (1, 2), Ultra (33),
// Spinning (35), Shield Tackle (36), attaque en dash (41). Pas en garde, knockback, escalade ni mort.
var DASH_CANCELABLE = [1, 2, 33, 35, 36, DASH_ATTACK_STATE];
var PHOENIX_SLASH_STATE = 34;       // Phoenix Slash (tornado en l'air) : annulable par le dash, en l'air comme au sol

// NOM DE L'ENNEMI touché, affiché en bas à droite (voir showEnemyName)
var ENEMY_NAMES = {
    Enemy1:   'SOLDIER',
    CrossBow: 'CROSSBOWMAN',
    PoleAxe:  'POLEAXE GUARD',
    SpearMan: 'SPEARMAN',
    Assassin: 'ASSASSIN',
    RunMan:   'RUNNER',
    Skeleton: 'SKELETON',
    Boss:     'BOSS',
};
var ENEMY_NAME_SHOW_MS = 2000;      // durée d'affichage après le dernier coup
var enemyNameText = null;

// POINTS BONUS DES ATTAQUES SPÉCIALES : accordés une fois par attaque, au premier ennemi touché (voir awardSpecialBonus)
var SPECIAL_BONUS = {
    32: { name: 'TORNADO SLASH',  points: 100 },
    34: { name: 'PHOENIX SLASH',  points: 200 },
    35: { name: 'SPINNING SLASH', points: 200 },
    36: { name: 'SHIELD TACKLE',  points: 200 },
    33: { name: 'ULTRA SLASH',    points: 300 },
};
var specialBonusPending = null;     // état (32 à 36) de l'attaque spéciale en cours, tant qu'elle n'a rien touché


// MANETTE
var theGamePad = null;  // dernière manette utilisée (null tant qu'aucune)
var inputDevice = 'keyboard';  // dernier contrôleur utilisé ('keyboard' ou 'gamepad') : choisit la version des aides
var gamepadDeviceSeen = false; // une manette a déjà été vue (au premier coup d'œil, les aides passent en manette)
var lastPadState = {};         // état précédent des boutons et des axes de chaque manette (détection des appuis)

// Lit directement les manettes du navigateur (indépendamment de Phaser), à chaque frame : un bouton qui
// vient d'être enfoncé ou un axe qui a bougé d'au moins PAD_AXIS_MOVE depuis sa dernière valeur de
// référence fait passer les aides en version manette. On ne réagit qu'aux changements : un axe qui reste
// à une valeur fixe (croix directionnelle vue comme un axe, à 1.28 au repos sur certaines manettes) ne
// force pas la manette quand le joueur repasse au clavier.
var PAD_AXIS_MOVE = 0.5;
function pollGamepadDevice(){
    if(!navigator.getGamepads){ return; }
    var pads = navigator.getGamepads();
    for(var i = 0; i < pads.length; i++){
        var pad = pads[i];
        if(!pad || !pad.connected){ continue; }
        if(!gamepadDeviceSeen){ gamepadDeviceSeen = true; inputDevice = 'gamepad'; }   // manette branchée
        var prev = lastPadState[pad.index];
        var now = { buttons: [], axes: [] };
        var b, a;
        for(b = 0; b < pad.buttons.length; b++){ now.buttons.push(pad.buttons[b].pressed); }
        for(a = 0; a < pad.axes.length; a++){ now.axes.push(pad.axes[a]); }
        if(prev){
            for(b = 0; b < now.buttons.length; b++){ if(now.buttons[b] && !prev.buttons[b]){ inputDevice = 'gamepad'; } }
            for(a = 0; a < now.axes.length; a++){
                if(prev.axes[a] !== undefined && Math.abs(now.axes[a] - prev.axes[a]) < PAD_AXIS_MOVE){
                    now.axes[a] = prev.axes[a];                 // pas assez bougé : on garde la référence
                }else if(prev.axes[a] !== undefined){
                    inputDevice = 'gamepad';
                }
            }
        }
        lastPadState[pad.index] = now;
    }
}
var gamepadJump;        // : boolean, saut demandé à la manette
var gamepadAttack;      // : boolean, attaque demandée à la manette
// TACTILE : comme à la manette, la croix ne fait pas sauter (haut sert aux menus et aux combos) ;
// le saut a son propre bouton. touch.js lève touchUpPending quand sa croix envoie la touche haut.
var touchUpPending = false;
function touchJump(){                                  // bouton JUMP tactile = bouton A de la manette
    if(player && playerInGround === true && counterMovePlayer === 0){ gamepadJump = true; }
}
var pollGamepadStick = function(){};  // définie dans create(), appelée au début de update()

// MODE ADMIN : maintenir ensemble SAUT + ATTAQUE + GARDE + POTION pendant 5 s (clavier, manette ou tactile)
// l'active ou le désactive. Il rend les touches de test 9 / 8 (téléportations), 2 à 5 (marchands), 0 (épée massive) et 1 (+1250 or) ;
// une course où elles servent ne compte plus pour le TIME ATTACK. Il reste actif jusqu'au rechargement de la page.
var ADMIN_HOLD_MS = 5000;
var ADMIN_GOLD = 1250;                 // touche 1 du mode admin
var adminMode = false;
var adminHeldKeys = {};                // codes des touches enfoncées (vraies ou simulées par touch.js)
var adminHoldStart = null;             // début de l'appui sur tous les boutons
var adminWaitRelease = false;          // après une bascule : attendre que les boutons soient relâchés
var touchJumpHeld = false;             // bouton JUMP tactile maintenu (touch.js)
var adminText, adminMessage;           // indicateur ADMIN (HUD) et message de bascule
var runInvalid = false;                // une touche de test a servi pendant la course
var runAdmin = false;                  // le mode admin a été actif pendant la partie : score non enregistré
window.addEventListener('keydown', function(e){ adminHeldKeys[e.keyCode] = true; }, true);
window.addEventListener('keyup', function(e){ delete adminHeldKeys[e.keyCode]; }, true);
window.addEventListener('blur', function(){ adminHeldKeys = {}; touchJumpHeld = false; });

function adminActionHeld(action){
    var codes = keyBindings[action].slice();
    if(action === 'UP'){ codes.push(ARROW_KEYS.UP); }
    return codes.some(function(c){ return adminHeldKeys[c] === true; });
}
function adminButtonsHeld(){
    var actions = adminActionHeld('ATTACK') && adminActionHeld('GUARD') && adminActionHeld('POTION');
    if(actions && (adminActionHeld('UP') || touchJumpHeld)){ return true; }       // clavier ou tactile
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for(var i = 0; i < pads.length; i++){                                          // manette : A, B, X, Y
        var p = pads[i];
        if(p && p.connected && [0, 1, 2, 3].every(function(b){ return p.buttons[b] && p.buttons[b].pressed; })){ return true; }
    }
    return false;
}

// Mode admin : toutes les hitbox (corps physiques) dessinées par-dessus le jeu
function applyHitboxDisplay(){
    if(!currentScene || !currentScene.physics || !currentScene.physics.world){ return; }
    var world = currentScene.physics.world;
    if(adminMode && !world.debugGraphic){ world.createDebugGraphic(); }
    world.drawDebug = adminMode;
    if(typeof colideATK !== 'undefined' && colideATK && colideATK.body){ colideATK.body.debugBodyColor = 0xffff00; }  // coup du joueur : jaune
    if(player && player.body){ player.body.debugBodyColor = 0x00ffff; }                                               // joueur : cyan
    if(spawnDetector && spawnDetector.body){ spawnDetector.body.debugShowBody = false; }  // détecteur d'apparition : pas une hitbox de combat
    if(world.debugGraphic){
        world.debugGraphic.setDepth(50);
        if(!adminMode){ world.debugGraphic.clear(); }
    }
}

function setAdminMode(on){
    adminMode = on;
    if(on){ runAdmin = true; }                  // reste vrai jusqu'à la fin de la partie, même si on le désactive
    else if(startGame){ runAdmin = false; }     // coupé avant le départ (accueil) : la partie comptera
    console.log('ADMIN MODE ' + (on ? 'ON' : 'OFF'));
    applyHitboxDisplay();
    if(!on && bigSword && player && player.active){             // grande épée réservée au mode admin : rendue
        setBigSword(false);
        if(plantedSword && plantedSword.active){ plantedSword.setTexture('bigSwordPlanted'); }
    }
    if(adminText && adminText.active){ adminText.setVisible(on); }
    if(adminMessage && adminMessage.active && currentScene){
        adminMessage.setText(on ? 'ADMIN MODE ON   HITBOXES SHOWN\n9 : BOSS   8 : CASTLE   2-5 : MERCHANTS\n0 : BIG SWORD   1 : +' + ADMIN_GOLD + ' GOLD' : 'ADMIN MODE OFF');
        adminMessage.setVisible(true).setAlpha(1);
        currentScene.tweens.killTweensOf(adminMessage);
        currentScene.tweens.add({ targets: adminMessage, alpha: 0, delay: 2200, duration: 600,
            onComplete: function(){ adminMessage.setVisible(false); } });
    }
}

// la course ne compte plus pour le TIME ATTACK (chrono en rouge, * au décompte)
function invalidateRun(){
    runInvalid = true;
    if(chronoText && chronoText.active){ chronoText.setColor(css(PALETTE.red)); }
}

// Bouton 'index' de la manette enfoncé ? (disposition standard : 0 A, 1 B, 2 X, 3 Y, 12-15 croix)
function padPressed(index){
    return theGamePad !== null && theGamePad.buttons[index] !== undefined && theGamePad.buttons[index].pressed;
}
function padStickX(){ return theGamePad !== null ? theGamePad.leftStick.x : 0; }
function padStickY(){ return theGamePad !== null ? theGamePad.leftStick.y : 0; }
function padLeft(){  return padPressed(14) || padStickX() <= -0.5; }
function padRight(){ return padPressed(15) || padStickX() >= 0.5; }
function padUp(){    return padPressed(12) || padStickY() <= -0.5; }

// Le joueur est mort, ou la partie est finie (boss vaincu) : il ne doit plus pouvoir attaquer
// Directions clavier : vrai si une des touches de cette direction est enfoncée / vient d'être enfoncée
function dirIsDown(dir){ return dirKeys[dir].some(function(k){ return k.isDown; }); }
function dirJustDown(dir){
    var pressed = false;
    dirKeys[dir].forEach(function(k){ if(Phaser.Input.Keyboard.JustDown(k)){ pressed = true; } });   // toutes lues (JustDown se consomme)
    return pressed;
}

function playerIsDead(){
    return player.data.list.health <= 0 || GameOver === true || gameIsFinish === true;
}


var rageValue;

var player;
var playerVelocityX;
var playerInGround; // : boolean
var counterMovePlayer; // compter combo attack : number
var PlayerTouchEnemy; // : boolean
var attackintheair; // attack on air : boolean
var attackinground;
var playerCanFall; // : boolean
var rageMode; // : boolean
var canShoryu; // : boolean


var enemy1Spawn; //spawn enemy
var enemyCrossBowSpawn;
var boxSpawn;


var enemyNumberId = 0;
var colideATK;
var hittableObject;   // groupe des ennemis et caisses
var slashAtk;         // effet visuel du coup porté par le joueur
var SlashEnemy;       // effet visuel du coup porté par un ennemi
var spevalue;         // valeur de la jauge spéciale après une attaque spéciale

var comboValue = 0;
var COMBO_WINDOW_MS = 2000;   // le combo continue tant qu'on touche un ennemi moins de 2 s après le coup précédent
var lastHitTime = 0;          // moment du dernier coup porté (même horloge que update(time))
var ATTACK_BUFFER_MS = 200;        // appui trop tôt qui doit lancer une NOUVELLE chaîne : gardé 200 ms
var ATTACK_CHAIN_BUFFER_MS = 600;  // appui trop tôt PENDANT la chaîne J,J,J : gardé jusqu'à 600 ms (le temps que la fenêtre s'ouvre)
var ATTACK_BUFFER_MAX = 2;         // nombre d'appuis mémorisés au plus (2e et 3e coup)
var attackBufferCount = 0;         // appuis mémorisés pas encore rejoués (0 = aucun)
var attackBufferAt = 0;            // moment du dernier appui mémorisé (ou du dernier rejoué)
var nowTime = 0;              // horloge de la frame en cours, mise à jour au début de update()
var comboText;
var text;  // info command list
var Score = 0; // Score
var personalBestText;
var scoreText;
var Money = 0;                     // pièces ramassées : l'argent du marchand (séparé du score)
var MERCHANT_PRICE = 1000;         // prix de la potion, dessiné dans la bulle du marchand (frame 16)
var moneyText, moneyIcon;
var comboPointsText;               // points que rapportera le combo en cours, à côté du compteur
var tallyIcon, tallyText;          // décompte des pièces sur l'écran de fin
var tallyNextAt, tallyStep;
var FLAG_COUNT = 38;               // Flags.png : drapeaux de 15 x 11 px (frames 0 à 37)
var flagIndex = 16;                // drapeau choisi (16 = Europe par défaut, puis le dernier choisi)
var nameFlag;                      // drapeau affiché pendant le choix du pays
var gameOverText;
var funText;
var messageFunText = '';
var messageFunTextList;

var healthBar; 
var specialBar;
var healthBarBoss;
var theBossIsHere;
var dealMode;
var Item;
var itembar;          // icône de la potion dans le HUD (frame 11 : vide, 12 : potion en réserve)
var groundLayer;      // calque 'Ground' (le calque 'CrossGround' est CrossPlatform)
var dieLayer;         // calque 'DieTiles' (eau mortelle)

var Coin;  
var skyBg; 
var Arrow;
var DestroyArrow;
var rageCloud;
var oldfilter;

var spawnDetector;
var spawnReActivator;
var spawnCounter = 0;
var CrossPlatform;

var countTest = 0;

//song
var themeSong;
var gameoverSong;
var swordImpact;
var swordImpact2;
var coinImpact;
var swordAir;

var soundVolume = 0;

var currentEnemy;
var enemyCanDie = false;

var personalBest;                                               //best score in localStorage
var GameOver = false;
// TABLEAU DES SCORES ET SAISIE DU NOM
var LEADERBOARD_SIZE = 1000;       // nombre de places par catégorie (dans le localStorage du navigateur)
var NAME_MAX_LENGTH = 10;          // 10 cases sur l'écran de saisie
var NAME_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';   // la case vide (affichée _) sert à terminer
var lastAddedRank = -1;            // rang du dernier score ajouté, surligné sur le tableau (-1 = aucun)
var endScreen = null;              // null, 'nameEntry' (saisie du nom) ou 'waitRestart' (J / X pour rejouer)
var nameSlots = [];                // lettres déjà validées
var nameLetterIndex = 0;           // lettre proposée dans la case en cours (index dans NAME_LETTERS)
var nameBoxes, nameLetterTexts, nameTitleText, nameHintText;
var scoreBoardBg, scoreBoardTitle, scoreBoardSource, scoreBoardRows, scoreBoardHint, scoreBoardFilter;
var SCREEN_FILTER_ALPHA = 0.05;     // filtre de l'écran titre (frame 22 de controlHelp), aussi sur les fonds sombres
var currentScene;                  // la scène, pour pouvoir redémarrer depuis un événement clavier / manette
// CHRONO (speedrun) : démarre au lancement de la partie, s'arrête à la mort ou quand le boss est vaincu.
// Seules les parties gagnées comptent pour le tableau TIME ATTACK.
var runStartTime = null;           // moment du départ (temps du jeu, ms)
var runTime = 0;                   // temps de la course (ms)
var runFinished = false;
var chronoText, tallyTimeText;
var menuLockUntil = 0;             // écran de fin : appuis ignorés jusqu'à ce moment (performance.now())
var NAME_SCREEN_LOCK_MS = 1000;    // à l'ouverture de la saisie du nom (les J pour passer le décompte ne valident pas le nom)
var STEP_LOCK_MS = 400;            // entre deux validations (nom -> pays -> rejouer)
var TITLE_IDLE_MS = 10000;         // écran titre sans lancer la partie pendant 10 s -> retour au tableau des scores
var titleShownAt = null;           // moment où l'écran titre s'est affiché
var gameIsFinish;
var resolveSpecialCombos = function(){ return false; };  // définie dans create(), appelée au début de update()
var gameOverStartTime = null;   // moment (ms) où le game over a commencé, null tant que le joueur est en vie

