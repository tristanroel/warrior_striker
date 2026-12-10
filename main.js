// VERSION DU JEU, affichée en bas de l'écran d'accueil : +0.01 à chaque modification, avec sa date (jj.mm.aa)
var GAME_VERSION = '0.63';
var GAME_VERSION_DATE = '10.12.26';

var configuration = {
    type: Phaser.AUTO,
    pixelArt : true,
    width : 1500,   // résolution interne (avant 3000x1780 avec zoom x4 : 4x plus de pixels pour le même rendu)
    height : 890,
    backgroundColor : '#FFFFFF',
    input : {
        gamepad : true
    },
    scale:{
       mode : Phaser.Scale.FIT,
       autoCenter: true,
    },
    scene:[
        { key: 'game',  preload: preload, create: create, update: update },
        { key: 'pause', create: pauseCreate, update: pauseUpdate }        // menu pause (Échap / Start), par-dessus le jeu
    ],
    physics :{
        default : 'arcade',
        arcade :{
                    debug : false,
                    tileBias : 36,
                    gravity : {y : 1000},
                }
    }
}

var game = new Phaser.Game(configuration);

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
var GOLDEN_TYPES = ['Enemy1', 'Assassin', 'SpearMan', 'PoleAxe', 'RunMan'];   // pas d'arbalétrier, caisse ni boss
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
setInterval(function(){                                // indépendant des scènes : marche aussi en pause
    if(!adminButtonsHeld()){ adminHoldStart = null; adminWaitRelease = false; return; }
    if(adminWaitRelease){ return; }
    var now = performance.now();
    if(adminHoldStart === null){ adminHoldStart = now; return; }
    if(now - adminHoldStart >= ADMIN_HOLD_MS){
        adminWaitRelease = true;
        setAdminMode(!adminMode);
    }
}, 100);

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
var ATTACK_BUFFER_MS = 200;   // un appui d'attaque un peu trop tôt est gardé en mémoire 200 ms
var attackBufferUntil = 0;    // l'appui mémorisé expire à ce moment-là (0 = aucun)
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

function preload(){
    this.load.audio('theme', ['assets/audio/gamesong.mp3']);
    this.load.audio('gameover', ['assets/audio/gameover.mp3']);
    this.load.audio('swordImpact', ['assets/audio/Impact5.mp3']);
    this.load.audio('swordImpact2', ['assets/audio/swordImpact4.mp3']);
    this.load.audio('coinImpact', ['assets/audio/coinImpact.mp3']);
    this.load.audio('air', ['assets/audio/Air.mp3']);

    this.load.scenePlugin('AnimatedTiles', 'animatedTiles.js', 'animatedTiles', 'animatedTiles');   
    this.load.spritesheet('spebar', 'assets/Sprites/Spebar.png',{frameWidth : 74, frameHeight : 10});

    this.load.image('forest', 'assets/levelOne/Decor2.png');
    this.load.tilemapTiledJSON('tiles', 'assets/levelOne/forest.json')

    this.load.spritesheet('controlHelp','assets/Sprites/controlHelp.png', {frameWidth : 501, frameHeight : 318});
    this.load.spritesheet('flags','assets/Sprites/Flags.png', {frameWidth : 15, frameHeight : 11});
    this.load.spritesheet('seal','assets/Sprites/fx.png', {frameWidth : 170, frameHeight : 170});

    this.load.spritesheet('hero', 'assets/Sprites/hero.png',{frameWidth: 170, frameHeight: 170});
    this.load.spritesheet('heroBigIdle', 'assets/Sprites/heroBigIdle.png',{frameWidth: 170, frameHeight: 170});   // pose à l'arrêt avec l'épée massive
    this.load.image('bigSwordPlanted', 'assets/Sprites/bigSwordPlanted.png');   // épée massive plantée au début du niveau
    this.load.image('swordPlanted', 'assets/Sprites/swordPlanted.png');         // épée normale plantée (laissée à la place)

    this.load.spritesheet('enemy', 'assets/Sprites/enemy.png',{frameWidth: 200, frameHeight: 200});
    this.load.spritesheet('theEnemyBoss', 'assets/Sprites/boss1.png',{frameWidth: 288, frameHeight: 288});

}

/////////////////////////////////////////////////////////////////////////////////////       CREATE
function create(){

    buildGoldenEnemyTexture(this);      // depuis enemy.png d'origine (le lancier doré garde sa tunique claire)
    darkenSpearManTunic(this);          // avant les animations, qui gardent une référence aux frames de la texture
    this.events.on('postupdate', applyGoldenTextures);   // ennemis dorés : texture dorée à chaque frame
    this.events.once('shutdown', function(){ this.events.off('postupdate', applyGoldenTextures); }, this);
    recolorPurpleTrail(this);           // traînée violette de l'attaque en l'air -> bleue, avant les animations
    buildBigSwordTexture(this);         // épée massive (touche 0)
    buildBigSwordStance(this);          // épée massive : pose à l'arrêt et en marche
    bigSword = false;
    this.events.on('postupdate', applyBigSwordTexture);
    this.events.once('shutdown', function(){ this.events.off('postupdate', applyBigSwordTexture); }, this);
    buildControlHelpVariants(this);     // aides : version clavier seul et version manette seule
    buildOpaqueBackground(this);        // fond du menu et du tableau des scores (frame 21 sans transparence)
    this.events.on('postupdate', applyControlHelpDevice);
    this.events.once('shutdown', function(){ this.events.off('postupdate', applyControlHelpDevice); }, this);


    if(localStorage.getItem('score') === null){
        personalBest = 0;
    }else{


        personalBest = localStorage.getItem('score');                                               //best score in localStorage
    }


    /// SET VARIABLE  
    dealMode = false;
    theBossIsHere = false
    var resetBlockCounter = 0;
    startGame = true;
    scoreView = true;                   // le tableau des scores s'affiche avant l'écran titre
    endScreen = null;
    titleShownAt = null;
    runStartTime = null;
    runTime = 0;
    runFinished = false;
    runInvalid = false;
    runAdmin = adminMode;               // nouvelle partie : enregistrée seulement si le mode admin est coupé
    playerLandingHold = null;
    goldenMarksPassed = 0;
    goldenQueued = 0;
    currentScene = this;
    attackintheair = false;
    counterMovePlayer = 0;
    playerVelocityX = 0;
    playerInGround = false;
    PlayerTouchEnemy = false;
    attackinground = false;
    playerCanFall = true;
    enemyNumberId = 0;
    rageMode = false;
    permanentRage = false;
    canShoryu = true;
    gameIsFinish = false;
    gameOverStartTime = null;
    comboValue = 0;
    lastHitTime = 0;
    attackBufferUntil = 0;
    messageFunTextList = ['pouet','Good!', 'Nice!','Yes!','Great!','Cool!','Perfect!','Graceful!','Nicely Done! ','Impressive!','Remarkable!','Powerful!','Very Nice!!','Excellent!!','Slice!!','RAGE MODE !','Good Job!','Well-Done!','Crush!!','Super!','Spreads!','Really Good!!','Nice Trick!!','Ruthless!','','Nice Butchery!!','YES!!','Technical!','Killings!!','Execution!!','Excessive!!','PrettyDanceStep!!','"Baked-Ham"','FATALITY!!!','Continue?','Rhythmic!!','Nice Synthesis!!','Fatal Sequence!!!','OVERDRIVE!!!','High Velocity!!','Dithirambic!!','You Are Scary!!','Well!!','Right!!','Without Respite!','Tenseiken Slash!!','Finish Them!!','DESTRUCTOR-MODE','Relentless!!','In Mind!!','INSANE!!','Merciless!!!','WhatAreYourLimits!?','BELLISSIMO!!','Tasty!!!!','Still COOL!!','DRY!!','Hard!!!','Impressed!!!','Don\'t Cry Baby!!','','GRANDIOSE!!!','SunlightYellowOverdrive!!','EXPLOSIVE!','DestroyYourEnemies!!','Very Cool!','FeedsYourBladeWithBlood!','Bullying!!!','Too Fast!!','I can\'t Follow!!','Nice Try!!','Easy to Break!','Emotional Damage!!','BURNING!!','Very Well!','Obliterate!!!','Grinding!!','Blade Infusion!!!','Splash!!','Quarter Circle!!','Divide!!','BreezeFromTheAir!!','splits!','Angry Kid!!','BROKEN!!','Without Limit!','UNBELIEVABLE!!','Enraged!!','Delicately!','Strike!','Famous!!','Magic!!','Very Good!','For Honor!!','Deadly Dance!!!','Heroic Madness!!!','Last Breath!!','Twisted Barrel!!','Unlimited!!','Wind Dance!!!','Slash!!','Iron Wall!!','Great Performance!','SUCCESS!!!','Cutting Edge!!','Brilliant!!','Human Blade!!!','Audacious!','Sharpness!!!','SHRED!!','Fatal Blow!!! ','LETHAL!','Quick Destruction!','BURNING!!','Synchronized!!','Pungent!','SPICY!','Efficient!!','Okey!!','COMBO-BREAKER!!!','Deadly!!!','Lethal Shot!!!','SERIOUS SEQUENCE!','You Got It, Baby?!!','Effective!!','CLEAN!!','it\'s not possible!?','OUGISHIPUKOGETSUSAN!','Fast Fury!!!','INTENSE!!','Sword Master!!','Destroy Them All!!','Slices The Universe!!','WAOUH!!!','Rapid Anger','Incredible!!','Marvelous!!','Oh My God!','OneTooMany?!','Unthinkable!!','OWN!!','Gracious!!','MAD!!','Powerful!!','STRONG!!','Fast Combo!!!','HowAreYouToday?','Dance Of Death!!','KILL THEM ALL!!','MASSACRE!!','Beautifull!!','No Time To Die !!!','For Glory!!!','Sensational!!','OK!!!','WonderFull!!!','Gorgeous!','NO MERCY','Excellent!!!','Mesmerizing!!','Quick And Efficient!','HEAVY!!','CumberSome!!!','BERSERKER!!','Crazed!!','Fabulous!!','So Bulky!','Overwhelming!!','OVERKILL!!!','In Trance State!','BIG FLOW!!','High-intensity!!!','Invincible!!','Overly Strong!!!','Amazing!!!','OverPowering!','Hypnotic!!','Stupefying!!','You\'re a GOD!!','Beyond the Limits!', 'CRAZY!!!', 'IMPOSSIBLE!!!','Take My Virginity!!','DIVINE !!','You\'re a MONSTER!!']
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    /// SONG
    themeSong = this.sound.add('theme',{volume: 0.09});
    gameoverSong = this.sound.add('gameover',{volume: 0.09});
    coinImpact = this.sound.add('coinImpact',{volume: 0.9});
    swordImpact = this.sound.add('swordImpact',{volume: 0.04});
    swordImpact2 = this.sound.add('swordImpact2',{volume: 0.016});
    swordAir = this.sound.add('air',{volume: 0.4});
    applyAudioSettings();               // musique / effets coupés dans le menu pause
    themeSong.loop = true ;
    gameoverSong.stop();


   /// OBJECT
    skyBg = this.add.tileSprite(750,455,501,318,'controlHelp', 13, true).setScale(1.5);    // controlHelp

    skyBg.setScrollFactor(0,0)

    ////////////////////////////////////////////////////////////////////

    // LEVEL

    const map = this.make.tilemap({ key : 'tiles'})                                                    // TILED level
    const tileset = map.addTilesetImage('map','forest');

    // Tous les calques sont décalés de -200 px et agrandis x2.
    // collides : les tuiles marquées 'collides' dans Tiled bloquent / déclenchent les colliders
    // visible  : les calques techniques (spawners, escalade) sont cachés
    var createLevelLayer = function(name, collides, visible){
        var layer = map.createLayer(name, tileset, -200, 0);
        if(collides){ layer.setCollisionByProperty({collides : true}); }
        layer.setScale(2);
        layer.setVisible(visible);
        return layer;
    };

    // L'ordre de création = l'ordre d'affichage (du fond vers l'avant)
    const ClimbTile       = createLevelLayer('VerticalClimb',    true,  false);
    const ResetTile       = createLevelLayer('Reset',            true,  true);
    const DieTile         = createLevelLayer('DieTiles',         true,  true);
    dieLayer = DieTile;
    const Spawner         = createLevelLayer('Spawners',         true,  false);
    const SpawnerCrossBow = createLevelLayer('SpawnersCrossBow', true,  false);
    const SpawnerAssassin = createLevelLayer('SpawnersAssassin', true,  false);
    const SpawnerSpearMan = createLevelLayer('SpawnersSpearMan', true,  false);
    const SpawnerPoleAxe  = createLevelLayer('SpawnersPoleAxe',  true,  false);
    const SpawnerRunMan   = createLevelLayer('SpawnersRunMan',   true,  false);
    const SpawnerBox      = createLevelLayer('SpawnersBox',      true,  false);
    const SpawnerItemOne  = createLevelLayer('ItemOne',          true,  false);
    const SpawnerItemTwo  = createLevelLayer('ItemTwo',          true,  false);
    createLevelLayer('Fond', false, true);
    const newPlatform     = createLevelLayer('Ground',           true,  true);
    groundLayer = newPlatform;                          // bords des précipices (enemyAtLedge)
    CrossPlatform         = createLevelLayer('CrossGround',      true,  true);
    createLevelLayer('Decors', false, true).setDepth(1);
    plantedSword = addPlantedSword(this, newPlatform);  // épée massive plantée dans le sol, au début du niveau

    this.sys.animatedTiles.init(map);

    CrossPlatform.faceLeft = false;
    CrossPlatform.faceRight = false;
    CrossPlatform.faceBottom = false;

    Spawner.setData('Activate', false);

    ////////////////////////////////////////////////////////////////////

    healthBar = this.add.rectangle(455,240,120,10,0xB14F37);                                   //healthbar
    healthBar.setScrollFactor(0,0);
    healthBar.setDepth(2);

    specialBar = this.add.rectangle(455,260,120,10,0xFDCA7F);                               //specialbar
    specialBar.setScrollFactor(0,0);
    specialBar.setDepth(2);

    healthBarBoss = this.add.rectangle(745,630,600,20,0xB14F37);                              //healthbarBoss
    healthBarBoss.setScrollFactor(0,0);
    healthBarBoss.setStrokeStyle(8, 0xFFFFFF)
    healthBarBoss.setDepth(2);
    healthBarBoss.setVisible(false);

    var heabar = this.add.image(465,240,'spebar',1).setScale(2).setDepth(2);
    heabar.setScrollFactor(0,0);

    var spebar = this.add.image(465,260,'spebar',0).setScale(2).setDepth(2);
    spebar.setScrollFactor(0,0);

    var sealbar = this.add.image(635,240,'spebar',2).setScale(2).setDepth(2);
    sealbar.setScrollFactor(0,0);

    itembar = this.add.image(635,260,'spebar',11).setScale(2).setDepth(2);   // globale : drinkPotion() la met à jour
    itembar.setScrollFactor(0,0);


    Coin = this.physics.add.group({                                                     // Coin
    });


    Arrow = this.physics.add.group({allowGravity : false})                              // Arrow 

    Item = this.physics.add.group({allowGravity : false})                              // Item 


    rageCloud = this.add.sprite(740,435,'seal').setScale(2)
    rageCloud.setScrollFactor(0,0);
    rageCloud.setDepth(1);

    oldfilter = this.add.sprite(750,405,'controlHelp',22, true).setScale(1.5).setDepth(3);
    oldfilter.setScrollFactor(0,0);
    oldfilter.alpha = 0.05
    var particles = this.add.particles('hero', 212,true)
    var emitter = particles.createEmitter({
        x : 0,
        y : -999,
        lifespan: 2000,
        bounce: 0.9,
        scale: { start: 0.12, end: 0 },
        speed: 200 ,
        blendMode: 'ADD',
        delay : 1,

    });
    emitter.stop()

    // ÉTINCELLES D'IMPACT : petits carrés blancs / dorés (texture dessinée ici, style pixel)
    if(!this.textures.exists('hitSpark')){
        var sparkGfx = this.make.graphics({ add: false });
        sparkGfx.fillStyle(0xffffff);
        sparkGfx.fillRect(0, 0, 4, 4);
        sparkGfx.generateTexture('hitSpark', 4, 4);
        sparkGfx.destroy();
    }
    hitSparkEmitter = this.add.particles('hitSpark').setDepth(1).createEmitter({
        on: false,
        lifespan: { min: 150, max: 320 },
        speed: { min: 180, max: 520 },
        scale: { start: 1.6, end: 0 },
        alpha: { start: 1, end: 0 },
        tint: [PALETTE.white, PALETTE.gold, PALETTE.goldWarm],
        gravityY: 600,
        blendMode: 'ADD',
    });

    hittableObject = this.physics.add.group({immovable: true})                          // enemy and other...

    controlHelp = this.add.sprite(750,440,'controlHelp').setScale(1.5).setDepth(2);    // controlHelp
    controlHelp.setScrollFactor(0,0);


    player = this.physics.add.sprite(600, 1850,'hero').setScale(2);                     // player
    player.body.setSize(25, 58);                                         
    player.setData('health', 10);
    player.setData('special', 6);
    player.setData('Guard', false);
    player.setData('Climb', false);
    player.setData('Expulse', false);
    player.setData('Eject', 0);
    player.setData('Potion', false);
    player.body.checkCollision.up = false;

    DestroyArrow = this.add.sprite(850,405,'seal',15).setScale(2);                      // Destroy Arrow
    DestroyArrow.setScrollFactor(0,0);
    SlashEnemy = this.add.sprite(1600,850,'seal').setScale(0.8);;                      // SlashEnemy

    colideATK = this.add.rectangle(-800,0,100,100,0xB14F37)                                // collision attack final
    this.physics.add.existing(colideATK);
    colideATK.setVisible(false);
    colideATK.body.allowGravity = false;

    slashAtk = this.add.sprite(-1000,-1000,'hero').setScale(4);                                // img Slash
    slashAtk.setDepth(1);


    spawnDetector = this.add.rectangle(820,100,780,420,0xB14F37);                      // Spawn Detector
    this.physics.add.existing(spawnDetector);
    spawnDetector.setVisible(false)
    spawnDetector.body.allowGravity = false;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    // TEXT

    text = this.add.text(395,650, 'version : ' + GAME_VERSION + ' | ' + GAME_VERSION_DATE + '     t.roel' , {fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    personalBestText = this.add.text(730,227,'YOUR BEST : 0',{ fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    scoreText = this.add.text(960,227, 'SCORE : 0',{ fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    gameOverText = this.add.text(682,530, '', { fontFamily : 'PixelFont', fontSize : '40px'}).setScrollFactor(0,0);
    comboText = this.add.text(850,295,'COMBO X0',{ fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    funText = this.add.text(850,315,'',{ fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    gameOverText.setDepth(-2);
    text.setDepth(2);
    funText.setDepth(2);
    comboPointsText = this.add.text(850,295,'',{ fontFamily : 'PixelFont', color: css(PALETTE.gold)}).setScrollFactor(0,0).setDepth(2);
    comboSpecialsText = this.add.text(850,335,'',{ fontFamily : 'PixelFont', color: css(PALETTE.gold)}).setScrollFactor(0,0).setDepth(2);
    comboSpecials = [];
    scoreText.setDepth(2);
    personalBestText.setDepth(2);
    comboText.setDepth(2);

    // ARGENT : icône de pièce (animée) + nombre, sous le score
    Money = 0;
    moneyIcon = this.add.sprite(968, 256, 'hero', 209).setScale(2).setScrollFactor(0,0).setDepth(2);
    moneyText = this.add.text(980, 247, ': 0', { fontFamily : 'PixelFont', color: '#ffffff'}).setScrollFactor(0,0).setDepth(2);
    // CHRONO : sous le meilleur score
    chronoText = this.add.text(730, 247, 'TIME ' + formatTime(0), { fontFamily : 'PixelFont', color: '#ffffff'}).setScrollFactor(0,0).setDepth(2);

    // NOM DE LA TECHNIQUE SPÉCIALE : affiché quelques instants quand elle part
    // (au-dessus du texte COMBO, même police et même taille)
    specialNameText = this.add.text(850, 275, '', { fontFamily: 'PixelFont' })
        .setOrigin(0, 0).setScrollFactor(0,0).setDepth(2).setVisible(false);
    // ÉCRAN D'ACCUEIL : comment ouvrir le menu des options
    optionsHintText = this.add.text(750, 600, '', { fontFamily: 'PixelFont', fontSize: '10px', color: css(PALETTE.bluePale) })
        .setOrigin(0.5).setScrollFactor(0,0).setDepth(3).setVisible(false);

    createEndScreenUI(this);           // saisie du nom (game over / victoire)
    createScoreBoardUI(this);           // tableau des scores (avant l'écran titre)

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    // CAMERA

    cameraPlayer = this.cameras.main.startFollow(player).setZoom(2);

    //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    // COLLISIONS

    this.physics.add.collider(colideATK, Arrow, function(atk,arrow){
        if(player.flipX === true){
            DestroyArrow.setX(650)
            DestroyArrow.flipX = true
        }
        if(player.flipX === false){
            DestroyArrow.setX(850)
            DestroyArrow.flipX = false
        }
        DestroyArrow.anims.play('breackArrow', true);
        slashAtk.setY(player.y)
        slashAtk.setX(player.flipX ? player.x -100 : player.x +100);

        slashAtk.anims.play('slashed', true)
        slashAtk.rotation = Phaser.Math.Between(0,2);

        arrow.setY(0)

    })

    this.physics.add.overlap(Item, player, function(theplayer,item){
        emitter.active = true
        emitter.start()
        setTimeout(()=>{
            dealMode = false
            emitter.stop();
        },250)

        if(item.data.list.id === 1){
            sealbar.setFrame(sealbar.frame.name + 1)
            if(sealbar.frame.name >= 2 + RED_COINS_FOR_RAGE){ permanentRage = true; }   // frame 2 = aucune pièce
            item.destroy();
        }else if(item.data.list.id === 2){
             dealMode = true;
            controlHelp.setFrame(16);
        }else if(item.data.list.id === 3){
            itembar.setFrame(12);
            player.data.list.Potion = true
            item.destroy();
        }else if(item.data.list.id === 5){
            if(sealbar.frame.name >= 9){
                sealbar.setFrame(10);
                item.setVisible(true);
                createCoin(item);
                player.data.list.health = 10;
            setTimeout(()=>{item.destroy()},25000)
            }
        }else{
            item.destroy();
        }
    })

        this.physics.add.overlap(Coin, player, function(theplayer, piepiece){   // collision pieces et joueur 
            coinImpact.play();

            Money++;                    // l'argent, dépensé chez le marchand (ne compte pas dans le score)
            piepiece.destroy();
            })

        this.physics.add.collider(player, Arrow, function(plyr,arrw){           // collision Fleches + joueur
            // le bouclier ne protège que de face : flèche venant de la gauche -> le joueur doit regarder à gauche (flipX)
            var fromLeft = arrw.x < plyr.x;
            var shieldFacesArrow = (plyr.flipX === true) === fromLeft;
            var arrowX = arrw.x, arrowY = arrw.y;                           // point d'impact, avant de ranger la flèche
            arrw.setY(-999)
            arrw.setX(0)
            arrw.setVelocityY(0)
            if(plyr.data.list.Guard === true && shieldFacesArrow){
                counterMovePlayer = 14
                swordImpact2.play();
                playerHurtEffects(arrowX, arrowY, true);
            }else{
                plyr.data.list.Guard = false;                               // touché dans le dos : la garde est rompue
                if(plyr.body.touching.right){plyr.flipX = false};
                if(plyr.body.touching.left){plyr.flipX = true};
                swordImpact.play();
                counterMovePlayer = 28;
                plyr.data.list.health--;
                playerHurtEffects(arrowX, arrowY, false);
            }
        })

        this.physics.add.collider(Coin, newPlatform)
        this.physics.add.collider(Coin, CrossPlatform)

        this.physics.add.collider(player, newPlatform, function(plyr,pltfrm){       //collision player + platform tiles
           player.data.list.Climb = false;

            if(pltfrm.faceLeft && plyr.body.velocity.y != 0|| 
                pltfrm.faceRight && plyr.body.velocity.y != 0){
                    playerInGround = false;
                }
                else{
                attackintheair = false;
                playerInGround = true;
            }
        })
        this.physics.add.overlap(player, CrossPlatform, function(plyr,pltfrm){       //overlap player + CrossPlatform tiles
            pltfrm.faceLeft = false;
            pltfrm.faceRight = false;
            pltfrm.faceBottom = false;
        })

        this.physics.add.collider(player, CrossPlatform, function(plyr,pltfrm){       //collision player + CrossPlatform tiles
            attackintheair = false;
            playerInGround = true;
            player.data.list.Climb = false;
        });

        this.physics.add.collider(ResetTile, player, function(theplayer, reset){   // collision reset et joueur 
            // Détruit vraiment les ennemis restants (avant : la liste était juste vidée, et les
            // sprites restaient affichés avec leur corps physique, sans IA ni collisions)
            hittableObject.clear(true, true);
            resetBlockCounter ++
            reset.collideDown = false
            reset.collideLeft = false
            reset.collideRight = false
            reset.collideUp = false
        });
        // Un spawner ne sert qu'une fois : on désactive sa tuile, puis on recale le détecteur sur le joueur
        var consumeSpawner = function(detector, spawn){
            spawn.collideDown = false
            spawn.collideLeft = false
            spawn.collideRight = false
            spawn.collideUp = false
            spawnCounter ++;

            detector.body.position.x = player.body.position.x - 390
            detector.body.position.y = player.body.position.y - 240
        };

        // Spawners d'ennemis : un calque Tiled par type d'ennemi
        [
            [Spawner,         'Enemy1'],
            [SpawnerCrossBow, 'CrossBow'],
            [SpawnerAssassin, 'Assassin'],
            [SpawnerSpearMan, 'SpearMan'],
            [SpawnerPoleAxe,  'PoleAxe'],
            [SpawnerRunMan,   'RunMan'],
            [SpawnerBox,      'box'],
        ].forEach(function(entry){
            var layer = entry[0];
            var enemyType = entry[1];
            this.physics.add.collider(layer, spawnDetector, function(detector, spawn){
                consumeSpawner(detector, spawn);
                var newEnemy = createEnemies(spawn, enemyType, false);
                if(goldenQueued > 0 && GOLDEN_TYPES.indexOf(enemyType) !== -1){     // un quart vient d'être franchi
                    goldenQueued--;
                    makeGolden(newEnemy);
                }
            });
        }, this);

        this.physics.add.collider(SpawnerItemOne, spawnDetector, function(detector, spawn){    // marchand, puis sceaux, puis boss
            consumeSpawner(detector, spawn);
            let spawnX = (spawn.pixelX * 2)-200
            let spawnY = (spawn.pixelY * 2)+100
            emitter.x.propertyValue = spawnX
            emitter.y.propertyValue = spawnY

            if(resetBlockCounter < 4){
                spawnMerchant(spawnX, spawnY);
            }
            else if(resetBlockCounter == 4){
                var sealsImg = Item.create(spawnX,spawnY-14,'spebar', 9,true);
                sealsImg.setScale(2);
                sealsImg.setData('id',5); 
                sealsImg.setVisible(false);
            }
            else if(resetBlockCounter >= 5){
                createEnemies(spawn,'Boss',false);
                theBossIsHere = true;
                healthBarBoss.setVisible(true);
            }
        });
        this.physics.add.collider(SpawnerItemTwo, spawnDetector, function(detector, spawn){    // sceau à ramasser
            consumeSpawner(detector, spawn);
            let spawnX = (spawn.pixelX * 2)-200
            let spawnY = (spawn.pixelY * 2)+100
            emitter.x.propertyValue = spawnX
            emitter.y.propertyValue = spawnY

            var seal = Item.create(spawnX,spawnY,'seal',0,true);
            seal.setScale(1.5);
            seal.body.setSize(25, 25);
            seal.setData('id',1);
            seal.anims.play('sealflame',true)
        });

        this.physics.add.overlap(hittableObject, CrossPlatform, function(enemy, pltfrm){     // collision entre attaque et boites 
            pltfrm.faceLeft = false;
            pltfrm.faceRight = false;
            pltfrm.faceBottom = false;
            pltfrm.faceUp = true;
        });

        this.physics.add.collider(hittableObject, CrossPlatform, function(enemy,pltfrm){       //collision enemy + CrossPlatform tiles
        })

        this.physics.add.collider(hittableObject, newPlatform, function(htblobjct, Platform){})   //collision Enemy + platform

        // Collisions joueur + ennemis : créées une seule fois ici (avant : recréées à chaque frame dans update())
        // Le joueur est passé en premier pour que le callback reçoive toujours (joueur, ennemi).
        var isEnemy = function(plyr, htblobjct){
            return htblobjct.data !== undefined && htblobjct.data.list.name === 'EnemyOne';
        };

        this.physics.add.collider(player, hittableObject, function(plyr, htblobjct){            //collision player + box
            if(htblobjct.data.list.type === 'box'){
                htblobjct.setVelocityX(0);
                if(plyr.body.touching.down && htblobjct.body.touching.up){
                    playerInGround = true;
                    htblobjct.setGravityY(-1)
                }
            }
        }, function(plyr, htblobjct){                                                           // ennemi à 0 PV : ne pousse plus le joueur
            return isEnemy(plyr, htblobjct) && htblobjct.data.list.health > 0;
        });

        this.physics.add.overlap(player, hittableObject, function(plyr, htblobjct){             // overlap player + enemies
            if(htblobjct.data.list.health <= 0){                                                // ennemi à 0 PV : ne touche plus
                htblobjct.data.list.AtkCollide = false;
                return;
            }
            if(counterMovePlayer != 35){
                if(htblobjct.data.list.AtkCollide === true){                                        // collision Player Guard
                    if(plyr.data.list.Guard === true){

                        player.data.list.special = player.data.list.special - 1;
                        if(plyr.flipX === htblobjct.flipX){                                         // garde de face : coup paré
                            swordImpact2.play();
                            counterMovePlayer = 14;
                            htblobjct.data.list.AtkCollide = false;
                            playerHurtEffects(htblobjct.x, htblobjct.y, true);
                        }
                        else{                                                                       // garde de dos : touché, la garde est rompue
                            plyr.data.list.Guard = false;
                            swordImpact.play();
                            counterMovePlayer = 28
                            plyr.data.list.health--;
                            htblobjct.data.list.AtkCollide = false;                                 // un seul coup (avant : à chaque frame)
                            playerHurtEffects(htblobjct.x, htblobjct.y, false);
                        }
                    }else{                                                                          // collision Player KnockBack
                        swordImpact.play();
                        counterMovePlayer = 28
                        plyr.data.list.health--;
                        htblobjct.data.list.AtkCollide = false;
                        playerHurtEffects(htblobjct.x, htblobjct.y, false);

                        SlashEnemy.anims.play('slashEnemy',true);
                        SlashEnemy.y = htblobjct.y - 15;

                        if(htblobjct.flipX === false){SlashEnemy.x = htblobjct.x - 100;SlashEnemy.flipX = false}
                        if(htblobjct.flipX === true){SlashEnemy.x = htblobjct.x + 100;SlashEnemy.flipX = true}
                    }
                }
            }
        }, isEnemy);

        this.physics.add.overlap(                                                                 //overlap player climbTile
            player,
            ClimbTile,
            function onOverlap(player, tile) {
                if(player.data.list.Climb === true){

                    counterMovePlayer = 53
                    player.anims.play('climb', true)
                    player.setVelocityY(-200)

                    setTimeout(()=>{
                    counterMovePlayer = 0
                    ,0})
                }
            },
            function process(player, tile) {
              return tile.collides;
            }
          );


        this.physics.add.collider(DieTile, hittableObject, function(enemy, die){
            enemy.data.list.health = 0;
        });
        this.physics.add.collider(DieTile, Coin, function(piepiece,die){
            piepiece.destroy();
        });

        this.physics.add.collider(DieTile, player, function(plyr, die){
            plyr.data.list.health = 0;
            if(!plyr.data.list.drowned){                    // tombé dans l'eau : il y reste, sans être projeté
                plyr.setData('drowned', true);
                plyr.setVelocity(0, 0);
            }

            counterMovePlayer = 28;

        });


    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////// 

    // ENTREES CLAVIER

    // Directions : ZQSD (AZERTY), WASD (QWERTY : mêmes touches physiques) et flèches du clavier
    var KC = Phaser.Input.Keyboard.KeyCodes;
    var kb = this.input.keyboard;
    // Touches configurables (menu pause > CONTROLS) : voir keyBindings / applyKeyBindings
    touchesAttack = null;
    applyKeyBindings();
    touchesAttack.enabled = false;

    // MODE ADMIN (voir setAdminMode) : téléportations. resetBlockCounter et goldenMarksPassed prennent la valeur
    // qu'ils ont à cet endroit dans une partie normale, pour que la suite du niveau se déroule de la même façon.
    adminText = this.add.text(730, 264, 'ADMIN', { fontFamily: 'PixelFont', fontSize: '12px', color: css(PALETTE.red) })
        .setScrollFactor(0, 0).setDepth(30).setVisible(adminMode);
    adminMessage = this.add.text(750, 330, '', { fontFamily: 'PixelFont', fontSize: '16px', color: '#ffffff', align: 'center',
        stroke: '#000000', strokeThickness: 4 }).setOrigin(0.5).setScrollFactor(0, 0).setDepth(30).setVisible(false);
    applyHitboxDisplay();                                   // partie relancée en mode admin : hitbox toujours visibles
    enemyNameText = this.add.text(1118, 660, '', { fontFamily: 'PixelFont', fontSize: '12px', color: '#ffffff' })
        .setOrigin(1, 1).setScrollFactor(0, 0).setDepth(30).setVisible(false);
    specialBonusPending = null;
    var teleportPlayer = function(x, y, resetCount, goldenMarks, label){
        if(!adminMode || theBossIsHere || GameOver){ return; }   // évite de détruire le boss déjà présent
        while(startGame){ startGameEvent(); }               // tableau des scores / écran titre : lance la partie
        hittableObject.clear(true, true);                   // comme en passant un bloc reset
        resetBlockCounter = resetCount;
        goldenMarksPassed = goldenMarks;                    // pas d'ennemis dorés en file d'attente
        goldenQueued = 0;
        invalidateRun();
        player.setPosition(x, y);
        player.setVelocity(0, 0);
        spawnDetector.body.position.x = player.x - 390;
        spawnDetector.body.position.y = player.y - 240;
        console.log('ADMIN : téléportation ' + label);
        return true;
    };
    // Touches 2 à 5 : devant chaque marchand (tuile du spawner ItemOne, compteur de blocs reset à cet endroit).
    // Le marchand est posé tout de suite : le spawner ne se déclenche pas toujours après une téléportation.
    var MERCHANT_SPOTS = [
        { tx: 155, ty: 21, resets: 0, playerX: 10780 },     // avant la cascade (le bloc reset de x 10960 est juste devant)
        { tx: 217, ty: 31, resets: 2, playerX: 15340 },     // corniche au pied de la cascade
        { tx: 340, ty: 23, resets: 2, playerX: 24030 },     // entrée du château
        { tx: 481, ty: 10, resets: 3, playerX: 34340 }      // étage du château
    ];                                                      // playerX : sur le même sol que le marchand, à sa gauche
    var teleportToMerchant = function(index){
        var spot = MERCHANT_SPOTS[index];
        var spawnX = spot.tx * 72 - 200;                // même calcul que les spawners (calques x2, décalés de -200)
        var spawnY = spot.ty * 72 + 100;
        var x = spot.playerX;
        var marks = 0;                                  // quarts du parcours déjà franchis à cet endroit
        while(marks < 3 && x >= LEVEL_START_X + (LEVEL_BOSS_X - LEVEL_START_X) * (marks + 1) / 4){ marks++; }
        if(teleportPlayer(x, spawnY - 60, spot.resets, marks, 'marchand ' + (index + 1))){
            spawnMerchant(spawnX, spawnY);
        }
    };
    // Touche 9 : juste avant l'entrée de l'arène du boss. Le boss apparaît sur le spawner ItemOne de la
    // tuile (577, 26), seulement si resetBlockCounter >= 5. On met le compteur à 4 : le bloc reset de
    // l'entrée (tuile 563, 24) le fait passer à 5, puis le boss apparaît quand on avance dans l'arène.
    var teleportToBoss = function(){ teleportPlayer(40100, 1790, 4, 3, 'devant le boss'); };
    // Touche 8 : dans le château, juste après l'entrée (sol à y = 1800). Dans une partie normale, on y
    // arrive après 2 blocs reset (x 10960 et 18232) et 2 quarts du parcours.
    var teleportToCastle = function(){ teleportPlayer(22600, 1700, 2, 2, 'dans le château'); };
    // touche 0 : épée massive (activer / désactiver) ; touche 1 : +1250 pièces d'or (pour tester le marchand)
    var adminAddGold = function(){
        Money += ADMIN_GOLD;
        invalidateRun();
        console.log('ADMIN : +' + ADMIN_GOLD + ' or');
    };
    // Phaser peut renvoyer plusieurs fois le même événement quand plusieurs touches arrivent dans la même image :
    // on retient ceux déjà traités pour qu'un appui n'agisse qu'une fois
    var adminEventsDone = new WeakSet();
    var kbAdmin = this.input.keyboard;
    var onAdminKey = function(names, action){
        names.forEach(function(name){
            kbAdmin.on('keydown-' + name, function(event){
                if(!adminMode || (event && (event.repeat || adminEventsDone.has(event)))){ return; }
                if(event){ adminEventsDone.add(event); }
                action();
            });
        });
    };
    onAdminKey(['NINE', 'NUMPAD_NINE'], teleportToBoss);
    onAdminKey(['EIGHT', 'NUMPAD_EIGHT'], teleportToCastle);
    onAdminKey(['ZERO', 'NUMPAD_ZERO'], toggleBigSword);
    onAdminKey(['ONE', 'NUMPAD_ONE'], adminAddGold);
    ['TWO', 'THREE', 'FOUR', 'FIVE'].forEach(function(name, i){
        onAdminKey([name, 'NUMPAD_' + name], function(){ teleportToMerchant(i); });
    });

    // ===============================================================================================
    // ENTRÉES UNIFIÉES CLAVIER + MANETTE
    // Le clavier et la manette alimentent le même historique d'actions (LEFT, RIGHT, DOWN, UP, ATTACK,
    // GUARD). Les attaques spéciales y sont reconnues avec les mêmes manipulations, les mêmes délais
    // et les mêmes coûts pour les deux :
    //   Tornado Slash  : bas, côté, attaque              1 barre (en l'air : Power Attack Jump, 2 barres)
    //   Ultra Slash    : côté, bas, autre côté, attaque  3 barres (en l'air : 2 barres)
    //   Shield Tackle  : bas, côté, garde                2 barres
    //   Spinning Slash : attaque + garde, ou garde + attaque, en moins de 100 ms   2 barres
    //   Dash           : même côté 2 fois en moins de 250 ms (au sol)              gratuit
    //                    + attaque pendant le dash : attaque en dash              gratuit
    // Clavier : Q gauche, D droite, S bas, Z haut, J attaque, I garde
    // Manette : croix ou stick gauche, X/Carré attaque, Y/Triangle garde, A/Croix saut, B/Rond potion
    // ===============================================================================================
    var inputHistory = [];      // [{action, time}] : dernières actions appuyées
    var pendingSpecial = null;  // attaque spéciale reconnue, lancée au début de update()

    // Par ordre de priorité : la manip de l'Ultra contient celle du Tornado, elle doit passer avant.
    // 'SIDE' = gauche ou droite ; 'OTHER_SIDE' = le côté opposé au côté précédent de la séquence.
    var SPECIAL_MOVES = [
        { name: 'ultra',    steps: ['SIDE', 'DOWN', 'OTHER_SIDE', 'ATTACK'], maxDelay: 700 },
        { name: 'tornado',  steps: ['DOWN', 'SIDE', 'ATTACK'],               maxDelay: 700 },
        { name: 'shield',   steps: ['DOWN', 'SIDE', 'GUARD'],                maxDelay: 700 },
        { name: 'spinning', steps: ['ATTACK', 'GUARD'],                      maxDelay: 100 },
        { name: 'spinning', steps: ['GUARD', 'ATTACK'],                      maxDelay: 100 },
        { name: 'dash',     steps: ['SIDE', 'SAME_SIDE'],                    maxDelay: 250 },
    ];

    var isSide = function(action){ return action === 'LEFT' || action === 'RIGHT'; };

    // Vrai si les dernières actions de l'historique forment exactement cette manipulation,
    // avec moins de maxDelay ms entre deux appuis
    var matchesEnd = function(move){
        var n = move.steps.length;
        if(inputHistory.length < n){ return false; }
        var entries = inputHistory.slice(-n);
        for(var k = 0; k < n; k++){
            var step = move.steps[k];
            var action = entries[k].action;
            if(step === 'SIDE'){
                if(!isSide(action)){ return false; }
            }
            else if(step === 'OTHER_SIDE'){
                var previousSide = null;
                for(var p = k - 1; p >= 0; p--){
                    if(isSide(entries[p].action)){ previousSide = entries[p].action; break; }
                }
                if(!isSide(action) || action === previousSide){ return false; }
            }
            else if(step === 'SAME_SIDE'){                         // le même côté que l'appui précédent
                if(!isSide(action) || k === 0 || action !== entries[k - 1].action){ return false; }
            }
            else if(step !== action){ return false; }

            if(k > 0 && entries[k].time - entries[k - 1].time > move.maxDelay){ return false; }
        }
        return true;
    };

    var pushInput = function(action){
        if(handleMenuInput(action)){ return; }                      // écran de fin : saisie du nom, rejouer
        inputHistory.push({ action: action, time: performance.now() });
        if(inputHistory.length > 8){ inputHistory.shift(); }
        for(var m = 0; m < SPECIAL_MOVES.length; m++){
            if(matchesEnd(SPECIAL_MOVES[m])){
                pendingSpecial = SPECIAL_MOVES[m].name;
                if(pendingSpecial === 'dash'){ pendingSpecial = (action === 'LEFT') ? 'dashLeft' : 'dashRight'; }
                inputHistory = [];                                  // une manip ne sert qu'une fois
                return;
            }
        }
    };

    // Lance l'attaque spéciale si les conditions sont remplies. Renvoie true si elle part.
    var triggerSpecial = function(name){
        var launched = launchSpecial(name);
        if(launched && SPECIAL_BONUS[counterMovePlayer]){ specialBonusPending = counterMovePlayer; }   // bonus au 1er ennemi touché
        return launched;
    };
    var launchSpecial = function(name){
        var special = player.data.list.special;
        if(name === 'dashLeft' || name === 'dashRight'){            // dash : gratuit, au sol, joueur libre ou en attaque
            if(counterMovePlayer === PHOENIX_SLASH_STATE ||
               (playerInGround === true && (counterMovePlayer === 0 || DASH_CANCELABLE.indexOf(counterMovePlayer) !== -1))){
                startDash(name === 'dashLeft' ? -1 : 1);
                return true;
            }
            return false;
        }
        if(playerInGround === true){
            if(name === 'tornado' && canShoryu === true && special >= 1){
                counterMovePlayer = 32;
                tornadoSlash();
                return true;
            }
            if(name === 'ultra' && special >= 3){
                counterMovePlayer = 33;
                UltraSlash();
                return true;
            }
            if(name === 'shield' && special >= 2){
                shieldTackle();
                counterMovePlayer = 36;
                return true;
            }
            if(name === 'spinning' && special >= 2){
                spinningSlash();
                counterMovePlayer = 35;
                return true;
            }
        }else{
            if(name === 'tornado' && special >= 2){                // Power Attack Jump
                counterMovePlayer = 34;
                attackintheair = true;
                powerAttackJump();
                return true;
            }
            if(name === 'ultra' && special >= 3){                  // coûte 2 barres en l'air (3 - 1)
                player.data.list.special++
                counterMovePlayer = 33;
                UltraSlash();
                return true;
            }
        }
        return false;
    };

    // Appelée au début de update(). Renvoie true si une attaque spéciale est partie pendant cette frame.
    resolveSpecialCombos = function(){
        var name = pendingSpecial;
        pendingSpecial = null;
        if(name === null || startGame === true || playerIsDead()){ return false; }  // écran titre ou joueur mort
        var inAir = playerInGround !== true;
        var fired = triggerSpecial(name);
        if(fired){ showSpecialName(specialMoveLabel(name, inAir)); }
        return fired;
    };

    // CLAVIER (touches de keyBindings, configurables dans le menu pause)
    this.input.keyboard.on('keydown', function(event){
        inputDevice = 'keyboard';                                   // les aides affichent les touches du clavier
        if(event.repeat){ return; }                                 // touche maintenue : la répétition auto ne compte pas
        if(event.keyCode === PAUSE_KEY){
            if(endScreen === 'flagSelect' || endScreen === 'confirmEntry'){ handleMenuInput('GUARD'); return; }   // Échap = étape précédente
            openPause();
            return;
        }
        var action = keyActionFor(event.keyCode);
        if(action === 'POTION'){ drinkPotion(); return; }
        if(action !== undefined){ pushInput(action); }
        if(action === 'ATTACK'){ startGameEvent(); }                // tableau des scores / écran titre
    });

    // MANETTE (numéros des boutons dans la disposition standard)
    var PAD = { A: 0, B: 1, X: 2, Y: 3, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
    var PAD_ACTIONS = { 2: 'ATTACK', 3: 'GUARD', 12: 'UP', 13: 'DOWN', 14: 'LEFT', 15: 'RIGHT' };

    gamepadAttack = false;
    gamepadJump = false;
    theGamePad = this.input.gamepad.pad1 || null;                  // manette déjà branchée au redémarrage

    this.input.gamepad.on('down', function(pad, button){
        theGamePad = pad;
        inputDevice = 'gamepad';                                    // les aides affichent les boutons de la manette
        text.setText('Playing with : ' + pad.id);
        var index = button.index;
        if(index === PAD.START){ openPause(); return; }

        if(index === PAD.A && playerInGround === true && counterMovePlayer === 0){   // saut
            gamepadJump = true;
        }
        if(index === PAD.X){                                                          // attaque
            if(startGame){ startGameEvent(); }                                        // tableau des scores / écran titre
            else { gamepadAttack = true; }
        }
        if(index === PAD.B){
            if(endScreen === 'flagSelect' || endScreen === 'confirmEntry'){ handleMenuInput('GUARD'); return; }   // B = étape précédente
            drinkPotion();                                                            // potion
        }

        var action = PAD_ACTIONS[index];
        if(action !== undefined){ pushInput(action); }
    });

    // Stick gauche : chaque nouvelle direction franche (au-delà de la moitié) compte comme un appui,
    // pour pouvoir faire les manips (quart de cercle, demi-cercle) au stick. Appelée au début de update().
    var lastStickAction = null;
    pollGamepadStick = function(){
        var action = null;
        var sx = padStickX();
        var sy = padStickY();
        var magnitude = Math.max(Math.abs(sx), Math.abs(sy));
        if(magnitude >= 0.5){
            inputDevice = 'gamepad';
            if(Math.abs(sx) >= Math.abs(sy)){ action = sx < 0 ? 'LEFT' : 'RIGHT'; }
            else { action = sy < 0 ? 'UP' : 'DOWN'; }
        }else if(magnitude >= 0.3){
            action = lastStickAction;       // marge : un stick qui tremble autour de 0.5 ne compte pas
        }                                   // comme deux appuis (sinon dash involontaire)
        if(action !== null && action !== lastStickAction){ pushInput(action); }
        lastStickAction = action;
    };
    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////


    ////////////////////////////////////////////////////////////////////////////////////////////////

    //ANIMATIONS

    //animation player
    this.anims.create({
        key: 'idle',
        frames: this.anims.generateFrameNumbers('hero',{frames: [0, 1, 2, 3]}),
        frameRate: 6,
        repeat: -1
    })

    this.anims.create({
        key: 'runRight',
        frames: this.anims.generateFrameNumbers('hero',{frames: [4, 5, 6, 7, 8, 9, 10, 11]}),
        frameRate: 10,
    })
    this.anims.create({
        key: 'runLeft',
        frames: this.anims.generateFrameNumbers('hero',{frames: [4, 5, 6, 7, 8, 9, 10, 11]}),
        frameRate: 10,
    });
    this.anims.create({
        key: 'attackOne',
        frames: this.anims.generateFrameNumbers('hero',{frames: [ 29, 30, 31, 32, 33, 34, 35, 35, 35, 35, 35, 35, 35]}),
        frameRate: 27,
    });
    this.anims.create({
        key: 'attackTwo',
        frames: this.anims.generateFrameNumbers('hero',{frames: [36, 37, 38, 39, 40, 41, 42, 42, 42, 42, 42, 42, 42, 42, 42, 42]}),
        frameRate: 24,
    });
    this.anims.create({
        key: 'attackThree',
        frames: this.anims.generateFrameNumbers('hero',{frames: [43, 44, 45, 46, 47, 48, 49, 50, 50, 50, 50, 50]}),
        frameRate: 19,
    });
    this.anims.create({
        key: 'jump',
        frames: this.anims.generateFrameNumbers('hero',{frames: [12,12,12,12,13,13,13,13,13,13]}),
        frameRate: 12,
    });
    this.anims.create({
        key: 'fall',
        frames: this.anims.generateFrameNumbers('hero',{frames: [13,13,13,13,13,13]}),
        frameRate: 12,
    });
    this.anims.create({
        key: 'jumpAtk',
        frames: this.anims.generateFrameNumbers('hero',{frames: [51, 52, 53, 54, 55, 56, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57]}),
        frameRate: 25,
    });
    this.anims.create({
        key: 'guard',
        frames: this.anims.generateFrameNumbers('hero',{frames: [14]}),
        frameRate: 8,
    });
    this.anims.create({
        key: 'protectGuard',
        frames: this.anims.generateFrameNumbers('hero',{frames: [172, 173, 174, 175, 176, 176,176,176,176,176 ]}),
        frameRate: 8,
    });
    this.anims.create({
        key: 'knockBack',
        frames: this.anims.generateFrameNumbers('hero',{frames: [20, 15, 16, 17, 17, 17, 17, 18, 18, 18, 18, 19, 19, 19, 19, 19, 20, 20, 20, 20, 20, 20]}),
        frameRate: 8,
    });
    this.anims.create({
        key: 'pickupBox',
        frames: this.anims.generateFrameNumbers('hero',{frames: [1, 2, 3]}),
        frameRate: 8,
    });
    this.anims.create({
        key: 'die',
        frames: this.anims.generateFrameNumbers('hero',{frames: [20]}),
        frameRate: 8,
    });
    this.anims.create({
        key: 'shoryuSlash',
        frames: this.anims.generateFrameNumbers('hero',{frames: [58, 59, 60, 60, 61, 62, 63, 64, 65, 65, 66, 66, 67, 67, 68, 68, 69, 69, 69, 69, 69]}),
        frameRate: 12,
        repeat : -1,
    });
    this.anims.create({
        key: 'shieldAttack',
        frames: this.anims.generateFrameNumbers('hero',{frames: [70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 80, 81, 70, 70, 70, 70, 70]}),
        frameRate: 25,
    });
    this.anims.create({                                         // dash : élan, course penchée, rétablissement
        key: 'dash',
        frames: this.anims.generateFrameNumbers('hero',{frames: [101, 101, 101, 136, 92]}),
        frameRate: 16,                                          // 62,5 ms par frame
    });
    this.anims.create({                                         // attaque en dash : préparation (71-73), saut (44-45), coup vertical (46-47)
        key: 'dashAttack',
        frames: this.anims.generateFrameNumbers('hero',{frames: [71, 72, 73, 44, 45]})
            .concat([
                { key: 'hero', frame: 46, duration: 70 },           // les 3 frames des coups durent ~125 ms
                { key: 'hero', frame: 47, duration: 70 },           // au lieu de 55 : impacts plus espacés
                { key: 'hero', frame: 48, duration: 70 },
                { key: 'hero', frame: 49 },
                { key: 'hero', frame: 50, duration: 110 },          // dernière frame ~3x plus longue (55 + 110 ms)
            ]),
        frameRate: 18,
    });
    this.anims.create({
        key: 'specialAirSlash',
        frames: this.anims.generateFrameNumbers('hero',{frames: [82, 83, 84, 84, 85, 86, 87, 88, 89, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90]}),
        frameRate: 16,
        repeat : -1,
    });
    this.anims.create({
        key: 'spinningSlash',
        frames: this.anims.generateFrameNumbers('hero',{frames: [163, 164, 165, 166, 167, 168, 169, 170, 171, 167]}),
        frameRate: 16,
    });
    this.anims.create({
        key: 'ultra',
        frames: this.anims.generateFrameNumbers('hero',{frames: [91, 92, 114, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 148, 148, 148, 148, 148, 148, 148]}),
        frameRate: 25,
    });
    this.anims.create({
        key: 'climb',
        frames: this.anims.generateFrameNumbers('hero',{frames: [22, 23, 25, 26, 27, 27, 28, 28]}),
        frameRate: 6,
    });

    ///// animation box

    this.anims.create({
        key: 'damageOne',
        frames: this.anims.generateFrameNumbers('hero',{frames: [183, 183, 184, 185, 186, 187, 187, 187]}),
        frameRate: 15,
    });
    this.anims.create({
        key: 'damageTwo',
        frames: this.anims.generateFrameNumbers('hero',{frames: [188, 189, 190, 191, 191]}),
        frameRate: 15,
    });
    this.anims.create({
        key: 'damageLast',
        frames: this.anims.generateFrameNumbers('hero',{frames: [191, 196, 197, 198, 199, 200, 201, 202]}),
        frameRate: 15,
    });

    this.anims.create({
        key: 'dgOne',
        frames: this.anims.generateFrameNumbers('hero',{frames: [213, 213, 214, 215, 216, 217, 217, 217]}),
        frameRate: 15,
    });
    this.anims.create({
        key: 'dgTwo',
        frames: this.anims.generateFrameNumbers('hero',{frames: [218, 219, 220, 221, 221]}),
        frameRate: 15,
    });
    this.anims.create({
        key: 'dgLast',
        frames: this.anims.generateFrameNumbers('hero',{frames: [222, 223, 224, 225, 226, 202, 202, 202]}),
        frameRate: 15,
    });

    ///// animations enemy

    this.anims.create({
        key: 'stancebox',
        frames: this.anims.generateFrameNumbers('hero',{frames : [183]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stancebarrels',
        frames: this.anims.generateFrameNumbers('hero',{frames : [213]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stanceEnemy1',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [0]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stanceCrossBow',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [112]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stancePoleAxe',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [60]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stanceSpearMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [44]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stanceAssassin',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [17]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stanceRunMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [84]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stanceBoss',
        frames: this.anims.generateFrameNumbers('theEnemyBoss',{frames : [12]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'walkEnemy1',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [1, 2, 3, 4]}),
        frameRate: 4,
        repeat : -1,
    });
    this.anims.create({
        key: 'walkCrossBow',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [118, 119, 120, 121]}),
        frameRate: 4,
        repeat : -1,
    });
    this.anims.create({
        key: 'walkPoleAxe',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [61, 62, 63, 64]}),
        frameRate: 3,
        repeat : -1,
    });
    this.anims.create({
        key: 'walkSpearMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [45, 46, 47, 48]}),
        frameRate: 4,
        repeat : -1,
    });
    this.anims.create({
        key: 'walkAssassin',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [18, 19, 20, 21]}),
        frameRate: 4,
        repeat : -1,
    });
    this.anims.create({
        key: 'walkRunMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [85, 86, 87, 88]}),
        frameRate: 4,
        repeat : -1,
    });
    this.anims.create({
        key: 'walkBoss',
        frames: this.anims.generateFrameNumbers('theEnemyBoss',{frames : [0, 1, 2, 3, 4, 5]}),
        frameRate: 4,
        repeat : -1,
    });
    this.anims.create({
        key: 'attackEnemy1',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [4, 5, 5, 6, 7, 8, 9, 9, 9, 0, 0, 0, 0, 0, 0, 0, 0]}),
        frameRate: 15,
    });
    this.anims.create({
        key: 'attackCrossBow',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 112, 112, 112, 112, 102, 102, 102, 102, 103, 104, 105, 105, 105, 105, 105, 106, 107, 107, 107, 108, 108, 108, 109, 110, 111, 112, 112, 112]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'attackPoleAxe',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 65, 65, 65, 65, 65, 66, 66, 66, 66, 66, 67, 68, 69, 70, 71, 71, 71, 71, 72, 73, 74, 75, 76, 76, 76, 60, 60, 60]}),
        frameRate: 15,
    })
    this.anims.create({
        key: 'attackSpearMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 44, 49, 49, 49, 50, 51, 52, 44, 44, 44, 44, 44, 44, 44, 44]}),
        frameRate: 15,
    })
    this.anims.create({
        key: 'attackAssassin',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 22, 28, 28, 28, 29, 30, 22, 22, 22, 22, 22, 17, 17, 17]}),
        frameRate: 10,
    })
    this.anims.create({
        key: 'attackTwoAssassin',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 32, 33, 33, 33, 34, 34, 34, 35, 36, 36, 32]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'attackRunMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 89, 89, 90, 90, 91, 91, 91, 92, 93, 94, 94, 94, 84, 84, 84]}),
        frameRate: 10,
    });
    this.anims.create({
        key: 'attackBoss',
        frames: this.anims.generateFrameNumbers('theEnemyBoss',{frames : [ 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]}),
        frameRate: 10,
    });
    this.anims.create({
        key: 'attackTwoBoss',
        frames: this.anims.generateFrameNumbers('theEnemyBoss',{frames : [ 23, 24, 24, 24, 24, 24, 24, 24, 24, 25, 26 ,26 ,26 ,26, 26, 26, 26, 26, 26, 26 ,27, 27]}),
        frameRate: 10,
    });
    this.anims.create({
        key: 'knockbackEnemy1',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 10, 11, 11, 11, 11, 11, 11, 11, 0]}),
        frameRate: 9,
    });
    this.anims.create({
        key: 'knockbackCrossBow',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 113, 114, 114, 114, 114, 114, 114, 111, 111]}),
        frameRate: 9,
    });
    this.anims.create({
        key: 'knockbackPoleAxe',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 77, 78, 78, 78, 78, 78, 78, 60, 60]}),
        frameRate: 9,
    });
    this.anims.create({
        key: 'knockbackSpearMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [53, 54, 54, 54, 54, 54, 54, 54, 44]}),
        frameRate: 9,
    });
    this.anims.create({
        key: 'knockbackAssassin',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [37, 38, 38, 38, 38, 38, 38, 38, 17]}),
        frameRate: 9,
    });
    this.anims.create({
        key: 'knockbackRunMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [95, 96,96,96,96,96,96,96, 84]}),
        frameRate: 9,
    });
    this.anims.create({
        key: 'knockbackBoss',
        frames: this.anims.generateFrameNumbers('theEnemyBoss',{frames : [28, 29, 29, 29, 29, 29, 29, 29, 12]}),
        frameRate: 9,
    });
    this.anims.create({
        key: 'fallEnemy1',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [10, 11, 12, 13, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'fallCrossBow',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [114, 115, 116, 117,117,117,117,117,117,117,117,117,117,117,117]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'fallPoleAxe',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [78, 79, 80, 81, 81, 81, 81, 81, 81, 81, 81, 81, 81, 81, 81]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'fallSpearMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [54, 55, 56, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'fallAssassin',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [38, 39, 40, 41, 41, 41, 41, 41, 41, 41, 41, 41, 41, 41]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'fallRunMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [96, 97, 98, 99,99,99,99,99,99,99,99,99,99,99]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'fallBoss',
        frames: this.anims.generateFrameNumbers('theEnemyBoss',{frames : [30, 30, 30, 31, 31, 31, 31, 31, 31, 32, 32, 32, 32, 32, 32, 32, 32, 32, 32, 32]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'fallbox',
        frames: this.anims.generateFrameNumbers('hero',{frames : [194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 203, 203, 203, 203, 203]}),
        frameRate: 15,
    })
    this.anims.create({
        key: 'ejectEnemy1',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [11, 11, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12, 13, 13, 13, 13, 13, 13, 13, 13]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'ejectCrossBow',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [115, 115, 115, 115, 115, 115, 116, 116, 116, 116, 116, 116, 117, 117, 117, 117, 117, 117, 117, 117]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'ejectPoleAxe',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [79, 79, 79, 79, 79, 79, 80, 80, 80, 80, 80, 80, 81, 81, 81, 81, 81, 81, 81, 81]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'ejectSpearMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [55, 55, 55, 55, 55, 55, 56, 56, 56, 56, 56, 56, 57, 57, 57, 57, 57, 57, 57, 57]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'ejectAssassin',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [37, 37, 37, 37, 37, 37, 38,38,38,38,39,39,40,40,40,40,40,40,40,40]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'ejectRunMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [96, 96, 96, 96, 96, 96, 97, 97, 97, 97, 98, 98, 99, 99, 99, 99, 99, 99, 99, 99]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'ejectBoss',
        frames: this.anims.generateFrameNumbers('theEnemyBoss',{frames : [27, 27, 27, 27, 27, 27, 30, 30, 30, 30, 31, 31, 31, 32, 32, 32, 32, 32, 32, 32]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'expulseEnemy1',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [15 ,16, 16,16, 16,16, 16, 15, 15]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'expulseCrossBow',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [122, 123, 123, 123, 123, 123, 123, 122, 122]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'expulsePoleAxe',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [79, 80, 80, 80, 80, 80, 80, 79, 79]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'expulseSpearMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [58, 59, 59, 59, 59, 59, 59, 58, 58]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'expulseAssassin',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [42, 43, 43, 43, 43, 43, 43, 42, 42]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'expulseRunMan',
        frames: this.anims.generateFrameNumbers('enemy',{frames : [100, 101, 101, 101, 101, 101, 101, 100, 100]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'expulseBoss',
        frames: this.anims.generateFrameNumbers('theEnemyBoss',{frames : [29, 29, 28, 28, 28, 28, 28, 28, 28]}),
        frameRate: 8,
    })
    // chute d'une plateforme : poses en l'air (les mêmes que l'anim 'expulse'), la dernière est gardée
    Object.keys(ENEMY_AIR_FRAMES).forEach(function(type){
        this.anims.create({
            key: 'air' + type,
            frames: this.anims.generateFrameNumbers('enemy', { frames: ENEMY_AIR_FRAMES[type] }),
            frameRate: 8,
        });
    }, this);
    // coin animation
    this.anims.create({
        key: 'turnPiecette',
        frames: this.anims.generateFrameNumbers('hero',{frames: [208, 209, 210, 211]}),
        frameRate: 8,
        repeat: -1
    });
    moneyIcon.anims.play('turnPiecette', true);         // l'icône de l'argent tourne comme les pièces
    this.anims.create({
        key: 'slashed',
        frames: this.anims.generateFrameNumbers('hero',{frames: [205, 206, 203]}),
        frameRate: 10,
    });
    this.anims.create({
        key: 'slashedGuard',
        frames: this.anims.generateFrameNumbers('seal',{frames: [15,44,45,46,15]}),
        frameRate: 30,
    });
    this.anims.create({
        key: 'slashEnemy',
        frames: this.anims.generateFrameNumbers('seal',{frames: [ 22, 19, 15]}),
        frameRate: 15,
    });
    this.anims.create({
        key: 'breackArrow',
        frames: this.anims.generateFrameNumbers('seal',{frames: [32,33,34,35,36,37,38,39,15]}),
        frameRate: 10,
    });
    this.anims.create({
        key: 'rage',
        frames: this.anims.generateFrameNumbers('seal',{frames: [40,41,42,43]}),
        frameRate: 15,
        repeat: -1
    });
    this.anims.create({                                         // aura dorée des ennemis dorés (même animation, texture dorée)
        key: 'rageGolden',
        frames: this.anims.generateFrameNumbers('sealGolden',{frames: [40,41,42,43]}),
        frameRate: 15,
        repeat: -1
    });
    this.anims.create({
        key: 'sealflame',
        frames: this.anims.generateFrameNumbers('seal',{frames: [0, 1, 2, 3, 4, 5, 6]}),
        frameRate: 15,
        repeat: -1
    });
    this.anims.create({
        key: 'clover',
        frames: this.anims.generateFrameNumbers('seal',{frames: [16, 17, 18, 17]}),
        frameRate: 5,
        repeat: -1
    });
    this.anims.create({
        key: 'dealer',
        frames: this.anims.generateFrameNumbers('hero',{frames: [177, 178, 179, 180, 181, 182]}),
        frameRate: 6,
        repeat: -1
    });
    this.anims.create({
        key: 'HomeAnim',
        frames: this.anims.generateFrameNumbers('controlHelp',{frames: [11, 11, 12]}),
        frameRate: 2,
        repeat: -1
    });

    // RESTART depuis le menu des options : la partie repart tout de suite (pas d'écran d'accueil)
    if(skipTitleOnCreate){
        skipTitleOnCreate = false;
        while(startGame){ startGameEvent(); }
        runStartTime = null;                                // nowTime date d'avant le menu :
        runStartPending = true;                             // le chrono part à la 1re frame de la partie
    }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////  
/////////////////////////////////////////////////////////////////////////////////////////////////////////////    UPDATE 

function update(time, delta){

    nowTime = time;
    if(runStartPending){ runStartPending = false; runStartTime = time; }   // partie relancée depuis les options
    pollGamepadStick();                                        // directions du stick gauche
    pollGamepadDevice();                                        // aides : clavier ou manette
    updateOptionsHint();                                        // écran d'accueil : Échap / Start pour les options
    var specialFired = resolveSpecialCombos();                  // attaques spéciales (clavier et manette)
    checkPhoenixSlash();                                        // Phoenix Slash interrompu : le joueur redevient libre

    // FIN DU COMBO : plus de COMBO_WINDOW_MS sans toucher d'ennemi -> les points du combo sont encaissés.
    // (avant : le combo s'arrêtait dès que le joueur restait immobile une seule frame)
    // Le texte du combo s'estompe pendant les 600 dernières ms pour prévenir le joueur.
    if(comboValue > 0){
        var comboRemaining = COMBO_WINDOW_MS - (time - lastHitTime);
        if(comboRemaining <= 0){
            setCombo();
        }else{
            var comboAlpha = Phaser.Math.Clamp(comboRemaining / 600, 0.3, 1);
            comboText.setAlpha(comboAlpha);
            funText.setAlpha(comboAlpha);
            comboPointsText.setAlpha(comboAlpha);
            comboSpecialsText.setAlpha(comboAlpha);
        }
    }

    skyBg.tilePositionX += 0.5;

    healthBar.width = player.data.list.health * 13;
    specialBar.width = player.data.list.special * 22;
    if(theBossIsHere === true){
        if(hittableObject.children.entries[0] != undefined){
            healthBarBoss.width = hittableObject.children.entries[0].data.list.health * 6
        }
    }

    scoreText.setText('SCORE : '+ Score);                                                            // maj score
    moneyText.setText(': ' + Money);
    if(runStartTime !== null && !runFinished){ runTime = time - runStartTime; }                      // maj chrono
    chronoText.setText('TIME ' + formatTime(runTime));                                                                  // maj argent
    gameOverText.setText(' '+ Score + ' ');                                                           // maj score
    personalBestText.setText('YOUR BEST : '+ personalBest);                                          // maj score
    comboText.setText('COMBO X '+ comboValue);                                                       // maj combo
    checkPlantedSword(this);                                                                          // échange d'épée
    this.physics.moveToObject(spawnDetector, player, 700, 40);                                           // spawnDetector position

    if(comboValue >= messageFunTextList.length){
        funText.setText('GOD MODE !!!');
    }else{
        funText.setText(''+ messageFunTextList[comboValue]);
    }

    if(comboValue <= 0){
        comboText.setVisible(false);
        funText.setVisible(false);
        comboPointsText.setVisible(false);
        comboSpecialsText.setVisible(false);
    }
    if(comboValue >= 1){
        comboSpecialsText.setText(comboSpecials.slice(-COMBO_SPECIALS_SHOWN).join('\n'));
        comboSpecialsText.setVisible(true);
        comboText.setVisible(true);
        funText.setVisible(true);
        var pendingPoints = comboPoints(comboValue);                                 // points du combo en cours
        comboPointsText.setText(pendingPoints > 0 ? '+' + pendingPoints : '');
        comboPointsText.setX(comboText.x + comboText.width + 12);                   // juste à droite du compteur
        comboPointsText.setVisible(true);
    }
    if(comboValue <= 14 && !permanentRage){                                                         //RAGEMODE
        rageMode = false;
        rageCloud.setVisible(false);
        specialBar.fillColor = 16632447
    }
    if(comboValue >= 15 || permanentRage){                       // combo de 15, ou les 7 pièces rouges
        rageMode = true;
        rageCloud.setVisible(true);
        rageCloud.alpha = 0.5;
        specialBar.fillColor = 11620151;
    }


    if(GameOver === true){
        controlHelp.setVisible(true);
    }else{

        if(startGame === true){
            controlHelp.setVisible(!scoreView)                          // le tableau des scores a un fond translucide
            controlHelp.anims.play('HomeAnim', true)
            if(!scoreView){                                             // écran titre : au bout de 10 s, le tableau revient
                if(titleShownAt === null){ titleShownAt = time; }
                else if(time - titleShownAt >= TITLE_IDLE_MS){
                    scoreView = true;
                    showBoard('score');
                    setScoreBoardVisible(true);
                }
            }else{
                updateScoreBoard(time);                                 // tableau : pause, défilement, catégorie suivante
            }
        }
        else if(dealMode === true){
            controlHelp.setVisible(true)
        }
        else{

         if(player.body.position.x < 950){
             controlHelp.setVisible(true);
             controlHelp.alpha = 2.150 - ((player.body.position.x / 1000) * 2)                                                // opacity // control help
             controlHelp.setFrame(0);
         }
         else if(player.body.position.x > 1050 && player.body.position.x < 2030){
            controlHelp.alpha = 1;
            controlHelp.setVisible(true)
            controlHelp.setFrame(1);
         }
         else if(player.body.position.x > 2040 && player.body.position.x < 2600){
            controlHelp.setVisible(true)
            controlHelp.setFrame(3);
         }
         else if(player.body.position.x > 2601 && player.body.position.x < 3000){
            controlHelp.setVisible(true)
            controlHelp.setFrame(4);
         }
         else if(player.body.position.x > 3100 && player.body.position.x < 4000){
            controlHelp.setVisible(true)
            controlHelp.setFrame(2);
         }
         else if(player.body.position.x > 4150 && player.body.position.x < 5374){
            controlHelp.setVisible(true)
            controlHelp.setFrame(6);
         }
         else if(player.body.position.x > 5600 && player.body.position.x < 6374){
            controlHelp.setVisible(true)
            controlHelp.setFrame(10);
         }
         else if(player.body.position.x > 8000 && player.body.position.x < 8511){
            controlHelp.setVisible(true)
            controlHelp.setFrame(9);
         }
         else if(player.body.position.x > 11027 && player.body.position.x < 11616){
            controlHelp.setVisible(true)
            controlHelp.setFrame(19);
         }
         else if(player.body.position.x > 12000 && player.body.position.x < 12150){
            controlHelp.setVisible(true)
            controlHelp.setFrame(7);
         }
         else if(player.body.position.x > 19000 && player.body.position.x < 20000){
            controlHelp.setVisible(true)
            controlHelp.setFrame(8);
         }
         else{
            controlHelp.setVisible(false);
            controlHelp.setFrame(21);

        }
        }
    }


    //ENEMY UPDATE
    for(var i = 0; i < hittableObject.children.entries.length; i++){
        if(hittableObject.children.entries[i] != undefined && hittableObject.children.entries[i].data.list.name === 'EnemyOne'){

            var currentEnemy = hittableObject.children.entries[i];
            updateEnemyHitbox(currentEnemy);                            // fenêtre d'attaque réglée sur l'animation
            updateEjectLanding(currentEnemy);                           // éjecté : pose au sol à l'atterrissage

            // Les collisions joueur + ennemis sont créées une seule fois dans create()

            //COLLISION Attack + enemy

            this.physics.overlap(currentEnemy, colideATK, collisionAtkEnemies,null,this)

            //////////////////////////////////////////////////////////////////////////////////////////////

        let rdmNbr = currentEnemy.data.list.randomValue / 2;

            if(currentEnemy.data.list.stopMove === false){
                if(Phaser.Math.Distance.BetweenPoints(currentEnemy,player) >= 100 + rdmNbr &&             // walk enemies
                currentEnemy.data.list.AttackIsFinish === true){

                    currentEnemy.data.list.CounterMove = 1; 
                    currentEnemy.data.list.EnemyIsAttack = true; 
                }
            }else{
                currentEnemy.data.list.EnemyIsAttack = true;
            }

            if(Phaser.Math.Distance.BetweenPoints(currentEnemy,player) < 400 &&                         // attack CrossBow
            Phaser.Math.Distance.BetweenPoints(currentEnemy,player) > 126 &&
            currentEnemy.data.list.AttackIsFinish === true &&
            currentEnemy.data.list.type === 'CrossBow'){

                currentEnemy.data.list.CounterMove = 2; 
            }

            if(Phaser.Math.Distance.BetweenPoints(currentEnemy,player) < 200 &&                         // attack 2 Assassin
            Phaser.Math.Distance.BetweenPoints(currentEnemy,player) > 190 &&
            currentEnemy.data.list.AttackIsFinish === true &&
            currentEnemy.data.list.EnemyIsAttack === true && 
            currentEnemy.data.list.type === 'Assassin'){

                currentEnemy.data.list.AttackIsFinish = false
                currentEnemy.data.list.EnemyIsAttack = false
                currentEnemy.data.list.CounterMove = 6;
            }
            if(Phaser.Math.Distance.BetweenPoints(currentEnemy,player) < 180 &&                         // attack Spearman
            Phaser.Math.Distance.BetweenPoints(currentEnemy,player) > 101){
            }
            if(Phaser.Math.Distance.BetweenPoints(currentEnemy,player) < 310 &&                         // attack 2 Boss
            Phaser.Math.Distance.BetweenPoints(currentEnemy,player) > 300 &&
            currentEnemy.data.list.AttackIsFinish === true &&
            currentEnemy.data.list.EnemyIsAttack === true && 
            currentEnemy.data.list.type === 'Boss'){

                currentEnemy.data.list.AttackIsFinish = false
                currentEnemy.data.list.EnemyIsAttack = false
                currentEnemy.data.list.CounterMove = 6;
            }

            if(Phaser.Math.Distance.BetweenPoints(currentEnemy,player) <= 95 + rdmNbr &&                        // action enemies
            currentEnemy.data.list.type != 'box' &&
            currentEnemy.data.list.EnemyIsAttack === true && 
            currentEnemy.data.list.AttackIsFinish === true){

                currentEnemy.data.list.AttackIsFinish = false
                currentEnemy.data.list.EnemyIsAttack = false
                if(currentEnemy.data.list.randomValue % 2 === 1){
                    currentEnemy.data.list.CounterMove = 2;
                    currentEnemy.data.list.randomValue = currentEnemy.data.list.randomValue + 1;
                }else{
                    currentEnemy.data.list.CounterMove = 5;
                    currentEnemy.data.list.randomValue = currentEnemy.data.list.randomValue + 1;
                }
            }

                if(currentEnemy.data.list.health <= 0 ){
                    if(enemyCanDie === true || enemyIsLying(currentEnemy)){     // allongé à 0 PV : meurt sans se relever
                        currentEnemy.data.list.CounterMove = 4
                    }else if([1, 2, 5, 6].indexOf(currentEnemy.data.list.CounterMove) !== -1){
                        // à 0 PV, en attendant de pouvoir tomber : ne marche plus et n'attaque plus, reste sur place
                        // (il réagit toujours aux coups : recul, éjection)
                        currentEnemy.data.list.CounterMove = 0;
                        currentEnemy.data.list.AttackIsFinish = true;
                        currentEnemy.data.list.AtkCollide = false;
                        currentEnemy.setVelocityX(0);
                        enemyStance(currentEnemy);
                    }
                }
                switch(enemyFalling(currentEnemy) ? -1 : currentEnemy.data.list.CounterMove){   // -1 : en chute, rien d'autre
                    case 0: enemyStand(currentEnemy); break;
                    case 1: enemyWalkFront(currentEnemy,player,this); break;
                    case 2: enemyAttack(currentEnemy); break;
                    case 3: enemyKnockBack(currentEnemy); break;
                    case 4:
                        if(currentEnemy.data.list.EnemyIsDie === false)
                        {
                            enemyDie(currentEnemy);
                        }
                        break;
                    case 5: enemyWalkBack(currentEnemy,player,this); break;
                    case 6: enemyAttackTwo(currentEnemy); break;
                    case 7:
                    default:
                        //do nothing
                        break;
                }
                enemyAtLedge(currentEnemy);                                 // s'arrête au bord d'un précipice

                if(currentEnemy.data.list.EnemyIsDie === true)                                              // Delete Enemies 
                {
                    var coinCount = currentEnemy.data.list.type === 'box'
                        ? Phaser.Math.Between(BOX_COIN_MIN, BOX_COIN_MAX)                   // coffre
                        : currentEnemy.data.list.randomValue / 4;
                    if(currentEnemy.data.list.golden){                                      // ennemi doré : récompense
                        coinCount = coinCount * GOLDEN_COIN_MULT;
                        Score = Score + GOLDEN_SCORE_BONUS;
                        var bonusText = this.add.text(currentEnemy.x, currentEnemy.y - 80, '+' + GOLDEN_SCORE_BONUS,
                            { fontFamily: 'PixelFont', fontSize: '24px', color: css(PALETTE.gold) }).setOrigin(0.5).setDepth(1);
                        this.tweens.add({ targets: bonusText, y: bonusText.y - 60, alpha: 0, duration: 1200,
                            onComplete: function(){ bonusText.destroy(); } });
                    }
                    for(let c = 0; c < coinCount; c++){
                        createCoin(currentEnemy)
                    }
                    // Delete arrow for the crossbow enemy
                    if(currentEnemy.data.list.type == "CrossBow")
                    {
                        // On détruit la flèche créée avec CET arbalétrier (même id).
                        // Avant : la 1re flèche de la liste était juste retirée de la liste sans être
                        // détruite, et restait affichée sans plus jamais toucher personne.
                        var enemyId = currentEnemy.data.list.id;
                        var ownArrow = Arrow.getChildren().find(function(arrow){
                            return arrow.data.list.id === enemyId;
                        });
                        if(ownArrow !== undefined){
                            ownArrow.destroy();
                        }
                    }

                    // Delete enemy : destroy() le retire aussi du groupe hittableObject.
                    // i-- pour ne pas sauter l'ennemi suivant, qui prend sa place dans la liste.
                    currentEnemy.destroy();
                    i--;
                }
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    if(counterMovePlayer === 28){
        KnockBack()
    }
    if(counterMovePlayer === 14){
        GuardKnockBack()
    }

    if(player.data.list.special >= 6){
        player.data.list.special = 6;
    }
    if(player.data.list.special <= 0){
        player.data.list.special = 0;
    }
    if( healthBarBoss.width  <= 0){
        healthBarBoss.width  = 0;
    }
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    if(player.data.list.health <= 0 || gameIsFinish){                                                              //Player Die

        // Exécuté UNE SEULE FOIS au moment de la mort (avant : à chaque frame, ce qui empilait
        // un écouteur 'animationcomplete' et un setTimeout de 5 s par frame).
        if(gameOverStartTime === null){
            gameOverStartTime = time;
            if(runStartTime !== null){ runTime = time - runStartTime; }
            runFinished = true;                                      // le chrono s'arrête (mort ou boss vaincu)
            colideATK.setPosition(-800, 0);                         // retire la zone de coup d'une attaque en cours
            themeSong.stop();

            if(!gameIsFinish){
                player.once('animationcomplete', ()=>{                                       // GAME OVER
                    this.anims.pauseAll();
                    GameOver = true;
                    gameoverSong.play();
                });
            }
        }

        if(gameIsFinish){
            this.anims.pauseAll();
            GameOver = true;
            counterMovePlayer = 999;            // boss vaincu : plus de déplacement, de saut ni d'attaque
            player.setVelocityX(0);             // (la gravité reste active : s'il était en l'air, il retombe sur place)
        }else{
            // pas de play() pendant la retenue : une animation en pause compte comme arrêtée et repartirait
            if(!updatePlayerLyingPose()){ player.anims.play('knockBack', true); }
            counterMovePlayer = 999;
            player.data.list.health = 0;
        }

        // Après 5 s : écran de fin (saisie du nom si le score entre au tableau), sauvegarde du record.
        // Les appuis de cet écran passent par handleMenuInput() (clavier et manette) ; J / X relance la partie.
        if(time - gameOverStartTime >= 5000){
            touchesAttack.enabled = true;

            if(GameOver === true){
                gameOverText.setDepth(3);
                controlHelp.alpha = 1;

                if(endScreen === null){
                    startTally(time);                                         // les pièces s'ajoutent au score
                }
                if(endScreen === 'tally'){
                    updateTally(time);                                        // puis openEndScreen()
                }
                if(endScreen === 'nameEntry' || endScreen === 'flagSelect' || endScreen === 'confirmEntry' || (endScreen === 'waitRestart' && nameSlots.length > 0)){
                    controlHelp.setFrame(gameIsFinish ? 20 : 14);           // 14 : NEW RECORD + cases du nom
                }else{
                    controlHelp.setFrame(gameIsFinish ? 20 : 15);
                }
                if(endScreen === 'nameEntry'){
                    updateNameEntry(time);                                    // case en cours qui clignote
                }
                if(endScreen === 'flagSelect'){
                    nameFlag.setAlpha(Math.floor(time / 250) % 2 === 0 ? 1 : 0.5);   // drapeau qui clignote
                }
            }
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
        if(padUp()){                                                       //up (climb pad)
            if(counterMovePlayer === 0){
                if(playerInGround === false){
                    player.data.list.Climb = true
                }
            }
        }
    ///////////////////////////////////////////////////////////////////////////////////////////////////////////////////


        if (dirIsDown('LEFT') && counterMovePlayer === 0 || padLeft() && counterMovePlayer === 0){           //left
                heroLeft();

            }
        else if (dirIsDown('RIGHT') && counterMovePlayer === 0 || padRight() && counterMovePlayer === 0){    //right
                heroRight();

            }
        else {                                                                                          //idle
                player.setVelocityX(0);
                if(playerInGround === true && counterMovePlayer === 0){
                    player.anims.play('idle', true);
                    player.setGravityY(0);
                    player.body.checkCollision.right = true;
                    player.body.checkCollision.left = true;
                    playerCanFall = true;
                }
            }

        // ENNEMI DORÉ : à 25 %, 50 % et 75 % du parcours, le prochain ennemi sera doré
        if(!startGame && goldenMarksPassed < 3 &&
            player.x >= LEVEL_START_X + (LEVEL_BOSS_X - LEVEL_START_X) * (goldenMarksPassed + 1) / 4){
            goldenMarksPassed++;
            goldenQueued++;
        }

        if(counterMovePlayer === DASH_STATE){                                                               //dash
            updateDash();                                       // après le bloc ci-dessus, qui remet la vitesse à 0
        }
        else if(counterMovePlayer === DASH_ATTACK_STATE){                                                   //attaque en dash
            updateDashAttack();
        }

        var upJustDown = dirJustDown('UP');
        if(touchUpPending){ upJustDown = false; touchUpPending = false; }   // haut de la croix tactile : pas de saut
        if(upJustDown || gamepadJump === true){                                              //jump 
            if(counterMovePlayer === 0){
                jumpAction();
            }
        }


        if(player.body.velocity.y > 0 &&                                                                    //fall
            attackintheair === false &&                                    
            counterMovePlayer != 28 && 
            counterMovePlayer != 14 && 
            counterMovePlayer != DASH_STATE &&                                         // dash en l'air : garde son animation
            playerCanFall === true &&
            attackinground === false){   

            fallAction()
            playerInGround = false
            gamepadJump = false
        }


        if (touchesGuard.isDown || padPressed(3)){                                                                //guard     
            if(counterMovePlayer === 0 ){
                if(playerInGround === true){
                    player.setVelocityX(0);
                    player.setVelocityY(0);
                    player.anims.play('guard', true);
                    player.data.list.Guard = true;
                    if(dealMode === true){
                        dealEvent();
                }
            }
        }


        }else if(touchesGuard.isUp && playerInGround === true && counterMovePlayer != 14){
            player.data.list.Guard = false
        }

        var spacePressed = spaceAttackJustDown();
        var attackPressed = Phaser.Input.Keyboard.JustDown(touchesAttack) || spacePressed || gamepadAttack === true;
        if(attackPressed && specialFired){
            // Ce J vient de terminer une manipulation spéciale : pas d'attaque normale en plus
            // (avant : counterMovePlayer prenait +1, ce qui décalait l'état de l'attaque spéciale,
            // et un 3e coup de chaîne pouvait remplacer l'attaque spéciale déjà payée)
            gamepadAttack = false;
        }
        else if(attackPressed && counterMovePlayer === DASH_STATE){                                             //attaque en dash
            gamepadAttack = false;
            if(!playerIsDead()){ dashAttack(); }
        }
        else if(attackPressed){                                                                                 //attack
            gamepadAttack = false;
            // counterMovePlayer : 0 = libre, 1 = 1er coup, 2 = suite de la chaîne J,J,J, 999 = mort / fin.
            // Les autres valeurs sont des états (14 garde, 28 knockback, 32-36 spéciales, 53 escalade)
            // qu'un appui ne doit pas modifier. Avant, chaque appui ajoutait +1 : en martelant J pendant
            // un Ultra (33), on passait par 35 et on devenait invincible par accident.
            if(counterMovePlayer < 2){
                counterMovePlayer++;
            }
            cameraPlayer.shakeEffect.progress = 0                                                   //shaker camera reset
            cameraPlayer.shakeEffect._elapsed = 0
            if(playerInGround){                         //playerInGround = true
                if(counterMovePlayer <= 2 && !playerIsDead()){
                    var animBefore = currentAnimKey();
                    if(countTest === 2){attackComboThree();}
                    if(counterMovePlayer === 1){attackComboOne();}
                    else if(counterMovePlayer === 2){attackComboTwo();}
                    // Appui trop tôt dans la chaîne : rien n'est parti, on le garde en mémoire
                    if(counterMovePlayer === 2 && currentAnimKey() === animBefore){
                        attackBufferUntil = time + ATTACK_BUFFER_MS;
                    }
                }
            }else{                                      //playerInGround = false
                if(counterMovePlayer === 1 && !playerIsDead()){attackJump();}
            }
        }
        else if(time < attackBufferUntil && playerInGround === true && !playerIsDead()){
            // BUFFER : rejoue l'appui mémorisé dès que l'enchaînement devient possible
            var anim = currentAnimKey();
            if(counterMovePlayer === 0){                                    // chaîne terminée -> nouveau 1er coup
                counterMovePlayer = 1;
                attackComboOne();
                attackBufferUntil = 0;
            }
            else if(anim === 'attackOne' && countTest === 1){               // fenêtre du 2e coup ouverte
                counterMovePlayer = 2;
                attackComboTwo();
                attackBufferUntil = 0;
            }
            else if(anim === 'attackTwo' && countTest === 2){               // fenêtre du 3e coup ouverte
                attackComboThree();
                attackBufferUntil = 0;
            }
        }
}


//FUNCTIONS

// Nom de l'animation en cours du joueur (null s'il n'y en a pas)
function currentAnimKey(){
    return player.anims.currentAnim ? player.anims.currentAnim.key : null;
}

// Ajoute un écouteur 'animationupdate' sur un sprite, en REMPLAÇANT celui qui avait déjà été posé
// au même emplacement (slot). Avant, chaque appel empilait un nouvel écouteur qui n'était jamais
// retiré : après quelques minutes, des centaines de callbacks tournaient à chaque frame d'animation.
function setAnimListener(sprite, slot, callback){
    if(sprite._animListeners === undefined){
        sprite._animListeners = {};
    }
    var previous = sprite._animListeners[slot];
    if(previous !== undefined){
        sprite.off('animationupdate', previous);
    }
    sprite._animListeners[slot] = callback;
    sprite.on('animationupdate', callback);
}

// Place la zone de coup du joueur (colideATK) à 'forward' px DEVANT lui (négatif = derrière),
// selon le sens où il regarde, et 'dy' px plus bas que son centre (négatif = plus haut).
function placeAttack(forward, dy){
    if(bigSword){ forward *= BIG_SWORD_HITBOX.reach; }
    colideATK.setX(player.x + (player.flipX ? -forward : forward));
    colideATK.setY(player.y + (dy || 0));
}

function attackComboOne(){                                                                                      // attack one
        attackinground = true;
        var nameAttack = 'attackOne'
        player.anims.play(nameAttack, true);
        swordAir.play();
        rageValue = 1

            setAnimListener(player, 'attackOne', ()=>{
                if(nameAttack === player.anims.currentAnim.key){
                    if(4 === player.anims.currentFrame.index){
                            player.data.list.Eject = 0;
                            placeAttack(50);
                            player.setVelocityX(player.flipX ? -100 : 100);
                    };
                    if(player.anims.currentFrame.index >= 5){
                        colideATK.setX(0)
                    }
                    if(player.anims.currentFrame.index >= 6){
                        countTest = 1
                    };
                    if(13 === player.anims.currentFrame.index){
                        canShoryu = true
                        counterMovePlayer = 0;
                        attackinground = false;
                    }
                }
            })

}
function attackComboTwo(){                                                                              //attack two
if(player.anims.currentAnim.key === 'attackOne'){
    if(countTest === 1){
        player.anims.play('attackTwo', true);
    var nameAttack2 = 'attackTwo'
    swordAir.play();
    rageValue = 1


    setAnimListener(player, 'attackTwo', ()=>{
        if(nameAttack2 === player.anims.currentAnim.key){
            if(player.anims.currentFrame.index <= 3){
                player.setVelocityX(player.flipX ? -200 : 200);
            }
            if(player.anims.currentFrame.index === 4){
                player.data.list.Eject = 2;
                placeAttack(50);
            }
            if(player.anims.currentFrame.index >= 5){
                colideATK.setX(0)
            }

            if(player.anims.currentFrame.index >= 6 && player.anims.currentFrame.index <= 10){
                    countTest = 2;  
            }
            if(12 === player.anims.currentFrame.index){//reset counterMove : 0
                counterMovePlayer = 0;
                countTest = 0;
                attackinground = false;
            }
        }
    });

    }
}else{}                                                                                                 // attack three
}

function attackComboThree(){
    player.anims.play('attackThree', true);
    var nameAttack = 'attackThree'
    swordAir.play();
    rageValue = 1;
    player.data.list.Eject = 3;


    setAnimListener(player, 'attackThree', ()=>{
        if(nameAttack === player.anims.currentAnim.key){
            if(player.anims.currentFrame.index === 5){
                placeAttack(80);
            }
            if(player.anims.currentFrame.index <= 6){
                player.setVelocityX(player.flipX ? -200 : 200);
                player.data.list.Eject = 3;
                countTest = 0;
                canShoryu = true
            }

            if(player.anims.currentFrame.index >= 7){

                colideATK.setX(0)
            }
            if(12 === player.anims.currentFrame.index){//reset counterMove : 0
                counterMovePlayer = 0;
                attackinground = false;
            }
        }
    });
}

function heroLeft(){                                                                                        //left
    player.setVelocityX(-playerVelocityX);
    player.flipX = true;

    if(playerInGround === true){
        player.anims.play('runLeft', true);
    }
}
function heroRight(){
    player.setVelocityX(playerVelocityX);
        player.flipX = false;

    if(playerInGround === true){
        player.anims.play('runRight', true);
    }
}

// DASH : course rapide de DASH_MOVE_MS, puis rétablissement, avec des images rémanentes derrière le joueur
function startDash(dir){
    // Dash cancel : on nettoie ce qu'une attaque en cours a pu laisser (zone de coup, gravité, chaîne...)
    colideATK.setX(0);
    player.data.list.Eject = 0;
    attackinground = false;
    attackBufferUntil = 0;                              // pas de coup mémorisé qui repartirait après le dash
    attackintheair = false;                             // Phoenix Slash annulé en l'air : la chute reprend après le dash
    countTest = 0;
    canShoryu = true;
    playerCanFall = true;
    player.setGravityY(0);
    player.body.checkCollision.right = true;
    player.body.checkCollision.left = true;
    if(player.anims.isPaused){ player.anims.resume(); } // figée par un coup qui vient de toucher

    counterMovePlayer = DASH_STATE;
    dashDir = dir;
    dashStartTime = nowTime;
    dashLastGhost = 0;
    player.flipX = dir < 0;
    player.anims.play('dash', true);
}

function updateDash(){
    var elapsed = nowTime - dashStartTime;
    if(elapsed >= DASH_TOTAL_MS){
        player.setVelocityX(0);
        counterMovePlayer = 0;                                              // fin du dash
        return;
    }
    var speedFactor = 1;                                                    // pleine vitesse (frames 101 et 136)
    if(elapsed >= DASH_MOVE_MS){                                            // glissade qui ralentit (frame 92)
        speedFactor = 1 - (elapsed - DASH_MOVE_MS) / (DASH_TOTAL_MS - DASH_MOVE_MS);
    }
    player.setVelocityX(dashDir * playerVelocityX * DASH_SPEED * speedFactor);
    if(nowTime - dashLastGhost >= 60){                                      // image rémanente (discrète)
        dashLastGhost = nowTime;
        var ghost = currentScene.add.sprite(player.x, player.y, player.texture.key, player.frame.name)
            .setScale(player.scaleX, player.scaleY).setFlipX(player.flipX).setDepth(player.depth)
            .setTintFill(PALETTE.bluePale).setAlpha(0.25);
        currentScene.tweens.add({ targets: ghost, alpha: 0, duration: 150, onComplete: function(){ ghost.destroy(); } });
    }
}

// ATTAQUE EN DASH (J pendant le dash) : frames 71, 72, 73, 44, 45, 46, 47, 48, 49, 50
// Préparation (71-73) et saut (44-45) en gardant l'élan du dash, puis grand coup vertical qui
// touche 2 fois (46 et 48), puis rétablissement sur place.
function dashAttack(){
    counterMovePlayer = DASH_ATTACK_STATE;
    attackinground = true;
    rageValue = 1;
    player.anims.play('dashAttack', true);

    setAnimListener(player, 'dashAttack', ()=>{
        if(player.anims.currentAnim.key !== 'dashAttack'){ return; }
        var index = player.anims.currentFrame.index;
        // 2 coups : début (46) et fin (48) de l'arc ; le 2e repousse l'ennemi
        if(index === 6){ player.data.list.Eject = 0; placeAttack(50); swordAir.play(); }   // 1er coup (46)
        if(index === 7){ colideATK.setX(0); }
        if(index === 8){ player.data.list.Eject = 2; placeAttack(50); }                    // 2e coup (48)
        if(index === 9){ colideATK.setX(0); player.data.list.Eject = 0; }
    });
    // La fin (joueur libre) est gérée dans updateDashAttack() quand l'animation est terminée,
    // pour que la dernière frame (plus longue) soit affichée en entier.
}

// Vitesse pendant l'attaque en dash (appelée chaque frame, après le bloc qui remet la vitesse à 0)
function updateDashAttack(){
    if(player.anims.currentAnim === null || player.anims.currentAnim.key !== 'dashAttack' || (!player.anims.isPlaying && !player.anims.isPaused)){
        counterMovePlayer = 0;                          // animation terminée (ou interrompue) : le joueur reprend la main
        attackinground = false;
        canShoryu = true;
        colideATK.setX(0);
        return;
    }
    var index = player.anims.currentFrame.index;
    var factor = 0;
    if(index <= 3){ factor = 0.8; }                     // l'élan du dash continue (préparation)
    else if(index <= 5){ factor = 0.5; }                // saut vers l'ennemi
    player.setVelocityX((player.flipX ? -1 : 1) * playerVelocityX * DASH_SPEED * factor);
}

function jumpAction(){                                                                                    // Jump
    if(playerInGround === true){ 
        player.anims.play('jump', true);
        gamepadJump = false
        player.setVelocityY(-450);
        playerInGround = false;

    }
    else{
        player.data.list.Climb = true
    }
}

function fallAction(){                                                                                      // Fall
        player.anims.play('fall', true) 
        player.data.list.Climb = false;

}

function attackJump(){                                                                                      //attack jump
    player.anims.play('jumpAtk', true);
    var nameAttack4 = 'jumpAtk';
    swordAir.play();
    gamepadJump = false
    attackintheair = true;
    rageValue = 1;
    var velocityX = player.body.velocity.x
    player.data.list.Eject = 3;

    setAnimListener(player, 'jumpAtk', ()=>{
        if(nameAttack4 === player.anims.currentAnim.key){
            if(player.anims.currentFrame.index === 4){
                placeAttack(65, 20);
            }
            if(player.anims.currentFrame.index >= 5){
                colideATK.setX(0)
            }
            if(player.anims.currentFrame.index < 25){
                player.body.velocity.x = velocityX;
            }
            if(playerInGround === true || player.anims.currentFrame.index >= 25){
                counterMovePlayer = 0; 
                player.data.list.Eject = 0;

            ;}
        }
    });
}
// Fin du Phoenix Slash : le joueur redevient libre. 'Au sol' est relu sur le corps physique : sinon il pouvait
// rester marqué en l'air une fois posé (ni animation d'attente, ni saut : figé dans la pose d'atterrissage).
function endPhoenixSlash(){
    counterMovePlayer = 0;
    attackinground = false;
    attackintheair = false;
    player.data.list.Eject = 0;
    colideATK.setX(-99);
    if(player.body.blocked.down || player.body.touching.down){ playerInGround = true; }
}
// Sécurité, à chaque image : Phoenix Slash en cours mais son animation a été remplacée -> il se termine
function checkPhoenixSlash(){
    if(counterMovePlayer === PHOENIX_SLASH_STATE && player.anims.currentAnim &&
       player.anims.currentAnim.key !== 'specialAirSlash'){
        endPhoenixSlash();
    }
}

function powerAttackJump(){                                                                                 //PowerAttackJump
        spevalue = player.data.list.special = player.data.list.special - 2;
        player.setGravity(0, 0);                        // une attaque interrompue (Tornado, Ultra...) a pu changer la gravité
        player.anims.play('specialAirSlash', true);
        swordAir.play();
        if(rageMode === false){
            rageValue = 0;
        }else{
            rageValue = 1;
        }
        setAnimListener(player, 'specialAirSlash', ()=>{
            if('specialAirSlash' === player.anims.currentAnim.key){
                if(player.anims.currentFrame.index == 1){
                    swordAir.play();
                    player.data.list.Eject = 3;
                    colideATK.setX(player.x);colideATK.setY(player.y)
                }
                if(player.anims.currentFrame.index == 2){
                    colideATK.setX(player.x +40);colideATK.setY(player.y)
                }
                if(player.anims.currentFrame.index == 3){
                    player.data.list.Eject = 1;
                    colideATK.setX(player.x +40);colideATK.setY(player.y)
                }
                if(player.anims.currentFrame.index == 4){
                    colideATK.setX(player.x -40);colideATK.setY(player.y)
                }
                if(player.anims.currentFrame.index <= 4){
                    canShoryu = false
                }
                if(player.anims.currentFrame.index == 5){

                    player.data.list.Eject = 3;
                    colideATK.setX(player.x +40);colideATK.setY(player.y)
                    cameraPlayer.shakeEffect.intensity.x = 0.001
                    cameraPlayer.shakeEffect.intensity.y = 0.001
                    cameraPlayer.shakeEffect.duration = 200
                    cameraPlayer.shakeEffect.isRunning = true

                }
                if(player.anims.currentFrame.index == 6){
                    colideATK.setX(player.x -40);colideATK.setY(player.y +40)
                    colideATK.setX(player.x +60);colideATK.setY(player.y +40)
                    canShoryu = true
                }
                if(player.anims.currentFrame.index == 7){
                    player.data.list.Eject = 1;
                }
                if(player.anims.currentFrame.index == 8){
                    colideATK.setX(player.x +60);colideATK.setY(player.y +40)
                }
                if(player.anims.currentFrame.index == 9){
                    colideATK.setX(player.x -60);colideATK.setY(player.y +40)
                }
                if(player.anims.currentFrame.index < 13){
                    player.setVelocityY(1200)
                }
                if(player.anims.currentFrame.index >= 16){
                    endPhoenixSlash();
                }
            }
        });

}
function shieldTackle(){                                                                                     // ShieldTackle
    player.anims.play('shieldAttack', true);
    player.data.list.Eject = 0;
    canShoryu = true;

    spevalue = player.data.list.special = player.data.list.special - 2;
    if(rageMode === false){
        rageValue = 0;
    }else{
        rageValue = 1;
    }

    setAnimListener(player, 'shieldAttack', ()=>{
        if('shieldAttack' === player.anims.currentAnim.key){
            if(player.anims.currentFrame.index <= 13 ){
                player.setVelocityX(player.flipX ? -playerVelocityX * 2 : playerVelocityX * 2);
                playerCanFall = false;
                player.setGravityY(-10);
            }
            if(player.anims.currentFrame.index === 9){
                placeAttack(40);
                player.data.list.Eject = 2;

            }
            if(player.anims.currentFrame.index === 10){
                placeAttack(60);
                player.data.list.Eject = 0;

            }
            if(player.anims.currentFrame.index === 11){
                placeAttack(70);
                player.data.list.Eject = 3;

            }
            if(player.anims.currentFrame.index >= 14){
                colideATK.setX(0)
                player.data.list.Eject = 0;

            }
            if(player.anims.currentFrame.index >= 18 ){
                player.data.list.special = spevalue;
                colideATK.setX(0);colideATK.setY(0);
                playerCanFall = false;
                attackinground = false;
                player.setGravityY(0);
                counterMovePlayer = 0;
            }
        }
    });


}
function tornadoSlash(){                                                                                      // tornado slash
    playerCanFall = false;
    player.anims.play('shoryuSlash', true);
    var nameAttack = 'shoryuSlash';
    swordAir.play();
    spevalue = player.data.list.special = player.data.list.special - 1;
    if(rageMode === false){
        rageValue = 0;
    }else{
        rageValue = 1;
    }
    setAnimListener(player, 'shoryuSlash', ()=>{

        if(nameAttack === player.anims.currentAnim.key){

            if(player.anims.currentFrame.index <= 3 ){
                canShoryu = false
                player.setGravityY(-1200);
                player.setVelocityX(player.flipX ? -playerVelocityX * 4 : playerVelocityX * 4);
            }

            if(player.anims.currentFrame.index === 2 ){
                placeAttack(50, 10);
            }
            if(player.anims.currentFrame.index >= 3 ){
                player.data.list.Eject = 0;
                colideATK.setX(0);

            }
            if(player.anims.currentFrame.index === 4 ){
                player.setGravityY(0);
                player.data.list.Eject = 1;
                playerInGround = false
                placeAttack(60, -32);
            }

            if(player.anims.currentFrame.index === 5 ){
                colideATK.setX(0)
                colideATK.setY(0)
                swordAir.play();

            }
            if(player.anims.currentFrame.index === 6 ){

                colideATK.setY(player.y -120)
                player.data.list.Eject = 1;
                colideATK.setX(player.flipX ? player.x -30 : player.x +30);
            }

            if(player.anims.currentFrame.index === 7 ){
                colideATK.setX(0);
                colideATK.setY(0);
            }

            if(player.anims.currentFrame.index >= 4 &&
                player.anims.currentFrame.index <= 6){
                player.setVelocityY(-320)

            }

            if(player.anims.currentFrame.index >= 16){
                canShoryu = true;
                player.data.list.special = spevalue;
                player.data.list.Eject = 0;
                attackinground = false;
                if(player.body.velocity.y != 0){
                    playerCanFall = false

                }else{
                    playerCanFall = true;
                    counterMovePlayer = 0;
                }

            }
        }
    }); 
}

function UltraSlash(){
    player.anims.play('ultra', true);
    var nameAttack = 'ultra';
    swordAir.play();
    canShoryu = true;

    spevalue = player.data.list.special = player.data.list.special - 3;
    rageValue = 0;

    setAnimListener(player, 'ultra', ()=>{
        if(player.data.list.health <= 0){
            counterMovePlayer = 999;
        }
        if(nameAttack === player.anims.currentAnim.key){
            if(player.anims.currentFrame.index >= 2 && player.anims.currentFrame.index <= 3 ){
                player.data.list.Eject = 2;
                swordAir.play();
                player.setGravityY(600);


                if(player.flipX === true){
                    player.setVelocityX(-playerVelocityX * 3)
                    colideATK.setX(player.x -50);colideATK.setY(player.y +10)
                }
                if(player.flipX === false){
                    player.setVelocityX(playerVelocityX * 3)
                    colideATK.setX(player.x +50);colideATK.setY(player.y +10)
                }
            }
            if(player.anims.currentFrame.index === 4 ){
            swordAir.play();

                player.data.list.Eject = 0;
                placeAttack(75, 10);
            }
            if(player.anims.currentFrame.index === 6){
            swordAir.play();

                player.data.list.Eject = 2;
                placeAttack(60, 10);
            }
            if(player.anims.currentFrame.index === 10){
            swordAir.play();

                player.data.list.Eject = 0;
                placeAttack(75, 10);
            }
            if(player.anims.currentFrame.index === 14){
            swordAir.play();

                player.data.list.Eject = 2;
                placeAttack(60, 10);
            }
            if(player.anims.currentFrame.index === 17){
            swordAir.play();

                player.data.list.Eject = 0;
                placeAttack(75, 10);
            }
            if(player.anims.currentFrame.index === 21){
            swordAir.play();

                player.data.list.Eject = 0;
                placeAttack(75, 10);
            }
            if(player.anims.currentFrame.index === 24){
            swordAir.play();

                player.data.list.Eject = 2;
                placeAttack(70, 10);
            }
            if(player.anims.currentFrame.index === 26){
            swordAir.play();

                player.data.list.Eject = 0;
                placeAttack(80, 10);
            }
            if(player.anims.currentFrame.index === 30){
            swordAir.play();

                player.data.list.Eject = 2;
                placeAttack(70, 10);
            }
            if(player.anims.currentFrame.index === 36){
            swordAir.play();

                player.data.list.Eject = 0;
                placeAttack(65, 10);
            }
            if(player.anims.currentFrame.index === 42){
            swordAir.play();

                player.data.list.Eject = 2;
                placeAttack(80, 10);
            }
            if(player.anims.currentFrame.index === 50){
            swordAir.play();

                player.data.list.Eject = 1;
                placeAttack(70, 10);
            }
            if(player.anims.currentFrame.index === 54){
                swordAir.play();
                player.data.list.Eject = 2;
                placeAttack(60, 10);
            }
            if(player.anims.currentFrame.index === 58){
            swordAir.play();

                player.data.list.Eject = 1;
                player.setVelocityX(0);
                placeAttack(85, 10);
            }
            if(player.anims.currentFrame.index >= 64){

                player.data.list.special = spevalue;
                colideATK.setX(0);colideATK.setY(0);
                playerCanFall = false;
                attackinground = false;
                player.setGravityY(0);
                counterMovePlayer = 0;
            }
        }
    })
}
function spinningSlash(){
    player.anims.play('spinningSlash',true)
    spevalue = player.data.list.special = player.data.list.special - 2;
    setAnimListener(player, 'spinningSlash', ()=>{
        if('spinningSlash' === player.anims.currentAnim.key){
            if(player.anims.currentFrame.index <= 2){
                placeAttack(-60, 10);
                player.data.list.Eject = 3;
                swordAir.play();
            }
            if(player.anims.currentFrame.index === 3){
                placeAttack(60, 10);
                player.data.list.Eject = 3;
            }
            if(player.anims.currentFrame.index === 4){
                placeAttack(40, 10);
                player.data.list.Eject = 1;
                swordAir.play();
            }
            if(player.anims.currentFrame.index === 6){
                placeAttack(-60, 10);
                player.data.list.Eject = 3;
            }
            if(player.anims.currentFrame.index === 7){
                placeAttack(-40, 10);
                player.data.list.Eject = 1;
                swordAir.play();
            }
            if(player.anims.currentFrame.index === 9){
                placeAttack(60, 10);
                player.data.list.Eject = 3;
            }
            if(player.anims.currentFrame.index >= 10){
                colideATK.setX(0);colideATK.setY(0);
                player.data.list.Eject = 0;
                player.data.list.special = spevalue;
                counterMovePlayer = 0; 
            }
        }
    })
}
function actionBox(){
    player.anims.play('pickupBox',true);
}

function KnockBack(){                                                                                  // Knock Back
    canShoryu = true
    player.setGravityY(0);
    player.data.list.Eject = 0;
    setCombo()
    playerCanFall = false
    player.anims.play({ key: 'knockBack', startFrame: 1 }, true);
    var nameAction = 'knockBack';
    setAnimListener(player, 'knockBack', ()=>{
        if(nameAction === player.anims.currentAnim.key){
            if(player.data.list.drowned){                   // mort dans l'eau : pas de recul ni d'envol
                player.setVelocityX(0);
                player.setGravity(0, 0);
                return;
            }
            if(player.data.list.health <= 0){ holdPlayerLyingPose(); }   // allongé seulement au sol
            if(player.anims.currentFrame.index <=5){
                if(player.flipX === true){
                    player.setVelocityX(400)
                }
                if(player.flipX === false){
                    player.setVelocityX(-400)
                } 
            }
            if(player.anims.currentFrame.index >=6){
                if(player.data.list.health > 0){
                    if(player.body.velocity.y != 0){
                        playerCanFall = false;
                    }else{
                        playerCanFall = true;
                        countTest = 0;
                        counterMovePlayer = 0;
                    }
                }else{
                    player.setGravityY(-1500);
                    touchesAttack.enabled = false
                    if(player.flipX === true){
                        player.setGravityX(10000)

                    }
                    if(player.flipX === false){
                        player.setGravityX(-10000)
                    } 
                }
            }
            if(player.anims.currentFrame.index >=11){
                player.setGravityY(-600)
            }
            if(player.anims.currentFrame.index >=13){
                player.setGravityY(2000)
            }
            if(player.anims.currentFrame.index >=19){
                player.setGravityX(0)

            }
        }
    });
}

function GuardKnockBack(){  
    player.data.list.Guard = true                                                                            // Guard
    player.data.list.Eject = 0;
    playerCanFall = false
    player.anims.play('protectGuard', true);
    var nameAction = 'protectGuard';
    setAnimListener(player, 'protectGuard', ()=>{
        if(nameAction === player.anims.currentAnim.key){
            if(player.anims.currentFrame.index <=4){
                player.setVelocityX(player.flipX ? 300 : -300);
            }
            if(player.anims.currentFrame.index >=5){
                if(player.body.velocity.y != 0){
                    playerCanFall = false
                }else{
                    playerCanFall = true;
                        counterMovePlayer = 0;   
                }
            }
        }
    });
}

function createCoin(thebox){                                                                            //Coin
    var randomNbr = Phaser.Math.Between(-55, 2);
    var piece = Coin.create(thebox.x + randomNbr, thebox.y + randomNbr,'hero',209,true);
    piece.setScale(2);
    piece.body.setSize(10, 10);
    piece.anims.play('turnPiecette',true)
    piece.setBounce(1);
    piece.setVelocityX(Phaser.Math.Between(-110, 110))
    setTimeout(()=>{
        if(!piece.active){ return; }   // pièce déjà ramassée
        piece.setBounce(0.95);
        piece.setVelocityX(0);
    },1600)
}

function createSlash(){
    var slash = hittableObject.create(0,0,'hero',203,true);
    slash.anims.play('slashed', true)
    slash.rotation = Phaser.Math.Between(0,2);
    slash.setData('name', 'slash');
    slash.on('animationcomplete', ()=>{
        slash.destroy();
        PlayerTouchEnemy = false
    });
}
function createSlashGuard(){
    var slash = hittableObject.create(0,0,'seal',15,true);
    slash.anims.play('slashedGuard', true)

    slash.setData('name', 'slash');
    slash.setSize(5, 5);
    slash.on('animationcomplete', ()=>{
        slash.destroy();
        PlayerTouchEnemy = false
    });
}

function createEnemies(enemySpawner, typeOfEnemy,stopmove){                                                      //create Enemies
    var enemyone = hittableObject.create((enemySpawner.pixelX * 2)-200, (enemySpawner.pixelY * 2)+100,'enemy', 0, true);
    var animsName = 'stance'+typeOfEnemy;
    var id = enemyNumberId++;
    enemyone.anims.play(animsName,true);
    enemyone.setSize(25, 56);
    enemyone.setScale(2);
    enemyone.setData('CounterMove', 0);
    enemyone.setData('EnemyIsAttack', false);
    enemyone.setData('AttackIsFinish', true);
    enemyone.setData('AtkCollide', false);
    enemyone.setData('EnemyIsDie', false);
    enemyone.setData('stopMove',stopmove);
    enemyone.setData('IsInvulnerable', false);
    enemyone.setData('health', 8);
    enemyone.setData('name', 'EnemyOne');
    enemyone.setData('type', typeOfEnemy);
    enemyone.setData('id', id);
    enemyone.setData('randomValue',Phaser.Math.Between(25,100));
    enemyone.body.checkCollision.up = false
    enemyone.setDepth(0);
    if(typeOfEnemy === 'RunMan'){
        enemyone.setData('randomValue',200);
    }
    if(typeOfEnemy === 'CrossBow'){                                                                     //create Arrow
        var arrow = Arrow.create(-1000, 0,'hero',207,true);
        arrow.setSize(20, 4);
        arrow.setScale(2)
        arrow.setData('id', id);
    }
    if(typeOfEnemy === 'PoleAxe'){
        enemyone.setData('health', 20);
        enemyone.setData('randomValue',Phaser.Math.Between(10,70));
    }
    if(typeOfEnemy === 'Boss'){
        enemyone.setSize(30, 73);
        enemyone.setData('health', 100);
        enemyone.setData('randomValue',150);
    }
    if(typeOfEnemy === 'box'){                                                                          //create box
        enemyone.setSize(35, 35);
        enemyone.body.checkCollision.up = false;
        enemyone.body.checkCollision.left = false;
        enemyone.body.checkCollision.right = false;
        enemyone.setData('rdmV',Phaser.Math.Between(1,2));
        enemyone.setData('health', 3);
    }
    return enemyone;
}

// La tunique jaune du lancier (couleur #FFA214, frames 44 à 59 de enemy.png) est passée en couleur
// sombre, pour ne pas le confondre avec l'ennemi doré. Fait une seule fois : la texture recolorée
// remplace 'enemy' et reste en mémoire quand la scène redémarre.
var SPEARMAN_FIRST_FRAME = 44, SPEARMAN_LAST_FRAME = 59;
var SPEARMAN_TUNIC_COLOR = [0xFF, 0xA2, 0x14];      // jaune d'origine
var SPEARMAN_DARK_COLOR  = [0x46, 0x49, 0x4D];      // couleur sombre (PALETTE.grey)
function darkenSpearManTunic(scene){
    var texture = scene.textures.get('enemy');
    if(texture.customData.spearmanDarkened){ return; }
    var img = texture.getSourceImage();
    var canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    var cols = Math.floor(img.width / 200);
    for(var f = SPEARMAN_FIRST_FRAME; f <= SPEARMAN_LAST_FRAME; f++){
        var x0 = (f % cols) * 200, y0 = Math.floor(f / cols) * 200;
        var pixels = ctx.getImageData(x0, y0, 200, 200);
        var d = pixels.data;
        for(var p = 0; p < d.length; p += 4){
            if(d[p] === SPEARMAN_TUNIC_COLOR[0] && d[p + 1] === SPEARMAN_TUNIC_COLOR[1] && d[p + 2] === SPEARMAN_TUNIC_COLOR[2]){
                d[p] = SPEARMAN_DARK_COLOR[0]; d[p + 1] = SPEARMAN_DARK_COLOR[1]; d[p + 2] = SPEARMAN_DARK_COLOR[2];
            }
        }
        ctx.putImageData(pixels, x0, y0);
    }
    scene.textures.remove('enemy');
    scene.textures.addSpriteSheet('enemy', canvas, { frameWidth: 200, frameHeight: 200 });
    scene.textures.get('enemy').customData.spearmanDarkened = true;
}

// TEXTURE DORÉE DES ENNEMIS ('enemyGolden') : chaque pixel est recoloré selon sa luminosité sur la
// rampe dorée du décor (GOLD_RAMP), en interpolant entre ses couleurs. Contrairement à une teinte
// (qui multiplie les couleurs et écrase les ombres), chaque nuance du sprite garde sa propre valeur :
// le détail est conservé. Les contours très sombres restent tels quels. Fait une seule fois.
var GOLD_OUTLINE_LUMA = 28;         // en dessous : contour, gardé tel quel
var GOLD_BRIGHTNESS = 0.6;          // < 1 : éclaircit les tons moyens (le métal sombre des armures reste doré)
function buildGoldenEnemyTexture(scene){
    buildGoldTexture(scene, 'enemy', 'enemyGolden', 200, 200, GOLD_RAMP);
    buildGoldTexture(scene, 'seal', 'sealGolden', 170, 170, AURA_RAMP);     // aura dorée (frames 40-43, comme l'aura de rage)
}

// Rampe de l'aura dorée : plus claire (l'aura de rage, rouge et transparente, tomberait dans les tons sombres)
var AURA_RAMP = [PALETTE.goldWarm, PALETTE.gold, PALETTE.white];

// Copie de la texture srcKey recolorée sur la rampe (selon la luminosité de chaque pixel), en dstKey
function buildGoldTexture(scene, srcKey, dstKey, frameWidth, frameHeight, ramp){
    if(scene.textures.exists(dstKey)){ return; }
    var img = scene.textures.get(srcKey).getSourceImage();
    var canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    var lut = [];                                       // luminosité (0-255) -> couleur de la rampe
    for(var l = 0; l < 256; l++){
        var t = Math.pow(Math.max(0, l - GOLD_OUTLINE_LUMA) / (255 - GOLD_OUTLINE_LUMA), GOLD_BRIGHTNESS);
        var pos = t * (ramp.length - 1);
        var i = Math.min(Math.floor(pos), ramp.length - 2);
        var f = pos - i;
        var a = ramp[i], b = ramp[i + 1];
        lut[l] = [
            Math.round(((a >> 16) & 255) * (1 - f) + ((b >> 16) & 255) * f),
            Math.round(((a >> 8) & 255) * (1 - f) + ((b >> 8) & 255) * f),
            Math.round((a & 255) * (1 - f) + (b & 255) * f),
        ];
    }

    var pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    var d = pixels.data;
    for(var p = 0; p < d.length; p += 4){
        if(d[p + 3] === 0){ continue; }
        var luma = Math.round(0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]);
        if(luma < GOLD_OUTLINE_LUMA){ continue; }
        var c = lut[luma];
        d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2];
    }
    ctx.putImageData(pixels, 0, 0);
    scene.textures.addSpriteSheet(dstKey, canvas, { frameWidth: frameWidth, frameHeight: frameHeight });
}

// Les animations des ennemis utilisent la texture 'enemy' : à chaque frame, après la mise à jour des
// animations et avant l'affichage, l'ennemi doré reprend la même frame dans la texture dorée.
function applyGoldenTextures(){
    if(!hittableObject || !hittableObject.children){ return; }    // groupe détruit (redémarrage de la scène)
    hittableObject.getChildren().forEach(function(enemy){
        if(!enemy.data || !enemy.data.list.golden){ return; }
        if(enemy.texture.key === 'enemy'){
            enemy.setTexture('enemyGolden', enemy.frame.name);
        }
        var aura = enemy.data.list.aura;                // l'aura suit l'ennemi
        if(aura && aura.active){ aura.setPosition(enemy.x + GOLDEN_AURA_OFFSET.x, enemy.y + GOLDEN_AURA_OFFSET.y); }
    });
}

// ===============================================================================================
// ÉPÉE MASSIVE (touche 0) : lame plus longue et plus épaisse, zone de coup plus grande.
// La texture 'heroBig' est une copie de hero.png où, dans chaque frame, la lame (pixels violets) est
// remplacée par une grande lame d'acier (même dessin que heroBigIdle.png) partant de la garde (pixels
// orange) : BIG_SWORD_LENGTH fois plus longue, BIG_SWORD_HALF_WIDTH px de demi-largeur.
// À l'arrêt, le joueur prend la pose de assets/Sprites/heroBigIdle.png (4 frames, comme l'idle normal).
var BIG_SWORD_LENGTH = 1.7;
var BIG_SWORD_HALF_WIDTH = 4.5;
var BIG_SWORD_HITBOX = { w: 190, h: 150, reach: 1.6 };   // taille de la zone de coup, portée x1.6
var BIG_SWORD_DAMAGE = 2;               // dégâts par coup (1 avec l'épée normale)
var BIG_SWORD_BLADE = ['9575CD', 'B39DDB'];
var BIG_SWORD_GUARD = ['FF7043', 'FF5722'];
var BIG_SWORD_COLORS = {                                // couleurs de heroBigIdle.png
    outline: [0x54, 0x57, 0x5D], steel: [0x9A, 0xAC, 0xB6], fuller: [0x83, 0x80, 0x8A],
    guard: [0xB2, 0x4B, 0x56], guardDark: [0x79, 0x4F, 0x4A],
};
var BIG_SWORD_TRAIL_FADE = 14;      // la traînée agrandie s'efface sur 14 px près des bords de la frame
var bigSword = false;

function buildBigSwordTexture(scene){
    if(scene.textures.exists('heroBig')){ return; }
    var img = scene.textures.get('hero').getSourceImage();
    var F = 170, W = img.width, H = img.height;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    var pixels = ctx.getImageData(0, 0, W, H);
    var src = new Uint8ClampedArray(pixels.data);       // lecture dans l'original, écriture dans pixels
    var dst = pixels.data;
    var hex = function(i){ return ((src[i] << 16) | (src[i + 1] << 8) | src[i + 2]).toString(16).toUpperCase().padStart(6, '0'); };
    var isBlade = function(i){ return src[i + 3] === 255 && BIG_SWORD_BLADE.indexOf(hex(i)) >= 0; };
    var isGuard = function(i){ return src[i + 3] === 255 && BIG_SWORD_GUARD.indexOf(hex(i)) >= 0; };
    // traînée du coup : bleu pâle (AFBFFF, B6C5FF), en général semi-transparente
    var isTrail = function(i){ return src[i + 3] > 0 && src[i + 2] >= 230 && src[i] < 0xE0 && src[i + 2] > src[i] + 30; };
    var setColor = function(i, c){ dst[i] = c[0]; dst[i + 1] = c[1]; dst[i + 2] = c[2]; dst[i + 3] = 255; };

    // Agrandit la traînée d'une frame autour de la garde (gx, gy), du même facteur que la lame :
    // l'ancienne traînée (pixels transparents) est effacée, la nouvelle est fondue par-dessus le personnage.
    var scaleTrail = function(fx, fy, gx, gy, trail){
        var y, x, i, x0 = F, x1 = 0, y0 = F, y1 = 0;
        for(y = 0; y < F; y++){
            for(x = 0; x < F; x++){
                if(!trail[y * F + x]){ continue; }
                x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
                i = ((fy + y) * W + fx + x) * 4;
                if(src[i + 3] < 255){ dst[i + 3] = 0; }
            }
        }
        // coup tournoyant (traînée plate autour du corps) : on agrandit depuis le centre de la traînée,
        // surtout en largeur ; sinon depuis la garde, comme la lame
        var sxF = BIG_SWORD_LENGTH, syF = BIG_SWORD_LENGTH;
        if(x1 - x0 > 2.5 * (y1 - y0)){
            gx = (x0 + x1) / 2; gy = (y0 + y1) / 2; syF = 1.25;
        }
        for(y = 0; y < F; y++){
            for(x = 0; x < F; x++){
                var sx = Math.round(gx + (x - gx) / sxF), sy = Math.round(gy + (y - gy) / syF);
                if(sx < 0 || sy < 0 || sx >= F || sy >= F || !trail[sy * F + sx]){ continue; }
                var si = ((fy + sy) * W + fx + sx) * 4, di = ((fy + y) * W + fx + x) * 4;
                var edge = Math.min(x, y, F - 1 - x, F - 1 - y);         // fondu près des bords de la frame
                var a = src[si + 3] / 255 * Math.min(1, edge / BIG_SWORD_TRAIL_FADE), da = dst[di + 3] / 255;
                if(a <= 0){ continue; }
                var oa = a + da * (1 - a);
                for(var k = 0; k < 3; k++){
                    dst[di + k] = Math.round((src[si + k] * a + dst[di + k] * da * (1 - a)) / oa);
                }
                dst[di + 3] = Math.round(oa * 255);
            }
        }
    };

    // Axe de la lame (direction principale du nuage de pixels violets). La poignée est l'extrémité la plus
    // proche de (gx, gy) : la garde, ou le centre du corps si la garde est cachée. null si pas de lame.
    var findBlade = function(blade, gx, gy, hasGuard){
        if(blade.length < 8){ return null; }
        var mx = 0, my = 0;
        blade.forEach(function(p){ mx += p[0]; my += p[1]; });
        mx /= blade.length; my /= blade.length;
        var sxx = 0, syy = 0, sxy = 0;
        blade.forEach(function(p){ var dx = p[0] - mx, dy = p[1] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; });
        var angle = 0.5 * Math.atan2(2 * sxy, sxx - syy);
        var tr = sxx + syy, det = sxx * syy - sxy * sxy;
        var l1 = tr / 2 + Math.sqrt(Math.max(0, tr * tr / 4 - det)), l2 = tr - l1;
        if(l1 < 3.5 * Math.max(l2, 0.5)){ return null; }         // pas assez allongé : ce n'est pas une lame
        var ux = Math.cos(angle), uy = Math.sin(angle);
        var a0 = Infinity, a1 = -Infinity;
        blade.forEach(function(p){ var a = (p[0] - mx) * ux + (p[1] - my) * uy; a0 = Math.min(a0, a); a1 = Math.max(a1, a); });
        var e0x = mx + ux * a0, e0y = my + uy * a0, e1x = mx + ux * a1, e1y = my + uy * a1;
        var d0 = Math.hypot(gx - e0x, gy - e0y), d1 = Math.hypot(gx - e1x, gy - e1y);
        if(hasGuard && Math.min(d0, d1) > 14){ return null; }  // garde trop loin : lame non reconnue
        if(d0 >= d1){ ux = -ux; uy = -uy; }                     // u va de la poignée vers la pointe
        return { hx: d0 < d1 ? e0x : e1x, hy: d0 < d1 ? e0y : e1y, ux: ux, uy: uy, len: (a1 - a0 + 1) * BIG_SWORD_LENGTH };
    };

    // Grande lame d'acier le long de l'axe : contour sombre, gouttière centrale, pointe arrondie,
    // puis une garde rouge en travers, comme sur heroBigIdle.png
    var drawBlade = function(fx, fy, s){
        var nx = -s.uy, ny = s.ux, len = s.len, half = BIG_SWORD_HALF_WIDTH;
        for(var y2 = 0; y2 < F; y2++){
            for(var x2 = 0; x2 < F; x2++){
                var qa = (x2 - s.hx) * s.ux + (y2 - s.hy) * s.uy;
                if(qa < -2.5 || qa > len){ continue; }
                var qb = Math.abs((x2 - s.hx) * nx + (y2 - s.hy) * ny);
                var di = ((fy + y2) * W + fx + x2) * 4;
                if(qa < 0){                                     // garde
                    if(qb > half + 2){ continue; }
                    setColor(di, (qa < -2 || qa > -0.5 || qb > half + 1) ? BIG_SWORD_COLORS.guardDark : BIG_SWORD_COLORS.guard);
                    continue;
                }
                var tipStart = len - half;                      // pointe arrondie
                var w = qa < tipStart ? half : Math.sqrt(Math.max(0, half * half - (qa - tipStart) * (qa - tipStart)));
                if(qb > w){ continue; }
                var c = (qb > w - 1.1) ? BIG_SWORD_COLORS.outline
                      : (qb < 0.9 && qa < len - half - 2) ? BIG_SWORD_COLORS.fuller : BIG_SWORD_COLORS.steel;
                setColor(di, c);
            }
        }
    };

    for(var fy = 0; fy + F <= H; fy += F){
        for(var fx = 0; fx + F <= W; fx += F){
            var blade = [], guard = [], trail = new Uint8Array(F * F), trailCount = 0;
            for(var y = 0; y < F; y++){
                for(var x = 0; x < F; x++){
                    var i = ((fy + y) * W + fx + x) * 4;
                    if(isBlade(i)){ blade.push([x, y]); }
                    else if(isGuard(i)){ guard.push([x, y]); }
                    else if(isTrail(i)){ trail[y * F + x] = 1; trailCount++; }
                }
            }
            if(guard.length === 0 && blade.length === 0){ continue; }
            var gx = 0, gy = 0;                                 // centre de la garde (pixels orange)
            guard.forEach(function(p){ gx += p[0]; gy += p[1]; });
            if(guard.length > 0){ gx /= guard.length; gy /= guard.length; }
            else{                                               // garde cachée : centre du corps
                var body = 0;
                for(var by = 0; by < F; by++){
                    for(var bx = 0; bx < F; bx++){
                        var bi = ((fy + by) * W + fx + bx) * 4;
                        if(src[bi + 3] === 255 && !isBlade(bi) && !trail[by * F + bx]){ gx += bx; gy += by; body++; }
                    }
                }
                if(body > 0){ gx /= body; gy /= body; }
            }
            var sword = findBlade(blade, gx, gy, guard.length > 0);
            // la traînée s'agrandit depuis la garde ; si elle est cachée, depuis la poignée de la lame
            if(trailCount >= 20){
                if(guard.length > 0){ scaleTrail(fx, fy, gx, gy, trail); }
                else if(sword){ scaleTrail(fx, fy, sword.hx, sword.hy, trail); }
            }
            guard.forEach(function(p){                          // garde et pommeau : rouge, comme heroBigIdle
                var gi = ((fy + p[1]) * W + fx + p[0]) * 4;
                setColor(gi, hex(gi) === 'FF5722' ? BIG_SWORD_COLORS.guardDark : BIG_SWORD_COLORS.guard);
            });
            // les pixels violets d'origine passent aux couleurs de l'acier (si la lame n'est pas redessinée,
            // ou là où la nouvelle lame ne les recouvre pas)
            blade.forEach(function(p){
                var pi = ((fy + p[1]) * W + fx + p[0]) * 4;
                setColor(pi, hex(pi) === '9575CD' ? BIG_SWORD_COLORS.outline : BIG_SWORD_COLORS.steel);
            });
            if(sword){ drawBlade(fx, fy, sword); }
        }
    }
    ctx.putImageData(pixels, 0, 0);
    scene.textures.addSpriteSheet('heroBig', canvas, { frameWidth: F, frameHeight: F });
}

// Épée massive plantée dans le sol du château (assets/Sprites/bigSwordPlanted.png) :
// posée sur le premier sol solide sous PLANTED_SWORD_FROM_Y, enfoncée de PLANTED_SWORD_SINK px. Elle passe
// devant le terrain, derrière le joueur et derrière le calque 'Decors' (profondeur 1).
var PLANTED_SWORD_X = 22260;        // salle en haut à gauche du château (avec un sceau et une caisse)
var PLANTED_SWORD_FROM_Y = 1150;    // point dans la salle : on cherche le sol en dessous (et pas le toit du château)
var PLANTED_SWORD_SINK = 8;
var plantedSword = null;
var playerOnPlantedSword = false;
function addPlantedSword(scene, groundLayer){
    var tx = groundLayer.worldToTileX(PLANTED_SWORD_X);
    var groundY = null;
    for(var ty = groundLayer.worldToTileY(PLANTED_SWORD_FROM_Y); ty < groundLayer.layer.height; ty++){
        var tile = groundLayer.getTileAt(tx, ty);
        if(tile && tile.collides){ groundY = groundLayer.tileToWorldY(ty); break; }
    }
    if(groundY === null){ return null; }
    playerOnPlantedSword = false;
    return scene.add.image(PLANTED_SWORD_X, groundY + PLANTED_SWORD_SINK, 'bigSwordPlanted').setOrigin(0.5, 1).setScale(2);
}

// Zone occupée au sol par un sprite d'épée plantée (sans l'effet de rebond, qui étire l'image)
function plantedSwordZone(textureKey){
    var src = plantedSword.scene.textures.get(textureKey).getSourceImage();
    var w = src.width * 2, h = src.height * 2;
    return new Phaser.Geom.Rectangle(plantedSword.x - w / 2, plantedSword.y - h, w, h);
}

// Quand le joueur passe sur l'épée plantée, il échange son épée avec elle : il prend celle du sol et plante
// la sienne à la place. Après un échange, le joueur doit être sorti entièrement des deux sprites d'épée
// (le plus grand des deux) avant de pouvoir la toucher à nouveau.
function checkPlantedSword(scene){
    if(!plantedSword || !player || !player.active){ return; }
    plantedSword.setVisible(adminMode);                         // la grande épée n'existe qu'en mode admin
    if(!adminMode){ return; }
    if(startGame === true || playerIsDead()){ return; }
    var body = player.body.getBounds({});
    if(playerOnPlantedSword){
        var still = Phaser.Geom.Intersects.RectangleToRectangle(body, plantedSwordZone('bigSwordPlanted'))
                 || Phaser.Geom.Intersects.RectangleToRectangle(body, plantedSwordZone('swordPlanted'));
        if(!still){ playerOnPlantedSword = false; }
        return;
    }
    if(Phaser.Geom.Intersects.RectangleToRectangle(body, plantedSwordZone(plantedSword.texture.key))){
        playerOnPlantedSword = true;
        var takesBig = plantedSword.texture.key === 'bigSwordPlanted';
        setBigSword(takesBig);
        if(takesBig){ invalidateRun(); }                        // comme la touche 0 : pas valable pour le TIME ATTACK
        plantedSword.setTexture(takesBig ? 'swordPlanted' : 'bigSwordPlanted');
        swordImpact.play();
        scene.tweens.add({ targets: plantedSword, scaleY: { from: 2.3, to: 2 }, duration: 220, ease: 'Back.easeOut' });
        scene.tweens.add({ targets: player, alpha: { from: 0.4, to: 1 }, duration: 200 });
    }
}

// Les animations du joueur utilisent 'hero' : avec l'épée massive, il reprend la même frame dans 'heroBig'
// À l'arrêt, en marche et en saut (frames 0 à 13 de hero), il tient l'épée comme sur heroBigIdle : texture 'heroBigStance'.
var BIG_SWORD_STANCE_ANIMS = ['idle', 'runRight', 'runLeft', 'jump', 'fall'];
function applyBigSwordTexture(){
    if(!bigSword || !player || !player.active){ return; }
    var stance = player.anims.currentAnim && BIG_SWORD_STANCE_ANIMS.indexOf(player.anims.currentAnim.key) >= 0;
    var wanted = stance ? 'heroBigStance' : 'heroBig';
    if(player.texture.key !== wanted){ player.setTexture(wanted, player.frame.name); }
}

// 'heroBigStance' : frames 0 à 3 = heroBigIdle ; frames 4 à 13 = la marche et le saut de hero, dont on garde les
// jambes (sous le bas de la tunique) et à laquelle on met le buste et l'épée de la pose heroBigIdle,
// recalés sur la position de la tête de chaque frame.
var BIG_STANCE_MAIL = ['505050', '757575', '616161', '646464', '747474'];   // cotte de mailles (tunique)
var BIG_STANCE_TROUSERS = ['EEEEEE', 'BDBDBD', 'E0E0E0', 'FFFFFF', '9E9E9E'];
var BIG_STANCE_JUMP_FRAMES = [12, 13];  // saut : tout le bas du corps (sous la ceinture) vient du sprite de base
var BIG_STANCE_BUCKLE = 'FF9800';       // boucle de ceinture
var BIG_STANCE_LAST_FRAME = 13;         // frames 4 à 11 : marche ; 12 et 13 : saut
var BIG_STANCE_POSE_FRAME = 2;          // la frame de heroBigIdle qui sert de modèle
var BIG_STANCE_SWORD = ['54575D', '9AACB6', '83808A', 'B24B56', '794F4A'];
function buildBigSwordStance(scene){
    if(scene.textures.exists('heroBigStance')){ return; }
    var F = 170;
    var read = function(img, sx, sy){
        var c = document.createElement('canvas');
        c.width = F; c.height = F;
        var cx = c.getContext('2d');
        cx.drawImage(img, sx, sy, F, F, 0, 0, F, F);
        return cx.getImageData(0, 0, F, F).data;
    };
    var idleImg = scene.textures.get('heroBigIdle').getSourceImage();
    var heroImg = scene.textures.get('hero').getSourceImage();
    var heroCols = Math.floor(heroImg.width / F);
    var pose = read(idleImg, BIG_STANCE_POSE_FRAME * F, 0);
    var hexAt = function(d, i){ return ((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).toUpperCase().padStart(6, '0'); };
    // bas de la tunique : dernière ligne où apparaît la cotte de mailles, au centre de la frame
    var hemOf = function(d){
        var last = 0;
        for(var y = 0; y < F; y++){
            for(var x = 40; x < 130; x++){
                var i = (y * F + x) * 4;
                if(d[i + 3] === 255 && BIG_STANCE_MAIL.indexOf(hexAt(d, i)) >= 0){ last = y; }
            }
        }
        return last;
    };
    var poseHem = hemOf(pose);
    // bas de la ceinture : 2 lignes sous le haut de la boucle
    var beltOf = function(d){
        for(var y = 0; y < F; y++){
            for(var x = 40; x < 130; x++){
                var i = (y * F + x) * 4;
                if(d[i + 3] === 255 && hexAt(d, i) === BIG_STANCE_BUCKLE){ return y + 2; }
            }
        }
        return poseHem;
    };
    var poseBelt = beltOf(pose);
    // saut : sous la ceinture, la pose ne garde que l'épée, la main et le bouclier (ni tunique ni jambes)
    var poseUpperJump = function(x, y){
        if(!poseUpper(x, y)){ return false; }
        if(y <= poseBelt){ return true; }
        var h = hexAt(pose, (y * F + x) * 4);
        return BIG_STANCE_SWORD.indexOf(h) >= 0 || (BIG_STANCE_MAIL.indexOf(h) < 0 && BIG_STANCE_TROUSERS.indexOf(h) < 0);
    };
    var poseUpper = function(x, y){                     // buste (sans le haut des jambes) et épée de la pose
        if(x < 0 || y < 0 || x >= F || y >= F){ return false; }
        var i = (y * F + x) * 4;
        if(pose[i + 3] === 0){ return false; }
        var h = hexAt(pose, i);
        if(BIG_STANCE_SWORD.indexOf(h) >= 0){ return true; }
        return y <= poseHem && !(y > poseHem - 12 && BIG_STANCE_TROUSERS.indexOf(h) >= 0);
    };

    var canvas = document.createElement('canvas');
    canvas.width = (BIG_STANCE_LAST_FRAME + 1) * F;
    canvas.height = F;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(idleImg, 0, 0, 4 * F, F, 0, 0, 4 * F, F);
    for(var f = 4; f <= BIG_STANCE_LAST_FRAME; f++){
        var walk = read(heroImg, (f % heroCols) * F, Math.floor(f / heroCols) * F);
        // décalage (dx, dy) qui superpose le mieux la tête de la pose à celle de la frame de marche
        var best = { score: -1, dx: 0, dy: 0 };
        for(var dy = -12; dy <= 12; dy++){
            for(var dx = -8; dx <= 8; dx++){
                var score = 0;
                for(var y = 40; y < 80; y++){
                    for(var x = 55; x < 120; x++){
                        var wi = ((y + dy) * F + x + dx) * 4, pi = (y * F + x) * 4;
                        if(pose[pi + 3] === 0 || x + dx < 0 || x + dx >= F){ continue; }
                        if(walk[wi + 3] !== 0 && walk[wi] === pose[pi] && walk[wi + 1] === pose[pi + 1] && walk[wi + 2] === pose[pi + 2]){ score++; }
                    }
                }
                if(score > best.score){ best = { score: score, dx: dx, dy: dy }; }
            }
        }
        var out = ctx.createImageData(F, F);
        var o = out.data;
        var copy = function(di, s, si){ o[di] = s[si]; o[di + 1] = s[si + 1]; o[di + 2] = s[si + 2]; o[di + 3] = s[si + 3]; };
        // jambes de la frame : sous le bas de sa tunique, ou sous celui de la pose recalée s'il est plus haut ;
        // en saut, tout le bas du corps sous la ceinture (jupe de la tunique comprise), pour garder le pli des jambes
        var jump = BIG_STANCE_JUMP_FRAMES.indexOf(f) >= 0;
        var legsFrom = jump ? Math.min(beltOf(walk), poseBelt + best.dy) + 1
                            : Math.min(hemOf(walk), poseHem + best.dy) + 1;
        for(var y2 = Math.max(0, legsFrom); y2 < F; y2++){
            for(var x2 = 0; x2 < F; x2++){
                var wi2 = (y2 * F + x2) * 4;
                var h = hexAt(walk, wi2);
                if(walk[wi2 + 3] === 0 || BIG_SWORD_BLADE.indexOf(h) >= 0 || BIG_SWORD_GUARD.indexOf(h) >= 0){ continue; }
                copy(wi2, walk, wi2);
            }
        }
        for(var y3 = 0; y3 < F; y3++){                                 // buste et épée de la pose, recalés
            for(var x3 = 0; x3 < F; x3++){
                var px = x3 - best.dx, py = y3 - best.dy;
                if(!(jump ? poseUpperJump(px, py) : poseUpper(px, py))){ continue; }
                copy((y3 * F + x3) * 4, pose, (py * F + px) * 4);
            }
        }
        // saut : les jambes (pantalon) passent devant le bouclier de la pose, mais derrière l'épée
        if(jump){
            for(var ty = Math.max(0, legsFrom); ty < F; ty++){
                for(var tx = 0; tx < F; tx++){
                    var ti = (ty * F + tx) * 4;
                    if(walk[ti + 3] === 0 || BIG_STANCE_TROUSERS.indexOf(hexAt(walk, ti)) < 0){ continue; }
                    if(o[ti + 3] !== 0 && BIG_STANCE_SWORD.indexOf(hexAt(o, ti)) >= 0){ continue; }
                    copy(ti, walk, ti);
                }
            }
        }
        ctx.putImageData(out, f * F, 0);
    }
    scene.textures.addSpriteSheet('heroBigStance', canvas, { frameWidth: F, frameHeight: F });
}

// La traînée violette de l'attaque spéciale en l'air (frames 82 à 90) devient bleue comme les autres.
// Les pixels semi-transparents prennent la couleur bleue ; là où la traînée passe devant le personnage
// (pixels déjà mélangés), on remplace la part de violet par la même part de bleu.
var HERO_PURPLE_TRAIL = [0xAB, 0x47, 0xBC];
var HERO_BLUE_TRAIL = [0xAF, 0xBF, 0xFF];
var HERO_TRAIL_ALPHA = 147 / 255;
function recolorPurpleTrail(scene){
    var texture = scene.textures.get('hero');
    if(texture.customData.purpleTrailRecolored){ return; }
    var img = texture.getSourceImage();
    var canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    var cols = Math.floor(img.width / 170);
    for(var f = 82; f <= 90; f++){
        var x0 = (f % cols) * 170, y0 = Math.floor(f / cols) * 170;
        var pixels = ctx.getImageData(x0, y0, 170, 170);
        var d = pixels.data;
        for(var p = 0; p < d.length; p += 4){
            if(d[p + 3] === 0){ continue; }
            if(d[p + 3] < 255){
                // le canvas arrondit un peu les couleurs semi-transparentes : comparaison avec tolérance
                if(Math.abs(d[p] - HERO_PURPLE_TRAIL[0]) <= 8 && Math.abs(d[p + 1] - HERO_PURPLE_TRAIL[1]) <= 8 && Math.abs(d[p + 2] - HERO_PURPLE_TRAIL[2]) <= 8){
                    d[p] = HERO_BLUE_TRAIL[0]; d[p + 1] = HERO_BLUE_TRAIL[1]; d[p + 2] = HERO_BLUE_TRAIL[2];
                }
                continue;
            }
            // pixel opaque teinté de violet (teinte 280-300°, assez saturée) : la lame (262°) n'est pas touchée
            var r = d[p], g = d[p + 1], b = d[p + 2];
            var max = Math.max(r, g, b), min = Math.min(r, g, b);
            if(max !== b || max - min < 40){ continue; }
            var hue = 60 * (4 + (r - g) / (max - min));
            if(hue < 280 || hue > 300){ continue; }
            for(var k = 0; k < 3; k++){
                d[p + k] = Math.max(0, Math.min(255, Math.round(d[p + k] + HERO_TRAIL_ALPHA * (HERO_BLUE_TRAIL[k] - HERO_PURPLE_TRAIL[k]))));
            }
        }
        ctx.putImageData(pixels, x0, y0);
    }
    scene.textures.remove('hero');
    scene.textures.addSpriteSheet('hero', canvas, { frameWidth: 170, frameHeight: 170 });
    scene.textures.get('hero').customData.purpleTrailRecolored = true;
}

// AIDES ADAPTÉES AU CONTRÔLEUR
// controlHelp.png montre partout les touches du clavier ET les boutons de la manette. On en tire deux
// textures, 'controlHelp_key' et 'controlHelp_pad', aux mêmes numéros de frames, qui ne gardent que l'un des deux :
//  - frame 0 (grand panneau) : colonne KEYBOARD (x 0-84) ou colonne GAMEPAD (x 86-169, ramenée à gauche) ;
//  - bulles du tutoriel : on retire la bande GAMEPAD (rouge) ou KEYBOARD (bleue) et la bulle raccourcit ;
//  - lignes « press (X) or [J] ... » : on ne garde que l'icône du contrôleur, la ligne est recomposée.
var CONTROL_HELP_W = 501;
var CONTROL_HELP_BUBBLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 19];
var CONTROL_HELP_BUBBLE = { blueTop: 184, redTop: 201, redBottom: 216 };   // lignes des bandes dans les bulles
var CONTROL_HELP_PANEL = { keyEnd: 84, padStart: 86, padEnd: 169 };        // colonnes du grand panneau (frame 0)
var CONTROL_HELP_BLUE = [0x48, 0x72, 0xE8];
var CONTROL_HELP_RED = [0xF1, 0x5D, 0x70];
var CONTROL_HELP_GAP = 7;                                                  // écart entre deux mots d'une ligne
// segments [début, fin, rôle] : c = commun, pad = icône manette, key = touche clavier, or = « or »
var PROMPT_CONFIRM = [[326,357,'c'],[364,374,'pad'],[381,392,'or'],[399,409,'key'],[416,427,'c'],[434,483,'c']];
var CONTROL_HELP_PROMPTS = [
    { frames: [11],         y0: 222, y1: 232, bgCol: 242, align: 'center', segs: [[208,239,'c'],[246,256,'pad'],[263,274,'or'],[281,291,'key']] },
    { frames: [14],         y0: 283, y1: 304, bgCol: 54,  align: 'left',   segs: [[20,51,'c'],[58,68,'pad'],[75,86,'or'],[92,102,'key'],[110,121,'c'],[128,171,'c'],[178,183,'c'],[190,227,'c']] },
    { frames: [14, 15, 20], y0: 283, y1: 304, bgCol: 360, align: 'right',  segs: PROMPT_CONFIRM },
    { frames: [16],         y0: 144, y1: 156, bgCol: 392, align: 'center', segs: [[356,387,'c'],[394,404,'pad'],[411,422,'or'],[429,439,'key'],[446,463,'c'],[470,491,'c']] }
];

function buildControlHelpVariants(scene){
    if(scene.textures.exists('controlHelp_key')){ return; }              // déjà fait (redémarrage de la scène)
    var img = scene.textures.get('controlHelp').getSourceImage();
    var W = img.width, H = img.height, FW = CONTROL_HELP_W;
    ['key', 'pad'].forEach(function(device){
        var canvas = document.createElement('canvas');
        canvas.width = W; canvas.height = H;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        var s = ctx.getImageData(0, 0, W, H).data;                      // original (lecture)
        var out = ctx.getImageData(0, 0, W, H), d = out.data;            // résultat
        var copyPx = function(sx, sy, dx, dy){
            var i = (sy * W + sx) * 4, j = (dy * W + dx) * 4;
            d[j] = s[i]; d[j + 1] = s[i + 1]; d[j + 2] = s[i + 2]; d[j + 3] = s[i + 3];
        };
        var clearPx = function(x, y){ var j = (y * W + x) * 4; d[j] = d[j + 1] = d[j + 2] = d[j + 3] = 0; };
        var recolor = function(x, y, from, to){
            var j = (y * W + x) * 4;
            if(d[j + 3] > 0 && d[j] === from[0] && d[j + 1] === from[1] && d[j + 2] === from[2]){
                d[j] = to[0]; d[j + 1] = to[1]; d[j + 2] = to[2];
            }
        };

        // Bulles : on supprime la bande de l'autre contrôleur et on remonte le bas de la bulle
        var B = CONTROL_HELP_BUBBLE;
        CONTROL_HELP_BUBBLES.forEach(function(f){
            for(var x = f * FW; x < (f + 1) * FW; x++){
                var y, sy;
                if(device === 'key'){
                    copyPx(x, B.redBottom, x, B.redTop);                // bas arrondi de la bande, en bleu
                    recolor(x, B.redTop, CONTROL_HELP_RED, CONTROL_HELP_BLUE);
                    for(y = B.redTop + 1; y < H; y++){
                        sy = y + (B.redBottom - B.redTop);
                        if(sy < H){ copyPx(x, sy, x, y); }else{ clearPx(x, y); }
                    }
                }else{
                    recolor(x, B.blueTop, CONTROL_HELP_BLUE, CONTROL_HELP_RED);   // haut arrondi de la bande, en rouge
                    for(y = B.blueTop + 1; y < H; y++){
                        sy = y + (B.redTop - B.blueTop - 1);
                        if(sy < H){ copyPx(x, sy, x, y); }else{ clearPx(x, y); }
                    }
                }
            }
        });

        // Grand panneau (frame 0) : une seule colonne, calée à gauche
        var P = CONTROL_HELP_PANEL;
        for(var py = 0; py < H; py++){
            for(var px = 0; px < FW; px++){
                if(device === 'key'){
                    if(px > P.keyEnd){ clearPx(px, py); }
                }else{
                    var from = px + P.padStart;
                    if(from <= P.padEnd){ copyPx(from, py, px, py); }else{ clearPx(px, py); }
                }
            }
        }

        // Lignes « press ... or ... » : on garde les mots communs et l'icône du contrôleur
        CONTROL_HELP_PROMPTS.forEach(function(line){
            var kept = line.segs.filter(function(seg){ return seg[2] === 'c' || seg[2] === device; });
            var first = line.segs[0][0], last = line.segs[line.segs.length - 1][1];
            var total = CONTROL_HELP_GAP * (kept.length - 1);
            kept.forEach(function(seg){ total += seg[1] - seg[0] + 1; });
            var start = line.align === 'left' ? first
                      : line.align === 'right' ? last - total + 1
                      : Math.round((first + last + 1 - total) / 2);
            line.frames.forEach(function(f){
                var fx = f * FW, x, y;
                for(y = line.y0; y <= line.y1; y++){                    // efface la ligne (fond copié d'une colonne vide)
                    for(x = first; x <= last; x++){ copyPx(fx + line.bgCol, y, fx + x, y); }
                }
                var cx = start;
                kept.forEach(function(seg){
                    for(y = line.y0; y <= line.y1; y++){
                        for(x = seg[0]; x <= seg[1]; x++){ copyPx(fx + x, y, fx + cx + (x - seg[0]), y); }
                    }
                    cx += seg[1] - seg[0] + 1 + CONTROL_HELP_GAP;
                });
            });
        });

        ctx.putImageData(out, 0, 0);
        scene.textures.addSpriteSheet('controlHelp_' + device, canvas, { frameWidth: FW, frameHeight: H });
        if(device === 'key'){
            keyHelpCanvas = canvas;
            keyHelpBase = out;                                          // version clavier, touches par défaut
            keyHelpCaps = findKeycaps(out.data, W, H);
        }
    });
    refreshKeyHelpGlyphs();
}

// TOUCHES DESSINÉES DANS LES AIDES : chaque touche (fond EEEEEE, lettre 5x5) est reconnue par sa lettre
// d'origine, qui donne son action ; on y redessine la lettre de la touche choisie par le joueur.
var keyHelpCanvas = null, keyHelpBase = null, keyHelpCaps = [];
var KEYCAP_FACE = [0xEE, 0xEE, 0xEE];
var KEYCAP_INK = [0x61, 0x62, 0x65];
var KEYCAP_GLYPH_COLORS = ['616265', '57585B', '3D3D3D'];
var KEYCAP_FRAMES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16, 19, 20];
// Lettres d'origine (motif de la touche, lignes séparées par |) -> lettre
var KEYCAP_TEMPLATES = {
    '.........|..xxxxx..|.....x...|....x....|...x.....|..xxxxx..|.........': 'Z',
    '........|..xxx...|.x...x..|.x...x..|.x.x.x..|..xxx...|.....x..': 'Q',
    '.........|...xxx...|..x...x..|..x...x..|..x.x.x..|...xxx...|......x..': 'Q',
    '........|..xxxx..|.x......|..xxx...|.....x..|.xxxx...|........': 'S',
    '.........|...xxxx..|..x......|...xxx...|......x..|..xxxx...|.........': 'S',
    '........|.xxxx...|.x...x..|.x...x..|.x...x..|.xxxx...|........': 'D',
    '.........|..xxxx...|..x...x..|..x...x..|..x...x..|..xxxx...|.........': 'D',
    '.........|...xxxx..|.....x...|.....x...|..x..x...|...xx....|.........': 'J',
    '.........|...xxx...|....x....|....x....|....x....|...xxx...|.........': 'I',
    'x.......x|...xxx...|....x....|....x....|....x....|....x....|...xxx...|.........': 'I',
    '........|..x..x..|..x.x...|..xx....|..x.x...|..x..x..|........': 'K'
};
var KEYCAP_LETTER_ACTION = { Z: 'UP', Q: 'LEFT', S: 'DOWN', D: 'RIGHT', J: 'ATTACK', I: 'GUARD', K: 'POTION' };
// Police 5x5 dans le style des touches d'origine
var KEY_GLYPHS = {
    A: '.xxx.|x...x|xxxxx|x...x|x...x', B: 'xxxx.|x...x|xxxx.|x...x|xxxx.', C: '.xxxx|x....|x....|x....|.xxxx',
    D: 'xxxx.|x...x|x...x|x...x|xxxx.', E: 'xxxxx|x....|xxxx.|x....|xxxxx', F: 'xxxxx|x....|xxxx.|x....|x....',
    G: '.xxxx|x....|x..xx|x...x|.xxx.', H: 'x...x|x...x|xxxxx|x...x|x...x', I: '.xxx.|..x..|..x..|..x..|.xxx.',
    J: '.xxxx|...x.|...x.|x..x.|.xx..', K: 'x..x.|x.x..|xx...|x.x..|x..x.', L: 'x....|x....|x....|x....|xxxxx',
    M: 'x...x|xx.xx|x.x.x|x...x|x...x', N: 'x...x|xx..x|x.x.x|x..xx|x...x', O: '.xxx.|x...x|x...x|x...x|.xxx.',
    P: 'xxxx.|x...x|xxxx.|x....|x....', Q: '.xxx.|x...x|x.x.x|x..x.|.xx.x', R: 'xxxx.|x...x|xxxx.|x..x.|x...x',
    S: '.xxxx|x....|.xxx.|....x|xxxx.', T: 'xxxxx|..x..|..x..|..x..|..x..', U: 'x...x|x...x|x...x|x...x|.xxx.',
    V: 'x...x|x...x|x...x|.x.x.|..x..', W: 'x...x|x...x|x.x.x|xx.xx|x...x', X: 'x...x|.x.x.|..x..|.x.x.|x...x',
    Y: 'x...x|.x.x.|..x..|..x..|..x..', Z: 'xxxxx|...x.|..x..|.x...|xxxxx',
    '0': '.xxx.|x..xx|x.x.x|xx..x|.xxx.', '1': '..x..|.xx..|..x..|..x..|.xxx.', '2': 'xxxx.|....x|.xxx.|x....|xxxxx',
    '3': 'xxxx.|....x|.xxx.|....x|xxxx.', '4': 'x..x.|x..x.|xxxxx|...x.|...x.', '5': 'xxxxx|x....|xxxx.|....x|xxxx.',
    '6': '.xxx.|x....|xxxx.|x...x|.xxx.', '7': 'xxxxx|....x|...x.|..x..|..x..', '8': '.xxx.|x...x|.xxx.|x...x|.xxx.',
    '9': '.xxx.|x...x|.xxxx|....x|.xxx.',
    LEFT: '..x..|.x...|xxxxx|.x...|..x..', RIGHT: '..x..|...x.|xxxxx|...x.|..x..',
    UP: '..x..|.xxx.|x.x.x|..x..|..x..', DOWN: '..x..|..x..|x.x.x|.xxx.|..x..',
    SPACE: '.....|.....|.....|x...x|xxxxx', SHIFT: '..x..|.x.x.|x...x|.x.x.|.xxx.', ENTER: '....x|....x|..x.x|.xxxx|..x..',
    ',': '.....|.....|.....|..x..|.x...', '.': '.....|.....|.....|.....|..x..', ';': '.....|..x..|.....|..x..|.x...',
    '/': '....x|...x.|..x..|.x...|x....', '-': '.....|.....|xxxxx|.....|.....', '?': '.xxx.|x...x|..xx.|.....|..x..'
};
function keyGlyphFor(code){
    if(code >= 65 && code <= 90){ return KEY_GLYPHS[String.fromCharCode(code)]; }
    if(code >= 48 && code <= 57){ return KEY_GLYPHS[String(code - 48)]; }
    if(code >= 96 && code <= 105){ return KEY_GLYPHS[String(code - 96)]; }
    var named = { 37: 'LEFT', 38: 'UP', 39: 'RIGHT', 40: 'DOWN', 32: 'SPACE', 16: 'SHIFT', 13: 'ENTER',
                  188: ',', 190: '.', 59: ';', 186: ';', 191: '/', 189: '-', 173: '-' };
    return KEY_GLYPHS[named[code]] || KEY_GLYPHS['?'];
}

function findKeycaps(d, W, H){
    var FW = CONTROL_HELP_W, caps = [];
    var isFace = function(x, y){ var i = (y * W + x) * 4; return d[i] === 0xEE && d[i + 1] === 0xEE && d[i + 2] === 0xEE && d[i + 3] >= 200; };
    KEYCAP_FRAMES.forEach(function(f){
        var seen = new Uint8Array(FW * H);
        for(var y = 0; y < H; y++){
            for(var x = 0; x < FW; x++){
                if(seen[y * FW + x] || !isFace(f * FW + x, y)){ continue; }
                var stack = [[x, y]], x0 = x, x1 = x, y0 = y, y1 = y;
                seen[y * FW + x] = 1;
                while(stack.length){
                    var p = stack.pop();
                    x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
                    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function(o){
                        var nx = p[0] + o[0], ny = p[1] + o[1];
                        if(nx < 0 || ny < 0 || nx >= FW || ny >= H || seen[ny * FW + nx] || !isFace(f * FW + nx, ny)){ return; }
                        seen[ny * FW + nx] = 1;
                        stack.push([nx, ny]);
                    });
                }
                var rows = [];
                for(var gy = y0; gy <= y1; gy++){
                    var r = '';
                    for(var gx = x0; gx <= x1; gx++){ r += isFace(f * FW + gx, gy) ? '.' : 'x'; }
                    rows.push(r);
                }
                var letter = KEYCAP_TEMPLATES[rows.join('|')];
                if(letter){ caps.push({ x0: f * FW + x0, y0: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, action: KEYCAP_LETTER_ACTION[letter] }); }
            }
        }
    });
    return caps;
}

// Redessine les lettres des touches dans la texture 'controlHelp_key' selon keyBindings
function refreshKeyHelpGlyphs(){
    if(!keyHelpCanvas || !game.textures.exists('controlHelp_key')){ return; }
    var W = keyHelpCanvas.width;
    var ctx = keyHelpCanvas.getContext('2d');
    var img = new ImageData(new Uint8ClampedArray(keyHelpBase.data), keyHelpBase.width, keyHelpBase.height);
    var d = img.data;
    var setPx = function(x, y, rgb){ var i = (y * W + x) * 4; d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255; };
    keyHelpCaps.forEach(function(cap){
        var ink = KEYCAP_INK;
        for(var y = cap.y0; y < cap.y0 + cap.h; y++){               // efface la lettre d'origine (garde les coins)
            for(var x = cap.x0; x < cap.x0 + cap.w; x++){
                var i = (y * W + x) * 4;
                var hex = ((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).toUpperCase().padStart(6, '0');
                if(KEYCAP_GLYPH_COLORS.indexOf(hex) >= 0){
                    if(hex === '3D3D3D'){ ink = [0x3D, 0x3D, 0x3D]; }
                    setPx(x, y, KEYCAP_FACE);
                }
            }
        }
        var glyph = keyGlyphFor(keyBindings[cap.action][0]).split('|');
        var gx = cap.x0 + Math.floor((cap.w - 5) / 2);
        var gy = cap.y0 + 1 + Math.floor((cap.h - 2 - 5) / 2);
        for(var r = 0; r < 5; r++){
            for(var c = 0; c < 5; c++){ if(glyph[r][c] === 'x'){ setPx(gx + c, gy + r, ink); } }
        }
    });
    ctx.putImageData(img, 0, 0);
    game.textures.get('controlHelp_key').source[0].update();             // renvoie l'image au GPU
}

// L'animation de l'écran titre utilise 'controlHelp' : à chaque frame, on reprend la même frame dans la
// version du dernier contrôleur utilisé
function applyControlHelpDevice(){
    if(!controlHelp || !controlHelp.active){ return; }
    var wanted = inputDevice === 'gamepad' ? 'controlHelp_pad' : 'controlHelp_key';
    if(controlHelp.texture.key !== wanted){ controlHelp.setTexture(wanted, controlHelp.frame.name); }
}

// Touche 0 (mode admin) : bascule l'épée massive ; la course n'est alors plus valable pour le TIME ATTACK
function toggleBigSword(){
    if(!adminMode){ return; }
    setBigSword(!bigSword);
    if(bigSword){ invalidateRun(); }
}

function setBigSword(on){
    bigSword = on;
    if(bigSword){
        colideATK.setSize(BIG_SWORD_HITBOX.w, BIG_SWORD_HITBOX.h);
        colideATK.body.setSize(BIG_SWORD_HITBOX.w, BIG_SWORD_HITBOX.h);
    }else{
        colideATK.setSize(100, 100);
        colideATK.body.setSize(100, 100);
        if(player.texture.key === 'heroBig' || player.texture.key === 'heroBigStance'){ player.setTexture('hero', player.frame.name); }
    }
}

// Transforme un ennemi en ennemi doré : texture dorée, paillettes, plus rapide et plus résistant
function makeGolden(enemy){
    enemy.setData('golden', true);
    enemy.setData('speedMul', GOLDEN_MOVE_SPEED);
    enemy.setData('health', enemy.data.list.health * GOLDEN_HEALTH_MULT);
    enemy.anims.timeScale = GOLDEN_ANIM_SPEED;
    enemy.setTexture('enemyGolden', enemy.frame.name);

    // aura dorée, comme l'aura rouge du joueur en rage mode (même animation, même opacité)
    var aura = currentScene.add.sprite(enemy.x + GOLDEN_AURA_OFFSET.x, enemy.y + GOLDEN_AURA_OFFSET.y, 'sealGolden', 40)
        .setScale(2).setAlpha(0.5).setDepth(enemy.depth);
    aura.anims.play('rageGolden', true);
    enemy.setData('aura', aura);
    enemy.once('destroy', function(){ aura.destroy(); });

    var sparkles = currentScene.add.particles('hitSpark').setDepth(1);    // paillettes qui montent autour de lui
    sparkles.createEmitter({
        follow: enemy,
        followOffset: { y: -20 },
        frequency: 90,
        lifespan: 600,
        speedX: { min: -30, max: 30 },
        speedY: { min: -90, max: -40 },
        scale: { start: 1.2, end: 0 },
        alpha: { start: 0.9, end: 0 },
        tint: [PALETTE.gold, PALETTE.white, PALETTE.goldWarm],
        blendMode: 'ADD',
        emitZone: { source: new Phaser.Geom.Rectangle(-25, -50, 50, 100) },
    });
    enemy.once('destroy', function(){ sparkles.destroy(); });
}

function enemyStand(enmy1){                                                                             // enemy stance
    enmy1.setVelocityX(0);
    enmy1.data.list.EnemyIsAttack = true

}

// Marche de l'ennemi : à l'endroit quand il avance, à l'envers quand il recule (en faisant face au joueur).
// play(key, true) / playReverse(key, true) ne changent pas le sens si la même animation tourne déjà : on vérifie ici.
function playEnemyWalk(enemy, reverse){
    var key = 'walk' + enemy.data.list.type;
    var a = enemy.anims;
    if(a.isPlaying && a.currentAnim && a.currentAnim.key === key && a.inReverse === reverse){ return; }
    if(reverse){ a.playReverse(key); }else{ a.play(key); }
}
// Nombre d'images déjà jouées dans l'animation en cours (1 = première), quel que soit le sens
function animProgress(sprite){
    var index = sprite.anims.currentFrame.index;
    return sprite.anims.inReverse ? sprite.anims.currentAnim.frames.length - index + 1 : index;
}

function enemyWalkFront(enemy1,target,game){                                                            // enemy Walk
enemy1.setBounce(0, 0)
    if(enemy1.data.list.type != 'box'){
        var animsName = 'walk'+enemy1.data.list.type;

        playEnemyWalk(enemy1, false);

        if(GameOver === false){
            setAnimListener(enemy1, 'walkFront', ()=>{
                if(animsName === enemy1.anims.currentAnim.key){
                        game.physics.moveToObject(enemy1, target, enemy1.data.list.randomValue * (enemy1.data.list.speedMul || 1));
                        enemy1.setVelocityY(300);
                        if(enemy1.body.velocity.x != 0){    //flip enemy
                            if(enemy1.body.velocity.x < 0){
                                enemy1.flipX = false;
                            }else{enemy1.flipX = true;}
                        }
                    }
                })
        }else{
            game.physics.moveToObject(enemy1, target, 0);
        }
    }else{}    
}

function enemyWalkBack(enemy1,target,game){                                                                // enemy walkBack

    enemy1.setBounce(0, 0)
    var animsName = 'walk'+enemy1.data.list.type;
    playEnemyWalk(enemy1, true);                                    // il recule : marche à l'envers

    game.physics.moveToObject(enemy1, target, - (enemy1.data.list.randomValue * (enemy1.data.list.speedMul || 1)));
    enemy1.data.list.AttackIsFinish = false
    enemy1.setVelocityY(400);

    setAnimListener(enemy1, 'walkBack', ()=>{
        if('walkRunMan' === enemy1.anims.currentAnim.key){
            if(animProgress(enemy1) < 10){
                enemy1.data.list.CounterMove = 2
            }
        }
        if(animsName === enemy1.anims.currentAnim.key){
            if(animProgress(enemy1) >= 4){                          // 4 images jouées (à l'envers)
                enemy1.data.list.CounterMove = 0 // ou 2 ?
                enemy1.data.list.AttackIsFinish = true
            }
        }
    });
    if(enemy1.body.velocity.x != 0){    //flip enemy
        if(enemy1.body.velocity.x < 0){
            enemy1.flipX = true;
        }else{enemy1.flipX = false;}
    }
}

// FENÊTRE D'ATTAQUE DES ENNEMIS, réglée sur l'animation (et non plus sur une minuterie réelle) :
// la hitbox s'ouvre à une image et se referme quand l'animation atteint 'closeFrame'. Pendant un hit-stop
// ou une pause, elle reste figée avec l'animation : un coup échangé au même moment n'est plus perdu.
// Si l'attaque est interrompue (recul, mort...), la hitbox se referme aussi.
function openEnemyHitbox(enemy, w, h, closeFrame){
    enemy.data.list.AtkCollide = true;
    enemy.setSize(w, h);
    enemy.data.list.hitboxWindow = { anim: enemy.anims.currentAnim.key, closeFrame: closeFrame };
}
function closeEnemyHitbox(enemy){
    enemy.data.list.hitboxWindow = null;
    enemy.data.list.AtkCollide = false;
    if(enemy.data.list.type === 'Boss'){ enemy.setSize(30, 73); }
    else { enemy.setSize(24, 56); }
}
// Appelée à chaque image pour chaque ennemi (update)
function updateEnemyHitbox(enemy){
    var win = enemy.data.list.hitboxWindow;
    if(win){
        var anim = enemy.anims.currentAnim;
        if(!anim || anim.key !== win.anim || !enemy.anims.isPlaying ||
           enemy.anims.currentFrame.index >= win.closeFrame){
            closeEnemyHitbox(enemy);
        }
    }
    if(adminMode && enemy.body){                                    // mode admin : coup actif en rouge
        enemy.body.debugBodyColor = enemy.data.list.AtkCollide ? 0xff0000 : 0xff00ff;
    }
}

function enemyAttack(enemyone, currentArrow){
    enemyone.setVelocityX(0);
    enemyCanDie = true
    var animsName = 'attack'+enemyone.data.list.type;
    enemyone.anims.play(animsName,true)

    setAnimListener(enemyone, 'attack', ()=>{                                                                // attack enemy1
        if('attackEnemy1' === enemyone.anims.currentAnim.key){
            if(enemyone.anims.currentFrame.index >= 4 &&
                enemyone.anims.currentFrame.index <= 6){
                    enemyone.setVelocityX(enemyone.flipX ? 200 : -200);
            }
            if(enemyone.anims.currentFrame.index === 5){
                openEnemyHitbox(enemyone, 50, 56, 6);                       // 1 image (66 ms)
                if(enemyone.flipX === true){
                    enemyone.setOffset(75, 56)
                }
                if(enemyone.flipX === false){
                    enemyone.setOffset(45, 56)
                }
            }
            if(enemyone.anims.currentFrame.index >= 12){ 
                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackSpearMan' === enemyone.anims.currentAnim.key){
            if(enemyone.anims.currentFrame.index === 5){
                openEnemyHitbox(enemyone, 60, 26, 6);                       // 1 image (66 ms)
                if(enemyone.flipX === true){
                    enemyone.setOffset(115, 90)
                }
                if(enemyone.flipX === false){
                    enemyone.setOffset(15, 90)
                }
            }
            if(enemyone.anims.currentFrame.index >= 12){ 
                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackPoleAxe' === enemyone.anims.currentAnim.key){                                              //attack PoleAxe

            if(enemyone.anims.currentFrame.index > 5 && enemyone.anims.currentFrame.index <= 12){
                enemyone.data.list.IsInvulnerable = true
            }
            if(enemyone.anims.currentFrame.index === 12 ){
                openEnemyHitbox(enemyone, 140, 56, 14);                     // 2 images (133 ms)
            }
            if(enemyone.anims.currentFrame.index >= 15){
                    enemyone.data.list.IsInvulnerable = false
            }
            if(enemyone.anims.currentFrame.index === 21 ){
                openEnemyHitbox(enemyone, 180, 56, 23);                     // 2 images (133 ms)
            }

            if(enemyone.anims.currentFrame.index >= 28){ 
                enemyone.data.list.IsInvulnerable = false
                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackRunMan' === enemyone.anims.currentAnim.key){                                              //attack RunMan
            if(enemyone.anims.currentFrame.index === 3 ){
                openEnemyHitbox(enemyone, 90, 56, 5);                       // 2 images (200 ms : image à 10 i/s)
            }
            if(enemyone.anims.currentFrame.index < 5 ){
                enemyone.setVelocityX(enemyone.flipX ? 600 : -600);
            }
            if(enemyone.anims.currentFrame.index === 8 ){
                openEnemyHitbox(enemyone, 90, 56, 10);                      // 2 images (200 ms)
            }
            if(enemyone.anims.currentFrame.index >= 12){ 
                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackCrossBow' === enemyone.anims.currentAnim.key){                                              //attack CrossBow
            if(enemyone.anims.currentFrame.index === 9)
                {
                    createArrow(enemyone);
                }
        }
        if('attackAssassin' === enemyone.anims.currentAnim.key){                                              //attack Assassin
            if(enemyone.anims.currentFrame.index < 10)
                {
                    enemyone.setVelocityX(enemyone.flipX ? 200 : -200);
                }
            if(enemyone.anims.currentFrame.index === 4){
                openEnemyHitbox(enemyone, 100, 56, 5);                      // 1 image (100 ms)
            }
            if(enemyone.anims.currentFrame.index >= 12){ 
                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackBoss' === enemyone.anims.currentAnim.key){                                              //attack Boss
            if(enemyone.anims.currentFrame.index === 6){
                openEnemyHitbox(enemyone, 160, 73, 7);                      // 1 image (100 ms)
            }
            if(enemyone.anims.currentFrame.index === 14){
                enemyone.data.list.IsInvulnerable = false
                openEnemyHitbox(enemyone, 170, 73, 15);                     // 1 image (100 ms)
            }
            if(enemyone.anims.currentFrame.index <= 4){ 
                enemyone.data.list.IsInvulnerable = true
            }
            if(enemyone.anims.currentFrame.index >= 17){ 
                enemyone.data.list.IsInvulnerable = false

                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }


    });
}
function enemyAttackTwo(enemyone){
    enemyone.setVelocityX(0);
    var animsName = 'attackTwo'+enemyone.data.list.type;

    enemyone.anims.play(animsName,true)

    setAnimListener(enemyone, 'attackTwo', ()=>{                                                                
        if('attackTwoAssassin' === enemyone.anims.currentAnim.key){
            if(enemyone.anims.currentFrame.index <= 5){
                enemyone.setVelocityY(-400); 
            }
            if(enemyone.anims.currentFrame.index >= 8 ){
                enemyone.setVelocityY(800); 
            }
            if(enemyone.anims.currentFrame.index >= 6 &&
            enemyone.anims.currentFrame.index <= 7 ){

                enemyone.setVelocityY(0); 
            }
            if(enemyone.anims.currentFrame.index == 8 ){
                openEnemyHitbox(enemyone, 100, 56, 9);                      // 1 image (125 ms : 8 i/s)
            }
            if(enemyone.anims.currentFrame.index <= 10 ){
                    enemyone.setVelocityX(enemyone.flipX ? 800 : -800);
            }
            if(enemyone.anims.currentFrame.index >= 11 ){ 
                enemyone.data.list.CounterMove = 0 
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackTwoBoss' === enemyone.anims.currentAnim.key){
            if(enemyone.anims.currentFrame.index <= 9){
                enemyone.setVelocityY(-800); 
                enemyone.data.list.IsInvulnerable = true
            }
            if(enemyone.anims.currentFrame.index >= 10 ){
                enemyone.setVelocityY(1800); 
            }

            if(enemyone.anims.currentFrame.index >= 11 ){
                enemyone.data.list.AtkCollide = true

                enemyone.setSize(100,73)
            }
            if(enemyone.anims.currentFrame.index <= 10 ){
                    enemyone.setVelocityX(enemyone.flipX ? 1600 : -1600);
            }
            if(enemyone.anims.currentFrame.index >= 16 ){
                enemyone.data.list.AtkCollide = false
                enemyone.setSize(30,73)

            }
            if(enemyone.anims.currentFrame.index === 15 ){
                cameraPlayer.shakeEffect.intensity.x = 0.001
                cameraPlayer.shakeEffect.intensity.y = 0.001
                cameraPlayer.shakeEffect.duration = 200
                cameraPlayer.shakeEffect.isRunning = true
            }
            if(enemyone.anims.currentFrame.index >= 22 ){ 
                enemyone.data.list.CounterMove = 0 
                enemyone.data.list.AttackIsFinish = true
                enemyone.data.list.IsInvulnerable = false
                cameraPlayer.shakeEffect.progress = 0                                                   //shaker camera reset
                cameraPlayer.shakeEffect._elapsed = 0
            }
        }
    });
}

function createArrow(enemy){                                                                             // call Arrow 
    var currentArrow = null;

    for(var i = 0; i < Arrow.children.entries.length; i++)
    {
            currentArrow = Arrow.children.entries[i];
            break;
    }

    if(currentArrow != null)
    {
        currentArrow.setY(enemy.y - 24)  

        if(enemy.flipX === true)
        {
            currentArrow.flipX = true;
            currentArrow.setX(enemy.x + 35)
            currentArrow.setVelocityX(300)
        }
        else
        {
            currentArrow.flipX = false;
            currentArrow.setX(enemy.x - 35) 
            currentArrow.setVelocityX(-300)
        }
    }
}


// BORD D'UN PRÉCIPICE : un ennemi au sol qui marche, recule ou attaque s'arrête au bord du vide (ou de l'eau).
// On regarde juste devant ses pieds, dans le sens où il va, en descendant : la première tuile trouvée décide.
// Sol (Ground / CrossGround) : il continue (une marche ou une plateforme plus basse, il peut en descendre).
// Eau mortelle (DieTiles), ou rien jusqu'à LEDGE_DEPTH px : précipice, il s'arrête.
var LEDGE_DEPTH = 432;              // 6 tuiles
var LEDGE_STATES = [1, 2, 5];       // marche vers le joueur, attaque, recule
function tileKindAt(x, y){
    var tile = dieLayer && dieLayer.getTileAtWorldXY(x, y);
    if(tile && tile.collides){ return 'die'; }
    var layers = [groundLayer, CrossPlatform];
    for(var i = 0; i < layers.length; i++){
        tile = layers[i] && layers[i].getTileAtWorldXY(x, y);
        if(tile && tile.collides){ return 'ground'; }
    }
    return null;
}
function groundAhead(enemy, dir){
    var b = enemy.body;
    var x = b.center.x + dir * (b.halfWidth + 6);
    for(var dy = 8; dy <= LEDGE_DEPTH; dy += 24){
        var kind = tileKindAt(x, b.bottom + dy);
        if(kind){ return kind === 'ground'; }
    }
    return false;
}
// Arrivé au bord en marchant vers le joueur : il recule de quelques pas (en lui faisant face), puis attend
// en garde avant de pouvoir revenir (sinon il ferait des allers-retours sans fin). Une attaque l'interrompt.
var LEDGE_RETREAT_DIST = 100;       // distance du recul (px)
var LEDGE_RETREAT_MS = 1500;        // durée maximale du recul
var LEDGE_WAIT_MS = 1500;           // attente en garde après le recul
var LEDGE_RETREAT_MIN_SPEED = 90;   // px/s (les ennemis les plus lents reculent quand même)
function enemyStance(enemy){
    var stance = 'stance' + enemy.data.list.type;
    if(enemy.scene.anims.exists(stance)){ enemy.anims.play(stance, true); }
}
function ledgeRetreat(enemy){       // renvoie true tant que le recul ou l'attente est en cours
    var d = enemy.data.list;
    if(!d.ledgeWaitUntil || nowTime >= d.ledgeWaitUntil){ return false; }
    if(d.CounterMove !== 1){ d.ledgeRetreatUntil = 0; d.ledgeWaitUntil = 0; return false; }   // il attaque, recule...
    var back = -d.ledgeDir;
    var retreated = (enemy.x - d.ledgeEdgeX) * back;               // distance déjà parcourue depuis le bord
    if(nowTime < d.ledgeRetreatUntil && retreated < LEDGE_RETREAT_DIST && groundAhead(enemy, back)){
        var speed = Math.max(LEDGE_RETREAT_MIN_SPEED, d.randomValue * (d.speedMul || 1));
        enemy.setVelocityX(back * speed);
        playEnemyWalk(enemy, true);                                 // recule face au précipice : marche à l'envers
    }else{
        if(d.ledgeRetreatUntil !== 0){                              // recul terminé : attente en garde
            d.ledgeRetreatUntil = 0;
            d.ledgeWaitUntil = nowTime + LEDGE_WAIT_MS;
        }
        enemy.setVelocityX(0);
        enemyStance(enemy);
    }
    enemy.flipX = d.ledgeDir > 0;                                   // toujours tourné vers le précipice (le joueur)
    return true;
}

// À appeler après l'IA de l'ennemi : bloque le pas de trop. Renvoie true s'il est arrêté au bord.
function enemyAtLedge(enemy){
    var d = enemy.data.list;
    var b = enemy.body;
    if(!b || d.health <= 0 || LEDGE_STATES.indexOf(d.CounterMove) === -1 || !(b.blocked.down || b.touching.down)){
        d.ledgeX = null;
        d.ledgeWaitUntil = 0;
        return false;
    }
    if(ledgeRetreat(enemy)){ d.ledgeX = null; return true; }
    var vx = b.velocity.x;
    if(vx !== 0){
        var dir = vx > 0 ? 1 : -1;
        if(groundAhead(enemy, dir)){ d.ledgeX = null; d.ledgeDir = 0; return false; }
        // précipice devant : pas un pixel de plus (la vitesse est remise à chaque image d'animation,
        // on ramène donc aussi la position au bord si un pas a été fait entre-temps)
        if(d.ledgeX == null || d.ledgeDir !== dir){ d.ledgeX = enemy.x; d.ledgeDir = dir; }
        else if((enemy.x - d.ledgeX) * dir > 0){ enemy.x = d.ledgeX; }
        enemy.setVelocityX(0);
        if(d.CounterMove === 1){                                    // il marchait vers le joueur : quelques pas en arrière
            d.ledgeEdgeX = enemy.x;
            d.ledgeRetreatUntil = nowTime + LEDGE_RETREAT_MS;
            d.ledgeWaitUntil = d.ledgeRetreatUntil + LEDGE_WAIT_MS;
            ledgeRetreat(enemy);
            return true;
        }
    }else if(d.ledgeX == null){
        return false;                                               // immobile, loin d'un bord
    }else if(d.CounterMove === 1 || d.CounterMove === 5){
        // immobile au bord, mais il veut repartir du côté où il y a du sol (vers le joueur, ou en reculant) :
        // on le laisse marcher (sa vitesse n'est donnée qu'au changement d'image de la marche ; la garde
        // relancée à chaque image l'en empêchait et il restait figé)
        var towardPlayer = player.x >= enemy.x ? 1 : -1;
        var wanted = d.CounterMove === 1 ? towardPlayer : -towardPlayer;
        if(groundAhead(enemy, wanted)){ d.ledgeX = null; d.ledgeDir = 0; return false; }
    }
    if(d.CounterMove === 5){                                        // il reculait : le recul s'arrête au bord
        d.CounterMove = 0;                                          // (sinon enemyWalkBack relançait la marche à chaque
        d.AttackIsFinish = true;                                    //  image et l'animation restait figée)
    }
    if(d.CounterMove !== 2){ enemyStance(enemy); }                  // en marche : pose de garde, pas de marche sur place
    return true;
}

// CHUTE D'UNE PLATEFORME : un ennemi libre (debout, qui marche ou recule) qui tombe joue sa pose en l'air.
// Renvoie true tant qu'il tombe : son IA attend alors l'atterrissage (il garde son élan horizontal).
var ENEMY_AIR_FRAMES = {
    Enemy1: [15, 16], CrossBow: [122, 123], PoleAxe: [82, 83],
    SpearMan: [58, 59], Assassin: [42, 43], RunMan: [100, 101],
};
var ENEMY_FALL_MIN_VY = 120;        // vitesse de chute à partir de laquelle on considère qu'il tombe (px/s)
var ENEMY_FALL_STATES = [0, 1, 5];  // debout, marche vers le joueur, recule
function enemyFalling(enemy){
    var d = enemy.data.list;
    var body = enemy.body;
    var falling = !!(body && ENEMY_AIR_FRAMES[d.type] && d.health > 0 &&
        ENEMY_FALL_STATES.indexOf(d.CounterMove) !== -1 &&
        !body.blocked.down && !body.touching.down && body.velocity.y > ENEMY_FALL_MIN_VY);
    if(falling && !d.falling){ enemy.anims.play('air' + d.type, true); }
    d.falling = falling;
    return falling;
}
function enemyKnockBack(enmy){
enmy.setVelocityX(0);
if(enmy.data.list.type != 'box'){
    if(player.data.list.Eject === 0){                                                                           // knock back enemy                                             

            enmy.data.list.EnemyIsAttack = false;
            var animsName = 'knockback'+enmy.data.list.type
            enmy.anims.play(animsName,true);
                setAnimListener(enmy, 'knockback', ()=>{
                    if(animsName === enmy.anims.currentAnim.key){

                        if(enmy.anims.currentFrame.index <= 3){

                            enmy.setVelocityX(0);
                        }
                        if(enmy.anims.currentFrame.index >= 5){ 
                                enmy.data.list.CounterMove = 0

                            enmy.data.list.AttackIsFinish = true
                        }
                    }
                });

    }else if(player.data.list.Eject === 1){                                                                    // eject enemy
        enmy.data.list.EnemyIsAttack = false;
        var animsName2 = 'eject'+enmy.data.list.type
        enmy.anims.play(animsName2,true);

        enmy.data.list.CounterMove = 77;

            setAnimListener(enmy, 'eject', ()=>{
                if(animsName2 === enmy.anims.currentAnim.key){
                    holdLandingPose(enmy);                                  // pose au sol seulement une fois au sol
                    if(enmy.anims.currentFrame.index <= 3){
                        enmy.setVelocityX(enmy.flipX ? -200 : 200);
                        enmy.setVelocityY(-300)

                    }
                    if(enmy.anims.currentFrame.index === 5){
                        enmy.setVelocityX(enmy.flipX ? -100 : 100);
                        enmy.setVelocityY(-200)
                    }
                    if(enmy.anims.currentFrame.index >= 6 &&
                        enmy.anims.currentFrame.index <= 7){
                            enmy.setVelocityX(enmy.flipX ? -200 : 200);
                            enmy.setVelocityY(0)
                        }
                        if(enmy.anims.currentFrame.index >= 8 &&
                            enmy.anims.currentFrame.index <= 10){
                                enmy.setVelocityX(enmy.flipX ? -100 : 100);
                                enmy.setVelocityY(250)
                                enmy.setBounce(0.5,0.5)
                        }
                    if(enmy.anims.currentFrame.index >= 11){
                        enmy.setVelocityX(0)
                        enmy.setBounce(0,0)  
                    }

                    if(enmy.anims.currentFrame.index >= 20 &&
                        enmy.body.velocity.y === 0){ 

                        enmy.data.list.AttackIsFinish = true
                        enmy.setVelocityX(0)

                            if(enmy.data.list.type === 'CrossBow'){
                                enmy.data.list.CounterMove = 2

                            }else{
                                enmy.data.list.CounterMove = 0
                                enmy.data.list.AttackIsFinish = true
                            }
                    }
                }
            });
    } else if(player.data.list.Eject === 2){
        var animsName2 = 'expulse'+enmy.data.list.type
        enmy.anims.play(animsName2,true);

        enmy.data.list.CounterMove = 77;

        setAnimListener(enmy, 'expulse', ()=>{
            if(animsName2 === enmy.anims.currentAnim.key){
                if(enmy.anims.currentFrame.index <= 3){
                    enmy.setVelocityX(0);
                    enmy.setVelocityY(-100)
                }
                if(enmy.anims.currentFrame.index >= 6){
                    enmy.data.list.CounterMove = 0;
                    enmy.data.list.AttackIsFinish = true
                }
            }
        });
    } else if(player.data.list.Eject === 3){
            var animsName2 = 'knockback'+enmy.data.list.type;
            enmy.anims.play(animsName2,true);

            enmy.data.list.CounterMove = 77;

            setAnimListener(enmy, 'knockbackEject3', ()=>{
                if(animsName2 === enmy.anims.currentAnim.key){
                    if(enmy.anims.currentFrame.index <= 3){
                        enmy.setVelocityX(enmy.flipX ? -200 : +200);
                        enmy.setVelocityY(-100)
                        enmy.data.list.CounterMove = 77;

                    }
                    if(enmy.anims.currentFrame.index >= 6){
                        enmy.setVelocityX(0)
                        enmy.setVelocityY(0)
                        enmy.data.list.CounterMove = 0;
                        enmy.data.list.AttackIsFinish = true
                    }
                }
            });
    }
}else{                                                                                              //knock box
    knockBox(enmy);
}

}

// ÉJECTION : la dernière pose de l'animation 'eject' (ennemi allongé) n'apparaît qu'une fois au sol.
// Si l'animation y arrive alors qu'il est encore en l'air, elle est mise en pause sur la pose précédente,
// puis reprend dès qu'il touche le sol (updateEjectLanding, à chaque image).
function lastPoseStart(anim){                   // index (1 = première image) où commence la dernière pose
    var frames = anim.frames;
    var last = frames[frames.length - 1].textureFrame;
    var i = frames.length - 1;
    while(i > 0 && frames[i - 1].textureFrame === last){ i--; }
    return i + 1;
}
function enemyOnGround(enemy){
    if(!enemy.body){ return true; }                 // corps déjà retiré (mort au sol)
    return enemy.body.blocked.down || enemy.body.touching.down;
}
// MORT : même règle pour l'animation 'fall'. La pose allongée est celle qui termine l'animation 'eject' du
// même ennemi ; on cherche où elle commence dans 'fall' (les boîtes n'en ont pas : rien à retenir).
function deathGroundStart(enemy, anim){
    var eject = enemy.scene.anims.get('eject' + enemy.data.list.type);
    if(!eject){ return 0; }
    var lying = eject.frames[eject.frames.length - 1].textureFrame;
    for(var i = 0; i < anim.frames.length; i++){
        if(anim.frames[i].textureFrame === lying){ return i + 1; }
    }
    return lastPoseStart(anim);
}
function holdLandingPose(enemy, start){
    var anim = enemy.anims.currentAnim;
    if(start === undefined){ start = lastPoseStart(anim); }
    if(enemy.anims.currentFrame.index === start && start > 1 && !enemyOnGround(enemy)){
        enemy.anims.pause(anim.frames[start - 2]);                  // reste sur la pose en l'air
        enemy.data.list.landingHold = anim.key;
        enemy.data.list.landingHoldSince = nowTime;
    }
}
// Sécurité : s'il ne touche jamais le sol (chute dans le vide), l'animation repart quand même
var LANDING_HOLD_MAX_MS = 2000;
function landingHoldOver(grounded, since){
    return grounded || nowTime - since >= LANDING_HOLD_MAX_MS;
}

// HÉROS : à sa mort (animation 'knockBack'), la pose allongée (dernière pose) n'apparaît qu'une fois au sol.
var playerLandingHold = null;       // moment où l'animation a été retenue, ou null
function holdPlayerLyingPose(){
    var anim = player.anims.currentAnim;
    var start = lastPoseStart(anim);
    if(player.anims.currentFrame.index === start && !(player.body.blocked.down || player.body.touching.down)){
        player.anims.pause(anim.frames[start - 2]);
        player.setGravityX(0);                                      // l'envol horizontal s'arrête, il retombe
        playerLandingHold = nowTime;
    }
}
function updatePlayerLyingPose(){   // renvoie true tant que l'animation est retenue
    if(playerLandingHold === null){ return false; }
    if(landingHoldOver(player.body.blocked.down || player.body.touching.down, playerLandingHold)){
        playerLandingHold = null;
        player.anims.resume();
        return false;
    }
    return true;
}
function updateEjectLanding(enemy){
    removeBodyWhenLyingDead(enemy);
    var hold = enemy.data.list.landingHold;
    if(!hold){ return; }
    if(!enemy.anims.currentAnim || enemy.anims.currentAnim.key !== hold){   // autre animation lancée (coup, mort) :
        enemy.data.list.landingHold = false;                                // play() a déjà levé la pause
        return;
    }
    if(landingHoldOver(enemyOnGround(enemy), enemy.data.list.landingHoldSince)){
        enemy.data.list.landingHold = false;
        enemy.anims.resume();                                       // l'image suivante est la pose au sol
    }
}

// MORT : la chute se joue en entier (sa pose allongée est seulement retenue jusqu'au sol, holdLandingPose) ;
// une fois allongé au sol, il perd sa boîte de collision (removeDeadEnemyBody).
function removeBodyWhenLyingDead(enemy){
    var anim = enemy.anims.currentAnim;
    var d = enemy.data.list;
    if(!anim || anim.key !== 'fall' + d.type || d.type === 'box' || d.CounterMove !== 4){ return; }
    var start = deathGroundStart(enemy, anim);
    if(start <= 0 || d.deathBodyGone || d.landingHold || !enemyOnGround(enemy)){ return; }
    if(enemy.anims.currentFrame.index >= start){
        removeDeadEnemyBody(enemy);                                 // mort et allongé au sol
    }
}

// Allongé au sol : pose allongée de l'éjection ou de la chute de mort, et pas retenu en l'air
function enemyIsLying(enemy){
    var anim = enemy.anims.currentAnim;
    var d = enemy.data.list;
    if(!anim || d.type === 'box' || d.landingHold || !enemyOnGround(enemy)){ return false; }
    if(anim.key === 'eject' + d.type){ return enemy.anims.currentFrame.index >= lastPoseStart(anim); }
    if(anim.key === 'fall' + d.type){
        var start = deathGroundStart(enemy, anim);
        return start > 0 && enemy.anims.currentFrame.index >= start;
    }
    return false;
}

// Ennemi mort allongé : plus de boîte de collision (ni coups, ni contact avec le joueur), il ne bouge plus
function removeDeadEnemyBody(enemy){
    if(enemy.data.list.deathBodyGone){ return; }
    enemy.data.list.deathBodyGone = true;
    enemy.data.list.AtkCollide = false;
    if(enemy.body){
        enemy.setVelocity(0, 0);
        enemy.body.destroy();
    }
}

function enemyDie(enmyOne){
    var animsName = 'fall'+enmyOne.data.list.type
    // appelée à chaque image tant qu'il n'est pas mort : une animation mise en pause (en attente du sol)
    // compte comme arrêtée pour Phaser, play() la relancerait depuis le début
    if(enmyOne.data.list.landingHold === animsName){ return; }
    enmyOne.setBounce(0,0)

    var current = enmyOne.anims.currentAnim;
    if(!current || current.key !== animsName){                      // début de la mort
        var wasLying = enemyIsLying(enmyOne);
        enmyOne.data.list.deathBodyGone = false;
        var fallAnim = enmyOne.scene.anims.get(animsName);
        var lyingStart = fallAnim ? deathGroundStart(enmyOne, fallAnim) : 0;
        if(wasLying && lyingStart > 0){                             // déjà allongé : il reste allongé
            enmyOne.anims.play({ key: animsName, startFrame: lyingStart - 1 }, true);
            removeDeadEnemyBody(enmyOne);
        }else{
            enmyOne.anims.play(animsName, true);
        }
    }
    enmyOne.anims.play(animsName, true);
    var groundStart = deathGroundStart(enmyOne, enmyOne.anims.currentAnim);
    setAnimListener(enmyOne, 'fall', ()=>{
        if(enmyOne.anims != undefined){
            if(animsName === enmyOne.anims.currentAnim.key){
                if(groundStart > 0){ holdLandingPose(enmyOne, groundStart); }   // allongé seulement au sol
                if(enmyOne.anims.currentFrame.index <= 3 &&
                    enmyOne.data.list.type != 'box'){
                    enmyOne.setVelocityX(enmyOne.flipX ? -75 : 75);
                }
                if(enmyOne.anims.currentFrame.index >= 6){
                    if(enmyOne.body.velocity.y !=0){
                        enmyOne.setVelocityX(0)
                        enmyOne.setVelocityY(300)
                    }else{enmyOne.body.destroy(); }
                } 
                if(enmyOne.anims.currentFrame.index === 10 &&
                    enmyOne.data.list.type === 'box'){
                    enmyOne.data.list.EnemyIsDie = true;
                    enmyOne.body.destroy();
                    }
                if(enmyOne.anims.currentFrame.index >= 14){
                    if(enmyOne.data.list.type === 'Boss'){
                        enmyOne.anims.currentFrame.index = 14;
                        gameIsFinish = true;
                    }else{
                        enmyOne.data.list.EnemyIsDie = true;
                    } 

                }
            }
        }else{console.log(hittableObject.children.entries);}   
    });
}

// Nom de l'ennemi touché, en bas à droite ; s'efface ENEMY_NAME_SHOW_MS après le dernier coup
function showEnemyName(enemy){
    if(!enemyNameText || !enemyNameText.active){ return; }
    var type = enemy.data.list.type;
    var name = ENEMY_NAMES[type] || String(type).toUpperCase();
    if(enemy.data.list.golden){ name = 'GOLDEN ' + name; }
    enemyNameText.setText(name);
    enemyNameText.setColor(enemy.data.list.golden ? css(PALETTE.gold) : '#ffffff');
    enemyNameText.setVisible(true).setAlpha(1);
    currentScene.tweens.killTweensOf(enemyNameText);
    currentScene.tweens.add({ targets: enemyNameText, alpha: 0, delay: ENEMY_NAME_SHOW_MS, duration: 400,
        onComplete: function(){ enemyNameText.setVisible(false); } });
}

// Points bonus de l'attaque spéciale en cours, une seule fois, au premier ennemi qu'elle touche
function awardSpecialBonus(){
    if(specialBonusPending === null){ return; }
    if(specialBonusPending !== counterMovePlayer){              // l'attaque est finie sans rien toucher
        specialBonusPending = null;
        return;
    }
    var bonus = SPECIAL_BONUS[specialBonusPending];
    specialBonusPending = null;
    Score = Score + bonus.points;
    comboSpecials.push(bonus.name + ' +' + bonus.points);       // affiché sous le combo, en haut à droite
}
// Attaques spéciales du combo en cours (les COMBO_SPECIALS_SHOWN dernières), sous le compteur de combo
var COMBO_SPECIALS_SHOWN = 3;
var comboSpecials = [];
var comboSpecialsText = null;

function collisionAtkEnemies(htblObjct,atk){

    swordImpact.play();
    atk.setX(-800);
    atk.setY(0);
    slashAtk.setY(player.y)
    comboValue ++;
    lastHitTime = nowTime;


    player.data.list.special = player.data.list.special + rageValue;


    if(player.flipX === true){
        slashAtk.setX(player.x -100)
    }
    if(player.flipX === false){
        slashAtk.setX(player.x +100)
    }

    slashAtk.anims.play('slashed', true)
    slashAtk.rotation = Phaser.Math.Between(0,2);

    // épée massive : dégâts doublés (pas sur les caisses, qui se fissurent en 2 étapes)
    var damage = (bigSword && htblObjct.data.list.type != 'box') ? BIG_SWORD_DAMAGE : 1;
    htblObjct.data.list.health = htblObjct.data.list.health - damage;
    hitEffects(htblObjct);
    if(htblObjct.data.list.type != 'box'){
        showEnemyName(htblObjct);
        awardSpecialBonus();
    }

    if(htblObjct.data.list.type != 'box'){
        enemyCanDie = false
        setTimeout(()=>{
            enemyCanDie = true
        },3000)   
    }else{
        enemyCanDie = true;
    }
    if(htblObjct.data.list.IsInvulnerable === false)
    {
        htblObjct.data.list.CounterMove = 3;
        PlayerTouchEnemy = true;
        player.anims.pause();

        setTimeout(()=>{
            player.anims.resume()
            slashAtk.setX(0);
        },140)
    }else{
    }
}

// EFFETS D'IMPACT : flash blanc de l'ennemi, étincelles, onde de choc, tremblement de caméra et
// hit-stop (le jeu se fige quelques ms). Plus forts pour les attaques spéciales et en rage mode.
function hitEffects(target){
    var scene = currentScene;
    var strong = rageMode || (counterMovePlayer >= 32 && counterMovePlayer <= 36);
    var x = target.body ? target.body.center.x : target.x;
    var y = target.body ? target.body.center.y : target.y;

    target.setTintFill(0xffffff);                                                   // flash blanc
    setTimeout(function(){
        if(target.active){ target.clearTint(); }
    }, strong ? 90 : 60);

    if(player.flipX){ hitSparkEmitter.setAngle({ min: 120, max: 240 }); }           // étincelles dans le sens du coup
    else { hitSparkEmitter.setAngle({ min: -60, max: 60 }); }
    hitSparkEmitter.explode(strong ? 18 : 10, x, y);

    var ring = scene.add.circle(x, y, 14).setStrokeStyle(3, 0xffffff).setDepth(1);  // onde de choc
    scene.tweens.add({
        targets: ring,
        scale: strong ? 4 : 2.6,
        alpha: 0,
        duration: 160,
        onComplete: function(){ ring.destroy(); }
    });

    cameraPlayer.shake(strong ? 80 : 40, strong ? 0.0015 : 0.0006, true);           // tremblement (très léger)
    hitStop(scene, strong ? 90 : 50);
}

// Fige le jeu pendant ms millisecondes (sensation de coup qui « accroche »).
// La physique est très ralentie plutôt que mise en pause : en pause, les corps ne suivent plus leurs
// sprites, la zone d'attaque renvoyée à -800 restait sur l'ennemi et le touchait à chaque frame
// (personnage figé + combo infini).
function hitStop(scene, ms){
    scene.physics.world.timeScale = 25;
    scene.anims.pauseAll();
    if(hitStopTimer !== null){ clearTimeout(hitStopTimer); }
    hitStopTimer = setTimeout(function(){
        hitStopTimer = null;
        if(!scene.sys.isActive()){ return; }
        scene.physics.world.timeScale = 1;
        scene.physics.world._elapsed = 0;                                           // pas de rattrapage d'un coup (saut des corps)
        if(!GameOver){ scene.anims.resumeAll(); }                                   // le game over garde ses animations figées
    }, ms);
}

// IMPACT SUBI PAR LE JOUEUR (coup d'ennemi ou flèche) : flash rouge du héros (2 clignements), voile rouge
// sur l'écran, étincelles rouges au point d'impact, tremblement de caméra et hit-stop.
// guarded = coup paré par le bouclier : étincelles bleues, effet plus léger, pas de rouge.
var playerHurtTimers = [];
var hurtOverlay = null;
function playerHurtEffects(sourceX, sourceY, guarded){
    var scene = currentScene;
    if(!scene || !player || !player.active){ return; }
    var px = player.body ? player.body.center.x : player.x;
    var py = player.body ? player.body.center.y : player.y;
    var x = (sourceX === undefined) ? px : (px + sourceX) / 2;      // entre le héros et l'attaquant
    var y = (sourceY === undefined) ? py : Math.min(py, sourceY);

    // étincelles projetées à l'opposé de l'attaquant
    var fromLeft = (sourceX === undefined) ? player.flipX : sourceX < px;
    hitSparkEmitter.setAngle(fromLeft ? { min: -60, max: 60 } : { min: 120, max: 240 });
    hitSparkEmitter.setTint(guarded ? [PALETTE.white, PALETTE.bluePale, PALETTE.blueIce]
                                    : [PALETTE.white, PALETTE.red, PALETTE.goldWarm]);
    hitSparkEmitter.explode(guarded ? 12 : 22, x, y);
    hitSparkEmitter.setTint([PALETTE.white, PALETTE.gold, PALETTE.goldWarm]);   // couleurs des coups du joueur

    var ring = scene.add.circle(x, y, 14).setStrokeStyle(4, guarded ? PALETTE.bluePale : PALETTE.red).setDepth(1);
    scene.tweens.add({
        targets: ring,
        scale: guarded ? 2.6 : 4.2,
        alpha: 0,
        duration: guarded ? 150 : 220,
        onComplete: function(){ ring.destroy(); }
    });

    if(guarded){
        cameraPlayer.shake(70, 0.0012, true);
        hitStop(scene, 60);
        return;
    }

    // flash du héros : blanc puis rouge, deux fois
    playerHurtTimers.forEach(function(t){ clearTimeout(t); });
    playerHurtTimers = [];
    var steps = [[0, PALETTE.white], [70, PALETTE.red], [140, null], [210, PALETTE.red], [280, null]];
    steps.forEach(function(s){
        playerHurtTimers.push(setTimeout(function(){
            if(!player.active){ return; }
            if(s[1] === null){ player.clearTint(); } else { player.setTintFill(s[1]); }
        }, s[0]));
    });

    // voile rouge sur tout l'écran
    if(hurtOverlay === null || !hurtOverlay.scene){
        hurtOverlay = scene.add.rectangle(750, 445, 6000, 4000, PALETTE.red).setScrollFactor(0).setDepth(1.5).setAlpha(0);   // sous le HUD (2)
    }
    scene.tweens.killTweensOf(hurtOverlay);
    hurtOverlay.setAlpha(0.28);
    scene.tweens.add({ targets: hurtOverlay, alpha: 0, duration: 260 });

    cameraPlayer.shake(160, 0.004, true);
    hitStop(scene, 110);
}

function knockBox(enmy){
    if(enmy.data.list.health === 2){
        enmy.anims.play({key : 'damageOne', startFrame : 0},true);
    }
    if(enmy.data.list.health === 1){
        enmy.anims.play({key : 'damageTwo', startFrame : 0},true);
    }
    setAnimListener(enmy, 'knockBox', ()=>{

        if(enmy.anims.currentFrame.index === 8){
            enmy.data.list.CounterMove = 0
            enmy.data.list.AttackIsFinish = true
        }
        if(enmy.anims.currentFrame.index === 5){
            enmy.data.list.CounterMove = 0
            enmy.data.list.AttackIsFinish = true
        }
    });

}

// Points d'un combo, encaissés à sa fin : nombre de coups × multiplicateur du palier atteint.
// (avant : un bonus fixe par palier, ex. 50 points pour un combo de 20 coups ; maintenant 20 × 8 = 160)
var COMBO_TIERS = [
    { minHits: 100, multiplier: 25 },
    { minHits: 50,  multiplier: 15 },
    { minHits: 30,  multiplier: 10 },
    { minHits: 20,  multiplier: 8 },
    { minHits: 10,  multiplier: 5 },
    { minHits: 5,   multiplier: 3 },
    { minHits: 3,   multiplier: 2 },
];
function comboPoints(hits){
    for(var i = 0; i < COMBO_TIERS.length; i++){
        if(hits >= COMBO_TIERS[i].minHits){ return hits * COMBO_TIERS[i].multiplier; }
    }
    return 0;                                           // moins de 3 coups : pas de bonus
}
function setCombo(){
    Score = Score + comboPoints(comboValue);
    comboSpecials = [];                                 // nouvelle série : plus d'attaques spéciales listées
    return comboValue = 0
}
// Marchand posé sur un spawner ItemOne (spawnX, spawnY : position du spawner)
function spawnMerchant(spawnX, spawnY){
    // Détruit l'ancien marchand (avant : toute la liste Item était vidée sans rien
    // détruire, et les sceaux non ramassés restaient affichés mais impossibles à prendre)
    Item.getChildren().slice().forEach(function(oldItem){
        if(oldItem.data.list.id === 2){
            oldItem.destroy();
        }
    });
    var clover = Item.create(spawnX,spawnY-14,'hero',177,true);   // 1re frame de l'animation 'dealer'
    clover.setScale(2);
    clover.flipX = true
    clover.body.setSize(15, 57).setOffset(50,70);
    clover.setData('id',2);
    clover.anims.play('dealer',true);
}

function dealEvent(){
    if(Money >= MERCHANT_PRICE){                        // payé avec les pièces : le score n'est plus touché
        var merchant = Item.getChildren().find(function(item){ return item.data.list.id === 2; }).body
        merchant.checkCollision.none = true;
        Money = Money - MERCHANT_PRICE;
        var clover = Item.create(merchant.x + 200,merchant.y + 65,'seal',23,true);
        clover.setScale(1.5);
        clover.body.setSize(25, 25);
        clover.setData('id',3);   
        controlHelp.setFrame(18);
        controlHelp.setVisible(true)

        dealMode = false;


    }else{
        if(dealMode === true){
            controlHelp.setFrame(17);
        }
    }
}
// J / X : tableau des scores -> écran titre -> partie
function startGameEvent(){
    if(!startGame){ return; }
    if(scoreView){                                      // tableau des scores -> écran titre
        leaveScoreBoard();
        return;
    }
    player.x = 680;                                     // écran titre -> partie
    player.y = 1890;
    playerVelocityX = 270;
    touchesAttack.enabled = true;
    spawnDetector.body.position.x = player.x - 390
    spawnDetector.body.position.y = player.y - 240
    startGame = false;
    runStartTime = nowTime;                             // départ du chrono
    text.setVisible(false);                            // la ligne du bas (version / manette) reste sur l'accueil
    rageCloud.anims.play('rage',true);
    soundVolume = 1;
    themeSong.play();
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// TABLEAU DES SCORES (localStorage 'leaderboard' : [{name, score, flag}], du meilleur au moins bon)
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Deux catégories, chacune gardée dans le localStorage :
//   'leaderboard'     : HIGH SCORES  [{name, score, flag}], du plus grand score au plus petit
//   'leaderboardTime' : TIME ATTACK  [{name, time, flag}],  du temps le plus court au plus long (boss vaincu)
var BOARDS = {
    score: { key: 'leaderboard',     field: 'score', title: 'HIGH SCORES', better: function(a, b){ return a > b; } },
    time:  { key: 'leaderboardTime', field: 'time',  title: 'TIME ATTACK', better: function(a, b){ return a < b; } },
};
var lastAddedTimeRank = -1;         // rang du dernier temps ajouté (surligné)

function loadBoard(category){
    var b = BOARDS[category];
    try{
        var data = JSON.parse(localStorage.getItem(b.key));
        if(Array.isArray(data)){
            return data.filter(function(e){ return e && typeof e.name === 'string' && typeof e[b.field] === 'number'; });
        }
    }catch(e){}
    return [];
}

function qualifiesForBoard(category, value){
    var b = BOARDS[category];
    var board = loadBoard(category);
    return board.length < LEADERBOARD_SIZE || b.better(value, board[board.length - 1][b.field]);
}

// Ajoute l'entrée, trie, garde les LEADERBOARD_SIZE meilleures. Renvoie son rang (-1 si hors classement).
function addToBoard(category, name, value, flag){
    var b = BOARDS[category];
    var board = loadBoard(category);
    var entry = { name: name, flag: flag };
    entry[b.field] = value;
    board.push(entry);
    board.sort(function(x, y){ return b.better(x[b.field], y[b.field]) ? -1 : (b.better(y[b.field], x[b.field]) ? 1 : 0); });   // tri stable : à égalité, l'ancien reste devant
    board = board.slice(0, LEADERBOARD_SIZE);
    localStorage.setItem(b.key, JSON.stringify(board));
    return board.indexOf(entry);
}

// Le score entre au tableau HIGH SCORES (score > 0)
// Une partie jouée (même un instant) en mode admin n'est enregistrée nulle part : ni tableau local, ni en ligne.
function qualifiesForLeaderboard(score){
    return !runAdmin && score > 0 && qualifiesForBoard('score', score);
}

// Le temps entre au tableau TIME ATTACK : boss vaincu
function timeQualifies(){
    return !runAdmin && gameIsFinish === true && !runInvalid && runTime > 0 && qualifiesForBoard('time', runTime);
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// TABLEAU EN LIGNE (Supabase, API REST) : table 'scores' (voir supabase/scores.sql)
// Laisser SUPABASE_URL ou SUPABASE_ANON_KEY vide = jeu hors ligne (tableau local, marqué LOCAL SCORES).
// N'utiliser QUE la clé publique 'anon' : jamais la clé 'service_role'.
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
var SUPABASE_URL = 'https://nhlwarrmofkfrrxbmaix.supabase.co';   // racine du projet, sans /rest/v1
var SUPABASE_ANON_KEY = 'sb_publishable_cpkScvrEKQnyylXU1lwJcw_59Mi8mz7';         // clé 'publishable' du projet
var ONLINE_TIMEOUT_MS = 6000;         // délai max d'une requête avant de passer en LOCAL SCORES
var onlineBoards = { score: null, time: null };   // dernière liste reçue par catégorie
var onlineFailed = { score: false, time: false }; // le dernier chargement a échoué
var onlinePending = null;           // Promise de l'envoi en cours (le chargement l'attend)
var lastSubmitted = { score: null, time: null };  // {name, value, flag} envoyé à la fin de la partie (surligné)

function onlineEnabled(){
    return !!(SUPABASE_URL && SUPABASE_ANON_KEY && window.fetch);
}

// Dans Discord, les requêtes externes sont bloquées : elles passent par le proxy de l'Activity
// (mapping '/supabase' -> le projet Supabase, réglé dans le portail développeur Discord)
function supabaseBase(){
    if(window.discordActivity && window.discordActivity.active){ return window.location.origin + '/supabase'; }
    return SUPABASE_URL.replace(/\/+$/, '');
}

function supabaseRequest(path, options){
    var headers = { apikey: SUPABASE_ANON_KEY };
    // ancienne clé 'anon' (JWT, commence par eyJ) : aussi en Bearer ; nouvelle clé 'sb_publishable_...' : apikey seul
    if(SUPABASE_ANON_KEY.indexOf('eyJ') === 0){ headers.Authorization = 'Bearer ' + SUPABASE_ANON_KEY; }
    Object.keys(options.headers || {}).forEach(function(k){ headers[k] = options.headers[k]; });
    var controller = window.AbortController ? new AbortController() : null;
    var timer = controller ? setTimeout(function(){ controller.abort(); }, ONLINE_TIMEOUT_MS) : null;
    return fetch(supabaseBase() + '/rest/v1/' + path, {
        method: options.method || 'GET',
        headers: headers,
        body: options.body,
        signal: controller ? controller.signal : undefined,
    }).then(function(res){
        if(timer){ clearTimeout(timer); }
        if(!res.ok){ throw new Error('Supabase ' + res.status); }
        return res;
    }, function(err){
        if(timer){ clearTimeout(timer); }
        throw err;
    });
}

// Envoie les résultats de la partie (en plus de l'enregistrement local)
function submitOnlineScores(name, flag){
    lastSubmitted = { score: null, time: null };
    if(runAdmin){ return; }                         // partie en mode admin : rien n'est envoyé
    var rows = [];
    if(Score > 0){
        lastSubmitted.score = { name: name, value: Number(Score), flag: flag };
        rows.push({ category: 'score', name: name, value: Number(Score), flag: flag });
    }
    if(gameIsFinish === true && !runInvalid && runTime > 0){
        lastSubmitted.time = { name: name, value: Math.round(runTime), flag: flag };
        rows.push({ category: 'time', name: name, value: Math.round(runTime), flag: flag });
    }
    if(!onlineEnabled() || rows.length === 0){ return; }
    onlineBoards = { score: null, time: null };     // à recharger pour y voir la nouvelle entrée
    onlinePending = supabaseRequest('scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify(rows),
    }).catch(function(err){ console.warn('Score en ligne non envoyé :', err); });
}

// Charge une catégorie ; cb(liste au format du tableau local) ou cb(null) en cas d'échec
function fetchOnlineBoard(category, cb){
    var b = BOARDS[category];
    var order = (category === 'time') ? 'value.asc' : 'value.desc';
    var wait = onlinePending || Promise.resolve();
    wait.then(function(){
        return supabaseRequest('scores?select=name,flag,value&category=eq.' + category + '&order=' + order + ',created_at.asc&limit=' + LEADERBOARD_SIZE, {});
    }).then(function(res){ return res.json(); }).then(function(data){
        if(!Array.isArray(data)){ throw new Error('réponse inattendue'); }
        var list = data.filter(function(e){ return e && typeof e.name === 'string' && typeof e.value === 'number'; }).map(function(e){
            var entry = { name: e.name.slice(0, NAME_MAX_LENGTH), flag: e.flag };
            entry[b.field] = e.value;
            return entry;
        });
        onlineBoards[category] = list;
        onlineFailed[category] = false;
        cb(list);
    }).catch(function(err){
        console.warn('Tableau en ligne indisponible :', err);
        onlineFailed[category] = true;
        cb(null);
    });
}

// Chrono : 'mm:ss.cc' (ou 'h:mm:ss.cc' au-delà d'une heure)
function formatTime(ms){
    var cs = Math.floor(ms / 10) % 100;
    var s = Math.floor(ms / 1000) % 60;
    var m = Math.floor(ms / 60000) % 60;
    var h = Math.floor(ms / 3600000);
    var pad = function(n){ return (n < 10 ? '0' : '') + n; };
    return (h > 0 ? h + ':' : '') + pad(m) + ':' + pad(s) + '.' + pad(cs);
}

// AFFICHAGE : le tableau reste BOARD_HOLD_MS en place, puis défile lentement jusqu'au dernier classé
// (jusqu'au 1000e), reste BOARD_END_HOLD_MS en bas, puis passe à l'autre catégorie, puis à l'écran titre.
// Seules quelques lignes existent : elles sont réutilisées pendant le défilement.
var BOARD_HOLD_MS = 5000;
var BOARD_SCROLL_SPEED = 40;        // px par seconde
var BOARD_END_HOLD_MS = 3000;
var BOARD_ROW_H = 45;
var BOARD_TOP = 330;                // zone des lignes (coordonnées écran)
var BOARD_BOTTOM = 585;
var BOARD_FADE_TOP = 30;            // hauteur du fondu sous le titre
var BOARD_MIN_ROWS = 10;            // lignes vides affichées tant qu'il y a peu de scores
var boardCategory = 'score';
var boardData = [];
var boardPhaseStart = null, boardEndReachedAt = null;

// TEXTE À CHASSE FIXE pour le tableau des scores : PixelFont n'a pas tous ses caractères de la même largeur
// (1, 7, -, . et : sont plus étroits) ; chaque caractère est centré dans une case de BOARD_CELL_W px.
// Même interface que les textes Phaser utilisés par renderBoard (setText, setY, setColor, setAlpha, setVisible).
var BOARD_CELL_W = 21;              // largeur des caractères larges de PixelFont en 28px
function createMonoText(scene, x, cells, size, alignRight){
    var glyphs = [];
    for(var i = 0; i < cells; i++){
        glyphs.push(scene.add.text(0, 0, '', { fontFamily: 'PixelFont', fontSize: size, color: '#ffffff' })
            .setOrigin(0.5, 0).setScrollFactor(0,0).setDepth(5));
    }
    var mono = { text: '', shown: true };
    var layout = function(){
        var n = Math.min(mono.text.length, cells);
        var left = alignRight ? x - n * BOARD_CELL_W : x;
        glyphs.forEach(function(g, k){
            var used = k < n;
            if(used){ g.setText(mono.text.charAt(k)).setX(left + (k + 0.5) * BOARD_CELL_W); }
            g.setVisible(mono.shown && used);
        });
    };
    mono.setText = function(t){ t = String(t); if(t !== mono.text){ mono.text = t; layout(); } return mono; };
    mono.setY = function(y){ glyphs.forEach(function(g){ g.setY(y); }); return mono; };
    mono.setColor = function(c){ glyphs.forEach(function(g){ g.setColor(c); }); return mono; };
    mono.setAlpha = function(a){ glyphs.forEach(function(g){ g.setAlpha(a); }); return mono; };
    mono.setVisible = function(v){ if(v !== mono.shown){ mono.shown = v; layout(); } return mono; };
    return mono;
}

function createScoreBoardUI(scene){
    var style = function(size, color){ return { fontFamily: 'PixelFont', fontSize: size, color: color || '#ffffff' }; };
    // fond : avant-dernière frame de controlHelp.png (comme le menu des options)
    scoreBoardBg = scene.add.image(750, 440, 'controlHelpBg').setScale(1.5).setScrollFactor(0,0).setDepth(5);
    scoreBoardTitle = scene.add.text(750, 260, '', style('40px', css(PALETTE.gold))).setOrigin(0.5, 0).setScrollFactor(0,0).setDepth(5);
    scoreBoardSource = scene.add.text(750, 302, '', style('14px')).setOrigin(0.5, 0).setScrollFactor(0,0).setDepth(5);
    scoreBoardRows = [];
    var poolSize = Math.ceil((BOARD_BOTTOM - BOARD_TOP) / BOARD_ROW_H) + 2;
    for(var i = 0; i < poolSize; i++){
        scoreBoardRows.push({
            rank:  createMonoText(scene, 570, 5, '28px', true),             // jusqu'à "1000."
            flag:  scene.add.sprite(595, 0, 'flags', 0).setScale(2).setScrollFactor(0,0).setDepth(5),
            name:  createMonoText(scene, 618, NAME_MAX_LENGTH, '28px', false),
            value: createMonoText(scene, 980, 9, '28px', true),             // score ou temps (--:--.--)
        });
    }
    scoreBoardHint = scene.add.text(750, 610, 'PRESS ' + hintAttack(), style('20px')).setOrigin(0.5, 0).setScrollFactor(0,0).setDepth(5);
    // même filtre en transparence que sur l'écran titre, par-dessus tout le tableau
    scoreBoardFilter = scene.add.sprite(750, 440, 'controlHelp', 22).setScale(1.5).setAlpha(SCREEN_FILTER_ALPHA).setScrollFactor(0,0).setDepth(5);
    if(scoreView){ showBoard('score'); }
    setScoreBoardVisible(scoreView);
}

function showBoard(category){
    boardCategory = category;
    boardPhaseStart = null;                             // l'horloge démarre à la 1re mise à jour
    boardEndReachedAt = null;
    scoreBoardTitle.setText(BOARDS[category].title);
    if(onlineEnabled() && onlineBoards[category]){
        setBoardSource(category, onlineBoards[category], 'online');
    }else{
        setBoardSource(category, loadBoard(category), onlineEnabled() ? 'loading' : 'local');
    }
    renderBoard(0);
    if(onlineEnabled()){
        fetchOnlineBoard(category, function(list){
            if(!scoreView || boardCategory !== category){ return; }   // le tableau a changé entre-temps
            if(list){ setBoardSource(category, list, 'online'); }
            else if(boardSource !== 'online'){ setBoardSource(category, loadBoard(category), 'local'); }
        });
    }
}

// boardSource : 'online', 'loading' (liste locale en attendant) ou 'local' (hors ligne / non configuré)
var boardSource = 'local';
var boardHighlight = -1;
function setBoardSource(category, data, source){
    boardData = data;
    boardSource = source;
    if(source === 'online'){
        var sent = lastSubmitted[category];
        var field = BOARDS[category].field;
        boardHighlight = !sent ? -1 : data.findIndex(function(e){ return e.name === sent.name && e[field] === sent.value && e.flag === sent.flag; });
    }else{
        boardHighlight = (category === 'score') ? lastAddedRank : lastAddedTimeRank;
    }
    if(scoreBoardSource){
        scoreBoardSource.setText(source === 'online' ? 'WORLD' : (source === 'loading' ? 'CONNECTING...' : 'LOCAL SCORES'));
        scoreBoardSource.setColor(css(source === 'online' ? PALETTE.bluePale : PALETTE.white));
    }
}

function boardRowCount(){
    return Math.min(LEADERBOARD_SIZE, Math.max(boardData.length, BOARD_MIN_ROWS));
}

function renderBoard(offset){
    var highlight = boardHighlight;
    var first = Math.floor(offset / BOARD_ROW_H);
    var rows = boardRowCount();
    var field = BOARDS[boardCategory].field;
    scoreBoardRows.forEach(function(row, k){
        var index = first + k;
        var y = BOARD_TOP + index * BOARD_ROW_H - offset;
        var visible = scoreView && index < rows && y > BOARD_TOP - BOARD_FADE_TOP && y < BOARD_BOTTOM;
        [row.rank, row.flag, row.name, row.value].forEach(function(o){ o.setVisible(visible); });
        if(!visible){ return; }
        // fondu près des bords de la zone
        var alpha = Phaser.Math.Clamp(Math.min((y - (BOARD_TOP - BOARD_FADE_TOP)) / BOARD_FADE_TOP, (BOARD_BOTTOM - y) / BOARD_ROW_H), 0, 1);
        var e = boardData[index];
        var color = (index === highlight) ? css(PALETTE.gold) : '#ffffff';
        row.rank.setText((index + 1) + '.').setY(y).setColor(color).setAlpha(alpha);
        row.name.setText(e ? e.name : '-----').setY(y).setColor(color).setAlpha(alpha);
        var value = e ? (field === 'time' ? formatTime(e.time) : String(e.score)) : (field === 'time' ? '--:--.--' : '0');
        row.value.setText(value).setY(y).setColor(color).setAlpha(alpha);
        var hasFlag = e && typeof e.flag === 'number' && e.flag >= 0 && e.flag < FLAG_COUNT;
        row.flag.setVisible(!!hasFlag);
        if(hasFlag){ row.flag.setFrame(e.flag).setY(y + 14).setAlpha(alpha); }
    });
}

// Appelée à chaque frame tant que le tableau est affiché
function updateScoreBoard(time){
    if(boardPhaseStart === null){ boardPhaseStart = time; }
    scoreBoardHint.setText('PRESS ' + hintAttack());       // suit le dernier contrôleur utilisé
    var maxOffset = Math.max(0, boardRowCount() * BOARD_ROW_H - (BOARD_BOTTOM - BOARD_TOP));
    var elapsed = time - boardPhaseStart;
    var offset = 0;
    if(elapsed > BOARD_HOLD_MS){
        offset = Math.min(maxOffset, (elapsed - BOARD_HOLD_MS) / 1000 * BOARD_SCROLL_SPEED);
    }
    renderBoard(offset);
    if(elapsed > BOARD_HOLD_MS && offset >= maxOffset){
        if(boardEndReachedAt === null){ boardEndReachedAt = time; }
        if(time - boardEndReachedAt >= BOARD_END_HOLD_MS){
            if(boardCategory === 'score'){ showBoard('time'); }
            else { leaveScoreBoard(); }                 // les deux tableaux vus : écran titre
        }
    }
}

// Tableau des scores -> écran titre
function leaveScoreBoard(){
    scoreView = false;
    lastAddedRank = -1;
    lastAddedTimeRank = -1;
    lastSubmitted = { score: null, time: null };
    titleShownAt = null;                                // le compte des 10 s repart
    setScoreBoardVisible(false);
}

function setScoreBoardVisible(visible){
    [scoreBoardBg, scoreBoardTitle, scoreBoardSource, scoreBoardHint, scoreBoardFilter].forEach(function(obj){ obj.setVisible(visible); });
    if(!visible){
        scoreBoardRows.forEach(function(row){ [row.rank, row.flag, row.name, row.value].forEach(function(o){ o.setVisible(false); }); });
    }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// ÉCRAN DE FIN : SAISIE DU NOM (frame 14 du controlHelp : 10 cases ; frame 20 victoire : cases dessinées ici)
// Haut / bas : change la lettre ; attaque : valide ; garde : efface ; case vide (_) + attaque : termine
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function createEndScreenUI(scene){
    nameBoxes = [];
    nameLetterTexts = [];
    for(var i = 0; i < NAME_MAX_LENGTH; i++){
        var x = 578.25 + 37.5 * i;                      // centres des cases de la frame 14
        var y = 482.75;
        nameBoxes.push(scene.add.rectangle(x, y, 34.5, 36, 0xFFFDF7).setScrollFactor(0,0).setDepth(3).setVisible(false));
        nameLetterTexts.push(scene.add.text(x, y, '', { fontFamily: 'PixelFont', fontSize: '32px', color: '#3d3d3d' })
            .setOrigin(0.5).setScrollFactor(0,0).setDepth(4).setVisible(false));
    }
    nameTitleText = scene.add.text(750, 445, 'ENTER YOUR NAME', { fontFamily: 'PixelFont', fontSize: '24px', color: '#3d3d3d' })
        .setOrigin(0.5).setScrollFactor(0,0).setDepth(4).setVisible(false);
    nameHintText = scene.add.text(944, 462, nameHint(), { fontFamily: 'PixelFont', fontSize: '12px', color: '#ffffff' })
        .setScrollFactor(0,0).setDepth(4).setVisible(false);

    // choix du pays : drapeau à droite des cases
    var savedFlag = parseInt(localStorage.getItem('flag'), 10);
    if(savedFlag >= 0 && savedFlag < FLAG_COUNT){ flagIndex = savedFlag; }
    nameFlag = scene.add.sprite(968, 482.75, 'flags', flagIndex).setScale(2.5).setScrollFactor(0,0).setDepth(4).setVisible(false);

    // décompte des pièces : sous « SCORE: »
    tallyIcon = scene.add.sprite(578, 598, 'hero', 209).setScale(3).setScrollFactor(0,0).setDepth(4).setVisible(false);
    tallyText = scene.add.text(596, 582, '', { fontFamily: 'PixelFont', fontSize: '32px', color: '#ffffff' })
        .setScrollFactor(0,0).setDepth(4).setVisible(false);
    // temps de la course, à droite des pièces (victoire seulement)
    tallyTimeText = scene.add.text(760, 582, '', { fontFamily: 'PixelFont', fontSize: '32px', color: '#ffffff' })
        .setScrollFactor(0,0).setDepth(4).setVisible(false);
}

// Aides de l'écran de fin : touches choisies (ou boutons de la manette)
// Noms affichés dans les indications : bouton de la manette, nom de l'action en tactile, sinon touche du clavier
function touchActive(){ return !!(window.touchControls && window.touchControls.isVisible()); }
function hintAttack(){ return inputDevice === 'gamepad' ? 'X' : (touchActive() ? 'ATTACK' : keyName(keyBindings.ATTACK[0])); }
function hintGuard(){ return inputDevice === 'gamepad' ? 'Y' : (touchActive() ? 'GUARD' : keyName(keyBindings.GUARD[0])); }
function nameHint(){ return 'UP/DOWN : LETTER\n' + hintAttack() + ' : OK\n' + hintGuard() + ' : DELETE\n_ + ' + hintAttack() + ' : END'; }
function flagHint(){
    var back = inputDevice === 'gamepad' ? 'Y / B' : (touchActive() ? 'GUARD' : hintGuard() + ' / ESC');
    return 'LEFT/RIGHT : COUNTRY\n' + hintAttack() + ' : OK\n' + back + ' : BACK TO NAME';
}
function confirmHint(){
    var back = inputDevice === 'gamepad' ? 'Y / B' : (touchActive() ? 'GUARD' : hintGuard() + ' / ESC');
    return 'SAVE YOUR SCORE ?\n' + hintAttack() + ' : CONFIRM\n' + back + ' : BACK';
}

// DÉCOMPTE DE FIN (façon arcade) : les pièces passent une à une dans le score, avec le son des pièces.
// Un appui sur attaque termine le décompte d'un coup.
function startTally(time){
    endScreen = 'tally';
    tallyStep = Math.max(1, Math.ceil(Money / 60));     // 60 étapes au plus (environ 2,4 s)
    tallyNextAt = time + 700;                           // petite pause avant que ça commence
    tallyText.setText(': ' + Money);
    tallyIcon.setVisible(true);
    tallyText.setVisible(true);
    if(gameIsFinish){                                   // victoire : temps de la course
        tallyTimeText.setText('TIME ' + formatTime(runTime) + (runInvalid ? ' *' : '')).setVisible(true);
    }
}

function updateTally(time){
    if(time < tallyNextAt){ return; }
    if(Money <= 0){ finishTally(); return; }
    var n = Math.min(tallyStep, Money);
    Money -= n;
    Score += n;
    tallyText.setText(': ' + Money);
    coinImpact.play();
    tallyNextAt = time + 40;
}

function finishTally(){
    Score += Money;                                     // si le décompte a été passé
    Money = 0;
    tallyText.setText(': 0');
    if(Score > personalBest && !runAdmin){              // partie en mode admin : pas de record
        localStorage.setItem('score', Score)
    }
    openEndScreen();
}

function openEndScreen(){
    nameSlots = [];
    nameLetterIndex = 0;
    menuLockUntil = performance.now() + NAME_SCREEN_LOCK_MS;
    if(!qualifiesForLeaderboard(Score) && !timeQualifies()){
        endScreen = 'waitRestart';
        return;
    }
    endScreen = 'nameEntry';
    // Nom de la partie précédente déjà rempli, curseur sur '_' : J le valide directement
    // (I efface les lettres pour en écrire un autre)
    var savedName = localStorage.getItem('name') || '';
    nameSlots = savedName.split('').filter(function(c){ return c !== ' ' && NAME_LETTERS.indexOf(c) !== -1; }).slice(0, NAME_MAX_LENGTH);
    if(nameSlots.length > 0){ nameLetterIndex = NAME_LETTERS.length - 1; }
    nameLetterTexts.forEach(function(t){ t.setVisible(true); });
    nameHintText.setVisible(true);
    if(gameIsFinish){                                   // la frame de victoire n'a pas de cases
        nameBoxes.forEach(function(b){ b.setVisible(true); });
        nameTitleText.setVisible(true);
    }
}

function updateNameEntry(time){
    var blinkOn = Math.floor(time / 250) % 2 === 0;
    for(var i = 0; i < NAME_MAX_LENGTH; i++){
        var t = nameLetterTexts[i];
        if(i < nameSlots.length){
            t.setText(nameSlots[i]).setAlpha(1);
        }else if(i === nameSlots.length){
            var c = NAME_LETTERS[nameLetterIndex];
            t.setText(c === ' ' ? '_' : c).setAlpha(blinkOn ? 1 : 0.3);
        }else{
            t.setText('');
        }
    }
}

// Nom terminé -> choix du pays (gauche / droite)
function startFlagSelect(){
    endScreen = 'flagSelect';
    menuLockUntil = performance.now() + STEP_LOCK_MS;
    nameLetterTexts.forEach(function(t, i){ t.setText(nameSlots[i] || '').setAlpha(1); });
    nameFlag.setFrame(flagIndex).setVisible(true);
    nameHintText.setText(flagHint()).setY(505);
}

// Pays choisi -> confirmation avant d'enregistrer (nom et drapeau fixes)
function startConfirmEntry(){
    endScreen = 'confirmEntry';
    menuLockUntil = performance.now() + STEP_LOCK_MS;
    nameFlag.setFrame(flagIndex).setVisible(true).setAlpha(1);
    nameHintText.setText(confirmHint()).setY(505);
}

function finishNameEntry(){
    var name = nameSlots.join('');
    localStorage.setItem('name', name);
    localStorage.setItem('flag', flagIndex);
    if(qualifiesForLeaderboard(Score)){ lastAddedRank = addToBoard('score', name, Number(Score), flagIndex); }
    if(timeQualifies()){ lastAddedTimeRank = addToBoard('time', name, Math.round(runTime), flagIndex); }
    submitOnlineScores(name, flagIndex);
    nameFlag.setAlpha(1);
    nameHintText.setText(hintAttack() + ' : REPLAY');
    endScreen = 'waitRestart';
    menuLockUntil = performance.now() + STEP_LOCK_MS;
}

// Appelée par pushInput (clavier et manette). Renvoie true si l'action a servi à l'écran de fin.
function handleMenuInput(action){
    if(endScreen === 'tally'){
        if(action === 'ATTACK'){ finishTally(); }      // passe le décompte
        return true;
    }
    if(endScreen !== null && performance.now() < menuLockUntil){ return true; }   // appui trop tôt : ignoré
    if(endScreen === 'nameEntry'){
        var n = NAME_LETTERS.length;
        if(action === 'UP'){ nameLetterIndex = (nameLetterIndex + 1) % n; }
        else if(action === 'DOWN'){ nameLetterIndex = (nameLetterIndex - 1 + n) % n; }
        else if(action === 'GUARD' && nameSlots.length > 0){
            nameLetterIndex = NAME_LETTERS.indexOf(nameSlots.pop());     // on reprend la lettre effacée
        }
        else if(action === 'ATTACK'){
            var c = NAME_LETTERS[nameLetterIndex];
            if(nameSlots.length >= NAME_MAX_LENGTH){ startFlagSelect(); }      // retour du choix du pays, nom plein
            else if(c === ' '){
                if(nameSlots.length > 0){ startFlagSelect(); }
            }else{
                nameSlots.push(c);                      // la lettre reste proposée pour la case suivante
                if(nameSlots.length >= NAME_MAX_LENGTH){ startFlagSelect(); }
            }
        }
        return true;
    }
    if(endScreen === 'flagSelect'){
        if(action === 'RIGHT' || action === 'UP'){ flagIndex = (flagIndex + 1) % FLAG_COUNT; }
        else if(action === 'LEFT' || action === 'DOWN'){ flagIndex = (flagIndex - 1 + FLAG_COUNT) % FLAG_COUNT; }
        else if(action === 'GUARD'){                    // retour à la saisie du nom
            endScreen = 'nameEntry';
            nameFlag.setVisible(false);
            nameHintText.setText(nameHint()).setY(462);
            return true;
        }
        else if(action === 'ATTACK'){ startConfirmEntry(); return true; }
        nameFlag.setFrame(flagIndex);
        return true;
    }
    if(endScreen === 'confirmEntry'){
        if(action === 'ATTACK'){ finishNameEntry(); }           // enregistre le score
        else if(action === 'GUARD'){ startFlagSelect(); }       // retour au choix du pays
        return true;
    }
    if(endScreen === 'waitRestart'){
        if(action === 'ATTACK'){ restartGame(); }
        return true;
    }
    return false;
}

function restartGame(){
    var scene = currentScene;
    endScreen = null;
    scene.registry.destroy(); //destroy registry
    scene.events.off(); // disable all active events
    scene.scene.start(); // restart current scene
    gameoverSong.stop();
    spawnCounter = 0;
    Score = 0;
    GameOver = false;
    scene.anims.resumeAll();
    counterMovePlayer = 0;
}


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
