// WARRIOR STRIKER : scène 'game' : boucle de jeu, à chaque image (update)
// Fichier chargé par index.html, dans l'ordre (voir la liste des scripts) : les variables et fonctions
// sont globales et partagées entre tous les fichiers.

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
                    if(currentEnemy.data.list.type === 'Skeleton' && Math.random() < 0.5){
                        currentEnemy.data.list.CounterMove = 6;          // squelette : une fois sur deux, sa 2e attaque
                    }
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
                    case ENEMY_GETUP_STATE:                                     // se relève (enemyGetUp)
                        if(!currentEnemy.anims.currentAnim || currentEnemy.anims.currentAnim.key !== 'getUp' + currentEnemy.data.list.type){
                            currentEnemy.data.list.CounterMove = 0;             // relevé interrompu (chute...) : il repart
                            currentEnemy.data.list.AttackIsFinish = true;
                        }
                        break;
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


        if(jumpLocked && (playerInGround === true || playerIsDead() || [0, 1, 2].indexOf(counterMovePlayer) === -1)){
                jumpLocked = false;                                                                     // atterri, ou autre action (dash, spéciale...)
            }
        if(jumpLocked){                                                                                 // saut lancé : plus de contrôle
                player.setVelocityX(jumpLockVelocityX);
            }
        else if(jumpAttackInProgress()){                                                                 // attaque en l'air : pas ralenti
                var airDir = (dirIsDown('LEFT') || padLeft()) ? -1 : ((dirIsDown('RIGHT') || padRight()) ? 1 : 0);
                player.setVelocityX(airDir !== 0 ? airDir * playerVelocityX : jumpAttackVelocityX);
            }
        else if (dirIsDown('LEFT') && counterMovePlayer === 0 || padLeft() && counterMovePlayer === 0){           //left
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
            else if(counterMovePlayer !== 2 && !playerIsDead()){
                // Appui pendant un knockback, une garde, une escalade... : gardé 200 ms,
                // pour qu'un appui juste avant la fin ne soit pas perdu
                attackBufferCount = 1;
                attackBufferAt = time;
            }
            cameraPlayer.shakeEffect.progress = 0                                                   //shaker camera reset
            cameraPlayer.shakeEffect._elapsed = 0
            if(playerInGround){                         //playerInGround = true
                if(counterMovePlayer <= 2 && !playerIsDead()){
                    var animBefore = currentAnimKey();
                    if(countTest === 2){attackComboThree();}
                    if(counterMovePlayer === 1){attackComboOne();}
                    else if(counterMovePlayer === 2){attackComboTwo();}
                    // Appui trop tôt dans la chaîne : rien n'est parti, on le garde en mémoire.
                    // On en garde jusqu'à 2 : en martelant J,J,J pendant le 1er coup, le 2e ET le 3e partent.
                    if(counterMovePlayer === 2 && currentAnimKey() === animBefore){
                        attackBufferCount = Math.min(ATTACK_BUFFER_MAX, attackBufferCount + 1);
                        attackBufferAt = time;
                    }
                }
            }else{                                      //playerInGround = false
                if(counterMovePlayer === 1 && !playerIsDead()){attackJump();}
            }
        }
        else if(attackBufferCount > 0){
            // BUFFER : rejoue un appui mémorisé dès que l'enchaînement devient possible
            var bufferAge = time - attackBufferAt;
            var anim = currentAnimKey();
            if(bufferAge > ATTACK_CHAIN_BUFFER_MS || playerIsDead()){
                attackBufferCount = 0;                                      // trop vieux ou mort
            }
            else if(playerInGround !== true || counterMovePlayer > 2){
                // en l'air, knockback, garde... : on attend (l'appui expire tout seul)
            }
            else if(counterMovePlayer === 0){                               // chaîne terminée -> nouveau 1er coup
                if(bufferAge <= ATTACK_BUFFER_MS){
                    counterMovePlayer = 1;
                    attackComboOne();
                }
                attackBufferCount = 0;                                      // un vieil appui ne relance pas toute une chaîne
            }
            else if(anim === 'attackOne' && countTest === 1){               // fenêtre du 2e coup ouverte
                counterMovePlayer = 2;
                attackComboTwo();
                attackBufferCount--;
                attackBufferAt = time;                                      // le 3e coup a de nouveau tout son temps
            }
            else if(anim === 'attackTwo' && countTest === 2){               // fenêtre du 3e coup ouverte
                attackComboThree();
                attackBufferCount = 0;                                      // fin de la chaîne
            }
        }
}
