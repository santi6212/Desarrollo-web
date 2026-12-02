// --- SISTEMA DE MÚSICA (CARPETA music/) ---
const PISTAS_MUSICA = [
    { nombre: 'alice', ruta: 'music/alice.mp3' },
    { nombre: 'apple', ruta: 'music/apple.mp3' },
    { nombre: 'extra', ruta: 'music/extra.mp3' }
];

const audioMusica = new Audio();
audioMusica.volume = 0.45;
audioMusica.loop = false;

let colaPistas = [];
let indiceCola = 0;
let pistaActualNombre = '--';
let musicaMuteada = false;

function generarColaAleatoria(evitarPrimera = null) {
    const copia = [...PISTAS_MUSICA];
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    if (evitarPrimera && copia.length > 1 && copia[0].nombre === evitarPrimera) {
        const idxDistinto = copia.findIndex(p => p.nombre !== evitarPrimera);
        if (idxDistinto > 0) {
            [copia[0], copia[idxDistinto]] = [copia[idxDistinto], copia[0]];
        }
    }
    colaPistas = copia;
    indiceCola = 0;
}

function reproducirPistaActual(puedeReproducir = true) {
    if (colaPistas.length === 0) {
        generarColaAleatoria();
    }
    const pista = colaPistas[indiceCola];
    pistaActualNombre = pista.nombre;
    audioMusica.src = pista.ruta;
    audioMusica.muted = musicaMuteada;

    if (typeof actualizarHUD === 'function') {
        actualizarHUD();
    }

    if (puedeReproducir) {
        audioMusica.play().catch(() => {});
    }
}

function avanzarSiguientePista(puedeReproducir = true) {
    indiceCola++;
    if (indiceCola >= colaPistas.length) {
        generarColaAleatoria(pistaActualNombre);
    }
    reproducirPistaActual(puedeReproducir);
}

audioMusica.addEventListener('ended', () => {
    const activo = typeof juegoPausado === 'boolean' ? !juegoPausado : true;
    avanzarSiguientePista(activo);
});

function alternarMuteMusica(puedeReproducir = true) {
    musicaMuteada = !musicaMuteada;
    audioMusica.muted = musicaMuteada;
    if (!musicaMuteada && puedeReproducir && audioMusica.paused) {
        audioMusica.play().catch(() => {});
    }
    if (typeof actualizarHUD === 'function') {
        actualizarHUD();
    }
}

function pausarMusica() {
    audioMusica.pause();
}

function reanudarMusica() {
    if (audioMusica.paused && audioMusica.src) {
        audioMusica.play().catch(() => {});
    }
}

function desbloquearAudioSiHaceFalta(puedeReproducir = true) {
    if (puedeReproducir && audioMusica.paused && audioMusica.src) {
        audioMusica.play().catch(() => {});
    }
}