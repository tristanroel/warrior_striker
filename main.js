var configuration = {
    type: Phaser.AUTO,
    pixelArt : true,
    width : 3000,
    height : 1780,
    backgroundColor : '#FFFFFF',
    fps: {
        target: 50,
        forceSetTimeOut: true
      },
    input : {
        gamepad : true
    },
    scale:{
       mode : Phaser.Scale.FIT,
       autoCenter: true,
    //    width : 720,
    //    height : 420,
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
    },
    audio: {
        disableWebAudio: true
    }
}

var game = new Phaser.Game(configuration);

var cameraPlayer;

var startGame; //Boolean
var scoreView; //Boolean
var controlHelp;
var leftkey;
var rightkey;
var upkey;
var touchesAttack;    


///Provisoire
var theGamePad;
var gamepadJump; // : boolean
var gamepadAttack; // : boolean
/////////////////////////////////
var gamePadCombo;

// var TouchLeft;
// var TouchRight;
// var TouchUp;
// var TouchDown;
// var TouchJump;
// var TouchAttack;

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

var comboValue = 0;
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

// var spebar;
var countTest = 0;

//song
var themeSong;
var gameoverSong;
var swordImpact;
var swordImpact2;
var coinImpact;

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

function preload(){
////////////////////////////////////////////////////// LOADING

    this.load.on('progress', function (value) {
        console.log(value);
    });
                
    this.load.on('fileprogress', function (file) {
        console.log(file.src);
    });
    this.load.on('complete', function () {
        console.log('complete');
    });

//////////////////////////////////////////////////////////////
    this.load.audio('theme', ['assets/audio/gamesong.mp3']);
    this.load.audio('gameover', ['assets/audio/gameover.mp3']);
    this.load.audio('swordImpact', ['assets/audio/Impact5.mp3']);
    this.load.audio('swordImpact2', ['assets/audio/swordImpact4.mp3']);
    this.load.audio('coinImpact', ['assets/audio/coinImpact.mp3']);
    this.load.audio('air', ['assets/audio/Air.mp3']);
   //this.load.audio('ImpactEnemies', ['assets/audio/Poutchack.mp3']);

    //this.load.scenePlugin('AnimatedTiles', 'https://raw.githubusercontent.com/nkholski/phaser-animated-tiles/master/dist/AnimatedTiles.js', 'animatedTiles', 'animatedTiles');   
    this.load.scenePlugin('AnimatedTiles', 'animatedTiles.js', 'animatedTiles', 'animatedTiles');   
    this.load.spritesheet('spebar', 'assets/Sprites/Spebar.png',{frameWidth : 74, frameHeight : 10});
    
    this.load.image('forest', 'assets/levelOne/Decor2.png');
    this.load.tilemapTiledJSON('tiles', 'assets/levelOne/forest.json')

    this.load.spritesheet('controlHelp','assets/Sprites/controlHelp.png', {frameWidth : 501, frameHeight : 318});
    this.load.spritesheet('piecette','assets/Coin.png', {frameWidth : 8, frameHeight : 8});
    this.load.spritesheet('seal','assets/Sprites/fx.png', {frameWidth : 170, frameHeight : 170});

    this.load.spritesheet('hero', 'assets/Sprites/hero.png',{frameWidth: 170, frameHeight: 170});

    this.load.spritesheet('enemy', 'assets/Sprites/enemy.png',{frameWidth: 200, frameHeight: 200});
    this.load.spritesheet('theEnemyBoss', 'assets/Sprites/boss1.png',{frameWidth: 288, frameHeight: 288});

}

/////////////////////////////////////////////////////////////////////////////////////       CREATE
function create(){


    //	You can listen for each of these events from Phaser.Loader
    //downloadScore();
    if(localStorage.getItem('score') === null){
        personalBest = 0;
    }else{
   
            // var tagName = localStorage.getItem('name');
            // console.log(tagName + tagName.length);
            // if(tagName.length < 10){
            //     var number = Math.abs(tagName.length - 10);
            //     console.log(number);
            //     var space = '_';
            //     for(let i = 0; i < number; i++){
            //         tagName = tagName + space;
            //         console.log(tagName);
            //     }
            //     uploadScore(tagName, personalBest);
            // }
        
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
    messageFunTextList = ['pouet','Good!', 'Nice!','Yes!','Great!','Cool!','Perfect!','Graceful!','Nicely Done! ','Impressive!','Remarkable!','Powerful!','Very Nice!!','Excellent!!','Slice!!','RAGE MODE !','Good Job!','Well-Done!','Crush!!','Super!','Spreads!','Really Good!!','Nice Trick!!','Ruthless!','','Nice Butchery!!','YES!!','Technical!','Killings!!','Execution!!','Excessive!!','PrettyDanceStep!!','"Baked-Ham"','FATALITY!!!','Continue?','Rhythmic!!','Nice Synthesis!!','Fatal Sequence!!!','OVERDRIVE!!!','High Velocity!!','Dithirambic!!','You Are Scary!!','Well!!','Right!!','Without Respite!','Tenseiken Slash!!','Finish Them!!','DESTRUCTOR-MODE','Relentless!!','In Mind!!','INSANE!!','Merciless!!!','WhatAreYourLimits!?','BELLISSIMO!!','Tasty!!!!','Still COOL!!','DRY!!','Hard!!!','Impressed!!!','Don\'t Cry Baby!!','','GRANDIOSE!!!','SunlightYellowOverdrive!!','EXPLOSIVE!','DestroyYourEnemies!!','Very Cool!','FeedsYourBladeWithBlood!','Bullying!!!','Too Fast!!','I can\'t Follow!!','Nice Try!!','Easy to Break!','Emotional Damage!!','BURNING!!','Very Well!','Obliterate!!!','Grinding!!','Blade Infusion!!!','Splash!!','Quarter Circle!!','Divide!!','BreezeFromTheAir!!','splits!','Angry Kid!!','BROKEN!!','Without Limit!','UNBELIEVABLE!!','Enraged!!','Delicately!','Strike!','Famous!!','Magic!!','Very Good!','For Honor!!','Deadly Dance!!!','Heroic Madness!!!','Last Breath!!','Twisted Barrel!!','Unlimited!!','Wind Dance!!!','Slash!!','Iron Wall!!','Great Performance!','SUCCESS!!!','Cutting Edge!!','Brilliant!!','Human Blade!!!','Audacious!','Sharpness!!!','SHRED!!','Fatal Blow!!! ','LETHAL!','Quick Destruction!','BURNING!!','Synchronized!!','Pungent!','SPICY!','Efficient!!','Okey!!','COMBO-BREAKER!!!','Deadly!!!','Lethal Shot!!!','SERIOUS SEQUENCE!','You Got It, Baby?!!','Effective!!','CLEAN!!','it\'s not possible!?','OUGISHIPUKOGETSUSAN!','Fast Fury!!!','INTENSE!!','Sword Master!!','Destroy Them All!!','Slices The Universe!!','WAOUH!!!','Rapid Anger','Incredible!!','Marvelous!!','Oh My God!','OneTooMany?!','Unthinkable!!','OWN!!','Gracious!!','MAD!!','Powerful!!','STRONG!!','Fast Combo!!!','HowAreYouToday?','Dance Of Death!!','KILL THEM ALL!!','MASSACRE!!','Beautifull!!','No Time To Die !!!','For Glory!!!','Sensational!!','OK!!!','WonderFull!!!','Gorgeous!','NO MERCY','Excellent!!!','Mesmerizing!!','Quick And Efficient!','HEAVY!!','CumberSome!!!','BERSERKER!!','Crazed!!','Fabulous!!','So Bulky!','Overwhelming!!','OVERKILL!!!','In Trance State!','BIG FLOW!!','High-intensity!!!','Invincible!!','Overly Strong!!!','Amazing!!!','OverPowering!','Hypnotic!!','Stupefying!!','You\'re a GOD!!','Beyond the Limits!', 'CRAZY!!!', 'IMPOSSIBLE!!!','Take My Virginity!!','DIVINE !!','You\'re a MONSTER!!']
    Alphabet = ['end','A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','',' Confirm'];
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    /// SONG
    themeSong = this.sound.add('theme',{volume: 0.09});
    gameoverSong = this.sound.add('gameover',{volume: 0.09});
    coinImpact = this.sound.add('coinImpact',{volume: 0.9});
    swordImpact = this.sound.add('swordImpact',{volume: 0.04});
    swordImpact2 = this.sound.add('swordImpact2',{volume: 0.016});
    //swordImpactEnemies = this.sound.add('ImpactEnemies',{volume: 0.24});
    swordAir = this.sound.add('air',{volume: 0.4});
    themeSong.loop = true ;
    gameoverSong.stop();
    //themeSong.play();



   /// OBJECT
    //skyBg = this.add.tileSprite(1500, 800, 404, 482, 'sky').setScale(2); //image ciel
    skyBg = this.add.tileSprite(1500,900,501,318,'controlHelp', 13, true).setScale(1.5);    // controlHelp

    skyBg.setScrollFactor(0,0)
   
    ////////////////////////////////////////////////////////////////////

    // LEVEL
    
    const map = this.make.tilemap({ key : 'tiles'})                                                    // TILED level
    const tileset = map.addTilesetImage('map','forest');

    const ClimbTile = map.createLayer('VerticalClimb', tileset, -200, 0)
    const ResetTile = map.createLayer('Reset', tileset, -200, 0)
    const DieTile = map.createLayer('DieTiles', tileset, -200, 0)
    const Spawner = map.createLayer('Spawners', tileset, -200, 0)
    const SpawnerCrossBow = map.createLayer('SpawnersCrossBow', tileset, -200, 0)
    const SpawnerAssassin = map.createLayer('SpawnersAssassin', tileset, -200, 0)
    const SpawnerSpearMan = map.createLayer('SpawnersSpearMan', tileset, -200, 0)
    const SpawnerPoleAxe = map.createLayer('SpawnersPoleAxe', tileset, -200, 0)
    const SpawnerRunMan = map.createLayer('SpawnersRunMan', tileset, -200, 0)
    const SpawnerBox = map.createLayer('SpawnersBox', tileset, -200, 0)
    const SpawnerItemOne = map.createLayer('ItemOne', tileset, -200, 0)
    const SpawnerItemTwo = map.createLayer('ItemTwo', tileset, -200, 0)
    const BackGround = map.createLayer('Fond', tileset, -200, 0)
    const newPlatform = map.createLayer('Ground', tileset, -200, 0)
    CrossPlatform = map.createLayer('CrossGround', tileset, -200, 0)
    const Decor = map.createLayer('Decors', tileset, -200, 0)
    
    this.sys.animatedTiles.init(map);

    ClimbTile.setCollisionByProperty({collides : true})
    ResetTile.setCollisionByProperty({collides : true})
    DieTile.setCollisionByProperty({collides : true})
    Spawner.setCollisionByProperty({collides : true})
    SpawnerCrossBow.setCollisionByProperty({collides : true})
    SpawnerAssassin.setCollisionByProperty({collides : true})
    SpawnerSpearMan.setCollisionByProperty({collides : true})
    SpawnerPoleAxe.setCollisionByProperty({collides : true})
    SpawnerRunMan.setCollisionByProperty({collides : true})
    SpawnerBox.setCollisionByProperty({collides : true})
    SpawnerItemOne.setCollisionByProperty({collides : true})
    SpawnerItemTwo.setCollisionByProperty({collides : true})
    newPlatform.setCollisionByProperty({collides : true})
    CrossPlatform.setCollisionByProperty({collides : true})

    ClimbTile.setScale(2);
    ClimbTile.setVisible(false);
    ResetTile.setScale(2);
    DieTile.setScale(2);
    Spawner.setScale(2);
    SpawnerCrossBow.setScale(2);
    SpawnerAssassin.setScale(2);
    SpawnerSpearMan.setScale(2);
    SpawnerPoleAxe.setScale(2);
    SpawnerRunMan.setScale(2);
    SpawnerBox.setScale(2);
    SpawnerItemOne.setScale(2);
    SpawnerItemTwo.setScale(2);
    Spawner.setVisible(false); //
    SpawnerCrossBow.setVisible(false); //
    SpawnerAssassin.setVisible(false); //
    SpawnerSpearMan.setVisible(false); //
    SpawnerPoleAxe.setVisible(false); //
    SpawnerRunMan.setVisible(false); //
    SpawnerBox.setVisible(false); //
    SpawnerItemOne.setVisible(false); //
    SpawnerItemTwo.setVisible(false); //
    BackGround.setScale(2);
    newPlatform.setScale(2);
    CrossPlatform.setScale(2);
    Decor.setScale(2);
    Decor.setDepth(1);
    
    CrossPlatform.faceLeft = false;
    CrossPlatform.faceRight = false;
    CrossPlatform.faceBottom = false;

    Spawner.setData('Activate', false);

    ////////////////////////////////////////////////////////////////////

    healthBar = this.add.rectangle(1205,685,120,10,0xB14F37);                                   //healthbar
    healthBar.setScrollFactor(0,0);
    healthBar.setDepth(2);

    specialBar = this.add.rectangle(1205,705,120,10,0xFDCA7F);                               //specialbar
    specialBar.setScrollFactor(0,0);
    specialBar.setDepth(2);

    healthBarBoss = this.add.rectangle(1495,1075,600,20,0xB14F37);                              //healthbarBoss
    // var healthBarBoss = new Phaser.GameObjects.Rectangle(this,1495,1075,600,20,0xB14F37);    
    healthBarBoss.setScrollFactor(0,0);
    healthBarBoss.setStrokeStyle(8, 0xFFFFFF)
    healthBarBoss.setDepth(2);
    healthBarBoss.setVisible(false);

    var heabar = this.add.image(1215,685,'spebar',1).setScale(2).setDepth(2);
    heabar.setScrollFactor(0,0);

    var spebar = this.add.image(1215,705,'spebar',0).setScale(2).setDepth(2);
    spebar.setScrollFactor(0,0);

    var sealbar = this.add.image(1385,685,'spebar',2).setScale(2).setDepth(2);
    sealbar.setScrollFactor(0,0);

    var itembar = this.add.image(1385,705,'spebar',11).setScale(2).setDepth(2);
    itembar.setScrollFactor(0,0);
    console.log(itembar);
    

    Coin = this.physics.add.group({                                                     // Coin
        //key :'piecette',
        //setXY:{x: -400, y :30},
        //visible : false,
    });
    

    colideATKEnemy = this.physics.add.group({allowGravity : false})                     // collide attack enemies

    Arrow = this.physics.add.group({allowGravity : false})                              // Arrow 

    Item = this.physics.add.group({allowGravity : false})                              // Item 
        

    // seal = this.physics.add.sprite(4700,1100,'seal').setScale(2);
    // seal.body.setSize(25, 58) 
    // seal.body.allowGravity = false;
    
    rageCloud = this.add.sprite(1490,880,'seal').setScale(2)
    rageCloud.setScrollFactor(0,0);
    rageCloud.setDepth(1);

    oldfilter = this.add.sprite(1500,850,'controlHelp',22, true).setScale(1.5).setDepth(3);
    oldfilter.setScrollFactor(0,0);
    oldfilter.alpha = 0.05
    //console.log(oldfilter);
    var particles = this.add.particles('hero', 212,true)
    //particles.setScale(2);
    var emitter = particles.createEmitter({
        x : 0,
        y : -999,
        lifespan: 2000,
        //gravityY: 1000,
        bounce: 0.9,
        scale: { start: 0.12, end: 0 },
        //bounds: { x: 50, y: 0, w: 50, h: 0 },
        //angle: { min: 225, max: 315 },
        //speed: { min: 100, max: 300 },
        speed: 200 ,
        //bounds: { x: 0, y: 100, w: 350, h: 200 },
        //frequency: 1,
        blendMode: 'ADD',
        delay : 1,
        
    });
    emitter.stop()
    // emitter.active = false;
    // AlphabetCount.tweens.add({
    //     targets: graphics,
    //     alpha: 0,
    //     ease: 'Cubic.easeOut',  
    //     duration: 500,
    //     repeat: -1,
    //     yoyo: true
    //   });

    hittableObject = this.physics.add.group({immovable: true})                          // enemy and other...

    controlHelp = this.add.sprite(1500,885,'controlHelp').setScale(1.5).setDepth(2);    // controlHelp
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
    
    DestroyArrow = this.add.sprite(1600,850,'seal',15).setScale(2);                      // Destroy Arrow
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
    //spawnDetector.setData('Active', false)
    spawnDetector.setVisible(false)
    spawnDetector.body.allowGravity = false;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    // TEXT

    text = this.add.text(1145,1095, 'version : O.51 | 24.12.22     t.roel' , {fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    personalBestText = this.add.text(1480,672,'YOUR BEST : 0',{ fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    scoreText = this.add.text(1710,672, 'SCORE : 0',{ fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    gameOverText = this.add.text(1432,975, '', { fontFamily : 'PixelFont', fontSize : '40px'}).setScrollFactor(0,0);
    comboText = this.add.text(1600,740,'COMBO X0',{ fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    funText = this.add.text(1600,760,'',{ fontFamily : 'PixelFont'}).setScrollFactor(0,0);
    NameText = this.add.text(1313,895,'',{ fontFamily : 'PixelFont', fontSize : '50px', color: '#3d3d3d'}).setScrollFactor(0,0);
    // HighScoreText = this.add.text(1176,675,'',{ fontFamily : 'PixelFont', fontSize : '15px'}).setScrollFactor(0,0);
    //HighScoreText = this.add.bitmapText(1176, 675, { fontFamily : 'PixelFont', fontSize : '15px'}, 'Phaser 3\nBitmap Text\nOrigin and Scale', 48, 1);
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

    cameraPlayer = this.cameras.main.startFollow(player).setZoom(4);
 
    //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    // COLLISIONS

    this.physics.add.collider(colideATK, Arrow, function(atk,arrow){
        // DestroyArrow.setY(player.y);
        if(player.flipX === true){
            DestroyArrow.setX(1400)
            DestroyArrow.flipX = true
        }
        if(player.flipX === false){
            DestroyArrow.setX(1600)
            DestroyArrow.flipX = false
        }
        DestroyArrow.anims.play('breackArrow', true);
        slashAtk.setY(player.y)
        if(player.flipX === true){slashAtk.setX(player.x -100)}
        if(player.flipX === false){slashAtk.setX(player.x +100)}

        slashAtk.anims.play('slashed', true)
        slashAtk.rotation = Phaser.Math.Between(0,2);

        arrow.setY(0)
        //arrow.setX(player.x + 500)

    })
 
    this.physics.add.overlap(Item, player, function(theplayer,item){
        //console.log(item);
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
            //console.log(item.setFrame(9));
        }else{
            item.destroy();
        }
    })

        this.physics.add.overlap(Coin, player, function(theplayer, piepiece){   // collision pieces et joueur 
            coinImpact.play();

            Score++;
            piepiece.destroy();
            //console.log('Score : '+Score);
            })

        this.physics.add.collider(player, Arrow, function(plyr,arrw){           // collision Fleches + joueur
            arrw.setY(-999)
            arrw.setX(0)
            arrw.setVelocityY(0)
            // console.log(plyr.data.list.Guard);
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
           // playerCanFall = true;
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
            hittableObject.children.entries.length = 0
            //console.log(hittableObject);
            resetBlockCounter ++
            console.log(resetBlockCounter);
            reset.collideDown = false
            reset.collideLeft = false
            reset.collideRight = false
            reset.collideUp = false
        });
        this.physics.add.collider(SpawnerCrossBow, spawnDetector, function(detector, spawn){    // spawn crossBow
            //console.log(spawn);
            spawn.collideDown = false
            spawn.collideLeft = false
            spawn.collideRight = false
            spawn.collideUp = false
            spawnCounter ++;

            detector.body.position.x = player.body.position.x - 390
            detector.body.position.y = player.body.position.y - 240
            createEnemies(spawn,'CrossBow',false);
        });
        this.physics.add.collider(SpawnerAssassin, spawnDetector, function(detector, spawn){    // spawn crossBow
            //console.log(spawn);
            spawn.collideDown = false
            spawn.collideLeft = false
            spawn.collideRight = false
            spawn.collideUp = false
            spawnCounter ++;

            detector.body.position.x = player.body.position.x - 390
            detector.body.position.y = player.body.position.y - 240
            createEnemies(spawn,'Assassin',false);
        });
        this.physics.add.collider(SpawnerSpearMan, spawnDetector, function(detector, spawn){    // spawn crossBow
           // console.log(spawn);
            spawn.collideDown = false
            spawn.collideLeft = false
            spawn.collideRight = false
            spawn.collideUp = false
            spawnCounter ++;

            detector.body.position.x = player.body.position.x - 390
            detector.body.position.y = player.body.position.y - 240
            createEnemies(spawn,'SpearMan',false);
        });
        this.physics.add.collider(SpawnerPoleAxe, spawnDetector, function(detector, spawn){    // spawn crossBow
           // console.log(spawn);
            spawn.collideDown = false
            spawn.collideLeft = false
            spawn.collideRight = false
            spawn.collideUp = false
            spawnCounter ++;

            detector.body.position.x = player.body.position.x - 390
            detector.body.position.y = player.body.position.y - 240
            createEnemies(spawn,'PoleAxe',false);
        });
        this.physics.add.collider(SpawnerRunMan, spawnDetector, function(detector, spawn){    // spawn crossBow
            //console.log(spawn);
            spawn.collideDown = false
            spawn.collideLeft = false
            spawn.collideRight = false
            spawn.collideUp = false
            spawnCounter ++;

            detector.body.position.x = player.body.position.x - 390
            detector.body.position.y = player.body.position.y - 240
            createEnemies(spawn,'RunMan',false);
        });
        this.physics.add.collider(SpawnerBox, spawnDetector, function(detector, spawn){    // spawn crossBow
            //console.log(spawn);
            spawn.collideDown = false
            spawn.collideLeft = false
            spawn.collideRight = false
            spawn.collideUp = false
            spawnCounter ++;

            detector.body.position.x = player.body.position.x - 390
            detector.body.position.y = player.body.position.y - 240
            createEnemies(spawn,'box',false);
        });
        this.physics.add.collider(SpawnerItemOne, spawnDetector, function(detector, spawn){    // spawn ItemOne
            let spawnX = (spawn.pixelX * 2)-200
            let spawnY = (spawn.pixelY * 2)+100
            spawn.collideDown = false
            spawn.collideLeft = false
            spawn.collideRight = false
            spawn.collideUp = false
            spawnCounter ++;

            detector.body.position.x = player.body.position.x - 390
            detector.body.position.y = player.body.position.y - 240
            emitter.x.propertyValue = spawnX
            emitter.y.propertyValue = spawnY

            if(resetBlockCounter < 4){
                Item.children.entries.length = 0;
                var clover = Item.create(spawnX,spawnY-14,'merchant',0,true);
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
            //else if(resetBlockCounter === 1){
            // }else{
            //     var clover = Item.create(spawnX,spawnY,'seal',0,true);
            //     clover.setScale(1.5);
            //     clover.body.setSize(25, 25);
            //     clover.setData('id',0);   
            //     clover.anims.play('clover',true);
            // }
        });
        this.physics.add.collider(SpawnerItemTwo, spawnDetector, function(detector, spawn){    // spawn ItemOne
            let spawnX = (spawn.pixelX * 2)-200
            let spawnY = (spawn.pixelY * 2)+100
            spawn.collideDown = false
            spawn.collideLeft = false
            spawn.collideRight = false
            spawn.collideUp = false
            spawnCounter ++;

            detector.body.position.x = player.body.position.x - 390
            detector.body.position.y = player.body.position.y - 240
            emitter.x.propertyValue = spawnX
            emitter.y.propertyValue = spawnY
            
            var seal = Item.create(spawnX,spawnY,'seal',0,true);
            seal.setScale(1.5);
            seal.body.setSize(25, 25);
            seal.setData('id',1);   
            seal.anims.play('sealflame',true)
        });
        this.physics.add.collider(Spawner, spawnDetector, function(detector, spawn){    // spawn collider
            
            spawn.collideDown = false
            spawn.collideLeft = false
            spawn.collideRight = false
            spawn.collideUp = false

            spawnCounter ++;

            detector.body.position.x = player.body.position.x - 390
            detector.body.position.y = player.body.position.y - 240
            
            createEnemies(spawn,'Enemy1',false);
           
        })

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
                //console.log("overlap", tile.x, tile.y);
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
            //console.log(enemy);
        });
        this.physics.add.collider(DieTile, Coin, function(piepiece,die){
            // console.log(piepiece);
            piepiece.destroy();
        });

        this.physics.add.collider(DieTile, player, function(plyr, die){
            plyr.data.list.health = 0;

            counterMovePlayer = 28;
            //counterMovePlayer = 999;
            //playerInGround = true;

            //console.log(die.collides);
            //die.collides = false;
            //console.log(playerInGround);
        });
        
    
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////// 

    // ENTREES CLAVIER
    
    enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER)
    leftkey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
    rightkey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    upkey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    downkey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    itemKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K);
    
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
    //var PickUpBox = this.input.keyboard.createCombo([83, 73], {resetOnMatch:true, maxKeyDelay:700}); 
    this.input.keyboard.on('keydown-K', function (event) {
        if(player.data.list.Potion === true){
            player.data.list.Potion = false;
            player.data.list.health = 10;
            itembar.setFrame(11);
            console.log('item');
        } 
    });
    this.input.keyboard.on('keydown-J', function (event) {     
        theGamePad.X = false 
        startGameEvent() 
    });

    this.input.keyboard.on('keycombomatch', function(combo){ //verification du secialAtk entrée

        if(playerInGround === true){
            if(combo.keyCodes == tornadoSlashRight.keyCodes){
                if(canShoryu === true){
                    if(player.data.list.special >= 1){
                        counterMovePlayer = 32;
                        tornadoSlash();
                    }
                }
                // console.log('tsr');
            }
            if(combo.keyCodes == tornadoSlashLeft.keyCodes){
                if(canShoryu === true){
                    if(player.data.list.special >= 1){
                        counterMovePlayer = 32;
                        tornadoSlash();
                    }
                }
                // console.log('tsl');
            }
            if(combo.keyCodes == UltraSlashRight.keyCodes){
                if(player.data.list.special >= 3){
                    counterMovePlayer = 33;
                    UltraSlash();
                }
                // console.log('Usr');
            }
            if(combo.keyCodes == UltraSlashLeft.keyCodes){
                if(player.data.list.special >= 3){
                    counterMovePlayer = 33;
                    UltraSlash();
                }
                // console.log('Usl');
            }
            if(combo.keyCodes == ShieldAttackRight.keyCodes){
                if(player.data.list.special >= 2){
                    shieldTackle();
                    counterMovePlayer = 36;
                }
                // console.log('Sar');
            }
            if(combo.keyCodes == ShieldAttackLeft.keyCodes){
                if(player.data.list.special >= 2){
                    shieldTackle();
                    counterMovePlayer = 36;
                }
                // console.log('Sal');
            }
            if(combo.keyCodes == SpinningSlashR.keyCodes){
                //if(player.data.list.special >= 2){
                    spinningSlash();
                    counterMovePlayer = 35;
                //}
                // console.log('Sal');
            }
            if(combo.keyCodes == SpinningSlashL.keyCodes){
                if(player.data.list.special >= 2){
                    spinningSlash();
                    counterMovePlayer = 35;
                }
                // console.log('Sal');
            }
        }else{
            if(combo.keyCodes == tornadoSlashRight.keyCodes){
                if(player.data.list.special >= 2){
                    counterMovePlayer = 34; //35 apparement
                    attackintheair = true;
                    powerAttackJump();
                }
                // console.log('paj');
            }
            if(combo.keyCodes == tornadoSlashLeft.keyCodes){
                if(player.data.list.special >= 2){
                    counterMovePlayer = 34; //35 apparement
                    attackintheair = true;
                    powerAttackJump();
                }
                // console.log('paj');
            }
            if(combo.keyCodes == UltraSlashRight.keyCodes){
                if(player.data.list.special >= 3){
                    player.data.list.special++
                    counterMovePlayer = 33;
                    UltraSlash();
                }
                // console.log('Usr');
            }
            if(combo.keyCodes == UltraSlashLeft.keyCodes){
                if(player.data.list.special >= 3){
                    player.data.list.special++
                    counterMovePlayer = 33;
                    UltraSlash();
                }
                // console.log('Usl');
            }
        }
        
        
    });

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
            // gamePadCombo = gamePadCombo + 'A';
            gamePadCombo.push(74);
            //gamepadAttack = true;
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
                console.log('item');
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
        // if(pad.leftStick.x < 0){    //stick left
        //     gamePadCombo.push(68);
        // }
        // if(pad.leftStick.x > 0){    //stick right
        //     gamePadCombo.push(81);
        // }
           
        //console.log(player.data.list.special);
        // console.log(pad);
        // console.log(pad.leftStick.x);
        let checker = (arr, target) => target.every(v => arr.includes(v));
        let comboResponse;
        for(let i = 0; i < gamePadCombo.length; i++){
            comboResponse = 0;
            //setTimeout(()=>{gamePadCombo = []},500);//270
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
                        console.log(counterMovePlayer);
                        gamePadCombo = [];
                    }
                    let val = i + 1;
                    if(gamePadCombo[val] == 81){
                        let val2 = val + 1;
                        if(gamePadCombo[val2] == 74){ //shoryu
                            //console.log('shoryu');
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
                            //console.log('shoryu');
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
                                    //console.log('ultra');
                                    comboResponse += 2
                                //player.data.list.special++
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
                                    //console.log('ultra');
                                    comboResponse +=2
                                //player.data.list.special++
                                gamePadCombo = [];
                                break;
                            }else if(gamePadCombo[val2] == 73){ //shieldTackle
                                //comboResponse += 3
                                gamePadCombo = [];
                                break;
                            }
                        }
                    }
                }
                if(gamePadCombo[i] == 74){
                    //comboResponse +=7
                    gamepadAttack = true;
                    gamePadCombo = [];
                    break;

                }
                if(gamePadCombo[i] == "H"){
                    if(counterMovePlayer === 999){
                        if(AlphabetCount > 26){AlphabetCount = 0};    
                        AlphabetCount++ 
                        console.log(gamePadCombo);
                        gamePadCombo = [];       
                    }
                }
            }else{
                if(gamePadCombo[i] == 83){
                    let val = i + 1;
                    if(gamePadCombo[val] == 81){
                        let val2 = val + 1;
                        if(gamePadCombo[val2] == 74){ //SpeJump
                            //console.log('spejump');
                            comboResponse+= 5
                            gamePadCombo = [];
                            break;
                        }
                        else if(gamePadCombo[val2] == 73){ //shieldTackle
                            //comboResponse += 3
                            gamePadCombo = [];
                            break;
                        }
                    }else if(gamePadCombo[val] == 68){
                        let val2 = val + 1;
                        if(gamePadCombo[val2] == 74){ //SpeJump
                            //console.log('spejump');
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
                                    //console.log('ultra');
                                    comboResponse += 6
                                //player.data.list.special++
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
                                    //console.log('ultra');
                                    comboResponse +=6
                                //player.data.list.special++
                                gamePadCombo = [];
                                break;
                            }
                        }
                    }
                }if(gamePadCombo[i] == 74){
                    //comboResponse +=7
                    gamepadAttack = true;
                    gamePadCombo = [];
                    break;
                }
            }
        }

        //console.log(comboResponse);
        // console.log(gamePadCombo);
        if(comboResponse == 1){
            //if(canShoryu === true){
                if(player.data.list.special >= 1){
                counterMovePlayer = 32;
                attackintheair = true;
                tornadoSlash();
                // gamepadAttack = false
                }
            //}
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
        //frames: this.anims.generateFrameNumbers('herorun',{frames: [0, 1, 2, 3, 4, 5, 6, 7]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [4, 5, 6, 7, 8, 9, 10, 11]}),
        frameRate: 10,
        //repeat: -1
    })
    this.anims.create({
        key: 'runLeft',
        frames: this.anims.generateFrameNumbers('hero',{frames: [4, 5, 6, 7, 8, 9, 10, 11]}),
        //frames: this.anims.generateFrameNumbers('herorun',{frames: [0, 1, 2, 3, 4, 5, 6, 7]}),
        frameRate: 10,
        //repeat: -1
    });
    firstAtk = this.anims.create({
        key: 'attackOne',
        //frames: this.anims.generateFrameNumbers('heroAttack',{frames: [ 0, 1, 2, 3, 4, 5, 6, 6, 6, 6, 6, 6, 6]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [ 29, 30, 31, 32, 33, 34, 35, 35, 35, 35, 35, 35, 35]}),
        frameRate: 27,
        //repeat: -1
    });
    this.anims.create({
        key: 'attackTwo',
        //frames: this.anims.generateFrameNumbers('heroAttack',{frames: [7, 8, 9, 10, 11, 12, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [36, 37, 38, 39, 40, 41, 42, 42, 42, 42, 42, 42, 42, 42, 42, 42]}),
        frameRate: 24,
        //repeat: -1
    });
    this.anims.create({
        key: 'attackThree',
        //frames: this.anims.generateFrameNumbers('heroAttackthree',{frames: [0, 1, 2, 3, 4, 5, 6, 7, 7, 7, 7, 7]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [43, 44, 45, 46, 47, 48, 49, 50, 50, 50, 50, 50]}),
        frameRate: 19,
        //repeat: -1
    });
    this.anims.create({
        key: 'jump',
        //frames: this.anims.generateFrameNumbers('herojump',{frames: [0,0,0,0,1,1,1,1,1,1]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [12,12,12,12,13,13,13,13,13,13]}),
        frameRate: 12,
        //repeat: -1
    });
    this.anims.create({
        key: 'fall',
        frames: this.anims.generateFrameNumbers('hero',{frames: [13,13,13,13,13,13]}),
        frameRate: 12,
        //repeat: -1
    });
    this.anims.create({
        key: 'jumpAtk',
        // frames: this.anims.generateFrameNumbers('herojumpAtk',{frames: [0, 1, 2, 3, 4, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6 , 6, 6]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [51, 52, 53, 54, 55, 56, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57]}),
        frameRate: 25,
        //repeat: -1
    });
    this.anims.create({
        key: 'guard',
        frames: this.anims.generateFrameNumbers('hero',{frames: [14]}),
        frameRate: 8,
        //repeat: -1
    });
    this.anims.create({
        key: 'protectGuard',
        //frames: this.anims.generateFrameNumbers('heroGuard',{frames: [24, 25, 26, 27, 28, 28, 28, 28, 28, 28]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [172, 173, 174, 175, 176, 176,176,176,176,176 ]}),
        frameRate: 8,
        //repeat: -1
    });
    this.anims.create({
        key: 'knockBack',
        //frames: this.anims.generateFrameNumbers('heroKnockBack',{frames: [5, 0, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5]}),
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
        // frames: this.anims.generateFrameNumbers('shoryu',{frames: [0, 2, 3, 4, 5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7]}),
        // frames: this.anims.generateFrameNumbers('shoryu',{frames: [0, 1, 2, 2, 3, 4, 5, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 11, 11, 11]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [58, 59, 60, 60, 61, 62, 63, 64, 65, 65, 66, 66, 67, 67, 68, 68, 69, 69, 69, 69, 69]}),
        frameRate: 12,
        repeat : -1,
    });
    this.anims.create({
        key: 'shieldAttack',
        //frames: this.anims.generateFrameNumbers('shieldTackle',{frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 12, 12, 12, 12, 12]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 80, 81, 70, 70, 70, 70, 70]}),
        frameRate: 25,
    });
    this.anims.create({
        key: 'specialAirSlash',
        //frames: this.anims.generateFrameNumbers('specialairslash',{frames: [0, 1, 2, 2, 3, 4, 5, 6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8]}),
        //frames: this.anims.generateFrameNumbers('hero',{frames: [82, 83, 84, 84, 85, 86, 85, 86, 87, 88, 88, 88, 88, 88, 88, 88, 88, 88, 88, 88, 88, 88, 88, 88, 88, 88]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [82, 83, 84, 84, 85, 86, 87, 88, 89, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90]}),
        frameRate: 16,
        repeat : -1,
    });
    this.anims.create({
        key: 'spinningSlash',
        //frames: this.anims.generateFrameNumbers('heroGuard',{frames: [14, 15, 16, 17, 18, 19, 20, 21, 22, 18]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [163, 164, 165, 166, 167, 168, 169, 170, 171, 167]}),
        frameRate: 16,
        //repeat: -1
    });
    this.anims.create({
        key: 'ultra',
        //frames: this.anims.generateFrameNumbers('ultimate',{frames: [0, 1, 23, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 59, 59, 59, 59, 59]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [91, 92, 114, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 148, 148, 148, 148, 148, 148, 148]}),
        frameRate: 25,
    });
    // this.anims.create({
    //     key: 'pushBox',
    //     frames: this.anims.generateFrameNumbers('pushBox',{frames: [0, 1, 2, 3, 4, 5]}),
    //     frameRate: 8,
    // });
    this.anims.create({
        key: 'climb',
        //frames: this.anims.generateFrameNumbers('heroClimb',{frames: [0, 1, 3, 4, 5, 5, 6, 6]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [22, 23, 25, 26, 27, 27, 28, 28]}),
        frameRate: 6,
    });

    ///// animation box

    this.anims.create({
        key: 'damageOne',
        //frames: this.anims.generateFrameNumbers('box',{frames: [0, 1, 2, 3, 4, 5, 6, 7]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [183, 183, 184, 185, 186, 187, 187, 187]}),
        frameRate: 15,
        //repeat: -1
    });
    this.anims.create({
        key: 'damageTwo',
        //frames: this.anims.generateFrameNumbers('box',{frames: [8, 9, 10, 11, 12]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [188, 189, 190, 191, 191]}),
        frameRate: 15,
        //repeat: -1
    });
    this.anims.create({
        key: 'damageLast',
        //frames: this.anims.generateFrameNumbers('box',{frames: [12, 17, 18, 19, 20, 21, 22, 23]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [191, 196, 197, 198, 199, 200, 201, 202]}),
        frameRate: 15,
        //repeat: -1
    });

    this.anims.create({
        key: 'dgOne',
        //frames: this.anims.generateFrameNumbers('box',{frames: [0, 1, 2, 3, 4, 5, 6, 7]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [213, 213, 214, 215, 216, 217, 217, 217]}),
        frameRate: 15,
        //repeat: -1
    });
    this.anims.create({
        key: 'dgTwo',
        //frames: this.anims.generateFrameNumbers('box',{frames: [8, 9, 10, 11, 12]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [218, 219, 220, 221, 221]}),
        frameRate: 15,
        //repeat: -1
    });
    this.anims.create({
        key: 'dgLast',
        //frames: this.anims.generateFrameNumbers('box',{frames: [12, 17, 18, 19, 20, 21, 22, 23]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [222, 223, 224, 225, 226, 202, 202, 202]}),
        frameRate: 15,
        //repeat: -1
    });

    ///// animations enemy

    this.anims.create({
        key: 'stancebox',
        //frames: this.anims.generateFrameNumbers('box',{frames : [0]}),
        frames: this.anims.generateFrameNumbers('hero',{frames : [183]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stancebarrels',
        //frames: this.anims.generateFrameNumbers('box',{frames : [0]}),
        frames: this.anims.generateFrameNumbers('hero',{frames : [213]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stanceEnemy1',
        //frames: this.anims.generateFrameNumbers('theEnemy',{frames : [1]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [0]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stanceCrossBow',
        //frames: this.anims.generateFrameNumbers('theEnemyCrossBow',{frames : [10]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [112]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stancePoleAxe',
        //frames: this.anims.generateFrameNumbers('theEnemyPoleAxe',{frames : [0]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [60]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stanceSpearMan',
        //frames: this.anims.generateFrameNumbers('theEnemySpearMan',{frames : [0]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [44]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stanceAssassin',
        //frames: this.anims.generateFrameNumbers('theEnemyAssassin',{frames : [0]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [17]}),
        frameRate: 6,
    });
    this.anims.create({
        key: 'stanceRunMan',
        //frames: this.anims.generateFrameNumbers('theEnemyRunMan',{frames : [0]}),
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
        //frames: this.anims.generateFrameNumbers('theEnemy',{frames : [1, 2, 3, 4]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [1, 2, 3, 4]}),
        frameRate: 4,
        repeat : -1,
    });
    this.anims.create({
        key: 'walkCrossBow',
        //frames: this.anims.generateFrameNumbers('theEnemyCrossBow',{frames : [16, 17, 18, 19]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [118, 119, 120, 121]}),
        frameRate: 4,
        repeat : -1,
    });
    this.anims.create({
        key: 'walkPoleAxe',
       //frames: this.anims.generateFrameNumbers('theEnemyPoleAxe',{frames : [1, 2, 3, 4]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [61, 62, 63, 64]}),
        frameRate: 3,
        repeat : -1,
    });
    this.anims.create({
        key: 'walkSpearMan',
        //frames: this.anims.generateFrameNumbers('theEnemySpearMan',{frames : [1, 2, 3, 4]}),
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
        //frames: this.anims.generateFrameNumbers('theEnemy',{frames : [4, 5, 5, 6, 7, 8, 9, 9, 9, 0, 0, 0, 0, 0, 0, 0, 0]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [4, 5, 5, 6, 7, 8, 9, 9, 9, 0, 0, 0, 0, 0, 0, 0, 0]}),
        frameRate: 15,
    });
    this.anims.create({
        key: 'attackCrossBow',
        //frames: this.anims.generateFrameNumbers('theEnemyCrossBow',{frames : [ 10, 10, 10, 10, 0, 0, 0, 0, 1, 2, 3, 3, 3, 3, 3, 4, 5, 5, 5, 6, 7, 7, 7, 7, 8, 8, 9, 9]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 112, 112, 112, 112, 102, 102, 102, 102, 103, 104, 105, 105, 105, 105, 105, 106, 107, 107, 107, 108, 108, 108, 109, 110, 111, 112, 112, 112]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'attackPoleAxe',
        //frames: this.anims.generateFrameNumbers('theEnemyPoleAxe',{frames : [ 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 7, 8, 9, 10, 11, 11, 11, 11, 12, 13, 14, 15, 16, 17, 17, 0, 0, 0]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 65, 65, 65, 65, 65, 66, 66, 66, 66, 66, 67, 68, 69, 70, 71, 71, 71, 71, 72, 73, 74, 75, 76, 76, 76, 60, 60, 60]}),
        frameRate: 15,
    })
    this.anims.create({
        key: 'attackSpearMan',
        //frames: this.anims.generateFrameNumbers('theEnemySpearMan',{frames : [ 0, 5, 5, 5, 6, 7, 8, 0, 0, 0, 0, 0, 0, 0, 0]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 44, 49, 49, 49, 50, 51, 52, 44, 44, 44, 44, 44, 44, 44, 44]}),
        frameRate: 15,
    })
    this.anims.create({
        key: 'attackAssassin',
        //frames: this.anims.generateFrameNumbers('theEnemyAssassin',{frames : [ 5, 11, 11, 11, 12, 13, 5, 5, 5, 5, 5, 0, 0, 0]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 22, 28, 28, 28, 29, 30, 22, 22, 22, 22, 22, 17, 17, 17]}),
        frameRate: 10,
    })
    this.anims.create({
        key: 'attackTwoAssassin',
        //frames: this.anims.generateFrameNumbers('theEnemyAssassin',{frames : [ 15, 16, 16, 16, 17, 17, 17, 18, 19, 19, 15]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 32, 33, 33, 33, 34, 34, 34, 35, 36, 36, 32]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'attackRunMan',
        //frames: this.anims.generateFrameNumbers('theEnemyRunMan',{frames : [ 5, 5, 6, 6, 7, 7, 7, 8, 9, 10, 10, 10, 0, 0, 0]}),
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
        //frames: this.anims.generateFrameNumbers('theEnemy',{frames : [ 10, 11, 11, 11, 11, 11, 11, 11, 0]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 10, 11, 11, 11, 11, 11, 11, 11, 0]}),
        frameRate: 9,
    });
    this.anims.create({
        key: 'knockbackCrossBow',
        //frames: this.anims.generateFrameNumbers('theEnemyCrossBow',{frames : [ 11, 12, 12, 12, 12, 12, 12, 8, 8]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 113, 114, 114, 114, 114, 114, 114, 111, 111]}),
        frameRate: 9,
    });
    this.anims.create({
        key: 'knockbackPoleAxe',
        //frames: this.anims.generateFrameNumbers('theEnemyPoleAxe',{frames : [ 18, 19, 19, 19, 19, 19, 19, 0, 0]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [ 77, 78, 78, 78, 78, 78, 78, 60, 60]}),
        frameRate: 9,
    });
    this.anims.create({
        key: 'knockbackSpearMan',
        //frames: this.anims.generateFrameNumbers('theEnemySpearMan',{frames : [9, 10, 10, 10, 10, 10, 10, 10, 0]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [53, 54, 54, 54, 54, 54, 54, 54, 44]}),
        frameRate: 9,
    });
    this.anims.create({
        key: 'knockbackAssassin',
        //frames: this.anims.generateFrameNumbers('theEnemyAssassin',{frames : [20, 21, 21, 21, 21, 21, 21, 21, 0]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [37, 38, 38, 38, 38, 38, 38, 38, 17]}),
        frameRate: 9,
    });
    this.anims.create({
        key: 'knockbackRunMan',
        //frames: this.anims.generateFrameNumbers('theEnemyRunMan',{frames : [11, 12, 12, 12, 12, 12, 12, 12, 0]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [95, 96,96,96,96,96,96,96, 84]}),
        frameRate: 9,
    });
    this.anims.create({
        key: 'knockbackBoss',
        frames: this.anims.generateFrameNumbers('theEnemyBoss',{frames : [28, 29, 29, 29, 29, 29, 29, 29, 12]}),
        frameRate: 9,
    });
    // this.anims.create({
    //     key: 'fallEnemy1',
    //     frames: this.anims.generateFrameNumbers('theEnemyfall',{frames : [0, 1, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]}),
    //     frameRate: 8,
    // })
    this.anims.create({
        key: 'fallEnemy1',
        //frames: this.anims.generateFrameNumbers('theEnemy',{frames : [10, 11, 12, 13, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [10, 11, 12, 13, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'fallCrossBow',
        //frames: this.anims.generateFrameNumbers('theEnemyCrossBow',{frames : [12, 13, 14, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [114, 115, 116, 117,117,117,117,117,117,117,117,117,117,117,117]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'fallPoleAxe',
        //frames: this.anims.generateFrameNumbers('theEnemyPoleAxe',{frames : [19, 20, 21, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [78, 79, 80, 81, 81, 81, 81, 81, 81, 81, 81, 81, 81, 81, 81]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'fallSpearMan',
        //frames: this.anims.generateFrameNumbers('theEnemySpearMan',{frames : [10, 11, 12, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [54, 55, 56, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57, 57]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'fallAssassin',
        //frames: this.anims.generateFrameNumbers('theEnemyAssassin',{frames : [21, 22, 23, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [38, 39, 40, 41, 41, 41, 41, 41, 41, 41, 41, 41, 41, 41]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'fallRunMan',
        //frames: this.anims.generateFrameNumbers('theEnemyRunMan',{frames : [12, 13, 14, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15]}),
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
        //frames: this.anims.generateFrameNumbers('box',{frames : [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 24, 24, 24, 24, 24]}),
        frames: this.anims.generateFrameNumbers('hero',{frames : [194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 203, 203, 203, 203, 203]}),
        frameRate: 15,
    })
    this.anims.create({
        key: 'ejectEnemy1',
        //frames: this.anims.generateFrameNumbers('theEnemy',{frames : [11, 11, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12, 13, 13, 13, 13, 13, 13, 13, 13]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [11, 11, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12, 13, 13, 13, 13, 13, 13, 13, 13]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'ejectCrossBow',
        //frames: this.anims.generateFrameNumbers('theEnemyCrossBow',{frames : [13, 13, 13, 13, 13, 13, 14, 14, 14, 14, 14, 14, 15, 15, 15, 15, 15, 15, 15, 15]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [115, 115, 115, 115, 115, 115, 116, 116, 116, 116, 116, 116, 117, 117, 117, 117, 117, 117, 117, 117]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'ejectPoleAxe',
        //frames: this.anims.generateFrameNumbers('theEnemyPoleAxe',{frames : [20, 20, 20, 20, 20, 20, 21, 21, 21, 21, 21, 21, 22, 22, 22, 22, 22, 22, 22, 22]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [79, 79, 79, 79, 79, 79, 80, 80, 80, 80, 80, 80, 81, 81, 81, 81, 81, 81, 81, 81]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'ejectSpearMan',
        //frames: this.anims.generateFrameNumbers('theEnemySpearMan',{frames : [11, 11, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12, 13, 13, 13, 13, 13, 13, 13, 13]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [55, 55, 55, 55, 55, 55, 56, 56, 56, 56, 56, 56, 57, 57, 57, 57, 57, 57, 57, 57]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'ejectAssassin',
        //frames: this.anims.generateFrameNumbers('theEnemyAssassin',{frames : [21, 21, 21, 21, 21, 21, 22, 22, 22, 22, 23, 23, 24, 24, 24, 24, 24, 24, 24, 24]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [37, 37, 37, 37, 37, 37, 38,38,38,38,39,39,40,40,40,40,40,40,40,40]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'ejectRunMan',
        //frames: this.anims.generateFrameNumbers('theEnemyRunMan',{frames : [12, 12, 12, 12, 12, 12, 13, 13, 13, 13, 14, 14, 15, 15, 15, 15, 15, 15, 15, 15]}),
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
        //frames: this.anims.generateFrameNumbers('theEnemy',{frames : [15 ,16, 16,16, 16,16, 16, 15, 15]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [15 ,16, 16,16, 16,16, 16, 15, 15]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'expulseCrossBow',
        //frames: this.anims.generateFrameNumbers('theEnemyCrossBow',{frames : [20, 21, 21, 21, 21, 21, 21, 20, 20]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [122, 123, 123, 123, 123, 123, 123, 122, 122]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'expulsePoleAxe',
        //frames: this.anims.generateFrameNumbers('theEnemyPoleAxe',{frames : [20, 21, 21, 21, 21, 21, 21, 20, 20]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [79, 80, 80, 80, 80, 80, 80, 79, 79]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'expulseSpearMan',
        //frames: this.anims.generateFrameNumbers('theEnemySpearMan',{frames : [14, 15, 15, 15, 15, 15, 15, 14, 14]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [58, 59, 59, 59, 59, 59, 59, 58, 58]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'expulseAssassin',
        //frames: this.anims.generateFrameNumbers('theEnemyAssassin',{frames : [25, 26, 26, 26, 26, 26, 26, 25, 25]}),
        frames: this.anims.generateFrameNumbers('enemy',{frames : [42, 43, 43, 43, 43, 43, 43, 42, 42]}),
        frameRate: 8,
    })
    this.anims.create({
        key: 'expulseRunMan',
        //frames: this.anims.generateFrameNumbers('theEnemyRunMan',{frames : [16, 17, 17, 17, 17, 17, 17, 16, 16]}),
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
        //frames: this.anims.generateFrameNumbers('piecette',{frames: [1, 2, 3, 4]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [208, 209, 210, 211]}),
        frameRate: 8,
        repeat: -1
    });
    this.anims.create({
        key: 'slashed',
        //frames: this.anims.generateFrameNumbers('slash',{frames: [1, 2, 3]}),
        frames: this.anims.generateFrameNumbers('hero',{frames: [205, 206, 203]}),
        frameRate: 10,
    });
    this.anims.create({
        key: 'slashedGuard',
        //frames: this.anims.generateFrameNumbers('seal',{frames: [0, 13, 14, 15, 0]}),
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
        //frames: this.anims.generateFrameNumbers('sfx',{frames: [1, 2, 3, 4, 5, 6, 7, 8, 0]}),
        frames: this.anims.generateFrameNumbers('seal',{frames: [32,33,34,35,36,37,38,39,15]}),
        frameRate: 10,
    });
    this.anims.create({
        key: 'rage',
        //frames: this.anims.generateFrameNumbers('sfx',{frames: [9, 10, 11, 12]}),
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
        //frames: this.anims.generateFrameNumbers('merchant',{frames: [0, 1, 2, 3, 4]}),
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

    skyBg.tilePositionX += 0.5;

    healthBar.width = player.data.list.health * 13;
    specialBar.width = player.data.list.special * 22;
    if(theBossIsHere === true){
        if(hittableObject.children.entries[0] != undefined){
            healthBarBoss.width = hittableObject.children.entries[0].data.list.health * 6
        }
    }

    scoreText.setText('SCORE : '+ Score);                                                            // maj score
    //HighScoreText.setText(HighScore);                                                            // maj score
    gameOverText.setText(' '+ Score + ' ');                                                           // maj score
    personalBestText.setText('YOUR BEST : '+ personalBest);                                          // maj score
    comboText.setText('COMBO X '+ comboValue);                                                       // maj combo
    NameText.setText(''+ NameValueArray.toString().replaceAll(',', '') + Alphabet[AlphabetCount]);                                                       // maj combo
    this.physics.moveToObject(spawnDetector, player, 700, 40);                                           // spawnDetector position

    if(comboValue > messageFunTextList.length){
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
        //rageCloud.alpha = 1;
        specialBar.fillColor = 16632447
    }
    if(comboValue >= 15){                                        
        rageMode = true;
        rageCloud.setVisible(true);
        rageCloud.alpha = 0.5;
        specialBar.fillColor = 11620151;
    }
    countComboFunText = 10;
    
    
    if(GameOver === true){
        controlHelp.setVisible(true);
        //controlHelp.setFrame(15);
    }else{

        if(startGame === true){
            controlHelp.setVisible(true)
            //controlHelp.setFrame(9);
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
        //  else if(player.body.position.x > 38000 && player.body.position < 40000){
        //     resetBlockCounter = 1;
        //     console.log(resetBlockCounter);
        //     controlHelp.setVisible(false);
        //  }
        //  else if(player.body.position.x > 40500){
        //     resetBlockCounter = 2;
        //     console.log(resetBlockCounter);
        //     controlHelp.setVisible(false);
        //  }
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
                //currentEnemy.anims.play('stance'+ currentEnemy.data.list.type, true)
                //console.log('eh beh'+ currentEnemy.data.list.CounterMove);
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
                //console.log('bim');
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
            //console.log(Phaser.Math.Distance.BetweenPoints(currentEnemy,player));

            if(Phaser.Math.Distance.BetweenPoints(currentEnemy,player) <= 95 + rdmNbr &&                        // action enemies
            //Phaser.Math.Distance.BetweenPoints(currentEnemy,player) > 70 &&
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

            //if(currentEnemy.data.list.CounterMove != 28){        // action enemies
                if(currentEnemy.data.list.health <= 0 ){
                    if(enemyCanDie === true){
                        currentEnemy.data.list.CounterMove = 4
                    }else{
                        // currentEnemy.data.list.health = 0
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
                    //console.log(currentEnemy.data.list.randomValue);
                    for(let i = 0;i < currentEnemy.data.list.randomValue / 4; i++){
                        createCoin(currentEnemy)
                    }
                    // Delete arrow for the crossbow enemy
                    if(currentEnemy.data.list.type == "CrossBow")
                    {
                        // console.log(currentEnemy.data.list.id_arrow);
                        // console.log(Arrow.children.entries[i].data.list.id);
                        //console.log(Arrow);

                        // var currentArrow = null;

                        // for(var i = 0; i < Arrow.children.entries.length; i++)
                        // {
                        //     if(currentEnemy.data.list.id_arrow == Arrow.children.entries[i].data.list.id)
                        //     {
                        //         currentArrow = Arrow.children.entries[i]; // Arrow found
                        //         // break;
                        //     }
                        // }

                        // if(currentArrow != null)
                        // {
                        //     Phaser.Utils.Array.RemoveAt(Arrow.children.entries, i);
                        //     currentArrow.destroy()
                        // }
                            //  Phaser.Utils.Array.RemoveAt(Arrow.children.entries, 0);
                            //  Arrow.children.entries[0].destroy();
                            destroyObject(Arrow.children.entries, 0)
                        
                    }

                    // Delete enemy
                    Phaser.Utils.Array.RemoveAt(hittableObject.children.entries, i);
                    currentEnemy.destroy()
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
        //this.anims.pauseAll();
    }
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//console.log(GameOver);

    if(player.data.list.health <= 0 || gameIsFinish){                                                              //Player Die 

        themeSong.stop();

        if(gameIsFinish){
            this.anims.pauseAll();
            GameOver = true;
            //gameoverSong.play();
            //gameOverText.setDepth(3);
        }else{
            player.anims.play('knockBack', true);
            counterMovePlayer = 999;
            player.data.list.health = 0;
            
            player.on('animationcomplete', ()=>{                                             // GAME OVER
                    AlphabetCount = 1;
                    console.log('hola senor')
                    this.anims.pauseAll();
                    GameOver = true;
                    gameoverSong.play();
                    //gameOverText.setDepth(3);
                    
            });
        }
        setTimeout(()=>{
            touchesAttack.enabled = true;
            
            // if(touchesAttack._justDown === true  && GameOver === true                             // Restart Game
            // || theGamePad.X && GameOver === true){

            //if(touchesAttack._justDown === true  || theGamePad.X){
                if(GameOver === true){
                    //if(Score < personalBest){
                    gameOverText.setDepth(3);

                    if(gameIsFinish){
                        controlHelp.setFrame(20);
                    }else{
                        controlHelp.setFrame(15);
                        //gameoverSong.play();
                    }
                        //EnterNameIsFinish = true;
                        //console.log(Score + personalBest);
                        NameText.setVisible(false);

                    // if(EnterNameIsFinish){ // === true
                        
                         if(Score > personalBest){
                             localStorage.setItem('score', Score)
                    //         var tagName = localStorage.getItem('name');
                             var newBestScore = Score;
                    //         console.log(Score + personalBest);
                    //         if(tagName.length < 10){
                    //             var number = Math.abs(tagName.length - 10);
                    //             console.log(number);
                    //             var space = '_';
                    //             for(let i = 0; i < number; i++){
                    //                 tagName = tagName + space;
                    //                 console.log(tagName);
                    //                 if(tagName.length === 10){

                    //                     this.registry.destroy(); //destroy registry
                    //                     this.events.off(); // disable all active events
                    //                     this.scene.start(); // restart current scene
                    //                     gameoverSong.stop();
                    //                     spawnCounter = 0;
                    //                     Score = 0;
                    //                     GameOver = false;
                    //                     this.anims.resumeAll();
                    //                     counterMovePlayer = 0;
                    //                     console.log(Score + personalBest);
                    //                     uploadScore(tagName, newBestScore);
                    //                     break;
                    //                 }
                    //             }
                            }
                    //     }else{
                            if(touchesAttack._justDown === true  || theGamePad.X){
                                this.registry.destroy(); //destroy registry
                                            this.events.off(); // disable all active events
                                            this.scene.start(); // restart current scene
                                            gameoverSong.stop();
                                            spawnCounter = 0;
                                            Score = 0;
                                            GameOver = false;
                                            this.anims.resumeAll();
                                            counterMovePlayer = 0;
                                            console.log(Score + personalBest);
                                            uploadScore(tagName, newBestScore);
                            }
                                        
                        // }

                    // }
                }
                // }
            },5000)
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
   // this.physics.moveToObject(spawnDetector, player,200,10);                                           // spawnDetector position

            }
        else if (rightkey.isDown && counterMovePlayer === 0 || theGamePad.right && counterMovePlayer === 0){       //right
                heroRight();
    //this.physics.moveToObject(spawnDetector, player, 200,10);                                           // spawnDetector position

            }
        else if (player.setVelocityX(0)){                                                               //idle
                if(playerInGround === true && counterMovePlayer === 0){
                    player.anims.play('idle', true);
                    player.setGravityY(0);
                    player.body.checkCollision.right = true;
                    player.body.checkCollision.left = true;
                    playerCanFall = true;
                    setCombo()     
                }
            }

        if(Phaser.Input.Keyboard.JustDown(upkey) || gamepadJump === true){                                                //jump 
            if(counterMovePlayer === 0){
                jumpAction();
            }else if(counterMovePlayer === 999){
                AlphabetCount++ 
                if(AlphabetCount > 26){AlphabetCount = 0};
                
                // console.log(Alphabet[AlphabetCount])              
            }    
        }
       
        
        if(Phaser.Input.Keyboard.JustDown(downkey)){
            if(counterMovePlayer === 999){
                AlphabetCount-- 
                if(AlphabetCount < 0){AlphabetCount = 26}
                console.log(counterMovePlayer);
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
            //console.log('hey');
            //NameValueArray.pop();
            if(counterMovePlayer >= 999){
                NameValueArray.pop();
                console.log(NameValueArray);
            }        
            if(counterMovePlayer === 0 ){
                if(playerInGround === true){
                    player.setVelocityX(0);
                    player.setVelocityY(0);
                    player.anims.play('guard', true);
                    player.data.list.Guard = true;
                    setCombo()
                    if(dealMode === true){
                        dealEvent();
                }
            }
        }


        }else if(touchesGuard.isUp && playerInGround === true && counterMovePlayer != 14){
            player.data.list.Guard = false
        }
      
        if(Phaser.Input.Keyboard.JustDown(touchesAttack) || gamepadAttack === true){                            //attack     
            gamepadAttack = false;
            counterMovePlayer++;
            cameraPlayer.shakeEffect.progress = 0                                                   //shaker camera reset
            cameraPlayer.shakeEffect._elapsed = 0
            if(playerInGround){                         //playerInGround = true
                if(countTest === 2){attackComboThree();}
                if(counterMovePlayer === 1){attackComboOne();}
                else if(counterMovePlayer >= 2){attackComboTwo();}
                else if(counterMovePlayer === 1){attackJump();}
                if(counterMovePlayer >= 999){
                    
                    if(NameValueArray.includes('end')){
                        NameValueArray.pop();
                        UserName = NameValueArray.toString().replaceAll(',', '')
                        localStorage.setItem('name', UserName);
                        NameValueArray[0] = UserName;
                        NameValueArray = NameValueArray.shift();
                        // AlphabetCount = 27;
                        //console.log(AlphabetCount);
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
}


















//FUNCTIONS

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

function attackComboOne(){                                                                                      // attack one
        attackinground = true;
        var nameAttack = 'attackOne'
        player.anims.play(nameAttack, true);
        swordAir.play();
        //player.data.list.special = player.data.list.special + 1;
        rageValue = 1

            setAnimListener(player, 'attackOne', ()=>{
                if(nameAttack === player.anims.currentAnim.key){
                    if(4 === player.anims.currentFrame.index){
                            player.data.list.Eject = 0;
                            if(player.flipX === true){colideATK.setX(player.x -50);colideATK.setY(player.y);}
                            if(player.flipX === false){colideATK.setX(player.x +50);colideATK.setY(player.y)}    
                            if(player.flipX === true){player.setVelocityX(-100)}
                            if(player.flipX === false){player.setVelocityX(100)}
                    };
                    if(player.anims.currentFrame.index >= 5){
                        colideATK.setX(0)
                        //colAtk2.destroy()
                    }
                    if(player.anims.currentFrame.index >= 6){
                        countTest = 1
                    };
                    if(13 === player.anims.currentFrame.index){
                        canShoryu = true
                        counterMovePlayer = 0;
                        //colideATK.body.enable = true;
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
    //player.data.list.special = player.data.list.special + 1;
    rageValue = 1


    setAnimListener(player, 'attackTwo', ()=>{
        if(nameAttack2 === player.anims.currentAnim.key){
            if(player.anims.currentFrame.index <= 3){
                if(player.flipX === true){player.setVelocityX(-200)}
                if(player.flipX === false){player.setVelocityX(200)}
            }
            if(player.anims.currentFrame.index === 4){
                player.data.list.Eject = 2;
                if(player.flipX === true){colideATK.setX(player.x -50);colideATK.setY(player.y)}
                if(player.flipX === false){colideATK.setX(player.x +50);colideATK.setY(player.y)}
            }
            if(player.anims.currentFrame.index >= 5){
                colideATK.setX(0)
                // player.data.list.Eject = 0;
            }
            // if(player.anims.currentFrame.index <= 11){
            //     canShoryu = true;
            // }
            
            if(player.anims.currentFrame.index >= 6 && player.anims.currentFrame.index <= 10){
                    countTest = 2;  
            }
            if(12 === player.anims.currentFrame.index){//reset counterMove : 0
                //player.data.list.Eject = 0;
                counterMovePlayer = 0;
                countTest = 0;
                //colideATK.body.enable = true;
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
    // var colAtk2 = colideATK2.get();
    // colAtk2.visible = false;
    swordAir.play();
    //player.data.list.special = player.data.list.special + 1;
    rageValue = 1;
    player.data.list.Eject = 3;


    setAnimListener(player, 'attackThree', ()=>{
        if(nameAttack === player.anims.currentAnim.key){
            if(player.anims.currentFrame.index === 5){
                if(player.flipX === true){colideATK.setX(player.x -80);colideATK.setY(player.y)}
                if(player.flipX === false){colideATK.setX(player.x +80);colideATK.setY(player.y)}
            }
            if(player.anims.currentFrame.index <= 6){
                if(player.flipX === true){player.setVelocityX(-200)}
                if(player.flipX === false){player.setVelocityX(200)}
                player.data.list.Eject = 3;
                countTest = 0;
                canShoryu = true
            }
            
            if(player.anims.currentFrame.index >= 7){
                
                colideATK.setX(0)
                // colAtk2.setY(player.y - 9999)//position en dehors de l'éccran
            }
            if(12 === player.anims.currentFrame.index){//reset counterMove : 0
                counterMovePlayer = 0;
                //player.data.list.Eject = 0;
                attackinground = false;
            }
        }
    });
}

function heroLeft(){                                                                                        //left
    player.setVelocityX(-playerVelocityX);
    playerFlip = player.flipX=true;

    if(playerInGround === true){
        player.anims.play('runLeft', true);
    }
}
function heroRight(){
    player.setVelocityX(playerVelocityX);
        playerFlip = player.flipX=false;
            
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
    //player.data.list.special = player.data.list.special + 1;
    rageValue = 1;
    var velocityX = player.body.velocity.x
    player.data.list.Eject = 3;

    setAnimListener(player, 'jumpAtk', ()=>{
        if(nameAttack4 === player.anims.currentAnim.key){
            if(player.anims.currentFrame.index === 4){
                if(player.flipX === true){colideATK.setX(player.x -65);colideATK.setY(player.y +20)}
                if(player.flipX === false){colideATK.setX(player.x +65);colideATK.setY(player.y +20)} 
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

                //colideATK.body.enable = true;
                // colAtk5.destroy();
            ;}
        }
    });
}
function powerAttackJump(){                                                                                 //PowerAttackJump
    //if(player.anims.currentAnim.key === 'fall'){
        //player.anims.stop()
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
                    // camera.main.shake(200,0.0004);

                    player.data.list.Eject = 3;
                    colideATK.setX(player.x +40);colideATK.setY(player.y)
                    cameraPlayer.shakeEffect.intensity.x = 0.001
                    cameraPlayer.shakeEffect.intensity.y = 0.001
                    cameraPlayer.shakeEffect.duration = 200
                    cameraPlayer.shakeEffect.isRunning = true
                    
                    //console.log(cameraPlayer.shakeEffect);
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
                    //colideATK.body.enable = true;
                    // colAtk5.destroy();
                ;}
            }
        });

    //}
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
                if(player.flipX === true){player.setVelocityX(-playerVelocityX * 2)}
                if(player.flipX === false){player.setVelocityX(playerVelocityX * 2)}
                playerCanFall = false;
                player.setGravityY(-10);
            }
            if(player.anims.currentFrame.index === 9){
                if(player.flipX === true){colideATK.setX(player.x -40);colideATK.setY(player.y)}
                if(player.flipX === false){colideATK.setX(player.x +40);colideATK.setY(player.y)}
                player.data.list.Eject = 2;

            }
            if(player.anims.currentFrame.index === 10){
                if(player.flipX === true){colideATK.setX(player.x -60);colideATK.setY(player.y)}
                if(player.flipX === false){colideATK.setX(player.x +60);colideATK.setY(player.y)}
                player.data.list.Eject = 0;

            }
            if(player.anims.currentFrame.index === 11){
                if(player.flipX === true){colideATK.setX(player.x -70);colideATK.setY(player.y)}
                if(player.flipX === false){colideATK.setX(player.x +70);colideATK.setY(player.y)}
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
                //player.data.list.Eject = 0;
                counterMovePlayer = 0;
            }
        }
    });


}
function tornadoSlash(){                                                                                      // tornado slash
    //if(player.anims.currentAnim.key != 'shoryuSlash'){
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
                if(player.flipX === true){player.setVelocityX(-playerVelocityX * 4)}
                if(player.flipX === false){player.setVelocityX(playerVelocityX * 4)} 
                // console.log(player.body.checkCollision.left = false);
                // console.log(player.body.checkCollision.right = false);
            }

            if(player.anims.currentFrame.index === 2 ){
                //player.anims.stop()
                if(player.flipX === true){colideATK.setX(player.x -50);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +50);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index >= 3 ){
                player.data.list.Eject = 0;
                colideATK.setX(0);
                //colideATK.body.enable = true;
                
            }
            if(player.anims.currentFrame.index === 4 ){
                player.setGravityY(0);
                player.data.list.Eject = 1;
                //player.anims.stop()
                playerInGround = false
                if(player.flipX === true){colideATK.setX(player.x -60);colideATK.setY(player.y -32)}
                if(player.flipX === false){colideATK.setX(player.x +60);colideATK.setY(player.y -32)} 
            }
            
            if(player.anims.currentFrame.index === 5 ){
                //colideATK.body.enable = true;
                colideATK.setX(0)
                colideATK.setY(0)
                swordAir.play();
                
            }
            if(player.anims.currentFrame.index === 6 ){
                
                //player.anims.stop()
                colideATK.setY(player.y -120)
                player.data.list.Eject = 1;
                if(player.flipX === true){colideATK.setX(player.x -30);}
                if(player.flipX === false){colideATK.setX(player.x +30);} 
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
    //}   
}

function UltraSlash(){
   // console.log('ultra');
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
                //player.data.list.special = spevalue;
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
            // if(player.anims.currentFrame.index < 61 ){
            //     player.setGravityY(-1000);
            //     // if(playerFlip === true){player.setVelocityX(-playerVelocityX + 10)}
            //     // if(playerFlip === false){player.setVelocityX(playerVelocityX + 10)} 
            // }
            if(player.anims.currentFrame.index === 4 ){
            swordAir.play();

                //player.anims.stop()
                player.data.list.Eject = 0;
                if(player.flipX === true){colideATK.setX(player.x -75);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +75);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index === 6){
            swordAir.play();
            
                player.data.list.Eject = 2;
                //player.anims.stop()
                if(player.flipX === true){colideATK.setX(player.x -60);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +60);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index === 10){
            swordAir.play();

                player.data.list.Eject = 0;
                if(player.flipX === true){colideATK.setX(player.x -75);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +75);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index === 14){
            swordAir.play();

                player.data.list.Eject = 2;
                if(player.flipX === true){colideATK.setX(player.x -60);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +60);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index === 17){
            swordAir.play();

                player.data.list.Eject = 0;
                if(player.flipX === true){colideATK.setX(player.x -75);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +75);colideATK.setY(player.y +10)} 
            }
            // if(player.anims.currentFrame.index === 18){
            //     player.data.list.Eject = 2;
            //     if(playerFlip === true){colideATK.setX(player.x -60);colideATK.setY(player.y +10)}
            //     if(playerFlip === false){colideATK.setX(player.x +60);colideATK.setY(player.y +10)} 
            // }
            if(player.anims.currentFrame.index === 21){
            swordAir.play();

                player.data.list.Eject = 0;
                if(player.flipX === true){colideATK.setX(player.x -75);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +75);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index === 24){
            swordAir.play();

                player.data.list.Eject = 2;
                if(player.flipX === true){colideATK.setX(player.x -70);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +70);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index === 26){
            swordAir.play();

                player.data.list.Eject = 0;
                if(player.flipX === true){colideATK.setX(player.x -80);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +80);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index === 30){
            swordAir.play();

                player.data.list.Eject = 2;
                if(player.flipX === true){colideATK.setX(player.x -70);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +70);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index === 36){
            swordAir.play();

                player.data.list.Eject = 0;
                if(player.flipX === true){colideATK.setX(player.x -65);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +65);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index === 42){
            swordAir.play();

                player.data.list.Eject = 2;
                if(player.flipX === true){colideATK.setX(player.x -80);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +80);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index === 50){
            swordAir.play();

                player.data.list.Eject = 1;
                if(player.flipX === true){colideATK.setX(player.x -70);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +70);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index === 54){
                swordAir.play();
                player.data.list.Eject = 2;
                if(player.flipX === true){colideATK.setX(player.x -60);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +60);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index === 58){
            swordAir.play();

                player.data.list.Eject = 1;
                player.setVelocityX(0);
                if(player.flipX === true){colideATK.setX(player.x -85);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +85);colideATK.setY(player.y +10)} 
            }
            if(player.anims.currentFrame.index >= 64){

                player.data.list.special = spevalue;
                colideATK.setX(0);colideATK.setY(0);
                playerCanFall = false;
                attackinground = false;
                player.setGravityY(0);
                //player.data.list.Eject = 0;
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
                if(player.flipX === true){colideATK.setX(player.x +60);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x -60);colideATK.setY(player.y +10)} 
                player.data.list.Eject = 3;
                swordAir.play();
            }
            if(player.anims.currentFrame.index === 3){
                if(player.flipX === true){colideATK.setX(player.x -60);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +60);colideATK.setY(player.y +10)} 
                player.data.list.Eject = 3;
            }
            if(player.anims.currentFrame.index === 4){
                if(player.flipX === true){colideATK.setX(player.x -40);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +40);colideATK.setY(player.y +10)} 
                player.data.list.Eject = 1;
                swordAir.play();
            }
            if(player.anims.currentFrame.index === 6){
                if(player.flipX === true){colideATK.setX(player.x +60);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x -60);colideATK.setY(player.y +10)} 
                player.data.list.Eject = 3;
            }
            if(player.anims.currentFrame.index === 7){
                if(player.flipX === true){colideATK.setX(player.x +40);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x -40);colideATK.setY(player.y +10)} 
                player.data.list.Eject = 1;
                swordAir.play();
            }
            if(player.anims.currentFrame.index === 9){
                if(player.flipX === true){colideATK.setX(player.x -60);colideATK.setY(player.y +10)}
                if(player.flipX === false){colideATK.setX(player.x +60);colideATK.setY(player.y +10)} 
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
                    // player.body.checkCollision.right = false;
                    // player.body.checkCollision.left = false;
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
                if(player.flipX === true){player.setVelocityX(300)}
                if(player.flipX === false){player.setVelocityX(-300)} 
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
        piece.setBounce(0.95);
        piece.setVelocityX(0);
    },1600)
}

function createSlash(){
    var slash = hittableObject.create(0,0,'hero',203,true);
    slash.anims.play('slashed', true)
    slash.rotation = Phaser.Math.Between(0,2);
    //slash.setScale(5);
    slash.setData('name', 'slash');
    slash.on('animationcomplete', ()=>{
        slash.destroy();
        PlayerTouchEnemy = false
    });
}
function createSlashGuard(){
    var slash = hittableObject.create(0,0,'seal',15,true);
    slash.anims.play('slashedGuard', true)
    
    //slash.setScale(2);
    slash.setData('name', 'slash');
    enemyone.setSize(5, 5);
    slash.on('animationcomplete', ()=>{
        slash.destroy();
        PlayerTouchEnemy = false
    });
}

function createEnemies(enemySpawner, typeOfEnemy,stopmove){                                                      //create Enemies
    var enemyone = hittableObject.create((enemySpawner.pixelX * 2)-200, (enemySpawner.pixelY * 2)+100,'enemy', 0, true);
    // console.log(enemySpawner.y);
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
    //enemyone.setMass(22)
    //enemyone.setFriction(1)
    enemyone.setDepth(0);
    if(typeOfEnemy === 'RunMan'){
        enemyone.setData('randomValue',200);
    }
    if(typeOfEnemy === 'CrossBow'){                                                                     //create Arrow
        var arrow = Arrow.create(-1000, 0,'hero',207,true);
        arrow.setSize(20, 4);
        arrow.setScale(2)
        arrow.setData('id', id);
        //enemyone.setData('id_arrow', id);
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

    // enmy1.body.checkCollision.left = true;
    // enmy1.body.checkCollision.right = true;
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
    //enemy1.body.setSize(25,56) 
    //console.log(enemy1.data.list.IsInvulnerable = false);

    enemy1.setBounce(0, 0)
    var animsName = 'walk'+enemy1.data.list.type;
    enemy1.anims.play(animsName, true)
    
    game.physics.moveToObject(enemy1, target, - (enemy1.data.list.randomValue));
    enemy1.data.list.AttackIsFinish = false
    enemy1.setVelocityY(400);
    
    setAnimListener(enemy1, 'walkBack', ()=>{
        if('walkRunMan' === enemy1.anims.currentAnim.key){
            //game.physics.moveToObject(enemy1, target,0);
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
    // if(enemyone.data.list.health <= 0){
    //     enemyone.data.list.CounterMove = 4;
    // }else{
    // }
    enemyCanDie = true
    var animsName = 'attack'+enemyone.data.list.type;
    //console.log(animsName);
//console.log('enemyHealth :'+ enemyone.data.list.health);
    enemyone.anims.play(animsName,true)
    
    setAnimListener(enemyone, 'attack', ()=>{                                                                // attack enemy1
        if('attackEnemy1' === enemyone.anims.currentAnim.key){
            if(enemyone.anims.currentFrame.index >= 4 &&
                enemyone.anims.currentFrame.index <= 6){
                    if(enemyone.flipX === true){enemyone.setVelocityX(200)}
                    if(enemyone.flipX === false){enemyone.setVelocityX(-200)}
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
                //enemyone.anims.pause();

                setTimeout(()=>{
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
            // if(enemyone.anims.currentFrame.index >= 4 &&
            //     enemyone.anims.currentFrame.index <= 6){
            //         if(enemyone.flipX === true){enemyone.setVelocityX(200)}
            //         if(enemyone.flipX === false){enemyone.setVelocityX(-200)}
            // }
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
                    //enemyone.anims.pause();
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
                    enemyone.setSize(24,56)
                    enemyone.data.list.AtkCollide = false
                },150)
            }
            if(enemyone.anims.currentFrame.index < 5 ){
                if(enemyone.flipX === true){enemyone.setVelocityX(600)}
                if(enemyone.flipX === false){enemyone.setVelocityX(-600)}
            }
            if(enemyone.anims.currentFrame.index === 8 ){
                enemyone.data.list.AtkCollide = true
                enemyone.setSize(90,56)
                setTimeout(()=>{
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
                    if(enemyone.flipX === true){enemyone.setVelocityX(200)}
                    if(enemyone.flipX === false){enemyone.setVelocityX(-200)}
                }
            if(enemyone.anims.currentFrame.index === 4){
                enemyone.data.list.AtkCollide = true

                enemyone.setSize(100,56)
                setTimeout(()=>{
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
                    enemyone.setSize(30,73);
                    enemyone.data.list.AtkCollide = false;
                },50)
            }
            if(enemyone.anims.currentFrame.index === 14){
                enemyone.data.list.AtkCollide = true
                enemyone.data.list.IsInvulnerable = false
                enemyone.setSize(170,73)
                setTimeout(()=>{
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
                    enemyone.setSize(24,56)
                    enemyone.data.list.AtkCollide = false
                },50)
            }
            if(enemyone.anims.currentFrame.index <= 10 ){
                    if(enemyone.flipX === true){enemyone.setVelocityX(800)}
                    if(enemyone.flipX === false){enemyone.setVelocityX(-800)}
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
            // if(enemyone.anims.currentFrame.index >= 11 &&
            // enemyone.anims.currentFrame.index <= 12 ){
                
            //     //enemyone.setVelocityY(0); 
            // }
            if(enemyone.anims.currentFrame.index >= 11 ){
                enemyone.data.list.AtkCollide = true

                enemyone.setSize(100,73)
                // setTimeout(()=>{
                //     enemyone.setSize(24,56)
                //     enemyone.data.list.AtkCollide = false
                // },50)
            }
            if(enemyone.anims.currentFrame.index <= 10 ){
                    if(enemyone.flipX === true){enemyone.setVelocityX(1600)}
                    if(enemyone.flipX === false){enemyone.setVelocityX(-1600)}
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
                    
                    //console.log(cameraPlayer.shakeEffect);cameraPlayer.shakeEffect.intensity.x = 0.001
                    cameraPlayer.shakeEffect.intensity.y = 0.001
                    cameraPlayer.shakeEffect.duration = 200
                    cameraPlayer.shakeEffect.isRunning = true
                    
                    //console.log(cameraPlayer.shakeEffect);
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
        // if(Arrow.children.entries[i].data.list.id === enemy.data.list.id_arrow)
        // {
            currentArrow = Arrow.children.entries[i];
            break;
        // }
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
//console.log('hello');
enmy.setVelocityX(0);
if(enmy.data.list.type != 'box'){
    if(player.data.list.Eject === 0){                                                                           // knock back enemy                                             
       
            enmy.data.list.EnemyIsAttack = false;
            var animsName = 'knockback'+enmy.data.list.type
            enmy.anims.play(animsName,true);
            //var enemyAction2 = 'knockbackEnemy1';
            //console.log(animsName);
                setAnimListener(enmy, 'knockback', ()=>{
                    if(animsName === enmy.anims.currentAnim.key){

                        if(enmy.anims.currentFrame.index <= 3){
                            
                            if(enmy.flipX === true){enmy.setVelocityX(0)}
                            if(enmy.flipX === false){enmy.setVelocityX(0)}   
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
                        if(enmy.flipX === true){enmy.setVelocityX(-200)}
                        if(enmy.flipX === false){enmy.setVelocityX(200)}  
                        enmy.setVelocityY(-300)

                    }
                    if(enmy.anims.currentFrame.index === 5){
                        if(enmy.flipX === true){enmy.setVelocityX(-100)}
                        if(enmy.flipX === false){enmy.setVelocityX(100)}   
                        enmy.setVelocityY(-200)
                    }
                    if(enmy.anims.currentFrame.index >= 6 &&
                        enmy.anims.currentFrame.index <= 7){
                            if(enmy.flipX === true){enmy.setVelocityX(-200)}
                            if(enmy.flipX === false){enmy.setVelocityX(200)}
                            enmy.setVelocityY(0)
                        }
                        if(enmy.anims.currentFrame.index >= 8 &&
                            enmy.anims.currentFrame.index <= 10){
                                if(enmy.flipX === true){enmy.setVelocityX(-100)}
                                if(enmy.flipX === false){enmy.setVelocityX(100)}   
                                enmy.setVelocityY(250)
                                enmy.setBounce(0.5,0.5)
                        }
                    if(enmy.anims.currentFrame.index >= 11){
                        enmy.setVelocityX(0)
                        enmy.setBounce(0,0)  
                    }
                    // if(enmy.anims.currentFrame.index >= 16){
                    //     enmy.body.checkCollision.left = false;
                    //     enmy.body.checkCollision.right = false;             

                    // }
                    if(enmy.anims.currentFrame.index >= 20 &&
                        enmy.body.velocity.y === 0){ 

                        enmy.data.list.AttackIsFinish = true
                        enmy.setVelocityX(0)
                        // enmy.body.checkCollision.left = true;
                        // enmy.body.checkCollision.right = true;
                        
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
                    if(enmy.flipX === true){enmy.setVelocityX(0)}
                    if(enmy.flipX === false){enmy.setVelocityX(0)}  
                    enmy.setVelocityY(-100)
                }
                if(enmy.anims.currentFrame.index >= 6){
                    // enmy.setVelocityX(0)
                    // enmy.setVelocityY(0)
                    enmy.data.list.CounterMove = 0;
                    enmy.data.list.AttackIsFinish = true
                }
            }
        });
    } else if(player.data.list.Eject === 3){
        // if(enmy.anims.currentAnim.key === 'expulse'+enmy.data.list.type){
            var animsName2 = 'knockback'+enmy.data.list.type;
            enmy.anims.play(animsName2,true);
    
            enmy.data.list.CounterMove = 77;
    
            setAnimListener(enmy, 'knockbackEject3', ()=>{
                if(animsName2 === enmy.anims.currentAnim.key){
                    if(enmy.anims.currentFrame.index <= 3){
                        if(enmy.flipX === true){enmy.setVelocityX(-200)}
                        if(enmy.flipX === false){enmy.setVelocityX(+200)}  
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
        // }d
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
                    if(enmyOne.flipX === true){enmyOne.setVelocityX(-75)}
                    if(enmyOne.flipX === false){enmyOne.setVelocityX(75)}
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
                    //createCoin(enmyOne)
                    enmyOne.body.destroy();
                    }
                // if(enmyOne.anims.currentFrame.index === 14){
                //     setTimeout(()=>{createCoin(enmyOne)},0);
                //  }
                if(enmyOne.anims.currentFrame.index >= 14){
                    if(enmyOne.data.list.type === 'Boss'){
                        //enmyOne.anims.pauseAll();
                        enmyOne.anims.currentFrame.index = 14;
                        gameIsFinish = true;
                    }else{
                        enmyOne.data.list.EnemyIsDie = true;
                    } 
                    
                    // enmyOne.body.destroy(); 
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

   
    player.data.list.special = player.data.list.special + rageValue;
    

    if(player.flipX === true){
        //htblObjct.flipX = true;
        slashAtk.setX(player.x -100)
    }
    if(player.flipX === false){
        slashAtk.setX(player.x +100)
        //htblObjct.flipX = false;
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
        //htblObjct.flipX = false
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
            //atk.body.enable = true;
        },140)
        // htblObjct.data.list.health = htblObjct.data.list.health - 1; 
        //console.log(htblObjct.data.list.health);
        //console.log(htblObjct.data.list);
    }else{
    }
    //console.log('kikou');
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
            //enmy.anims.stop();
        }
        if(enmy.anims.currentFrame.index === 5){
            enmy.data.list.CounterMove = 0
            enmy.data.list.AttackIsFinish = true
            //enmy.anims.stop();
        }
    });

}
function destroyObject(Object){ //Test
    // Phaser.Utils.Array.RemoveAt(Arrow.children.entries, 0);
    Phaser.Utils.Array.RemoveAt(Object);
    // Object.destroy();
   //console.log(Object);
}

function setCombo(){
if(comboValue >= 3 && comboValue <= 4){
    Score = Score + 5
    //comboValue = 0;
}
if(comboValue >= 5 && comboValue <= 9){
    Score = Score + 10
    //comboValue = 0;
}
if(comboValue >= 10 && comboValue <= 19){
    Score = Score + 25
    //comboValue = 0;
}
if(comboValue >= 20 && comboValue <= 29){
    Score = Score + 50
    //comboValue = 0;
}
if(comboValue >= 30 && comboValue <= 39){
    Score = Score + 100
    //comboValue = 0;
}
if(comboValue >= 40 && comboValue <= 49){
    Score = Score + 150
    //comboValue = 0;
}
if(comboValue >= 50 && comboValue <= 99){
    Score = Score + 250
    //comboValue = 0;
}
if(comboValue >= 100){
    Score = Score + 500
    //comboValue = 0;
}
return comboValue = 0
}
function dealEvent(){
    if(Score >= 1000){
        var merchant = Item.children.entries[0].body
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
            console.log('oops, not enough money brother');
            controlHelp.setFrame(17);
        }
    }
}
function uploadScore(username, score) {
    var request = new XMLHttpRequest();
    request.onreadystatechange = function () {
        if (this.readyState == 4 && this.status == 200) {
            //document.getElementById("test").innerHTML = this.responseText;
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
            console.log(scoreView + startGame);
        }else{
            player.x = 680;
            //player.x = 10000;
            //player.y = 890;
            //player.x = 15000; //mid map
            player.y = 1890;
            playerVelocityX = 270;
            touchesAttack.enabled = true;
            //player.x = 38000; // boss
            // player.y = 550;
            spawnDetector.body.position.x = player.x - 390
            spawnDetector.body.position.y = player.y - 240
            startGame = false;
            rageCloud.anims.play('rage',true);
            soundVolume = 1;
            //swordAir.volume = 0.4;
            //this.cameras.main.flash();
            //console.log(cameraPlayer.flashEffect.alpha = 2);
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




