// WARRIOR STRIKER : scène 'game' : création du niveau, du joueur, de l'interface et des collisions (create)
// Fichier chargé par index.html, dans l'ordre (voir la liste des scripts) : les variables et fonctions
// sont globales et partagées entre tous les fichiers.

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

