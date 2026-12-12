// WARRIOR STRIKER : ennemis : création, IA (marche, recul, attaques), hitbox, bord des précipices, chute, éjection et mort
// Fichier chargé par index.html, dans l'ordre (voir la liste des scripts) : les variables et fonctions
// sont globales et partagées entre tous les fichiers.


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
    enemyone.on('animationstart', function(){ enemyAnimFrame(enemyone); });      // zones de coup (assets/animations.json)
    enemyone.on('animationupdate', function(){ enemyAnimFrame(enemyone); });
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

// FENÊTRE D'ATTAQUE DES ENNEMIS, réglée sur l'animation (et non plus sur une minuterie réelle).
// Les zones de coup viennent de assets/animations.json (champ "hitboxes", réglé dans tools/anim-editor.html) :
// une zone s'ouvre quand l'animation arrive à son image 'from' et se referme après l'image 'to'. Pendant un
// hit-stop ou une pause, elle reste figée avec l'animation. Si l'attaque est interrompue (recul, mort...),
// elle se referme aussi.
// Le coup est une ZONE SÉPARÉE (enemy.data.list.atkBox) : le corps de l'ennemi ne change jamais de taille.
function openEnemyHitbox(enemy, hb){
    enemy.data.list.AtkCollide = true;
    enemy.data.list.hitboxWindow = { anim: enemy.anims.currentAnim.key, closeFrame: hb.to + 1, hb: hb };
    placeEnemyAtkBox(enemy);
    checkEnemyAtkBoxOnPlayer(enemy);                                // tout de suite : même si l'image suivante arrive avant update
}
function closeEnemyHitbox(enemy){
    enemy.data.list.hitboxWindow = null;
    enemy.data.list.AtkCollide = false;
    placeEnemyAtkBox(enemy);
}
// Zone créée au premier coup de l'ennemi, détruite avec lui
function getEnemyAtkBox(enemy){
    var box = enemy.data.list.atkBox;
    if(box && box.scene){ return box; }
    box = enemy.scene.add.zone(enemy.x, enemy.y, 10, 10);
    enemy.scene.physics.add.existing(box);
    box.body.allowGravity = false;
    box.body.moves = false;
    box.body.enable = false;
    box.body.debugBodyColor = 0xff0000;                             // mode admin : coup d'ennemi en rouge
    enemy.data.list.atkBox = box;
    enemy.once('destroy', function(){ box.destroy(); });
    return box;
}
// Ouvre / referme / suit l'ennemi (il avance souvent pendant son attaque)
function placeEnemyAtkBox(enemy){
    var win = enemy.data.list.hitboxWindow;
    var active = !!(win && enemy.data.list.AtkCollide && enemy.body && enemy.data.list.health > 0);
    if(!active && !enemy.data.list.atkBox){ return; }
    var box = getEnemyAtkBox(enemy);
    box.body.enable = active;
    box.body.debugShowBody = active;
    if(!active){ return; }
    var hb = win.hb, s = Math.abs(enemy.scaleX);
    var w = hb.w * s, h = hb.h * s;
    if(box.body.width !== w || box.body.height !== h){
        box.setSize(w, h);
        box.body.setSize(w, h);
    }
    var dx = hb.x * s * (enemy.flipX ? -1 : 1);                     // x mesuré sur l'image sans miroir
    box.body.reset(enemy.x + dx, enemy.y + hb.y * s);               // position appliquée tout de suite
}
// Appelée par les écouteurs d'animation de l'ennemi (createEnemies), à CHAQUE image, même quand le jeu ralentit
// et que plusieurs images passent d'un coup : une zone d'une seule image ne peut pas être sautée
function enemyAnimFrame(enemy){
    var anim = enemy.anims.currentAnim;
    if(!anim || !enemy.anims.currentFrame || !enemy.data){ return; }
    var hb = animHitboxStartingAt(anim.key, enemy.anims.currentFrame.index);
    if(hb && enemy.data.list.health > 0 && enemy.body){ openEnemyHitbox(enemy, hb); }
}
function checkEnemyAtkBoxOnPlayer(enemy){
    var box = enemy.data.list.atkBox;
    if(box && box.body && box.body.enable && player && player.body){
        enemy.scene.physics.overlap(player, box, function(){ enemyHitsPlayer(player, enemy); });
    }
}
// Appelée à chaque image pour chaque ennemi (update)
function updateEnemyHitbox(enemy){
    var anim = enemy.anims.currentAnim;
    var win = enemy.data.list.hitboxWindow;
    if(win){
        if(!anim || anim.key !== win.anim || !enemy.anims.isPlaying ||
           enemy.anims.currentFrame.index >= win.closeFrame){
            closeEnemyHitbox(enemy);
        }
    }
    placeEnemyAtkBox(enemy);
    checkEnemyAtkBoxOnPlayer(enemy);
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
            if(enemyone.anims.currentFrame.index >= 12){ 
                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackSkeleton' === enemyone.anims.currentAnim.key){                                            //attack Skeleton
            // avance de quelques pixels (4 px par image, images 2 à 5 : 16 px). Position plutôt que vitesse :
            // enemyAttack, rappelée à chaque frame, remet la vitesse à 0
            if(enemyone.anims.currentFrame.index >= 2 && enemyone.anims.currentFrame.index <= 5){
                enemyone.x += enemyone.flipX ? 4 : -4;
            }
            if(enemyone.anims.currentFrame.index >= 12){
                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackSpearMan' === enemyone.anims.currentAnim.key){
            if(enemyone.anims.currentFrame.index >= 12){ 
                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackPoleAxe' === enemyone.anims.currentAnim.key){                                              //attack PoleAxe

            if(enemyone.anims.currentFrame.index > 5 && enemyone.anims.currentFrame.index <= 12){
                enemyone.data.list.IsInvulnerable = true
            }
            if(enemyone.anims.currentFrame.index >= 15){
                    enemyone.data.list.IsInvulnerable = false
            }

            if(enemyone.anims.currentFrame.index >= 28){ 
                enemyone.data.list.IsInvulnerable = false
                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackRunMan' === enemyone.anims.currentAnim.key){                                              //attack RunMan
            if(enemyone.anims.currentFrame.index < 5 ){
                enemyone.setVelocityX(enemyone.flipX ? 600 : -600);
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
            if(enemyone.anims.currentFrame.index >= 12){ 
                enemyone.data.list.CounterMove = 0
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackBoss' === enemyone.anims.currentAnim.key){                                              //attack Boss
            if(enemyone.anims.currentFrame.index === 14){
                enemyone.data.list.IsInvulnerable = false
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
            if(enemyone.anims.currentFrame.index <= 10 ){
                    enemyone.setVelocityX(enemyone.flipX ? 800 : -800);
            }
            if(enemyone.anims.currentFrame.index >= 11 ){ 
                enemyone.data.list.CounterMove = 0 
                enemyone.data.list.AttackIsFinish = true
            }
        }
        if('attackTwoSkeleton' === enemyone.anims.currentAnim.key){                                         //attack 2 Skeleton
            if(enemyone.anims.currentFrame.index >= 11){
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

            if(enemyone.anims.currentFrame.index <= 10 ){
                    enemyone.setVelocityX(enemyone.flipX ? 1600 : -1600);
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
var ENEMY_FALL_MIN_VY = 120;        // vitesse de chute à partir de laquelle on considère qu'il tombe (px/s)
var ENEMY_FALL_STATES = [0, 1, 5];  // debout, marche vers le joueur, recule
function enemyFalling(enemy){
    var d = enemy.data.list;
    var body = enemy.body;
    var falling = !!(body && enemy.scene.anims.exists('air' + d.type) && d.health > 0 &&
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

                            }else if(enemyGetUp(enmy)){
                                // se relève (animation 'getUp' + type) avant de repartir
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

// SE RELEVER après une éjection, pour les ennemis qui ont une animation 'getUp' + type (le squelette) :
// renvoie false s'il n'y en a pas (l'ennemi repart alors tout de suite, comme avant).
var ENEMY_GETUP_STATE = 78;         // CounterMove pendant qu'il se relève : ni marche ni attaque
function enemyGetUp(enmy){
    var key = 'getUp' + enmy.data.list.type;
    if(!enmy.scene.anims.exists(key) || enmy.data.list.health <= 0){ return false; }
    enmy.data.list.CounterMove = ENEMY_GETUP_STATE;
    enmy.data.list.AttackIsFinish = false;              // l'IA ne le relance pas avant la fin
    enmy.setVelocityX(0);
    enmy.anims.play(key, true);
    setAnimListener(enmy, 'getUp', ()=>{
        if(key === enmy.anims.currentAnim.key &&
           enmy.anims.currentFrame.index >= enmy.anims.currentAnim.frames.length){
            enmy.data.list.CounterMove = 0;
            enmy.data.list.AttackIsFinish = true;
        }
    });
    return true;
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

