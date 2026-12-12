// WARRIOR STRIKER : combat : coups portés aux ennemis, effets d'impact, hit-stop, coups subis, combo, marchand, départ
// Fichier chargé par index.html, dans l'ordre (voir la liste des scripts) : les variables et fonctions
// sont globales et partagées entre tous les fichiers.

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


// Un coup d'ennemi touche le joueur : appelée quand la ZONE D'ATTAQUE de l'ennemi (voir openEnemyHitbox,
// enemies.js) chevauche le joueur. Le simple contact avec le corps de l'ennemi ne fait plus mal.
function enemyHitsPlayer(plyr, htblobjct){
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
}
