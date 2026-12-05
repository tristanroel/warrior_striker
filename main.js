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
    scene:{
        preload : preload,
        create : create,
        update : update
    },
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
var leftkey;
var downkey;
var touchesGuard;
var rightkey;
var upkey;
var touchesAttack;    


///Provisoire
var theGamePad;
var gamepadJump; // : boolean
var gamepadAttack; // : boolean
/////////////////////////////////
var gamePadCombo;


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
var UserName = '';
var personalBestText;
var scoreText;
var HighScore;
var HighScoreText;
var gameOverText;
var funText;
var messageFunText = '';
var messageFunTextList;
var NameText;

var healthBar; 
var specialBar;
var healthBarBoss;
var theBossIsHere;
var dealMode;
var Item;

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
var Alphabet;
var AlphabetCount = 1;
var NameValueArray;
var EnterNameIsFinish;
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
    this.load.spritesheet('seal','assets/Sprites/fx.png', {frameWidth : 170, frameHeight : 170});

    this.load.spritesheet('hero', 'assets/Sprites/hero.png',{frameWidth: 170, frameHeight: 170});

    this.load.spritesheet('enemy', 'assets/Sprites/enemy.png',{frameWidth: 200, frameHeight: 200});
    this.load.spritesheet('theEnemyBoss', 'assets/Sprites/boss1.png',{frameWidth: 288, frameHeight: 288});

}

/////////////////////////////////////////////////////////////////////////////////////       CREATE
function create(){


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
    scoreView = false;
    attackintheair = false;
    counterMovePlayer = 0;
    playerVelocityX = 0;
    playerInGround = false;
    PlayerTouchEnemy = false;
    attackinground = false;
    playerCanFall = true;
    gamePadCombo = [];
    enemyNumberId = 0;
    rageMode = false;
    canShoryu = true;
    NameValueArray = [];
    EnterNameIsFinish = false;
    gameIsFinish = false;
    gameOverStartTime = null;
    comboValue = 0;
    lastHitTime = 0;
    attackBufferUntil = 0;
    messageFunTextList = ['pouet','Good!', 'Nice!','Yes!','Great!','Cool!','Perfect!','Graceful!','Nicely Done! ','Impressive!','Remarkable!','Powerful!','Very Nice!!','Excellent!!','Slice!!','RAGE MODE !','Good Job!','Well-Done!','Crush!!','Super!','Spreads!','Really Good!!','Nice Trick!!','Ruthless!','','Nice Butchery!!','YES!!','Technical!','Killings!!','Execution!!','Excessive!!','PrettyDanceStep!!','"Baked-Ham"','FATALITY!!!','Continue?','Rhythmic!!','Nice Synthesis!!','Fatal Sequence!!!','OVERDRIVE!!!','High Velocity!!','Dithirambic!!','You Are Scary!!','Well!!','Right!!','Without Respite!','Tenseiken Slash!!','Finish Them!!','DESTRUCTOR-MODE','Relentless!!','In Mind!!','INSANE!!','Merciless!!!','WhatAreYourLimits!?','BELLISSIMO!!','Tasty!!!!','Still COOL!!','DRY!!','Hard!!!','Impressed!!!','Don\'t Cry Baby!!','','GRANDIOSE!!!','SunlightYellowOverdrive!!','EXPLOSIVE!','DestroyYourEnemies!!','Very Cool!','FeedsYourBladeWithBlood!','Bullying!!!','Too Fast!!','I can\'t Follow!!','Nice Try!!','Easy to Break!','Emotional Damage!!','BURNING!!','Very Well!','Obliterate!!!','Grinding!!','Blade Infusion!!!','Splash!!','Quarter Circle!!','Divide!!','BreezeFromTheAir!!','splits!','Angry Kid!!','BROKEN!!','Without Limit!','UNBELIEVABLE!!','Enraged!!','Delicately!','Strike!','Famous!!','Magic!!','Very Good!','For Honor!!','Deadly Dance!!!','Heroic Madness!!!','Last Breath!!','Twisted Barrel!!','Unlimited!!','Wind Dance!!!','Slash!!','Iron Wall!!','Great Performance!','SUCCESS!!!','Cutting Edge!!','Brilliant!!','Human Blade!!!','Audacious!','Sharpness!!!','SHRED!!','Fatal Blow!!! ','LETHAL!','Quick Destruction!','BURNING!!','Synchronized!!','Pungent!','SPICY!','Efficient!!','Okey!!','COMBO-BREAKER!!!','Deadly!!!','Lethal Shot!!!','SERIOUS SEQUENCE!','You Got It, Baby?!!','Effective!!','CLEAN!!','it\'s not possible!?','OUGISHIPUKOGETSUSAN!','Fast Fury!!!','INTENSE!!','Sword Master!!','Destroy Them All!!','Slices The Universe!!','WAOUH!!!','Rapid Anger','Incredible!!','Marvelous!!','Oh My God!','OneTooMany?!','Unthinkable!!','OWN!!','Gracious!!','MAD!!','Powerful!!','STRONG!!','Fast Combo!!!','HowAreYouToday?','Dance Of Death!!','KILL THEM ALL!!','MASSACRE!!','Beautifull!!','No Time To Die !!!','For Glory!!!','Sensational!!','OK!!!','WonderFull!!!','Gorgeous!','NO MERCY','Excellent!!!','Mesmerizing!!','Quick And Efficient!','HEAVY!!','CumberSome!!!','BERSERKER!!','Crazed!!','Fabulous!!','So Bulky!','Overwhelming!!','OVERKILL!!!','In Trance State!','BIG FLOW!!','High-intensity!!!','Invincible!!','Overly Strong!!!','Amazing!!!','OverPowering!','Hypnotic!!','Stupefying!!','You\'re a GOD!!','Beyond the Limits!', 'CRAZY!!!', 'IMPOSSIBLE!!!','Take My Virginity!!','DIVINE !!','You\'re a MONSTER!!']
    Alphabet = ['end','A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','',' Confirm'];
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    /// SONG
    themeSong = this.sound.add('theme',{volume: 0.09});
    gameoverSong = this.sound.add('gameover',{volume: 0.09});
    coinImpact = this.sound.add('coinImpact',{volume: 0.9});
    swordImpact = this.sound.add('swordImpact',{volume: 0.04});
    swordImpact2 = this.sound.add('swordImpact2',{volume: 0.016});
    swordAir = this.sound.add('air',{volume: 0.4});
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
    CrossPlatform         = createLevelLayer('CrossGround',      true,  true);
    createLevelLayer('Decors', false, true).setDepth(1);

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

    var itembar = this.add.image(635,260,'spebar',11).setScale(2).setDepth(2);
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

    text = this.add.text(395,650, 'version : O.51 | 24.12.22     t.roel' , {fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    personalBestText = this.add.text(730,227,'YOUR BEST : 0',{ fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    scoreText = this.add.text(960,227, 'SCORE : 0',{ fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    gameOverText = this.add.text(682,530, '', { fontFamily : 'PixelFont', fontSize : '40px'}).setScrollFactor(0,0);
    comboText = this.add.text(850,295,'COMBO X0',{ fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    funText = this.add.text(850,315,'',{ fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    NameText = this.add.text(563,450,'',{ fontFamily : 'PixelFont', fontSize : '50px', color: '#3d3d3d'}).setScrollFactor(0,0);
    gameOverText.setDepth(-2);
    text.setDepth(2);
    funText.setDepth(2);
    scoreText.setDepth(2);
    personalBestText.setDepth(2);
    comboText.setDepth(2);
    NameText.setDepth(2);
    NameText.setVisible(false);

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

            Score++;
            piepiece.destroy();
            })

        this.physics.add.collider(player, Arrow, function(plyr,arrw){           // collision Fleches + joueur
            arrw.setY(-999)
            arrw.setX(0)
            arrw.setVelocityY(0)
            if(plyr.data.list.Guard === true){
                counterMovePlayer = 14
                swordImpact2.play();
            }else{
                if(plyr.body.touching.right){plyr.flipX = false};
                if(plyr.body.touching.left){plyr.flipX = true};
                swordImpact.play();
                counterMovePlayer = 28;
                plyr.data.list.health--;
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
                createEnemies(spawn, enemyType, false);
            });
        }, this);

        this.physics.add.collider(SpawnerItemOne, spawnDetector, function(detector, spawn){    // marchand, puis sceaux, puis boss
            consumeSpawner(detector, spawn);
            let spawnX = (spawn.pixelX * 2)-200
            let spawnY = (spawn.pixelY * 2)+100
            emitter.x.propertyValue = spawnX
            emitter.y.propertyValue = spawnY

            if(resetBlockCounter < 4){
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
        }, isEnemy);

        this.physics.add.overlap(player, hittableObject, function(plyr, htblobjct){             // overlap player + enemies
            if(counterMovePlayer != 35){
                if(htblobjct.data.list.AtkCollide === true){                                        // collision Player Guard
                    if(plyr.data.list.Guard === true){

                        player.data.list.special = player.data.list.special - 1;
                        if(plyr.flipX === false && htblobjct.flipX === false){
                            swordImpact2.play();
                            counterMovePlayer = 14;
                            htblobjct.data.list.AtkCollide = false;
                        }
                        else if(plyr.flipX === true && htblobjct.flipX === true){
                            swordImpact2.play();
                            counterMovePlayer = 14;
                            htblobjct.data.list.AtkCollide = false;
                        }
                        else if(plyr.flipX === true && htblobjct.flipX === false){
                            swordImpact.play();
                            counterMovePlayer = 28
                        }
                        else if(plyr.flipX === false && htblobjct.flipX === true){
                            swordImpact.play();
                            counterMovePlayer = 28
                        }
                    }else{                                                                          // collision Player KnockBack
                        swordImpact.play();
                        counterMovePlayer = 28
                        plyr.data.list.health--;
                        htblobjct.data.list.AtkCollide = false;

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

            counterMovePlayer = 28;

        });


    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////// 

    // ENTREES CLAVIER

    leftkey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
    rightkey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    upkey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    downkey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);

    touchesAttack = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J); //attack
    touchesAttack.enabled = false;
    touchesGuard = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I); //Guard

    var tornadoSlashLeft = this.input.keyboard.createCombo([83, 68, 74], {resetOnMatch:true, maxKeyDelay:700}); //300ms pour taper le combo, sinon se reinitialise
    var tornadoSlashRight = this.input.keyboard.createCombo([83, 81, 74], {resetOnMatch:true, maxKeyDelay:700}); 

    var UltraSlashLeft = this.input.keyboard.createCombo([81, 83, 68, 74], {resetOnMatch:true, maxKeyDelay:700}); //300ms pour taper le combo, sinon se reinitialise
    var UltraSlashRight = this.input.keyboard.createCombo([68, 83, 81, 74], {resetOnMatch:true, maxKeyDelay:700}); 

    var ShieldAttackLeft = this.input.keyboard.createCombo([83,68,73], {resetOnMatch:true, maxKeyDelay:700}); 
    var ShieldAttackRight = this.input.keyboard.createCombo([83, 81, 73], {resetOnMatch:true, maxKeyDelay:700}); 

    var SpinningSlashR = this.input.keyboard.createCombo([74, 73 ], {resetOnMatch:true, maxKeyDelay:100}); 
    var SpinningSlashL = this.input.keyboard.createCombo([73, 74 ], {resetOnMatch:true, maxKeyDelay:100}); 
    this.input.keyboard.on('keydown-K', function (event) {
        if(player.data.list.Potion === true){
            player.data.list.Potion = false;
            player.data.list.health = 10;
            itembar.setFrame(11);
        } 
    });
    this.input.keyboard.on('keydown-J', function (event) {
        theGamePad.X = false
        startGameEvent()
    });

    // DEBUG (test) : touche 0 -> téléporte le joueur juste avant l'entrée de l'arène du boss.
    // Le boss apparaît sur le spawner ItemOne de la tuile (577, 26), seulement si resetBlockCounter >= 5.
    // On met le compteur à 4 : le bloc reset de l'entrée (tuile 563, 24) le fait passer à 5,
    // comme dans une partie normale, puis le boss apparaît quand on avance dans l'arène.
    var teleportToBoss = function(){
        if(theBossIsHere || GameOver){ return; }           // évite de détruire le boss déjà présent
        if(startGame){ startGameEvent(); }                  // depuis l'écran titre : lance la partie
        hittableObject.clear(true, true);                   // comme en passant un bloc reset
        resetBlockCounter = 4;
        player.setPosition(40100, 1790);
        player.setVelocity(0, 0);
        spawnDetector.body.position.x = player.x - 390;
        spawnDetector.body.position.y = player.y - 240;
        console.log('DEBUG : téléportation devant le boss');
    };
    this.input.keyboard.on('keydown-ZERO', teleportToBoss);
    this.input.keyboard.on('keydown-NUMPAD_ZERO', teleportToBoss);

    // COMBOS CLAVIER
    // Les combos reconnus pendant une frame sont mis en attente, puis résolus au début de update().
    // Ça permet de donner la priorité à l'Ultra Slash (Q,S,D,J) sur le Tornado Slash (S,D,J), dont la
    // manipulation est contenue dans la sienne : avant, les deux partaient sur le même appui de J,
    // le Tornado consommait 1 barre et l'Ultra n'avait plus assez de jauge pour partir.
    var pendingCombos = [];
    this.input.keyboard.on('keycombomatch', function(combo){
        pendingCombos.push(combo);
    });

    var isTornado  = function(combo){ return combo === tornadoSlashLeft || combo === tornadoSlashRight; };
    var isUltra    = function(combo){ return combo === UltraSlashLeft   || combo === UltraSlashRight; };
    var isShield   = function(combo){ return combo === ShieldAttackLeft || combo === ShieldAttackRight; };
    var isSpinning = function(combo){ return combo === SpinningSlashL   || combo === SpinningSlashR; };

    // Lance l'attaque spéciale correspondant au combo si les conditions sont remplies.
    // Renvoie true si l'attaque part.
    var triggerSpecialCombo = function(combo){
        var special = player.data.list.special;
        if(playerInGround === true){
            if(isTornado(combo) && canShoryu === true && special >= 1){            // 1 barre
                counterMovePlayer = 32;
                tornadoSlash();
                return true;
            }
            if(isUltra(combo) && special >= 3){                                     // 3 barres
                counterMovePlayer = 33;
                UltraSlash();
                return true;
            }
            if(isShield(combo) && special >= 2){                                    // 2 barres
                shieldTackle();
                counterMovePlayer = 36;
                return true;
            }
            if(isSpinning(combo) && special >= 2){                                  // 2 barres (dans les deux sens)
                spinningSlash();
                counterMovePlayer = 35;
                return true;
            }
        }else{
            if(isTornado(combo) && special >= 2){                                   // en l'air : Power Attack Jump, 2 barres
                counterMovePlayer = 34;
                attackintheair = true;
                powerAttackJump();
                return true;
            }
            if(isUltra(combo) && special >= 3){                                     // en l'air : coûte 2 barres (3 - 1)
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
        if(pendingCombos.length === 0){ return false; }
        var combos = pendingCombos;
        pendingCombos = [];
        var ultraMatched = combos.some(isUltra);
        var fired = false;
        combos.forEach(function(combo){
            if(ultraMatched && isTornado(combo)){ return; }                     // l'Ultra est prioritaire
            if(triggerSpecialCombo(combo)){ fired = true; }
        });
        return fired;
    };

    //////////////////////////////////////////////////////////////////////////////////////////////////

    // GAMEPAD

    gamepadAttack = false;
    gamepadJump = false;
    theGamePad = this.input.gamepad.on('down', function(pad, button, index){
        theGamePad = pad
        text.setText('Playing with : ' + pad.id);

        if(pad._RCBottom.pressed && playerInGround === true && counterMovePlayer === 0){ //jump
            gamepadJump = true;
        }
        if(pad._RCLeft.pressed){    //Attack
            gamePadCombo.push(74);
            startGameEvent();

        }
        if(pad._RCTop.pressed){    //Protect
            gamePadCombo.push(73);
        }
        if(pad._RCRight.pressed){    //Rond/B
            gamePadCombo.push('D');
            if(player.data.list.Potion === true){
                player.data.list.Potion = false;
                player.data.list.health = 10;
                itembar.setFrame(11);
            } 
        }
        if(pad._RCBottom.pressed){    //X/A/jump
            gamePadCombo.push('J');
        }
        if(pad._LCTop.pressed){  //up
            gamePadCombo.push('H');
        }
        if(pad._LCBottom.pressed){  //down
            gamePadCombo.push(83);
        }
        if(pad._LCRight.pressed){   //Right
            gamePadCombo.push(81);
        }
        if(pad._LCLeft.pressed){    //Left
            gamePadCombo.push(68);
        }

        let checker = (arr, target) => target.every(v => arr.includes(v));
        let comboResponse;
        for(let i = 0; i < gamePadCombo.length; i++){
            comboResponse = 0;
            if(playerInGround === true){

                if(checker(gamePadCombo, SpinningSlashL.keyCodes) == true){
                    if(player.data.list.special >= 2){
                        spinningSlash();
                        counterMovePlayer = 35;

                    }
                }

                if(gamePadCombo[i] == 83){
                    if(counterMovePlayer === 999){
                        AlphabetCount-- 
                        if(AlphabetCount < 0){AlphabetCount = 26}
                        gamePadCombo = [];
                    }
                    let val = i + 1;
                    if(gamePadCombo[val] == 81){
                        let val2 = val + 1;
                        if(gamePadCombo[val2] == 74){ //shoryu
                            comboResponse++   
                            gamePadCombo = [];
                            break;
                        }
                        else if(gamePadCombo[val2] == 73){ //shieldTackle
                            comboResponse += 3
                            gamePadCombo = [];
                            break;
                        }
                    }else if(gamePadCombo[val] == 68){
                        let val2 = val + 1;
                        if(gamePadCombo[val2] == 74){   //shoryu
                            comboResponse++
                            gamePadCombo = [];
                            break;
                        }
                        else if(gamePadCombo[val2] == 73){  //shieldTackle
                            comboResponse += 3
                            gamePadCombo = [];
                            break;
                        }
                    }
                }if(gamePadCombo[i] == 81){

                    let val = i + 1;

                    if(gamePadCombo[val] == 83){
                        let val2 = val + 1;
                        if(gamePadCombo[val2] == 68){
                            let val3 = val2 + 1;
                            if(gamePadCombo[val3] == 74){ //ultra
                                    comboResponse += 2
                                gamePadCombo = [];
                                break;
                            }
                        }
                    }
                }if(gamePadCombo[i] == 68){

                    let val = i + 1;

                    if(gamePadCombo[val] == 83){
                        let val2 = val + 1;
                        if(gamePadCombo[val2] == 81){
                            let val3 = val2 + 1;
                            if(gamePadCombo[val3] == 74){  //ultra
                                    comboResponse +=2
                                gamePadCombo = [];
                                break;
                            }else if(gamePadCombo[val2] == 73){ //shieldTackle
                                gamePadCombo = [];
                                break;
                            }
                        }
                    }
                }
                if(gamePadCombo[i] == 74){
                    gamepadAttack = true;
                    gamePadCombo = [];
                    break;

                }
                if(gamePadCombo[i] == "H"){
                    if(counterMovePlayer === 999){
                        if(AlphabetCount > 26){AlphabetCount = 0};    
                        AlphabetCount++ 
                        gamePadCombo = [];       
                    }
                }
            }else{
                if(gamePadCombo[i] == 83){
                    let val = i + 1;
                    if(gamePadCombo[val] == 81){
                        let val2 = val + 1;
                        if(gamePadCombo[val2] == 74){ //SpeJump
                            comboResponse+= 5
                            gamePadCombo = [];
                            break;
                        }
                        else if(gamePadCombo[val2] == 73){ //shieldTackle
                            gamePadCombo = [];
                            break;
                        }
                    }else if(gamePadCombo[val] == 68){
                        let val2 = val + 1;
                        if(gamePadCombo[val2] == 74){ //SpeJump
                            comboResponse+=5
                            gamePadCombo = [];
                            break;
                        }
                    }
                }if(gamePadCombo[i] == 81){
                    let val = i + 1;
                    if(gamePadCombo[val] == 83){
                        let val2 = val + 1;
                        if(gamePadCombo[val2] == 68){
                            let val3 = val2 + 1;
                            if(gamePadCombo[val3] == 74){ //ultra
                                    comboResponse += 6
                                gamePadCombo = [];
                                break;
                            }
                        }
                    }
                }if(gamePadCombo[i] == 68){
                    let val = i + 1;
                    if(gamePadCombo[val] == 83){
                        let val2 = val + 1;
                        if(gamePadCombo[val2] == 81){
                            let val3 = val2 + 1;
                            if(gamePadCombo[val3] == 74){ //ultra
                                    comboResponse +=6
                                gamePadCombo = [];
                                break;
                            }
                        }
                    }
                }if(gamePadCombo[i] == 74){
                    gamepadAttack = true;
                    gamePadCombo = [];
                    break;
                }
            }
        }

        if(comboResponse == 1){
                if(player.data.list.special >= 1){
                counterMovePlayer = 32;
                attackintheair = true;
                tornadoSlash();
                }
        }
        if(comboResponse == 2){
            if(player.data.list.special >= 4){
            counterMovePlayer = 33;
            UltraSlash();
            }
        }
        if(comboResponse == 3){
            if(player.data.list.special >= 2){
            shieldTackle();
            counterMovePlayer = 36;
            }
        }
        if(comboResponse == 5){
            if(player.data.list.special >= 2){
            counterMovePlayer = 34; //35 apparement
            attackintheair = true;
            powerAttackJump();
            }
        }
        if(comboResponse == 6){
            if(player.data.list.special >= 4){
            attackintheair = true;
            counterMovePlayer = 33;
            UltraSlash();
            }
        }

    }, this);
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
    // coin animation
    this.anims.create({
        key: 'turnPiecette',
        frames: this.anims.generateFrameNumbers('hero',{frames: [208, 209, 210, 211]}),
        frameRate: 8,
        repeat: -1
    });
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
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////  
/////////////////////////////////////////////////////////////////////////////////////////////////////////////    UPDATE 

function update(time, delta){

    nowTime = time;
    var specialFired = resolveSpecialCombos();                  // attaques spéciales tapées au clavier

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
    gameOverText.setText(' '+ Score + ' ');                                                           // maj score
    personalBestText.setText('YOUR BEST : '+ personalBest);                                          // maj score
    comboText.setText('COMBO X '+ comboValue);                                                       // maj combo
    NameText.setText(''+ NameValueArray.toString().replaceAll(',', '') + Alphabet[AlphabetCount]);                                                       // maj combo
    this.physics.moveToObject(spawnDetector, player, 700, 40);                                           // spawnDetector position

    if(comboValue >= messageFunTextList.length){
        funText.setText('GOD MODE !!!');
    }else{
        funText.setText(''+ messageFunTextList[comboValue]);
    }

    if(comboValue <= 0){
        comboText.setVisible(false);
        funText.setVisible(false);
    }
    if(comboValue >= 1){
        comboText.setVisible(true);
        funText.setVisible(true);
    }
    if(comboValue <= 14){                                                                             //RAGEMODE
        rageMode = false;
        rageCloud.setVisible(false);
        specialBar.fillColor = 16632447
    }
    if(comboValue >= 15){                                        
        rageMode = true;
        rageCloud.setVisible(true);
        rageCloud.alpha = 0.5;
        specialBar.fillColor = 11620151;
    }


    if(GameOver === true){
        controlHelp.setVisible(true);
    }else{

        if(startGame === true){
            controlHelp.setVisible(true)
            controlHelp.anims.play('HomeAnim', true)
        }
        else if(dealMode === true){
            controlHelp.setVisible(true)
        }
        else{

         if(player.body.position.x < 950){
             controlHelp.setVisible(true);
             if(scoreView){
                 controlHelp.setFrame(13);

            }else{
                controlHelp.alpha = 2.150 - ((player.body.position.x / 1000) * 2)                                                // opacity // control help
                controlHelp.setFrame(0);
            }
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
                    if(enemyCanDie === true){
                        currentEnemy.data.list.CounterMove = 4
                    }else{
                    }
                }
                switch(currentEnemy.data.list.CounterMove){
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

                if(currentEnemy.data.list.EnemyIsDie === true)                                              // Delete Enemies 
                {
                    for(let i = 0;i < currentEnemy.data.list.randomValue / 4; i++){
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
            themeSong.stop();

            if(!gameIsFinish){
                player.once('animationcomplete', ()=>{                                       // GAME OVER
                    AlphabetCount = 1;
                    this.anims.pauseAll();
                    GameOver = true;
                    gameoverSong.play();
                });
            }
        }

        if(gameIsFinish){
            this.anims.pauseAll();
            GameOver = true;
        }else{
            player.anims.play('knockBack', true);
            counterMovePlayer = 999;
            player.data.list.health = 0;
        }

        // Après 5 s : écran de fin, sauvegarde du record, et attente de l'attaque pour recommencer
        if(time - gameOverStartTime >= 5000){
            touchesAttack.enabled = true;

            if(GameOver === true){
                gameOverText.setDepth(3);

                if(gameIsFinish){
                    controlHelp.setFrame(20);
                }else{
                    controlHelp.setFrame(15);
                }
                NameText.setVisible(false);

                if(Score > personalBest){
                    localStorage.setItem('score', Score)
                }

                if(touchesAttack._justDown === true  || theGamePad.X){                       // Restart Game
                    this.registry.destroy(); //destroy registry
                    this.events.off(); // disable all active events
                    this.scene.start(); // restart current scene
                    gameoverSong.stop();
                    spawnCounter = 0;
                    Score = 0;
                    GameOver = false;
                    this.anims.resumeAll();
                    counterMovePlayer = 0;
                }
            }
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
        if(theGamePad.up){                                                       //up (climb pad)
            if(counterMovePlayer === 0){
                if(playerInGround === false){
                    player.data.list.Climb = true
                }
            }
        }
    ///////////////////////////////////////////////////////////////////////////////////////////////////////////////////


        if (leftkey.isDown && counterMovePlayer === 0 || theGamePad.left  && counterMovePlayer === 0){              //left
                heroLeft();

            }
        else if (rightkey.isDown && counterMovePlayer === 0 || theGamePad.right && counterMovePlayer === 0){       //right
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

        if(Phaser.Input.Keyboard.JustDown(upkey) || gamepadJump === true){                                                //jump 
            if(counterMovePlayer === 0){
                jumpAction();
            }else if(counterMovePlayer === 999){
                AlphabetCount++ 
                if(AlphabetCount > 26){AlphabetCount = 0};

            }    
        }


        if(Phaser.Input.Keyboard.JustDown(downkey)){
            if(counterMovePlayer === 999){
                AlphabetCount-- 
                if(AlphabetCount < 0){AlphabetCount = 26}
            }
        }  


        if(player.body.velocity.y > 0 &&                                                                    //fall
            attackintheair === false &&                                    
            counterMovePlayer != 28 && 
            counterMovePlayer != 14 && 
            playerCanFall === true &&
            attackinground === false){   

            fallAction()
            playerInGround = false
            gamepadJump = false
        }


        if (touchesGuard.isDown || theGamePad.Y){                                                                //guard     
            if(counterMovePlayer >= 999){
                NameValueArray.pop();
            }        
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

        var attackPressed = Phaser.Input.Keyboard.JustDown(touchesAttack) || gamepadAttack === true;
        if(attackPressed && specialFired){
            // Ce J vient de terminer une manipulation spéciale : pas d'attaque normale en plus
            // (avant : counterMovePlayer prenait +1, ce qui décalait l'état de l'attaque spéciale,
            // et un 3e coup de chaîne pouvait remplacer l'attaque spéciale déjà payée)
            gamepadAttack = false;
        }
        else if(attackPressed){                                                                                 //attack
            gamepadAttack = false;
            // counterMovePlayer : 0 = libre, 1 = 1er coup, 2 = suite de la chaîne J,J,J, 999+ = saisie du nom.
            // Les autres valeurs sont des états (14 garde, 28 knockback, 32-36 spéciales, 53 escalade)
            // qu'un appui ne doit pas modifier. Avant, chaque appui ajoutait +1 : en martelant J pendant
            // un Ultra (33), on passait par 35 et on devenait invincible par accident.
            if(counterMovePlayer < 2 || counterMovePlayer >= 999){
                counterMovePlayer++;
            }
            cameraPlayer.shakeEffect.progress = 0                                                   //shaker camera reset
            cameraPlayer.shakeEffect._elapsed = 0
            if(playerInGround){                         //playerInGround = true
                if(counterMovePlayer <= 2){
                    var animBefore = currentAnimKey();
                    if(countTest === 2){attackComboThree();}
                    if(counterMovePlayer === 1){attackComboOne();}
                    else if(counterMovePlayer === 2){attackComboTwo();}
                    // Appui trop tôt dans la chaîne : rien n'est parti, on le garde en mémoire
                    if(counterMovePlayer === 2 && currentAnimKey() === animBefore){
                        attackBufferUntil = time + ATTACK_BUFFER_MS;
                    }
                }
                if(counterMovePlayer >= 999){

                    if(NameValueArray.includes('end')){
                        NameValueArray.pop();
                        UserName = NameValueArray.toString().replaceAll(',', '')
                        localStorage.setItem('name', UserName);
                        NameValueArray = [UserName];
                        EnterNameIsFinish = true;

                    }else{
                        if(NameValueArray.length <= 11){
                            if(EnterNameIsFinish === false){
                                NameValueArray.push(Alphabet[AlphabetCount]);
                                AlphabetCount = 1;
                            }else{ EnterNameIsFinish = true;}
                        }else{
                            NameValueArray.length = 10;
                            NameValueArray.pop();
                            NameValueArray.push(Alphabet[0]);
                        }
                    }
                }
            }else{                                      //playerInGround = false
                if(counterMovePlayer === 1){attackJump();}
            }
        }
        else if(time < attackBufferUntil && playerInGround === true){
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

function jumpAction(){                                                                                      // Jump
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
function powerAttackJump(){                                                                                 //PowerAttackJump
        spevalue = player.data.list.special = player.data.list.special - 2;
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
                    counterMovePlayer = 0; 
                    attackinground = false;
                    player.data.list.Eject = 0;
                    colideATK.setX(-99)
                ;}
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
}

function enemyStand(enmy1){                                                                             // enemy stance
    enmy1.setVelocityX(0);
    enmy1.data.list.EnemyIsAttack = true

}

function enemyWalkFront(enemy1,target,game){                                                            // enemy Walk
enemy1.setBounce(0, 0)
    if(enemy1.data.list.type != 'box'){
        var animsName = 'walk'+enemy1.data.list.type;

        enemy1.anims.play(animsName, true)

        if(GameOver === false){
            setAnimListener(enemy1, 'walkFront', ()=>{
                if(animsName === enemy1.anims.currentAnim.key){
                        game.physics.moveToObject(enemy1, target, enemy1.data.list.randomValue);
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
    enemy1.anims.play(animsName, true)

    game.physics.moveToObject(enemy1, target, - (enemy1.data.list.randomValue));
    enemy1.data.list.AttackIsFinish = false
    enemy1.setVelocityY(400);

    setAnimListener(enemy1, 'walkBack', ()=>{
        if('walkRunMan' === enemy1.anims.currentAnim.key){
            if(enemy1.anims.currentFrame.index < 10){
                enemy1.data.list.CounterMove = 2
            }
        }
        if(animsName === enemy1.anims.currentAnim.key){
            if(enemy1.anims.currentFrame.index >= 4){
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
                enemyone.data.list.AtkCollide = true

                enemyone.setSize(50,56)
                if(enemyone.flipX === true){
                    enemyone.setOffset(75, 56)
                }
                if(enemyone.flipX === false){
                    enemyone.setOffset(45, 56)
                }

                setTimeout(()=>{
                    if(!enemyone.active){ return; }   // ennemi détruit entre-temps
                    enemyone.setSize(24,56)
                    enemyone.data.list.AtkCollide = false
                },50)
            }
            if(enemyone.anims.currentFrame.index >= 12){ 
                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackSpearMan' === enemyone.anims.currentAnim.key){
            if(enemyone.anims.currentFrame.index === 5){
                enemyone.data.list.AtkCollide = true

                enemyone.setSize(60,26)
                if(enemyone.flipX === true){
                    enemyone.setOffset(115, 90)
                }
                if(enemyone.flipX === false){
                    enemyone.setOffset(15, 90)
                }
                setTimeout(()=>{
                    if(!enemyone.active){ return; }   // ennemi détruit entre-temps
                    enemyone.setSize(24,56)
                    enemyone.data.list.AtkCollide = false
                },50)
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
                enemyone.data.list.AtkCollide = true
                enemyone.setSize(140,56)
                setTimeout(()=>{
                    if(!enemyone.active){ return; }   // ennemi détruit entre-temps
                    enemyone.setSize(24,56)
                    enemyone.data.list.AtkCollide = false
                },150)
            }
            if(enemyone.anims.currentFrame.index >= 15){
                    enemyone.data.list.IsInvulnerable = false
            }
            if(enemyone.anims.currentFrame.index === 21 ){
                enemyone.data.list.AtkCollide = true
                enemyone.setSize(180,56)
                setTimeout(()=>{
                    if(!enemyone.active){ return; }   // ennemi détruit entre-temps
                    enemyone.setSize(24,56)
                    enemyone.data.list.AtkCollide = false
                },150)
            }

            if(enemyone.anims.currentFrame.index >= 28){ 
                enemyone.data.list.IsInvulnerable = false
                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackRunMan' === enemyone.anims.currentAnim.key){                                              //attack RunMan
            if(enemyone.anims.currentFrame.index === 3 ){
                enemyone.data.list.AtkCollide = true
                enemyone.setSize(90,56)
                setTimeout(()=>{
                    if(!enemyone.active){ return; }   // ennemi détruit entre-temps
                    enemyone.setSize(24,56)
                    enemyone.data.list.AtkCollide = false
                },150)
            }
            if(enemyone.anims.currentFrame.index < 5 ){
                enemyone.setVelocityX(enemyone.flipX ? 600 : -600);
            }
            if(enemyone.anims.currentFrame.index === 8 ){
                enemyone.data.list.AtkCollide = true
                enemyone.setSize(90,56)
                setTimeout(()=>{
                    if(!enemyone.active){ return; }   // ennemi détruit entre-temps
                    enemyone.setSize(24,56)
                    enemyone.data.list.AtkCollide = false
                },150)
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
                enemyone.data.list.AtkCollide = true

                enemyone.setSize(100,56)
                setTimeout(()=>{
                    if(!enemyone.active){ return; }   // ennemi détruit entre-temps
                    enemyone.setSize(24,56)
                    enemyone.data.list.AtkCollide = false
                },50)
            }
            if(enemyone.anims.currentFrame.index >= 12){ 
                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackBoss' === enemyone.anims.currentAnim.key){                                              //attack Boss
            if(enemyone.anims.currentFrame.index === 6){
                enemyone.data.list.AtkCollide = true

                enemyone.setSize(160,73)
                setTimeout(()=>{
                    if(!enemyone.active){ return; }   // ennemi détruit entre-temps
                    enemyone.setSize(30,73);
                    enemyone.data.list.AtkCollide = false;
                },50)
            }
            if(enemyone.anims.currentFrame.index === 14){
                enemyone.data.list.AtkCollide = true
                enemyone.data.list.IsInvulnerable = false
                enemyone.setSize(170,73)
                setTimeout(()=>{
                    if(!enemyone.active){ return; }   // ennemi détruit entre-temps
                    enemyone.setSize(30, 73)
                    enemyone.data.list.AtkCollide = false
                },50)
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
                enemyone.data.list.AtkCollide = true

                enemyone.setSize(100,56)
                setTimeout(()=>{
                    if(!enemyone.active){ return; }   // ennemi détruit entre-temps
                    enemyone.setSize(24,56)
                    enemyone.data.list.AtkCollide = false
                },50)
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

function enemyDie(enmyOne){
    enmyOne.setBounce(0,0) 

    var animsName = 'fall'+enmyOne.data.list.type
    enmyOne.anims.play(animsName, true);
    setAnimListener(enmyOne, 'fall', ()=>{
        if(enmyOne.anims != undefined){
            if(animsName === enmyOne.anims.currentAnim.key){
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

    htblObjct.data.list.health = htblObjct.data.list.health - 1;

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

function setCombo(){
if(comboValue >= 3 && comboValue <= 4){
    Score = Score + 5
}
if(comboValue >= 5 && comboValue <= 9){
    Score = Score + 10
}
if(comboValue >= 10 && comboValue <= 19){
    Score = Score + 25
}
if(comboValue >= 20 && comboValue <= 29){
    Score = Score + 50
}
if(comboValue >= 30 && comboValue <= 39){
    Score = Score + 100
}
if(comboValue >= 40 && comboValue <= 49){
    Score = Score + 150
}
if(comboValue >= 50 && comboValue <= 99){
    Score = Score + 250
}
if(comboValue >= 100){
    Score = Score + 500
}
return comboValue = 0
}
function dealEvent(){
    if(Score >= 1000){
        var merchant = Item.getChildren().find(function(item){ return item.data.list.id === 2; }).body
        merchant.checkCollision.none = true;
        Score = Score - 1000;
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
function uploadScore(username, score) {
    var request = new XMLHttpRequest();
    request.onreadystatechange = function () {
        if (this.readyState == 4 && this.status == 200) {
            console.log('ok');
            console.log(username + score);
        }
    }
    request.open("GET", "uploadscore.php?user=" + username + "&score=" + score);
    request.setRequestHeader("Content-type", "application/json");
    request.send();
}

function startGameEvent(){
    if(startGame){
        if(scoreView){
        }else{
            player.x = 680;
            player.y = 1890;
            playerVelocityX = 270;
            touchesAttack.enabled = true;
            spawnDetector.body.position.x = player.x - 390
            spawnDetector.body.position.y = player.y - 240
            startGame = false;
            rageCloud.anims.play('rage',true);
            soundVolume = 1;
            themeSong.play();
        }

    }else{
        if(scoreView === true){
            startGame = true;
            scoreView = false;
            HighScoreText.setVisible(false);
        }
    }
}

