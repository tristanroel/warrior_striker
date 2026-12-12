// VERSION DU JEU, affichée en bas de l'écran d'accueil : +0.01 à chaque modification, avec sa date (jj.mm.aa)
var GAME_VERSION = '0.64';
var GAME_VERSION_DATE = '12.12.26';

// POINT D'ENTRÉE : chargé en dernier (après js/*.js, voir index.html), quand toutes les fonctions existent.
// Le reste du jeu est réparti dans le dossier js/ (une partie par fichier).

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

// MODE ADMIN : surveillance des boutons maintenus (voir js/globals.js). Lancée ici, une fois tous les fichiers
// chargés (elle lit keyBindings, défini dans js/settings.js).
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
