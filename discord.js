/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// DISCORD ACTIVITY : le jeu lancé dans Discord (salon vocal, message privé).
// Discord charge la page dans une iframe sur https://<client_id>.discordsays.com avec ?frame_id=...&platform=...
// Ce fichier refait la poignée de main minimale du SDK officiel (@discord/embedded-app-sdk 2.5.0) sans ses
// dépendances : message HANDSHAKE à Discord, puis attente de l'événement READY. Hors de Discord, il ne fait rien.
// Les requêtes externes (Supabase) passent par le proxy Discord : mapping '/supabase' du portail développeur.
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
(function(){
    var SDK_VERSION = '2.5.0';
    var MIN_MOBILE_VERSION_FOR_SDK_VERSION = 250;
    var OP = { HANDSHAKE: 0, FRAME: 1, CLOSE: 2, HELLO: 3 };
    var ORIENTATION_LANDSCAPE = 3;
    var ALLOWED_ORIGINS = [window.location.origin, 'https://discord.com', 'https://discordapp.com',
        'https://ptb.discord.com', 'https://ptb.discordapp.com', 'https://canary.discord.com',
        'https://canary.discordapp.com', 'https://pax.discord.com', 'null'];

    var params = new URLSearchParams(window.location.search);
    var frameId = params.get('frame_id');
    var inDiscord = !!frameId && window.parent !== window;
    window.discordActivity = { active: inDiscord, ready: false, platform: params.get('platform') || null };
    if(!inDiscord){ return; }

    // l'identifiant de l'application est le sous-domaine : <client_id>.discordsays.com
    var clientId = window.location.hostname.split('.')[0];
    var source = window.parent.opener || window.parent;
    var sourceOrigin = document.referrer ? document.referrer : '*';

    function send(opcode, payload){
        try{ source.postMessage([opcode, payload], sourceOrigin); }catch(err){}
    }

    function nonce(){
        return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random();
    }

    function onReady(){
        window.discordActivity.ready = true;
        if(window.discordActivity.platform === 'mobile'){            // téléphone : le jeu se joue en paysage
            send(OP.FRAME, { cmd: 'SET_ORIENTATION_LOCK_STATE', args: { lock_state: ORIENTATION_LANDSCAPE }, nonce: nonce() });
        }
    }

    window.addEventListener('message', function(event){
        if(ALLOWED_ORIGINS.indexOf(event.origin) === -1){ return; }
        var tuple = event.data;
        if(!Array.isArray(tuple)){ return; }
        if(tuple[0] === OP.FRAME && tuple[1] && tuple[1].cmd === 'DISPATCH' && tuple[1].evt === 'READY'){ onReady(); }
    });

    var handshake = { v: 1, encoding: 'json', client_id: clientId, frame_id: frameId };
    var mobileVersion = parseInt((params.get('mobile_app_version') || '').split('.')[0], 10);
    if(window.discordActivity.platform !== 'mobile' || mobileVersion >= MIN_MOBILE_VERSION_FOR_SDK_VERSION){
        handshake.sdk_version = SDK_VERSION;
    }
    send(OP.HANDSHAKE, handshake);
})();
