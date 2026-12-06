/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// COMMANDES TACTILES (mobile, écran horizontal)
// Croix directionnelle à gauche, boutons à droite. Chaque bouton envoie au jeu les mêmes événements clavier que la
// touche configurée (keyBindings) : menus, combos, saisie du nom et options marchent comme au clavier.
// Les boutons portent la lettre de la touche, comme sur les images d'aide.
// Affichées au premier toucher de l'écran ; masquées dès qu'on utilise un vrai clavier ou une manette.
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
(function(){
    var TOUCH_DEADZONE = 0.22;          // centre de la croix sans direction (fraction du rayon)
    var PAUSE_CODE = 27;                // Échap : menu des options

    var root, dpad, dpadKnob, dpadLabels = {}, buttons = [], visible = false;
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

    function label(action){
        var code = boundCode(action);
        if(code === null || typeof keyName !== 'function'){ return ''; }
        var name = keyName(code);
        var arrows = { 'ARROW LEFT': '<', 'ARROW RIGHT': '>', 'ARROW UP': '^', 'ARROW DOWN': 'v' };
        return arrows[name] || (name.length <= 3 ? name : name.slice(0, 3));
    }

    function el(tag, cls, parent){
        var e = document.createElement(tag);
        if(cls){ e.className = cls; }
        if(parent){ parent.appendChild(e); }
        return e;
    }

    // --- croix directionnelle (8 directions : les diagonales servent aux combos) -------------------------------------
    // wanted : {LEFT: true, ...} ; dpadDirs garde le code envoyé pour chaque direction tenue (pour son keyup)
    function setDpadDirs(wanted){
        var held = {};
        ['LEFT', 'RIGHT', 'UP', 'DOWN'].forEach(function(dir){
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
            dpadLabels[dir].classList.toggle('on', !!held[dir]);
        });
        dpadDirs = held;
    }

    function dpadFromPoint(x, y){
        var r = dpad.getBoundingClientRect();
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2, radius = r.width / 2;
        var dx = (x - cx) / radius, dy = (y - cy) / radius;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var k = Math.min(1, dist) / (dist || 1);
        dpadKnob.style.transform = 'translate(' + (dx * k * 35) + '%, ' + (dy * k * 35) + '%)';
        var next = {};
        if(dist >= TOUCH_DEADZONE){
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
        dpadKnob.style.transform = '';
        setDpadDirs({});
    }

    // --- boutons ---------------------------------------------------------------------------------------------------
    function makeButton(cls, action, word, code){
        var b = el('div', 'tb ' + cls, root);
        var key = el('span', 'tb-key', b);
        el('span', 'tb-word', b).textContent = word;
        var info = { el: b, key: key, action: action, fixed: code, pointer: null, down: null };
        b.addEventListener('pointerdown', function(e){
            e.preventDefault();
            if(info.down !== null){ return; }
            var c = info.fixed || boundCode(action);
            if(c === null){ return; }
            info.pointer = e.pointerId;
            info.down = c;
            try{ b.setPointerCapture(e.pointerId); }catch(err){}
            b.classList.add('on');
            sendKey('keydown', c);
        });
        var up = function(e){
            if(info.down === null || (e && e.pointerId !== info.pointer)){ return; }
            sendKey('keyup', info.down);
            info.down = null;
            info.pointer = null;
            b.classList.remove('on');
        };
        b.addEventListener('pointerup', up);
        b.addEventListener('pointercancel', up);
        info.release = function(){ up(null); };
        buttons.push(info);
        return info;
    }

    // Saut : bouton à part (comme le bouton A de la manette), pas une touche du clavier
    function makeJumpButton(){
        var b = el('div', 'tb tb-jump', root);
        el('span', 'tb-key', b).textContent = 'JUMP';
        var pointer = null;
        b.addEventListener('pointerdown', function(e){
            e.preventDefault();
            if(pointer !== null){ return; }
            pointer = e.pointerId;
            try{ b.setPointerCapture(e.pointerId); }catch(err){}
            b.classList.add('on');
            if(typeof touchJump === 'function'){ touchJump(); }
        });
        var up = function(e){
            if(e && e.pointerId !== pointer){ return; }
            pointer = null;
            b.classList.remove('on');
        };
        b.addEventListener('pointerup', up);
        b.addEventListener('pointercancel', up);
        buttons.push({ el: b, key: null, fixed: true, release: function(){ up(null); } });
    }

    function releaseAll(){
        if(dpad){ releaseDpad(); }
        buttons.forEach(function(b){ b.release(); });
    }

    var lastLabels = '';
    function refreshLabels(){
        var text = ['UP', 'DOWN', 'LEFT', 'RIGHT', 'ATTACK', 'GUARD', 'POTION'].map(label).join('|');
        if(text === lastLabels){ return; }
        lastLabels = text;
        ['UP', 'DOWN', 'LEFT', 'RIGHT'].forEach(function(dir){ dpadLabels[dir].textContent = label(dir); });
        buttons.forEach(function(b){ if(!b.fixed){ b.key.textContent = label(b.action); } });
    }

    function build(){
        root = el('div', '', document.body);
        root.id = 'touch-ui';

        dpad = el('div', 'dpad', root);
        el('div', 'dpad-ring', dpad);
        dpadKnob = el('div', 'dpad-knob', dpad);
        ['UP', 'DOWN', 'LEFT', 'RIGHT'].forEach(function(dir){ dpadLabels[dir] = el('span', 'dpad-l dpad-' + dir.toLowerCase(), dpad); });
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

        makeJumpButton();
        makeButton('tb-attack', 'ATTACK', 'ATTACK');
        makeButton('tb-guard', 'GUARD', 'GUARD');
        makeButton('tb-potion', 'POTION', 'POTION');
        var opt = makeButton('tb-options', null, 'OPTIONS', PAUSE_CODE);
        opt.key.textContent = 'II';

        refreshLabels();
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
        if(typeof inputDevice !== 'undefined'){ inputDevice = 'keyboard'; }   // aides : touches clavier = lettres des boutons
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
        if(visible){
            if(typeof inputDevice !== 'undefined' && inputDevice === 'gamepad'){ show(false); }   // manette utilisée
            else { refreshLabels(); }
        }
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    window.touchControls = { show: show, sendKey: sendKey, isVisible: function(){ return visible; }, start: onFirstTouch };
})();
