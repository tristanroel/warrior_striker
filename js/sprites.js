// WARRIOR STRIKER : textures générées : lancier, ennemi doré, épée massive, aides adaptées au contrôleur
// Fichier chargé par index.html, dans l'ordre (voir la liste des scripts) : les variables et fonctions
// sont globales et partagées entre tous les fichiers.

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
        var grid = addStripAsGrid(scene, 'controlHelp_' + device, canvas, FW, H);     // en grille : trop large pour des téléphones
        if(device === 'key'){
            keyHelpGrid = grid;
            keyHelpCanvas = canvas;
            keyHelpBase = out;                                          // version clavier, touches par défaut
            keyHelpCaps = findKeycaps(out.data, W, H);
        }
    });
    refreshKeyHelpGlyphs();
}

// TOUCHES DESSINÉES DANS LES AIDES : chaque touche (fond EEEEEE, lettre 5x5) est reconnue par sa lettre
// d'origine, qui donne son action ; on y redessine la lettre de la touche choisie par le joueur.
var keyHelpCanvas = null, keyHelpGrid = null, keyHelpBase = null, keyHelpCaps = [];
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
    drawStripAsGrid(keyHelpCanvas, keyHelpGrid, CONTROL_HELP_W, keyHelpCanvas.height);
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
        resetAttackBoxSize();
    }else{
        resetAttackBoxSize();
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

// TEXTURES TROP LARGES (téléphones Android) : beaucoup refusent une texture de plus de 4096 ou 8192 px de côté, et
// l'affichent alors en NOIR. controlHelp.png (11523 px : panneau d'aide qui couvre l'écran) et boss1.png (9504 px)
// sont des bandes d'une seule ligne : au lancement, on les range en grille, sans changer les numéros de frames.
var MAX_TEXTURE_SIDE = 4096;

// Dessine une bande (une ligne de frames) dans 'grid', en plusieurs lignes
function drawStripAsGrid(strip, grid, fw, fh){
    var ctx = grid.getContext('2d');
    var cols = Math.floor(grid.width / fw), count = Math.floor(strip.width / fw);
    ctx.clearRect(0, 0, grid.width, grid.height);
    for(var n = 0; n < count; n++){
        ctx.drawImage(strip, n * fw, 0, fw, fh, (n % cols) * fw, Math.floor(n / cols) * fh, fw, fh);
    }
}
// Crée (ou remplace) la planche 'key' à partir d'une bande ; renvoie le canvas de la grille
function addStripAsGrid(scene, key, strip, fw, fh){
    var cols = Math.floor(MAX_TEXTURE_SIDE / fw), count = Math.floor(strip.width / fw);
    var grid = document.createElement('canvas');
    grid.width = Math.min(cols, count) * fw;
    grid.height = Math.ceil(count / cols) * fh;
    drawStripAsGrid(strip, grid, fw, fh);
    if(scene.textures.exists(key)){ scene.textures.remove(key); }
    scene.textures.addSpriteSheet(key, grid, { frameWidth: fw, frameHeight: fh });
    return grid;
}
// À appeler dans create, avant tout sprite ou animation qui utilise la planche
function fitWideSheet(scene, key, fw, fh){
    var strip = scene.textures.get(key).getSourceImage();
    if(strip.width > MAX_TEXTURE_SIDE){ addStripAsGrid(scene, key, strip, fw, fh); }     // sinon : déjà fait (scène relancée)
}
