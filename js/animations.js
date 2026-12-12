// WARRIOR STRIKER : animations des personnages et des effets
// Fichier chargé par index.html, dans l'ordre (voir la liste des scripts) : les variables et fonctions
// sont globales et partagées entre tous les fichiers.
//
// Les animations sont décrites dans assets/animations.json (chargé par js/scene-preload.js) et se modifient
// avec l'éditeur tools/anim-editor.html. Chaque animation :
//   { key, sheet, frameRate, repeat, frames: [n, n, { frame: n, duration: ms }, ...], yoyo?, delay?, ... }
//   - sheet  : planche chargée dans preload ('hero', 'enemy', 'theEnemyBoss', 'seal', ...)
//   - frames : numéros des images de la planche ; { frame, duration } ajoute 'duration' ms à cette image
//   - repeat : -1 = en boucle, 0 = une fois
//   - hitboxes : zones de coup (voir ANIM_HITBOXES plus bas)
// Attention : une partie du code suit la position des images dans certaines animations (fenêtre de coup des
// ennemis, pose allongée, fin d'attaque...). Changer le nombre d'images d'une animation peut changer son comportement.

var ANIM_OPTIONAL_FIELDS = ['repeat', 'yoyo', 'delay', 'repeatDelay', 'showOnStart', 'hideOnComplete', 'skipMissedFrames'];

function createAnimationsFromData(scene){
    var data = scene.cache.json.get('animations');
    if(!data || !data.animations){
        console.error('assets/animations.json introuvable ou invalide : aucune animation créée');
        return;
    }
    data.animations.forEach(function(a){
        if(a.hitboxes && a.hitboxes.length){ ANIM_HITBOXES[a.key] = a.hitboxes; }
        if(scene.anims.exists(a.key)){ return; }       // scène relancée : les animations (globales) existent déjà
        var config = {
            key: a.key,
            frameRate: a.frameRate,
            frames: a.frames.map(function(f){
                return typeof f === 'number'
                    ? { key: a.sheet, frame: f }
                    : { key: a.sheet, frame: f.frame, duration: f.duration || 0 };
            }),
        };
        ANIM_OPTIONAL_FIELDS.forEach(function(field){
            if(a[field] !== undefined){ config[field] = a[field]; }
        });
        scene.anims.create(config);
    });
}

// ZONES DE COUP (hitbox d'attaque), réglées dans l'éditeur : par animation, une liste de
//   { from, to, x, y, w, h }
//   - from, to : première et dernière image (numérotées à partir de 1, comme currentFrame.index) où la zone est active
//   - x, y     : centre de la zone par rapport au centre de l'image, en pixels de la planche, l'image telle qu'elle
//                est dessinée (sans miroir) ; le jeu multiplie par l'échelle du sprite et inverse x en miroir (flipX)
//   - w, h     : taille de la zone en pixels de la planche
// Utilisées par les ennemis (openEnemyHitbox, enemies.js) et par le joueur (applyPlayerAnimHitbox, player.js).
var ANIM_HITBOXES = {};

// Zone active à l'image 'index' de l'animation 'key' (null si aucune)
function animHitboxAt(key, index){
    var list = ANIM_HITBOXES[key];
    if(!list){ return null; }
    for(var i = 0; i < list.length; i++){
        if(index >= list[i].from && index <= list[i].to){ return list[i]; }
    }
    return null;
}
// Zone qui S'OUVRE à l'image 'index' (null si aucune)
function animHitboxStartingAt(key, index){
    var list = ANIM_HITBOXES[key];
    if(!list){ return null; }
    for(var i = 0; i < list.length; i++){
        if(list[i].from === index){ return list[i]; }
    }
    return null;
}
