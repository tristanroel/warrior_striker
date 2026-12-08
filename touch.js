/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// COMMANDES TACTILES (mobile, écran horizontal)
// D-pad en croix à gauche, boutons à droite (nom de l'action seulement). Chaque bouton envoie au jeu les mêmes
// événements clavier que la touche configurée (keyBindings) : menus, combos, saisie du nom et options marchent
// comme au clavier. Le saut a son bouton (comme le A de la manette) : le haut du D-pad ne fait pas sauter.
// Affichées au premier toucher de l'écran ; masquées dès qu'on utilise un vrai clavier ou une manette.
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
(function(){
    var DPAD_DEADZONE = 0.2;            // centre du D-pad sans direction (fraction de la demi-largeur)
    var PAUSE_CODE = 27;                // Échap : menu des options
    var DIRS = ['LEFT', 'RIGHT', 'UP', 'DOWN'];

    var root, dpad, dpadArms = {}, buttons = [], visible = false;
    var dpadPointer = null, dpadDirs = {};
    var started = false;

    // Envoie un événement clavier au jeu (Phaser lit event.keyCode)
    function sendKey(type, code){
        var e = new KeyboardEvent(type, { bubbles: true, cancelable: true, keyCode: code, which: code });
        try{
            Object.defineProperty(e, 'keyCode', { get: function(){ return code; } });
            Object.defineProperty(e, 'which', { get: function(){ return code; } });
        }catch(err){}
        window.dispatchEvent(e);
    }

    function boundCode(action){
        return (typeof keyBindings !== 'undefined' && keyBindings[action]) ? keyBindings[action][0] : null;
    }

    function el(tag, cls, parent){
        var e = document.createElement(tag);
        if(cls){ e.className = cls; }
        if(parent){ parent.appendChild(e); }
        return e;
    }

    // --- D-pad (8 directions : appuyer entre deux branches donne la diagonale, utile aux combos) ---------------------
    // wanted : {LEFT: true, ...} ; dpadDirs garde le code envoyé pour chaque direction tenue (pour son keyup)
    function setDpadDirs(wanted){
        var held = {};
        DIRS.forEach(function(dir){
            var have = dpadDirs[dir];
            if(have && !wanted[dir]){ sendKey('keyup', have); }
            else if(have){ held[dir] = have; }
            else if(wanted[dir]){
                var code = boundCode(dir);
                if(code !== null){
                    if(dir === 'UP' && typeof touchUpPending !== 'undefined'){ touchUpPending = true; }   // haut ne fait pas sauter
                    sendKey('keydown', code);
                    held[dir] = code;
                }
            }
            dpadArms[dir].classList.toggle('on', !!held[dir]);
        });
        dpadDirs = held;
    }

    function dpadFromPoint(x, y){
        var r = dpad.getBoundingClientRect();
        var half = r.width / 2;
        var dx = (x - (r.left + half)) / half, dy = (y - (r.top + r.height / 2)) / half;
        var next = {};
        if(Math.max(Math.abs(dx), Math.abs(dy)) >= DPAD_DEADZONE){
            var a = Math.atan2(dy, dx) * 180 / Math.PI;        // 0 = droite, 90 = bas
            if(a > -67.5 && a < 67.5){ next.RIGHT = true; }
            if(a > 112.5 || a < -112.5){ next.LEFT = true; }
            if(a > 22.5 && a < 157.5){ next.DOWN = true; }
            if(a < -22.5 && a > -157.5){ next.UP = true; }
        }
        setDpadDirs(next);
    }

    function releaseDpad(){
        dpadPointer = null;
        setDpadDirs({});
    }

    function buildDpad(){
        dpad = el('div', 'dpad', root);
        // la croix dessinée en SVG (grille 30 x 30) : contour, une zone + une flèche par branche
        var arm = function(dir, x, y, arrow){
            return '<g class="dpad-arm" data-dir="' + dir + '"><rect x="' + x + '" y="' + y + '" width="10" height="10"/>'
                 + '<polygon points="' + arrow + '"/></g>';
        };
        dpad.innerHTML = '<svg viewBox="-1 -1 32 32" width="100%" height="100%">'
            + '<path class="dpad-cross" d="M10 0 H20 V10 H30 V20 H20 V30 H10 V20 H0 V10 H10 Z"/>'
            + arm('UP', 10, 0, '15,2.5 19,7.5 11,7.5') + arm('DOWN', 10, 20, '15,27.5 11,22.5 19,22.5')
            + arm('LEFT', 0, 10, '2.5,15 7.5,11 7.5,19') + arm('RIGHT', 20, 10, '27.5,15 22.5,11 22.5,19')
            + '</svg>';
        DIRS.forEach(function(dir){ dpadArms[dir] = dpad.querySelector('[data-dir="' + dir + '"]'); });
        dpad.addEventListener('pointerdown', function(e){
            e.preventDefault();
            if(dpadPointer !== null){ return; }
            dpadPointer = e.pointerId;
            try{ dpad.setPointerCapture(e.pointerId); }catch(err){}
            dpadFromPoint(e.clientX, e.clientY);
        });
        dpad.addEventListener('pointermove', function(e){
            if(e.pointerId === dpadPointer){ dpadFromPoint(e.clientX, e.clientY); }
        });
        var end = function(e){ if(e.pointerId === dpadPointer){ releaseDpad(); } };
        dpad.addEventListener('pointerup', end);
        dpad.addEventListener('pointercancel', end);
    }

    // --- boutons : press(e) à l'appui, release() au relâchement ------------------------------------------------------
    function makeButton(cls, word, press, release){
        var b = el('div', 'tb ' + cls, root);
        el('span', 'tb-word', b).textContent = word;
        var pointer = null;
        b.addEventListener('pointerdown', function(e){
            e.preventDefault();
            if(pointer !== null){ return; }
            pointer = e.pointerId;
            try{ b.setPointerCapture(e.pointerId); }catch(err){}
            b.classList.add('on');
            press();
        });
        var up = function(e){
            if(pointer === null || (e && e.pointerId !== pointer)){ return; }
            pointer = null;
            b.classList.remove('on');
            if(release){ release(); }
        };
        b.addEventListener('pointerup', up);
        b.addEventListener('pointercancel', up);
        buttons.push({ release: function(){ up(null); } });
    }

    // bouton qui tient une touche du clavier (celle de l'action, ou un code fixe)
    function makeKeyButton(cls, word, action, fixedCode){
        var down = null;
        makeButton(cls, word, function(){
            down = fixedCode || boundCode(action);
            if(down !== null){ sendKey('keydown', down); }
        }, function(){
            if(down !== null){ sendKey('keyup', down); }
            down = null;
        });
    }

    function releaseAll(){
        if(dpad){ releaseDpad(); }
        buttons.forEach(function(b){ b.release(); });
    }

    function build(){
        root = el('div', '', document.body);
        root.id = 'touch-ui';
        buildDpad();
        makeButton('tb-jump', 'JUMP', function(){                                                  // = A manette
            window.touchJumpHeld = true;                                                           // (mode admin : boutons maintenus)
            if(typeof touchJump === 'function'){ touchJump(); }
        }, function(){ window.touchJumpHeld = false; });
        makeKeyButton('tb-attack', 'ATTACK', 'ATTACK');
        makeKeyButton('tb-guard', 'GUARD', 'GUARD');
        makeKeyButton('tb-potion', 'POTION', 'POTION');
        makeKeyButton('tb-options', 'OPTIONS', null, PAUSE_CODE);
    }

    function show(on){
        if(on === visible){ return; }
        visible = on;
        if(!on){ releaseAll(); }
        root.classList.toggle('shown', on);
    }

    // Plein écran + verrouillage paysage (Android ; ignoré là où ce n'est pas possible)
    function goFullscreen(){
        var d = document.documentElement;
        var req = d.requestFullscreen || d.webkitRequestFullscreen;
        if(!req || document.fullscreenElement || document.webkitFullscreenElement){ return; }
        try{
            var p = req.call(d, { navigationUI: 'hide' });
            var lock = function(){ if(screen.orientation && screen.orientation.lock){ screen.orientation.lock('landscape').catch(function(){}); } };
            if(p && p.then){ p.then(lock).catch(function(){}); } else { lock(); }
        }catch(err){}
    }

    function onFirstTouch(){
        if(!started){ build(); started = true; }
        if(typeof inputDevice !== 'undefined'){ inputDevice = 'keyboard'; }
        show(true);
        goFullscreen();
    }

    // message affiché par le CSS quand un écran tactile est tenu verticalement
    var rotate = el('div', '', document.body);
    rotate.id = 'rotate-hint';
    rotate.textContent = 'ROTATE YOUR DEVICE';

    window.addEventListener('touchstart', onFirstTouch, { capture: true, passive: true });
    // un vrai clavier masque les commandes tactiles (nos événements simulés ont isTrusted = false)
    window.addEventListener('keydown', function(e){ if(e.isTrusted && visible){ show(false); } }, true);
    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', function(){ if(document.hidden){ releaseAll(); } });
    // pas de menu contextuel ni de zoom sur appui long / double tap
    document.addEventListener('contextmenu', function(e){ if(visible){ e.preventDefault(); } });
    document.addEventListener('touchmove', function(e){ if(visible){ e.preventDefault(); } }, { passive: false });

    function loop(){
        if(visible && typeof inputDevice !== 'undefined' && inputDevice === 'gamepad'){ show(false); }   // manette utilisée
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    window.touchControls = { show: show, sendKey: sendKey, isVisible: function(){ return visible; }, start: onFirstTouch };
})();
