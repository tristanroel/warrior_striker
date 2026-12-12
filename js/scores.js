// WARRIOR STRIKER : scores : tableaux local et en ligne, affichage, écran de fin, saisie du nom
// Fichier chargé par index.html, dans l'ordre (voir la liste des scripts) : les variables et fonctions
// sont globales et partagées entre tous les fichiers.

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// TABLEAU DES SCORES (localStorage 'leaderboard' : [{name, score, flag}], du meilleur au moins bon)
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Deux catégories, chacune gardée dans le localStorage :
//   'leaderboard'     : HIGH SCORES  [{name, score, flag}], du plus grand score au plus petit
//   'leaderboardTime' : TIME ATTACK  [{name, time, flag}],  du temps le plus court au plus long (boss vaincu)
var BOARDS = {
    score: { key: 'leaderboard',     field: 'score', title: 'HIGH SCORES', better: function(a, b){ return a > b; } },
    time:  { key: 'leaderboardTime', field: 'time',  title: 'TIME ATTACK', better: function(a, b){ return a < b; } },
};
var lastAddedTimeRank = -1;         // rang du dernier temps ajouté (surligné)

function loadBoard(category){
    var b = BOARDS[category];
    try{
        var data = JSON.parse(localStorage.getItem(b.key));
        if(Array.isArray(data)){
            return data.filter(function(e){ return e && typeof e.name === 'string' && typeof e[b.field] === 'number'; });
        }
    }catch(e){}
    return [];
}

function qualifiesForBoard(category, value){
    var b = BOARDS[category];
    var board = loadBoard(category);
    return board.length < LEADERBOARD_SIZE || b.better(value, board[board.length - 1][b.field]);
}

// Ajoute l'entrée, trie, garde les LEADERBOARD_SIZE meilleures. Renvoie son rang (-1 si hors classement).
function addToBoard(category, name, value, flag){
    var b = BOARDS[category];
    var board = loadBoard(category);
    var entry = { name: name, flag: flag };
    entry[b.field] = value;
    board.push(entry);
    board.sort(function(x, y){ return b.better(x[b.field], y[b.field]) ? -1 : (b.better(y[b.field], x[b.field]) ? 1 : 0); });   // tri stable : à égalité, l'ancien reste devant
    board = board.slice(0, LEADERBOARD_SIZE);
    localStorage.setItem(b.key, JSON.stringify(board));
    return board.indexOf(entry);
}

// Le score entre au tableau HIGH SCORES (score > 0)
// Une partie jouée (même un instant) en mode admin n'est enregistrée nulle part : ni tableau local, ni en ligne.
function qualifiesForLeaderboard(score){
    return !runAdmin && score > 0 && qualifiesForBoard('score', score);
}

// Le temps entre au tableau TIME ATTACK : boss vaincu
function timeQualifies(){
    return !runAdmin && gameIsFinish === true && !runInvalid && runTime > 0 && qualifiesForBoard('time', runTime);
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// TABLEAU EN LIGNE (Supabase, API REST) : table 'scores' (voir supabase/scores.sql)
// Laisser SUPABASE_URL ou SUPABASE_ANON_KEY vide = jeu hors ligne (tableau local, marqué LOCAL SCORES).
// N'utiliser QUE la clé publique 'anon' : jamais la clé 'service_role'.
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
var SUPABASE_URL = 'https://nhlwarrmofkfrrxbmaix.supabase.co';   // racine du projet, sans /rest/v1
var SUPABASE_ANON_KEY = 'sb_publishable_cpkScvrEKQnyylXU1lwJcw_59Mi8mz7';         // clé 'publishable' du projet
var ONLINE_TIMEOUT_MS = 6000;         // délai max d'une requête avant de passer en LOCAL SCORES
var onlineBoards = { score: null, time: null };   // dernière liste reçue par catégorie
var onlineFailed = { score: false, time: false }; // le dernier chargement a échoué
var onlinePending = null;           // Promise de l'envoi en cours (le chargement l'attend)
var lastSubmitted = { score: null, time: null };  // {name, value, flag} envoyé à la fin de la partie (surligné)

function onlineEnabled(){
    return !!(SUPABASE_URL && SUPABASE_ANON_KEY && window.fetch);
}

// Dans Discord, les requêtes externes sont bloquées : elles passent par le proxy de l'Activity
// (mapping '/supabase' -> le projet Supabase, réglé dans le portail développeur Discord)
function supabaseBase(){
    if(window.discordActivity && window.discordActivity.active){ return window.location.origin + '/supabase'; }
    return SUPABASE_URL.replace(/\/+$/, '');
}

function supabaseRequest(path, options){
    var headers = { apikey: SUPABASE_ANON_KEY };
    // ancienne clé 'anon' (JWT, commence par eyJ) : aussi en Bearer ; nouvelle clé 'sb_publishable_...' : apikey seul
    if(SUPABASE_ANON_KEY.indexOf('eyJ') === 0){ headers.Authorization = 'Bearer ' + SUPABASE_ANON_KEY; }
    Object.keys(options.headers || {}).forEach(function(k){ headers[k] = options.headers[k]; });
    var controller = window.AbortController ? new AbortController() : null;
    var timer = controller ? setTimeout(function(){ controller.abort(); }, ONLINE_TIMEOUT_MS) : null;
    return fetch(supabaseBase() + '/rest/v1/' + path, {
        method: options.method || 'GET',
        headers: headers,
        body: options.body,
        signal: controller ? controller.signal : undefined,
    }).then(function(res){
        if(timer){ clearTimeout(timer); }
        if(!res.ok){ throw new Error('Supabase ' + res.status); }
        return res;
    }, function(err){
        if(timer){ clearTimeout(timer); }
        throw err;
    });
}

// Envoie les résultats de la partie (en plus de l'enregistrement local)
function submitOnlineScores(name, flag){
    lastSubmitted = { score: null, time: null };
    if(runAdmin){ return; }                         // partie en mode admin : rien n'est envoyé
    var rows = [];
    if(Score > 0){
        lastSubmitted.score = { name: name, value: Number(Score), flag: flag };
        rows.push({ category: 'score', name: name, value: Number(Score), flag: flag });
    }
    if(gameIsFinish === true && !runInvalid && runTime > 0){
        lastSubmitted.time = { name: name, value: Math.round(runTime), flag: flag };
        rows.push({ category: 'time', name: name, value: Math.round(runTime), flag: flag });
    }
    if(!onlineEnabled() || rows.length === 0){ return; }
    onlineBoards = { score: null, time: null };     // à recharger pour y voir la nouvelle entrée
    onlinePending = supabaseRequest('scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify(rows),
    }).catch(function(err){ console.warn('Score en ligne non envoyé :', err); });
}

// Charge une catégorie ; cb(liste au format du tableau local) ou cb(null) en cas d'échec
function fetchOnlineBoard(category, cb){
    var b = BOARDS[category];
    var order = (category === 'time') ? 'value.asc' : 'value.desc';
    var wait = onlinePending || Promise.resolve();
    wait.then(function(){
        return supabaseRequest('scores?select=name,flag,value&category=eq.' + category + '&order=' + order + ',created_at.asc&limit=' + LEADERBOARD_SIZE, {});
    }).then(function(res){ return res.json(); }).then(function(data){
        if(!Array.isArray(data)){ throw new Error('réponse inattendue'); }
        var list = data.filter(function(e){ return e && typeof e.name === 'string' && typeof e.value === 'number'; }).map(function(e){
            var entry = { name: e.name.slice(0, NAME_MAX_LENGTH), flag: e.flag };
            entry[b.field] = e.value;
            return entry;
        });
        onlineBoards[category] = list;
        onlineFailed[category] = false;
        cb(list);
    }).catch(function(err){
        console.warn('Tableau en ligne indisponible :', err);
        onlineFailed[category] = true;
        cb(null);
    });
}

// Chrono : 'mm:ss.cc' (ou 'h:mm:ss.cc' au-delà d'une heure)
function formatTime(ms){
    var cs = Math.floor(ms / 10) % 100;
    var s = Math.floor(ms / 1000) % 60;
    var m = Math.floor(ms / 60000) % 60;
    var h = Math.floor(ms / 3600000);
    var pad = function(n){ return (n < 10 ? '0' : '') + n; };
    return (h > 0 ? h + ':' : '') + pad(m) + ':' + pad(s) + '.' + pad(cs);
}

// AFFICHAGE : le tableau reste BOARD_HOLD_MS en place, puis défile lentement jusqu'au dernier classé
// (jusqu'au 1000e), reste BOARD_END_HOLD_MS en bas, puis passe à l'autre catégorie, puis à l'écran titre.
// Seules quelques lignes existent : elles sont réutilisées pendant le défilement.
var BOARD_HOLD_MS = 5000;
var BOARD_SCROLL_SPEED = 40;        // px par seconde
var BOARD_END_HOLD_MS = 3000;
var BOARD_ROW_H = 45;
var BOARD_TOP = 330;                // zone des lignes (coordonnées écran)
var BOARD_BOTTOM = 585;
var BOARD_FADE_TOP = 30;            // hauteur du fondu sous le titre
var BOARD_MIN_ROWS = 10;            // lignes vides affichées tant qu'il y a peu de scores
var boardCategory = 'score';
var boardData = [];
var boardPhaseStart = null, boardEndReachedAt = null;

// TEXTE À CHASSE FIXE pour le tableau des scores : PixelFont n'a pas tous ses caractères de la même largeur
// (1, 7, -, . et : sont plus étroits) ; chaque caractère est centré dans une case de BOARD_CELL_W px.
// Même interface que les textes Phaser utilisés par renderBoard (setText, setY, setColor, setAlpha, setVisible).
var BOARD_CELL_W = 21;              // largeur des caractères larges de PixelFont en 28px
function createMonoText(scene, x, cells, size, alignRight){
    var glyphs = [];
    for(var i = 0; i < cells; i++){
        glyphs.push(scene.add.text(0, 0, '', { fontFamily: 'PixelFont', fontSize: size, color: '#ffffff' })
            .setOrigin(0.5, 0).setScrollFactor(0,0).setDepth(5));
    }
    var mono = { text: '', shown: true };
    var layout = function(){
        var n = Math.min(mono.text.length, cells);
        var left = alignRight ? x - n * BOARD_CELL_W : x;
        glyphs.forEach(function(g, k){
            var used = k < n;
            if(used){ g.setText(mono.text.charAt(k)).setX(left + (k + 0.5) * BOARD_CELL_W); }
            g.setVisible(mono.shown && used);
        });
    };
    mono.setText = function(t){ t = String(t); if(t !== mono.text){ mono.text = t; layout(); } return mono; };
    mono.setY = function(y){ glyphs.forEach(function(g){ g.setY(y); }); return mono; };
    mono.setColor = function(c){ glyphs.forEach(function(g){ g.setColor(c); }); return mono; };
    mono.setAlpha = function(a){ glyphs.forEach(function(g){ g.setAlpha(a); }); return mono; };
    mono.setVisible = function(v){ if(v !== mono.shown){ mono.shown = v; layout(); } return mono; };
    return mono;
}

function createScoreBoardUI(scene){
    var style = function(size, color){ return { fontFamily: 'PixelFont', fontSize: size, color: color || '#ffffff' }; };
    // fond : avant-dernière frame de controlHelp.png (comme le menu des options)
    scoreBoardBg = scene.add.image(750, 440, 'controlHelpBg').setScale(1.5).setScrollFactor(0,0).setDepth(5);
    scoreBoardTitle = scene.add.text(750, 260, '', style('40px', css(PALETTE.gold))).setOrigin(0.5, 0).setScrollFactor(0,0).setDepth(5);
    scoreBoardSource = scene.add.text(750, 302, '', style('14px')).setOrigin(0.5, 0).setScrollFactor(0,0).setDepth(5);
    scoreBoardRows = [];
    var poolSize = Math.ceil((BOARD_BOTTOM - BOARD_TOP) / BOARD_ROW_H) + 2;
    for(var i = 0; i < poolSize; i++){
        scoreBoardRows.push({
            rank:  createMonoText(scene, 570, 5, '28px', true),             // jusqu'à "1000."
            flag:  scene.add.sprite(595, 0, 'flags', 0).setScale(2).setScrollFactor(0,0).setDepth(5),
            name:  createMonoText(scene, 618, NAME_MAX_LENGTH, '28px', false),
            value: createMonoText(scene, 980, 9, '28px', true),             // score ou temps (--:--.--)
        });
    }
    scoreBoardHint = scene.add.text(750, 610, 'PRESS ' + hintAttack(), style('20px')).setOrigin(0.5, 0).setScrollFactor(0,0).setDepth(5);
    // même filtre en transparence que sur l'écran titre, par-dessus tout le tableau
    scoreBoardFilter = scene.add.sprite(750, 440, 'controlHelp', 22).setScale(1.5).setAlpha(SCREEN_FILTER_ALPHA).setScrollFactor(0,0).setDepth(5);
    if(scoreView){ showBoard('score'); }
    setScoreBoardVisible(scoreView);
}

function showBoard(category){
    boardCategory = category;
    boardPhaseStart = null;                             // l'horloge démarre à la 1re mise à jour
    boardEndReachedAt = null;
    scoreBoardTitle.setText(BOARDS[category].title);
    if(onlineEnabled() && onlineBoards[category]){
        setBoardSource(category, onlineBoards[category], 'online');
    }else{
        setBoardSource(category, loadBoard(category), onlineEnabled() ? 'loading' : 'local');
    }
    renderBoard(0);
    if(onlineEnabled()){
        fetchOnlineBoard(category, function(list){
            if(!scoreView || boardCategory !== category){ return; }   // le tableau a changé entre-temps
            if(list){ setBoardSource(category, list, 'online'); }
            else if(boardSource !== 'online'){ setBoardSource(category, loadBoard(category), 'local'); }
        });
    }
}

// boardSource : 'online', 'loading' (liste locale en attendant) ou 'local' (hors ligne / non configuré)
var boardSource = 'local';
var boardHighlight = -1;
function setBoardSource(category, data, source){
    boardData = data;
    boardSource = source;
    if(source === 'online'){
        var sent = lastSubmitted[category];
        var field = BOARDS[category].field;
        boardHighlight = !sent ? -1 : data.findIndex(function(e){ return e.name === sent.name && e[field] === sent.value && e.flag === sent.flag; });
    }else{
        boardHighlight = (category === 'score') ? lastAddedRank : lastAddedTimeRank;
    }
    if(scoreBoardSource){
        scoreBoardSource.setText(source === 'online' ? 'WORLD' : (source === 'loading' ? 'CONNECTING...' : 'LOCAL SCORES'));
        scoreBoardSource.setColor(css(source === 'online' ? PALETTE.bluePale : PALETTE.white));
    }
}

function boardRowCount(){
    return Math.min(LEADERBOARD_SIZE, Math.max(boardData.length, BOARD_MIN_ROWS));
}

function renderBoard(offset){
    var highlight = boardHighlight;
    var first = Math.floor(offset / BOARD_ROW_H);
    var rows = boardRowCount();
    var field = BOARDS[boardCategory].field;
    scoreBoardRows.forEach(function(row, k){
        var index = first + k;
        var y = BOARD_TOP + index * BOARD_ROW_H - offset;
        var visible = scoreView && index < rows && y > BOARD_TOP - BOARD_FADE_TOP && y < BOARD_BOTTOM;
        [row.rank, row.flag, row.name, row.value].forEach(function(o){ o.setVisible(visible); });
        if(!visible){ return; }
        // fondu près des bords de la zone
        var alpha = Phaser.Math.Clamp(Math.min((y - (BOARD_TOP - BOARD_FADE_TOP)) / BOARD_FADE_TOP, (BOARD_BOTTOM - y) / BOARD_ROW_H), 0, 1);
        var e = boardData[index];
        var color = (index === highlight) ? css(PALETTE.gold) : '#ffffff';
        row.rank.setText((index + 1) + '.').setY(y).setColor(color).setAlpha(alpha);
        row.name.setText(e ? e.name : '-----').setY(y).setColor(color).setAlpha(alpha);
        var value = e ? (field === 'time' ? formatTime(e.time) : String(e.score)) : (field === 'time' ? '--:--.--' : '0');
        row.value.setText(value).setY(y).setColor(color).setAlpha(alpha);
        var hasFlag = e && typeof e.flag === 'number' && e.flag >= 0 && e.flag < FLAG_COUNT;
        row.flag.setVisible(!!hasFlag);
        if(hasFlag){ row.flag.setFrame(e.flag).setY(y + 14).setAlpha(alpha); }
    });
}

// Appelée à chaque frame tant que le tableau est affiché
function updateScoreBoard(time){
    if(boardPhaseStart === null){ boardPhaseStart = time; }
    scoreBoardHint.setText('PRESS ' + hintAttack());       // suit le dernier contrôleur utilisé
    var maxOffset = Math.max(0, boardRowCount() * BOARD_ROW_H - (BOARD_BOTTOM - BOARD_TOP));
    var elapsed = time - boardPhaseStart;
    var offset = 0;
    if(elapsed > BOARD_HOLD_MS){
        offset = Math.min(maxOffset, (elapsed - BOARD_HOLD_MS) / 1000 * BOARD_SCROLL_SPEED);
    }
    renderBoard(offset);
    if(elapsed > BOARD_HOLD_MS && offset >= maxOffset){
        if(boardEndReachedAt === null){ boardEndReachedAt = time; }
        if(time - boardEndReachedAt >= BOARD_END_HOLD_MS){
            if(boardCategory === 'score'){ showBoard('time'); }
            else { leaveScoreBoard(); }                 // les deux tableaux vus : écran titre
        }
    }
}

// Tableau des scores -> écran titre
function leaveScoreBoard(){
    scoreView = false;
    lastAddedRank = -1;
    lastAddedTimeRank = -1;
    lastSubmitted = { score: null, time: null };
    titleShownAt = null;                                // le compte des 10 s repart
    setScoreBoardVisible(false);
}

function setScoreBoardVisible(visible){
    [scoreBoardBg, scoreBoardTitle, scoreBoardSource, scoreBoardHint, scoreBoardFilter].forEach(function(obj){ obj.setVisible(visible); });
    if(!visible){
        scoreBoardRows.forEach(function(row){ [row.rank, row.flag, row.name, row.value].forEach(function(o){ o.setVisible(false); }); });
    }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// ÉCRAN DE FIN : SAISIE DU NOM (frame 14 du controlHelp : 10 cases ; frame 20 victoire : cases dessinées ici)
// Haut / bas : change la lettre ; attaque : valide ; garde : efface ; case vide (_) + attaque : termine
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function createEndScreenUI(scene){
    nameBoxes = [];
    nameLetterTexts = [];
    for(var i = 0; i < NAME_MAX_LENGTH; i++){
        var x = 578.25 + 37.5 * i;                      // centres des cases de la frame 14
        var y = 482.75;
        nameBoxes.push(scene.add.rectangle(x, y, 34.5, 36, 0xFFFDF7).setScrollFactor(0,0).setDepth(3).setVisible(false));
        nameLetterTexts.push(scene.add.text(x, y, '', { fontFamily: 'PixelFont', fontSize: '32px', color: '#3d3d3d' })
            .setOrigin(0.5).setScrollFactor(0,0).setDepth(4).setVisible(false));
    }
    nameTitleText = scene.add.text(750, 445, 'ENTER YOUR NAME', { fontFamily: 'PixelFont', fontSize: '24px', color: '#3d3d3d' })
        .setOrigin(0.5).setScrollFactor(0,0).setDepth(4).setVisible(false);
    nameHintText = scene.add.text(944, 462, nameHint(), { fontFamily: 'PixelFont', fontSize: '12px', color: '#ffffff' })
        .setScrollFactor(0,0).setDepth(4).setVisible(false);

    // choix du pays : drapeau à droite des cases
    var savedFlag = parseInt(localStorage.getItem('flag'), 10);
    if(savedFlag >= 0 && savedFlag < FLAG_COUNT){ flagIndex = savedFlag; }
    nameFlag = scene.add.sprite(968, 482.75, 'flags', flagIndex).setScale(2.5).setScrollFactor(0,0).setDepth(4).setVisible(false);

    // décompte des pièces : sous « SCORE: »
    tallyIcon = scene.add.sprite(578, 598, 'hero', 209).setScale(3).setScrollFactor(0,0).setDepth(4).setVisible(false);
    tallyText = scene.add.text(596, 582, '', { fontFamily: 'PixelFont', fontSize: '32px', color: '#ffffff' })
        .setScrollFactor(0,0).setDepth(4).setVisible(false);
    // temps de la course, à droite des pièces (victoire seulement)
    tallyTimeText = scene.add.text(760, 582, '', { fontFamily: 'PixelFont', fontSize: '32px', color: '#ffffff' })
        .setScrollFactor(0,0).setDepth(4).setVisible(false);
}

// Aides de l'écran de fin : touches choisies (ou boutons de la manette)
// Noms affichés dans les indications : bouton de la manette, nom de l'action en tactile, sinon touche du clavier
function touchActive(){ return !!(window.touchControls && window.touchControls.isVisible()); }
function hintAttack(){ return inputDevice === 'gamepad' ? 'X' : (touchActive() ? 'ATTACK' : keyName(keyBindings.ATTACK[0])); }
function hintGuard(){ return inputDevice === 'gamepad' ? 'Y' : (touchActive() ? 'GUARD' : keyName(keyBindings.GUARD[0])); }
function nameHint(){ return 'UP/DOWN : LETTER\n' + hintAttack() + ' : OK\n' + hintGuard() + ' : DELETE\n_ + ' + hintAttack() + ' : END'; }
function flagHint(){
    var back = inputDevice === 'gamepad' ? 'Y / B' : (touchActive() ? 'GUARD' : hintGuard() + ' / ESC');
    return 'LEFT/RIGHT : COUNTRY\n' + hintAttack() + ' : OK\n' + back + ' : BACK TO NAME';
}
function confirmHint(){
    var back = inputDevice === 'gamepad' ? 'Y / B' : (touchActive() ? 'GUARD' : hintGuard() + ' / ESC');
    return 'SAVE YOUR SCORE ?\n' + hintAttack() + ' : CONFIRM\n' + back + ' : BACK';
}

// DÉCOMPTE DE FIN (façon arcade) : les pièces passent une à une dans le score, avec le son des pièces.
// Un appui sur attaque termine le décompte d'un coup.
function startTally(time){
    endScreen = 'tally';
    tallyStep = Math.max(1, Math.ceil(Money / 60));     // 60 étapes au plus (environ 2,4 s)
    tallyNextAt = time + 700;                           // petite pause avant que ça commence
    tallyText.setText(': ' + Money);
    tallyIcon.setVisible(true);
    tallyText.setVisible(true);
    if(gameIsFinish){                                   // victoire : temps de la course
        tallyTimeText.setText('TIME ' + formatTime(runTime) + (runInvalid ? ' *' : '')).setVisible(true);
    }
}

function updateTally(time){
    if(time < tallyNextAt){ return; }
    if(Money <= 0){ finishTally(); return; }
    var n = Math.min(tallyStep, Money);
    Money -= n;
    Score += n;
    tallyText.setText(': ' + Money);
    coinImpact.play();
    tallyNextAt = time + 40;
}

function finishTally(){
    Score += Money;                                     // si le décompte a été passé
    Money = 0;
    tallyText.setText(': 0');
    if(Score > personalBest && !runAdmin){              // partie en mode admin : pas de record
        localStorage.setItem('score', Score)
    }
    openEndScreen();
}

function openEndScreen(){
    nameSlots = [];
    nameLetterIndex = 0;
    menuLockUntil = performance.now() + NAME_SCREEN_LOCK_MS;
    if(!qualifiesForLeaderboard(Score) && !timeQualifies()){
        endScreen = 'waitRestart';
        return;
    }
    endScreen = 'nameEntry';
    // Nom de la partie précédente déjà rempli, curseur sur '_' : J le valide directement
    // (I efface les lettres pour en écrire un autre)
    var savedName = localStorage.getItem('name') || '';
    nameSlots = savedName.split('').filter(function(c){ return c !== ' ' && NAME_LETTERS.indexOf(c) !== -1; }).slice(0, NAME_MAX_LENGTH);
    if(nameSlots.length > 0){ nameLetterIndex = NAME_LETTERS.length - 1; }
    nameLetterTexts.forEach(function(t){ t.setVisible(true); });
    nameHintText.setVisible(true);
    if(gameIsFinish){                                   // la frame de victoire n'a pas de cases
        nameBoxes.forEach(function(b){ b.setVisible(true); });
        nameTitleText.setVisible(true);
    }
}

function updateNameEntry(time){
    var blinkOn = Math.floor(time / 250) % 2 === 0;
    for(var i = 0; i < NAME_MAX_LENGTH; i++){
        var t = nameLetterTexts[i];
        if(i < nameSlots.length){
            t.setText(nameSlots[i]).setAlpha(1);
        }else if(i === nameSlots.length){
            var c = NAME_LETTERS[nameLetterIndex];
            t.setText(c === ' ' ? '_' : c).setAlpha(blinkOn ? 1 : 0.3);
        }else{
            t.setText('');
        }
    }
}

// Nom terminé -> choix du pays (gauche / droite)
function startFlagSelect(){
    endScreen = 'flagSelect';
    menuLockUntil = performance.now() + STEP_LOCK_MS;
    nameLetterTexts.forEach(function(t, i){ t.setText(nameSlots[i] || '').setAlpha(1); });
    nameFlag.setFrame(flagIndex).setVisible(true);
    nameHintText.setText(flagHint()).setY(505);
}

// Pays choisi -> confirmation avant d'enregistrer (nom et drapeau fixes)
function startConfirmEntry(){
    endScreen = 'confirmEntry';
    menuLockUntil = performance.now() + STEP_LOCK_MS;
    nameFlag.setFrame(flagIndex).setVisible(true).setAlpha(1);
    nameHintText.setText(confirmHint()).setY(505);
}

function finishNameEntry(){
    var name = nameSlots.join('');
    localStorage.setItem('name', name);
    localStorage.setItem('flag', flagIndex);
    if(qualifiesForLeaderboard(Score)){ lastAddedRank = addToBoard('score', name, Number(Score), flagIndex); }
    if(timeQualifies()){ lastAddedTimeRank = addToBoard('time', name, Math.round(runTime), flagIndex); }
    submitOnlineScores(name, flagIndex);
    nameFlag.setAlpha(1);
    nameHintText.setText(hintAttack() + ' : REPLAY');
    endScreen = 'waitRestart';
    menuLockUntil = performance.now() + STEP_LOCK_MS;
}

// Appelée par pushInput (clavier et manette). Renvoie true si l'action a servi à l'écran de fin.
function handleMenuInput(action){
    if(endScreen === 'tally'){
        if(action === 'ATTACK'){ finishTally(); }      // passe le décompte
        return true;
    }
    if(endScreen !== null && performance.now() < menuLockUntil){ return true; }   // appui trop tôt : ignoré
    if(endScreen === 'nameEntry'){
        var n = NAME_LETTERS.length;
        if(action === 'UP'){ nameLetterIndex = (nameLetterIndex + 1) % n; }
        else if(action === 'DOWN'){ nameLetterIndex = (nameLetterIndex - 1 + n) % n; }
        else if(action === 'GUARD' && nameSlots.length > 0){
            nameLetterIndex = NAME_LETTERS.indexOf(nameSlots.pop());     // on reprend la lettre effacée
        }
        else if(action === 'ATTACK'){
            var c = NAME_LETTERS[nameLetterIndex];
            if(nameSlots.length >= NAME_MAX_LENGTH){ startFlagSelect(); }      // retour du choix du pays, nom plein
            else if(c === ' '){
                if(nameSlots.length > 0){ startFlagSelect(); }
            }else{
                nameSlots.push(c);                      // la lettre reste proposée pour la case suivante
                if(nameSlots.length >= NAME_MAX_LENGTH){ startFlagSelect(); }
            }
        }
        return true;
    }
    if(endScreen === 'flagSelect'){
        if(action === 'RIGHT' || action === 'UP'){ flagIndex = (flagIndex + 1) % FLAG_COUNT; }
        else if(action === 'LEFT' || action === 'DOWN'){ flagIndex = (flagIndex - 1 + FLAG_COUNT) % FLAG_COUNT; }
        else if(action === 'GUARD'){                    // retour à la saisie du nom
            endScreen = 'nameEntry';
            nameFlag.setVisible(false);
            nameHintText.setText(nameHint()).setY(462);
            return true;
        }
        else if(action === 'ATTACK'){ startConfirmEntry(); return true; }
        nameFlag.setFrame(flagIndex);
        return true;
    }
    if(endScreen === 'confirmEntry'){
        if(action === 'ATTACK'){ finishNameEntry(); }           // enregistre le score
        else if(action === 'GUARD'){ startFlagSelect(); }       // retour au choix du pays
        return true;
    }
    if(endScreen === 'waitRestart'){
        if(action === 'ATTACK'){ restartGame(); }
        return true;
    }
    return false;
}

function restartGame(){
    var scene = currentScene;
    endScreen = null;
    scene.registry.destroy(); //destroy registry
    scene.events.off(); // disable all active events
    scene.scene.start(); // restart current scene
    gameoverSong.stop();
    spawnCounter = 0;
    Score = 0;
    GameOver = false;
    scene.anims.resumeAll();
    counterMovePlayer = 0;
}


