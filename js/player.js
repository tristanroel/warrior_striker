// WARRIOR STRIKER : joueur : attaques, combos, dash, sauts, attaques spéciales, recul et garde
// Fichier chargé par index.html, dans l'ordre (voir la liste des scripts) : les variables et fonctions
// sont globales et partagées entre tous les fichiers.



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

// ZONES DE COUP RÉGLÉES DANS L'ÉDITEUR (assets/animations.json, champ "hitboxes") : pour les animations du
// joueur qui en ont (attackOne, attackTwo, attackThree...), la zone colideATK est placée et dimensionnée
// d'après ces données à chaque image. Les autres attaques (spéciales...) la placent encore dans leur code.
var ATTACK_BOX_SIZE = { w: 108, h: 100 };          // taille normale de colideATK (pixels du jeu)
function setAttackBoxSize(w, h){
    if(!colideATK || !colideATK.body){ return; }
    if(colideATK.width !== w || colideATK.height !== h){
        colideATK.setSize(w, h);
        colideATK.body.setSize(w, h);
    }
}
function resetAttackBoxSize(){
    if(typeof bigSword !== 'undefined' && bigSword){ setAttackBoxSize(BIG_SWORD_HITBOX.w, BIG_SWORD_HITBOX.h); }
    else { setAttackBoxSize(ATTACK_BOX_SIZE.w, ATTACK_BOX_SIZE.h); }
}
// Appelée au début et à chaque image d'une animation du joueur (écouteurs posés dans create)
function applyPlayerAnimHitbox(){
    var anim = player.anims.currentAnim;
    if(!colideATK || !anim || !player.anims.currentFrame || !ANIM_HITBOXES[anim.key]){ return; }
    var hb = animHitboxAt(anim.key, player.anims.currentFrame.index);
    if(!hb){                                                    // hors de la fenêtre : zone rangée
        colideATK.setX(0);
        resetAttackBoxSize();
        return;
    }
    var s = Math.abs(player.scaleX);
    var x = hb.x * s, w = hb.w * s, h = hb.h * s;
    if(bigSword){ x *= BIG_SWORD_HITBOX.reach; w = BIG_SWORD_HITBOX.w; h = BIG_SWORD_HITBOX.h; }
    setAttackBoxSize(w, h);
    colideATK.setX(player.x + (player.flipX ? -x : x));          // x mesuré sur l'image sans miroir (le héros regarde à droite)
    colideATK.setY(player.y + hb.y * s);
}

function attackComboOne(){                                                                                      // attack one
        attackinground = true;
        var nameAttack = 'attackOne'
        countTest = 0;                          // fenêtres de la chaîne d'un ancien coup refermées
        // false : relance même si la fin du coup précédent est encore affichée (avant, l'appui était perdu)
        player.anims.play(nameAttack, false);
        swordAir.play();
        rageValue = 1

            setAnimListener(player, 'attackOne', ()=>{
                if(nameAttack === player.anims.currentAnim.key){
                    if(4 === player.anims.currentFrame.index){
                            player.data.list.Eject = 0;
                            player.setVelocityX(player.flipX ? -100 : 100);
                    };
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
            if(player.anims.currentFrame.index <= 6){
                player.setVelocityX(player.flipX ? -200 : 200);
                player.data.list.Eject = 3;
                countTest = 0;
                canShoryu = true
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
    attackBufferCount = 0;                              // pas de coup mémorisé qui repartirait après le dash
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

// SAUT : une fois lancé, le joueur ne dirige plus le personnage jusqu'à l'atterrissage ; il garde la vitesse
// horizontale du décollage (voir le déplacement dans update). Le verrou saute dès que le joueur n'est plus libre
// ou en attaque simple (dash, spéciale, recul, escalade...), et à l'atterrissage.
var jumpLocked = false;
var jumpLockVelocityX = 0;
function jumpAction(){                                                                                    // Jump
    if(playerInGround === true){ 
        player.anims.play('jump', true);
        gamepadJump = false
        player.setVelocityY(-450);
        playerInGround = false;
        jumpLocked = true;                              // plus de contrôle jusqu'à l'atterrissage
        jumpLockVelocityX = player.body.velocity.x;     // élan du décollage (0 = saut sur place)

    }
    else{
        player.data.list.Climb = true
    }
}

function fallAction(){                                                                                      // Fall
        player.anims.play('fall', true) 
        player.data.list.Climb = false;

}

// ATTAQUE EN L'AIR : le joueur garde sa vitesse (avant, update la remettait à 0 à chaque frame et l'animation ne la
// rétablissait qu'à chaque image : il était ralenti). Après un saut, c'est l'élan du saut qui compte (jumpLocked) ;
// en tombant sans avoir sauté, une direction tenue garde le contrôle, sinon il garde son élan.
var jumpAttackVelocityX = 0;
function jumpAttackInProgress(){
    return (counterMovePlayer === 1 || counterMovePlayer === 2) && playerInGround === false &&
           !playerIsDead() && currentAnimKey() === 'jumpAtk';
}
function attackJump(){                                                                                      //attack jump
    player.anims.play('jumpAtk', true);
    var nameAttack4 = 'jumpAtk';
    swordAir.play();
    gamepadJump = false
    attackintheair = true;
    rageValue = 1;
    jumpAttackVelocityX = player.body.velocity.x;      // élan gardé pendant le coup (voir jumpAttackInProgress)
    player.data.list.Eject = 3;

    setAnimListener(player, 'jumpAtk', ()=>{
        if(nameAttack4 === player.anims.currentAnim.key){
            if(player.anims.currentFrame.index === 4){
                placeAttack(65, 20);
            }
            if(player.anims.currentFrame.index >= 5){
                colideATK.setX(0)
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
