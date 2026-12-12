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
