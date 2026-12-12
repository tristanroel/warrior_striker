// WARRIOR STRIKER : scène 'game' : chargement des ressources (preload)
// Fichier chargé par index.html, dans l'ordre (voir la liste des scripts) : les variables et fonctions
// sont globales et partagées entre tous les fichiers.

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

    this.load.json('animations', 'assets/animations.json');  // animations (voir js/animations.js)
    this.load.spritesheet('hero', 'assets/Sprites/hero.png',{frameWidth: 170, frameHeight: 170});
    this.load.spritesheet('heroBigIdle', 'assets/Sprites/heroBigIdle.png',{frameWidth: 170, frameHeight: 170});   // pose à l'arrêt avec l'épée massive
    this.load.image('bigSwordPlanted', 'assets/Sprites/bigSwordPlanted.png');   // épée massive plantée au début du niveau
    this.load.image('swordPlanted', 'assets/Sprites/swordPlanted.png');         // épée normale plantée (laissée à la place)

    this.load.spritesheet('enemy', 'assets/Sprites/enemy.png',{frameWidth: 200, frameHeight: 200});
    this.load.spritesheet('theEnemyBoss', 'assets/Sprites/boss1.png',{frameWidth: 288, frameHeight: 288});

}

