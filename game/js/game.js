const canvas = document.getElementById('miCanvas');
const ctx = canvas.getContext('2d');

const hudPuntos = document.getElementById('hudPuntos');
const hudProxVida = document.getElementById('hudProxVida');
const hudVidas = document.getElementById('hudVidas');
const hudBombas = document.getElementById('hudBombas');
const hudCiclo = document.getElementById('hudCiclo');
const hudOleada = document.getElementById('hudOleada');
const hudMusica = document.getElementById('hudMusica');
const hudPista = document.getElementById('hudPista');
const hudPausa = document.getElementById('hudPausa');
const hudGameOver = document.getElementById('hudGameOver');

const ESCALA = 2;
ctx.scale(ESCALA, ESCALA);
ctx.imageSmoothingEnabled = false;

const spriteSheet = new Image();
spriteSheet.src = 'marisa.png';

const bulletSheet = new Image();
bulletSheet.src = 'bullets.png';

const enemySheet = new Image();
enemySheet.src = 'enemies.png';

const backSheet = new Image();
backSheet.src = 'back.png';

const ANCHO_PANTALLA = canvas.width / ESCALA;
const ALTO_PANTALLA = canvas.height / ESCALA;

const VELOCIDAD_FONDO = 0.75;
let scrollFondoY = 0;
let esperandoInicio = true;
let juegoPausado = false;

const SPRITE_ANCHO = 32;
const SPRITE_ALTO = 46;

let jugadorX = (ANCHO_PANTALLA / 2) - (SPRITE_ANCHO / 2);
let jugadorY = ALTO_PANTALLA - 150;
let velocidad = 5;

// --- VIDAS, BOMBAS Y PUNTUACIÓN ---
const VIDAS_INICIALES = 3;
const BOMBAS_INICIALES = 3;
const PUNTOS_POR_FANTASMA = 1000;
const PUNTOS_POR_BOSS = 10000;
const PUNTOS_PARA_VIDA_EXTRA = 50000;
const MULTIPLICADOR_VIDA_EXTRA = 1.2;
const DURACION_EFECTO_BOMBA = 4000;
const DURACION_ANIMACION_BOMBA = 4000;

let vidas = VIDAS_INICIALES;
let bombas = BOMBAS_INICIALES;
let puntuacion = 0;
let incrementoActualVidaExtra = PUNTOS_PARA_VIDA_EXTRA;
let umbralVidaExtra = PUNTOS_PARA_VIDA_EXTRA;
let juegoTerminado = false;

// --- ESTADO DE BOMBA ACTIVA ---
let bombaEfectoActiva = false;
let bombaAnimacionActiva = false;
let tiempoBomba = 0;
let bombaOrigenX = 0;
let bombaOrigenY = 0;
let tiempoTickDanoBomba = 0;

// --- ESTADO DEL JUGADOR Y ANIMACIÓN DE EXPLOSIÓN ---
let estadoJugador = "NORMAL"; // "NORMAL" | "ESPERANDO_REVIVIR" | "INVENCIBLE" | "SIN_VIDAS"
let tiempoEstado = 0;
let ultimoTiempo = performance.now();

let explosionActiva = false;
let tiempoExplosion = 0;
let explosionX = 0;
let explosionY = 0;

const DURACION_EXPLOSION = 500;
const NUM_FRAMES_EXPLOSION = 8;
const ANCHO_FRAME_EXP = 32;
const ALTO_FRAME_EXP = 32;
const EXP_INICIO_X = 256;
const EXP_INICIO_Y = 0;

let tiempoInvencible = 0;
const DURACION_INVENCIBLE = 2000;

// --- SISTEMA DE DISPARO DE MARISA ---
const ESTRELLA_FUENTE_X = 0;
const ESTRELLA_FUENTE_Y = 170;
const ESTRELLA_ANCHO = 16;
const ESTRELLA_ALTO = 16;
const VELOCIDAD_BALA_MARISA = 10;
const COOLDOWN_DISPARO_MARISA = 100;
let tiempoUltimoDisparoMarisa = 0;

const balasMarisa = [];
const explosionesEnemigos = [];

// --- PLANTILLA BASE PARA ENEMIGOS FANTASMA ---
const FANTASMA_FUENTE_X = 12;
const FANTASMA_FUENTE_Y = 6;
const FANTASMA_ANCHO = 32;
const FANTASMA_ALTO = 32;

const hbFantasmaAncho = 14;
const hbFantasmaAlto = 14;

// --- CONFIGURACIÓN DEL BOSS (OLEADA 6) ---
const BOSS_FUENTE_X = 12;
const BOSS_FUENTE_Y = 978;
const BOSS_ANCHO = 64;
const BOSS_ALTO = 64;

const hbBossAncho = 34;
const hbBossAlto = 34;
const BOSS_HP_INICIAL = 50;
const CANTIDAD_BALAS_CIRCULO_BOSS = 20;
const INTERVALO_DISPARO_BOSS = 1600;

let boss = null;

// --- MECÁNICA UNIVERSAL DE OLEADAS Y ESCALADO ---
const TOTAL_OLEADAS = 6;
let indiceOleada = 0;
let oleadasCompletadas = 0;
let cicloOleada = 0;
let oleadaActivaCargada = false;

const PROB_INICIAL_DISPARO = 0.2;
const INCREMENTO_PROB_DISPARO = 0.15;
const VELOCIDAD_BALA_BASE = 3;
const INCREMENTO_VEL_BALA = 0.2;
const VELOCIDAD_BALA_MAX = 7.0;

const MULTIPLICADOR_VEL_ENEMIGO_BASE = 1.0;
const INCREMENTO_VEL_ENEMIGO_POR_CICLO = 0.2;
const MULTIPLICADOR_VEL_ENEMIGO_MAX = 2.2;

function obtenerProbabilidadDisparo() {
    return Math.min(1, PROB_INICIAL_DISPARO + oleadasCompletadas * INCREMENTO_PROB_DISPARO);
}

function obtenerVelocidadBala() {
    return Math.min(VELOCIDAD_BALA_MAX, VELOCIDAD_BALA_BASE + oleadasCompletadas * INCREMENTO_VEL_BALA);
}

function obtenerMultiplicadorVelocidadEnemigo() {
    return Math.min(
        MULTIPLICADOR_VEL_ENEMIGO_MAX,
        MULTIPLICADOR_VEL_ENEMIGO_BASE + cicloOleada * INCREMENTO_VEL_ENEMIGO_POR_CICLO
    );
}

function actualizarHUD() {
    hudPuntos.textContent = puntuacion;
    hudProxVida.textContent = `Próx. vida: ${umbralVidaExtra}`;
    hudVidas.textContent = Math.max(0, vidas);
    hudBombas.textContent = Math.max(0, bombas);
    hudCiclo.textContent = `${cicloOleada + 1}`;
    hudOleada.textContent = `Oleada ${indiceOleada + 1} / ${TOTAL_OLEADAS}`;
    hudMusica.textContent = musicaMuteada ? "MUTE" : "ACTIVA";
    hudPista.textContent = `Pista: ${pistaActualNombre}`;
    hudPausa.style.display = juegoPausado ? "block" : "none";
    hudGameOver.style.display = juegoTerminado ? "block" : "none";
}

function sumarPuntos(cantidad) {
    puntuacion += cantidad;
    while (puntuacion >= umbralVidaExtra) {
        vidas++;
        bombas++;
        incrementoActualVidaExtra = Math.round(incrementoActualVidaExtra * MULTIPLICADOR_VIDA_EXTRA);
        umbralVidaExtra += incrementoActualVidaExtra;
    }
    actualizarHUD();
}

function aplicarDanoBombaBoss(cantidadDano) {
    if (!boss) return;
    boss.hp -= cantidadDano;
    crearExplosionEnemigo(
        boss.x + (Math.random() * 28 - 14),
        boss.y + (Math.random() * 28 - 14)
    );
    if (boss.hp <= 0) {
        crearExplosionEnemigo(boss.x, boss.y);
        crearExplosionEnemigo(boss.x - 14, boss.y - 10);
        crearExplosionEnemigo(boss.x + 14, boss.y + 10);
        boss = null;
        bombas++;
        sumarPuntos(PUNTOS_POR_BOSS);
    }
}

function activarBomba() {
    if (
        bombas <= 0 ||
        bombaEfectoActiva ||
        juegoTerminado ||
        estadoJugador !== "NORMAL"
    ) {
        return;
    }

    bombas--;
    bombaEfectoActiva = true;
    bombaAnimacionActiva = true;
    tiempoBomba = 0;
    tiempoTickDanoBomba = 0;
    bombaOrigenX = jugadorX + (SPRITE_ANCHO / 2);
    bombaOrigenY = jugadorY + (SPRITE_ALTO / 2);

    balasEnemigas.length = 0;

    for (let i = fantasmas.length - 1; i >= 0; i--) {
        const f = fantasmas[i];
        crearExplosionEnemigo(f.x, f.y);
        sumarPuntos(PUNTOS_POR_FANTASMA);
        fantasmas.splice(i, 1);
    }

    if (boss) {
        aplicarDanoBombaBoss(5);
    }

    actualizarHUD();
}

function recibirGolpeJugador() {
    explosionActiva = true;
    tiempoExplosion = 0;
    explosionX = jugadorX + (SPRITE_ANCHO / 2) - (ANCHO_FRAME_EXP / 2);
    explosionY = jugadorY + (SPRITE_ALTO / 2) - (ALTO_FRAME_EXP / 2);

    vidas--;
    if (vidas <= 0) {
        vidas = 0;
        juegoTerminado = true;
        estadoJugador = "SIN_VIDAS";
        actualizarHUD();
        return;
    }

    estadoJugador = "ESPERANDO_REVIVIR";
    tiempoEstado = 0;
    actualizarHUD();
}

function alternarPausa() {
    if (juegoTerminado || esperandoInicio) return;
    juegoPausado = !juegoPausado;

    if (juegoPausado) {
        pausarMusica();
    } else {
        ultimoTiempo = performance.now();
        reanudarMusica();
    }
    actualizarHUD();
}

const fantasmas = [];
const balasEnemigas = [];

const teclas = {
    ArrowLeft: false,
    ArrowRight: false,
    ArrowUp: false,
    ArrowDown: false,
    z: false,
    Z: false,
    x: false,
    X: false,
    p: false,
    P: false,
    m: false,
    M: false
};

let teclaZPresionadaAntes = false;
let teclaXPresionadaAntes = false;

function iniciarPartidaDesdeTitulo() {
    esperandoInicio = false;
    jugadorX = (ANCHO_PANTALLA / 2) - (SPRITE_ANCHO / 2);
    jugadorY = ALTO_PANTALLA - 150;
    vidas = VIDAS_INICIALES;
    bombas = BOMBAS_INICIALES;
    puntuacion = 0;
    incrementoActualVidaExtra = PUNTOS_PARA_VIDA_EXTRA;
    umbralVidaExtra = PUNTOS_PARA_VIDA_EXTRA;
    juegoTerminado = false;
    juegoPausado = false;
    estadoJugador = "NORMAL";
    fantasmas.length = 0;
    balasEnemigas.length = 0;
    balasMarisa.length = 0;
    explosionesEnemigos.length = 0;
    boss = null;
    indiceOleada = 0;
    oleadasCompletadas = 0;
    cicloOleada = 0;
    oleadaActivaCargada = false;
    ultimoTiempo = performance.now();
    cargarOleadaActual();
    actualizarHUD();
}

function reiniciarJuego() {
    jugadorX = (ANCHO_PANTALLA / 2) - (SPRITE_ANCHO / 2);
    jugadorY = ALTO_PANTALLA - 150;

    vidas = VIDAS_INICIALES;
    bombas = BOMBAS_INICIALES;
    puntuacion = 0;
    incrementoActualVidaExtra = PUNTOS_PARA_VIDA_EXTRA;
    umbralVidaExtra = PUNTOS_PARA_VIDA_EXTRA;
    juegoTerminado = false;
    juegoPausado = false;

    bombaEfectoActiva = false;
    bombaAnimacionActiva = false;
    tiempoBomba = 0;
    tiempoTickDanoBomba = 0;

    estadoJugador = "NORMAL";
    tiempoEstado = 0;
    tiempoInvencible = 0;
    explosionActiva = false;
    tiempoExplosion = 0;
    tiempoUltimoDisparoMarisa = 0;

    fantasmas.length = 0;
    balasEnemigas.length = 0;
    balasMarisa.length = 0;
    explosionesEnemigos.length = 0;
    boss = null;

    indiceOleada = 0;
    oleadasCompletadas = 0;
    cicloOleada = 0;
    oleadaActivaCargada = false;

    ultimoTiempo = performance.now();
    cargarOleadaActual();
    actualizarHUD();
}

window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (teclas.hasOwnProperty(e.key)) teclas[e.key] = true;
    if (e.key === 'm' || e.key === 'M') {
        alternarMuteMusica(!juegoPausado);
    }
    if (e.key === 'p' || e.key === 'P') {
        alternarPausa();
    }
    desbloquearAudioSiHaceFalta(!juegoPausado);
});

window.addEventListener('keyup', (e) => {
    if (teclas.hasOwnProperty(e.key)) teclas[e.key] = false;
});

window.addEventListener('pointerdown', () => {
    desbloquearAudioSiHaceFalta(!juegoPausado);
});

function bucleJuego() {
    actualizar();
    dibujar();
    requestAnimationFrame(bucleJuego);
}

function crearFantasma({
    x,
    y,
    velocidadBase = 1.3,
    estadoMovimiento = "BAJANDO",
    metaY = ALTO_PANTALLA / 2,
    direccionGiro = "DERECHA",
    delay = 0,
    noDispararEnUltimoCuarto = false
}) {
    const probActual = obtenerProbabilidadDisparo();
    const puedeDisparar = Math.random() < probActual;

    fantasmas.push({
        x,
        y,
        velocidadBase,
        estadoMovimiento,
        metaY,
        direccionGiro,
        delay,
        noDispararEnUltimoCuarto,
        puedeDisparar,
        tiempoDisparo: Math.random() * 600,
        intervaloDisparo: 1300
    });
}

function crearOleada1() {
    const velFANTASMA = 1.3;
    const separacion = 44;
    const altoMedio = ALTO_PANTALLA / 2;

    for (let i = 0; i < 5; i++) {
        crearFantasma({
            x: 40,
            y: -32 - (i * separacion),
            velocidadBase: velFANTASMA,
            estadoMovimiento: "BAJANDO",
            metaY: altoMedio,
            direccionGiro: "DERECHA"
        });
    }

    for (let i = 0; i < 5; i++) {
        crearFantasma({
            x: ANCHO_PANTALLA - 40 - FANTASMA_ANCHO,
            y: -32 - (5 * separacion) - (i * separacion),
            velocidadBase: velFANTASMA,
            estadoMovimiento: "BAJANDO",
            metaY: altoMedio,
            direccionGiro: "IZQUIERDA"
        });
    }
}

function crearOleada2() {
    const velOleada2 = 2.4;
    const separacionX = 46;

    const yGrupo1 = 55;
    const yGrupo2 = 105;
    const yGrupo3 = 155;

    const duracionGrupo1Ms = 1500;
    const duracionGrupo2Ms = 3000;

    for (let i = 0; i < 5; i++) {
        crearFantasma({
            x: -FANTASMA_ANCHO - (i * separacionX),
            y: yGrupo1,
            velocidadBase: velOleada2,
            estadoMovimiento: "RECTO_DERECHA",
            delay: 0
        });
    }

    for (let i = 0; i < 5; i++) {
        crearFantasma({
            x: ANCHO_PANTALLA + (i * separacionX),
            y: yGrupo2,
            velocidadBase: velOleada2,
            estadoMovimiento: "RECTO_IZQUIERDA",
            delay: duracionGrupo1Ms
        });
    }

    for (let i = 0; i < 5; i++) {
        crearFantasma({
            x: -FANTASMA_ANCHO - (i * separacionX),
            y: yGrupo3,
            velocidadBase: velOleada2,
            estadoMovimiento: "RECTO_DERECHA",
            delay: duracionGrupo2Ms
        });
    }
}

function crearOleada3() {
    const velOleada3 = 1.3;
    const separacionColumnas = 52;
    const centroX = (ANCHO_PANTALLA / 2) - (FANTASMA_ANCHO / 2);

    const offsetsColumnas = [-2, -1, 0, 1, 2];

    const filas = [
        { metaY: 165, delay: 0 },
        { metaY: 120, delay: 1100 },
        { metaY: 75,  delay: 2200 }
    ];

    for (let filaIdx = 0; filaIdx < filas.length; filaIdx++) {
        const fila = filas[filaIdx];
        for (let colIdx = 0; colIdx < offsetsColumnas.length; colIdx++) {
            const offset = offsetsColumnas[colIdx];
            crearFantasma({
                x: centroX + (offset * separacionColumnas),
                y: -FANTASMA_ALTO - 10,
                velocidadBase: velOleada3,
                estadoMovimiento: "BAJAR_Y_FORMAR",
                metaY: fila.metaY,
                delay: fila.delay
            });
        }
    }
}

function crearOleada4() {
    const velOleada4 = 1.6;
    const separacionX = 48;
    const separacionY = 44;

    const xIzquierdaBase = 40;
    const xDerechaBase = ANCHO_PANTALLA - 40 - (4 * separacionX) - FANTASMA_ANCHO;
    const delayGrupoDerecha = 2400;

    for (let i = 0; i < 5; i++) {
        crearFantasma({
            x: xIzquierdaBase + (i * separacionX),
            y: -FANTASMA_ALTO - 10 - (i * separacionY),
            velocidadBase: velOleada4,
            estadoMovimiento: "RECTO_ABAJO",
            delay: 0
        });
    }

    for (let i = 0; i < 5; i++) {
        crearFantasma({
            x: xDerechaBase + (i * separacionX),
            y: -FANTASMA_ALTO - 10 - (i * separacionY),
            velocidadBase: velOleada4,
            estadoMovimiento: "RECTO_ABAJO",
            delay: delayGrupoDerecha
        });
    }
}

function crearOleada5() {
    const velOleada5 = 2;
    const separacionY = 45;
    const xIzquierda = 45;
    const xDerecha = ANCHO_PANTALLA - 45 - FANTASMA_ANCHO;

    for (let i = 0; i < 10; i++) {
        const yInicial = -FANTASMA_ALTO - 10 - (i * separacionY);

        crearFantasma({
            x: xIzquierda,
            y: yInicial,
            velocidadBase: velOleada5,
            estadoMovimiento: "RECTO_ABAJO",
            delay: 0,
            noDispararEnUltimoCuarto: true
        });

        crearFantasma({
            x: xDerecha,
            y: yInicial,
            velocidadBase: velOleada5,
            estadoMovimiento: "RECTO_ABAJO",
            delay: 0,
            noDispararEnUltimoCuarto: true
        });
    }
}

function crearOleada6() {
    boss = {
        x: (ANCHO_PANTALLA / 2) - (BOSS_ANCHO / 2),
        y: -BOSS_ALTO - 20,
        velocidadBase: 1.4,
        metaY: 120,
        estadoMovimiento: "ENTRANDO",
        direccionX: 1,
        hp: BOSS_HP_INICIAL + (cicloOleada * 10),
        tiempoDisparo: 600,
        tiempoExplosion: 0,
        contadorRafagas: 0,
        modoRafagaDirecta: false,
        disparosDirectosRestantes: 0,
        tiempoEntreDisparosDirectos: 0
    };
}

function dispararCirculoBoss(b) {
    const origenX = b.x + (BOSS_ANCHO / 2);
    const origenY = b.y + (BOSS_ALTO / 2);
    const velocidadBala = obtenerVelocidadBala();

    for (let k = 0; k < CANTIDAD_BALAS_CIRCULO_BOSS; k++) {
        const angulo = (Math.PI * 2 * k) / CANTIDAD_BALAS_CIRCULO_BOSS;
        balasEnemigas.push({
            x: origenX - 8,
            y: origenY - 8,
            vx: Math.cos(angulo) * velocidadBala,
            vy: Math.sin(angulo) * velocidadBala
        });
    }
}

function dispararDirectoAlJugador(b) {
    const origenX = b.x + (BOSS_ANCHO / 2);
    const origenY = b.y + (BOSS_ALTO / 2);
    const velocidadBala = obtenerVelocidadBala() * 1.15;

    const angulo = Math.atan2(
        (jugadorY + SPRITE_ALTO / 2) - origenY,
        (jugadorX + SPRITE_ANCHO / 2) - origenX
    );

    balasEnemigas.push({
        x: origenX - 8,
        y: origenY - 8,
        vx: Math.cos(angulo) * velocidadBala,
        vy: Math.sin(angulo) * velocidadBala
    });
}

function cargarOleadaActual() {
    if (indiceOleada === 0) {
        crearOleada1();
    } else if (indiceOleada === 1) {
        crearOleada2();
    } else if (indiceOleada === 2) {
        crearOleada3();
    } else if (indiceOleada === 3) {
        crearOleada4();
    } else if (indiceOleada === 4) {
        crearOleada5();
    } else if (indiceOleada === 5) {
        crearOleada6();
    } else {
        indiceOleada = 0;
        crearOleada1();
    }

    oleadaActivaCargada = true;
    actualizarHUD();
}

function completarOleadaActual() {
    oleadasCompletadas++;
    indiceOleada++;
    if (indiceOleada >= TOTAL_OLEADAS) {
        indiceOleada = 0;
        cicloOleada++;
    }
    oleadaActivaCargada = false;
    cargarOleadaActual();
}

function dispararDesdeFantasma(f) {
    const origenX = f.x + FANTASMA_ANCHO / 2;
    const origenY = f.y + FANTASMA_ALTO / 2;
    const velocidadBala = obtenerVelocidadBala();

    const angulo = Math.atan2(
        (jugadorY + SPRITE_ALTO / 2) - origenY,
        (jugadorX + SPRITE_ANCHO / 2) - origenX
    );

    balasEnemigas.push({
        x: origenX - 8,
        y: origenY - 8,
        vx: Math.cos(angulo) * velocidadBala,
        vy: Math.sin(angulo) * velocidadBala
    });
}

function dispararMarisa() {
    balasMarisa.push({
        x: jugadorX + (SPRITE_ANCHO / 2) - (ESTRELLA_ANCHO / 2),
        y: jugadorY - 8,
        vy: -VELOCIDAD_BALA_MARISA
    });
}

function crearExplosionEnemigo(x, y) {
    explosionesEnemigos.push({
        x: x + (FANTASMA_ANCHO / 2) - (ANCHO_FRAME_EXP / 2),
        y: y + (FANTASMA_ALTO / 2) - (ALTO_FRAME_EXP / 2),
        tiempo: 0
    });
}

generarColaAleatoria();
reproducirPistaActual(true);
actualizarHUD();

function actualizar() {
    const ahora = performance.now();
    const dt = ahora - ultimoTiempo;
    ultimoTiempo = ahora;

    if (juegoPausado) {
        return;
    }

    if (backSheet.complete && backSheet.naturalHeight > 0) {
        scrollFondoY = (scrollFondoY + VELOCIDAD_FONDO) % backSheet.naturalHeight;
    }

    const zEstaPresionada = teclas.z || teclas.Z;
    const zRecienPresionada = zEstaPresionada && !teclaZPresionadaAntes;
    teclaZPresionadaAntes = zEstaPresionada;

    const xEstaPresionada = teclas.x || teclas.X;
    const xRecienPresionada = xEstaPresionada && !teclaXPresionadaAntes;
    teclaXPresionadaAntes = xEstaPresionada;

    if (esperandoInicio) {
        if (zRecienPresionada) {
            iniciarPartidaDesdeTitulo();
        }
        return;
    }

    if (juegoTerminado) {
        if (zRecienPresionada) {
            reiniciarJuego();
        }
        return;
    }

    if (xRecienPresionada) {
        activarBomba();
    }

    if (estadoJugador !== "ESPERANDO_REVIVIR") {
        if (teclas.ArrowLeft && jugadorX > 0) {
            jugadorX -= velocidad;
        }
        if (teclas.ArrowRight && jugadorX < ANCHO_PANTALLA - SPRITE_ANCHO) {
            jugadorX += velocidad;
        }
        if (teclas.ArrowUp && jugadorY > 0) {
            jugadorY -= velocidad;
        }
        if (teclas.ArrowDown && jugadorY < ALTO_PANTALLA - SPRITE_ALTO) {
            jugadorY += velocidad;
        }
    }

    if (bombaEfectoActiva || bombaAnimacionActiva) {
        tiempoBomba += dt;

        if (bombaEfectoActiva) {
            tiempoTickDanoBomba += dt;
            balasEnemigas.length = 0;

            for (let i = fantasmas.length - 1; i >= 0; i--) {
                const f = fantasmas[i];
                crearExplosionEnemigo(f.x, f.y);
                sumarPuntos(PUNTOS_POR_FANTASMA);
                fantasmas.splice(i, 1);
            }

            if (boss && tiempoTickDanoBomba >= 200) {
                tiempoTickDanoBomba = 0;
                aplicarDanoBombaBoss(3);
            }

            if (tiempoBomba >= DURACION_EFECTO_BOMBA) {
                bombaEfectoActiva = false;
                tiempoTickDanoBomba = 0;
            }
        }

        if (bombaAnimacionActiva && tiempoBomba >= DURACION_ANIMACION_BOMBA) {
            bombaAnimacionActiva = false;
            tiempoBomba = 0;
        }
    }

    if (zEstaPresionada && estadoJugador !== "ESPERANDO_REVIVIR") {
        if (ahora - tiempoUltimoDisparoMarisa >= COOLDOWN_DISPARO_MARISA) {
            dispararMarisa();
            tiempoUltimoDisparoMarisa = ahora;
        }
    }

    for (let i = balasMarisa.length - 1; i >= 0; i--) {
        let bm = balasMarisa[i];
        bm.y += bm.vy;

        if (bm.y < -30) {
            balasMarisa.splice(i, 1);
        }
    }

    for (let i = explosionesEnemigos.length - 1; i >= 0; i--) {
        let exp = explosionesEnemigos[i];
        exp.tiempo += dt;
        if (exp.tiempo >= DURACION_EXPLOSION) {
            explosionesEnemigos.splice(i, 1);
        }
    }

    if (explosionActiva) {
        tiempoExplosion += dt;
        if (tiempoExplosion >= DURACION_EXPLOSION) {
            explosionActiva = false;
            tiempoExplosion = 0;
        }
    }

    if (estadoJugador === "ESPERANDO_REVIVIR") {
        tiempoEstado += dt;
        if (tiempoEstado >= 1000) {
            jugadorX = (ANCHO_PANTALLA / 2) - (SPRITE_ANCHO / 2);
            jugadorY = ALTO_PANTALLA - 150;
            tiempoEstado = 0;
            tiempoInvencible = DURACION_INVENCIBLE;
            estadoJugador = "INVENCIBLE";
        }
    } else if (estadoJugador === "INVENCIBLE") {
        tiempoInvencible -= dt;
        if (tiempoInvencible <= 0) {
            tiempoInvencible = 0;
            estadoJugador = "NORMAL";
        }
    }

    const hitboxMarisa = {
        x: jugadorX + 10,
        y: jugadorY + 16,
        ancho: 14,
        alto: 14
    };

    const multVelEnemigo = obtenerMultiplicadorVelocidadEnemigo();

    for (let i = fantasmas.length - 1; i >= 0; i--) {
        let f = fantasmas[i];

        if (f.delay > 0) {
            f.delay -= dt;
            continue;
        }

        const velActual = f.velocidadBase * multVelEnemigo;

        if (f.estadoMovimiento === "BAJANDO") {
            f.y += velActual;
            if (f.y >= f.metaY) {
                f.y = f.metaY;
                f.estadoMovimiento = "CRUZANDO";
            }
        } else if (f.estadoMovimiento === "CRUZANDO") {
            f.x += (f.direccionGiro === "DERECHA") ? velActual : -velActual;
        } else if (f.estadoMovimiento === "RECTO_DERECHA") {
            f.x += velActual;
        } else if (f.estadoMovimiento === "RECTO_IZQUIERDA") {
            f.x -= velActual;
        } else if (f.estadoMovimiento === "BAJAR_Y_FORMAR") {
            f.y += velActual;
            if (f.y >= f.metaY) {
                f.y = f.metaY;
                f.estadoMovimiento = "FORMADO";
            }
        } else if (f.estadoMovimiento === "RECTO_ABAJO") {
            f.y += velActual;
        }

        const enPantalla = (
            f.x > -FANTASMA_ANCHO &&
            f.x < ANCHO_PANTALLA &&
            f.y > -FANTASMA_ALTO &&
            f.y < ALTO_PANTALLA
        );

        const dentroUltimoCuarto = f.noDispararEnUltimoCuarto && (f.y >= ALTO_PANTALLA * 0.75);

        if (f.puedeDisparar && enPantalla && !dentroUltimoCuarto && !bombaEfectoActiva) {
            f.tiempoDisparo += dt;
            if (f.tiempoDisparo >= f.intervaloDisparo) {
                f.tiempoDisparo = 0;
                dispararDesdeFantasma(f);
            }
        }

        const salioPorDerecha = (f.estadoMovimiento === "RECTO_DERECHA" || (f.estadoMovimiento === "CRUZANDO" && f.direccionGiro === "DERECHA")) && f.x > ANCHO_PANTALLA + 50;
        const salioPorIzquierda = (f.estadoMovimiento === "RECTO_IZQUIERDA" || (f.estadoMovimiento === "CRUZANDO" && f.direccionGiro === "IZQUIERDA")) && f.x < -280;
        const salioPorAbajo = f.y > ALTO_PANTALLA + 50;

        if (salioPorDerecha || salioPorIzquierda || salioPorAbajo) {
            fantasmas.splice(i, 1);
            continue;
        }

        const hitboxFantasma = {
            x: f.x + (FANTASMA_ANCHO - hbFantasmaAncho) / 2,
            y: f.y + (FANTASMA_ALTO - hbFantasmaAlto) / 2,
            ancho: hbFantasmaAncho,
            alto: hbFantasmaAlto
        };

        let fantasmaDestruido = false;
        for (let j = balasMarisa.length - 1; j >= 0; j--) {
            let bm = balasMarisa[j];
            const hitboxEstrella = {
                x: bm.x + 3,
                y: bm.y + 3,
                ancho: 10,
                alto: 10
            };

            if (
                hitboxEstrella.x < hitboxFantasma.x + hitboxFantasma.ancho &&
                hitboxEstrella.x + hitboxEstrella.ancho > hitboxFantasma.x &&
                hitboxEstrella.y < hitboxFantasma.y + hitboxFantasma.alto &&
                hitboxEstrella.y + hitboxEstrella.alto > hitboxFantasma.y
            ) {
                crearExplosionEnemigo(f.x, f.y);
                sumarPuntos(PUNTOS_POR_FANTASMA);
                balasMarisa.splice(j, 1);
                fantasmaDestruido = true;
                break;
            }
        }

        if (fantasmaDestruido) {
            fantasmas.splice(i, 1);
            continue;
        }

        if (
            estadoJugador === "NORMAL" &&
            !bombaEfectoActiva &&
            hitboxMarisa.x < hitboxFantasma.x + hitboxFantasma.ancho &&
            hitboxMarisa.x + hitboxMarisa.ancho > hitboxFantasma.x &&
            hitboxMarisa.y < hitboxFantasma.y + hitboxFantasma.alto &&
            hitboxMarisa.y + hitboxMarisa.alto > hitboxFantasma.y
        ) {
            recibirGolpeJugador();
            if (juegoTerminado) return;
        }
    }

    if (boss) {
        const velBoss = boss.velocidadBase * multVelEnemigo;

        if (boss.estadoMovimiento === "ENTRANDO") {
            boss.y += velBoss;
            if (boss.y >= boss.metaY) {
                boss.y = boss.metaY;
                boss.estadoMovimiento = "PATRULLANDO";
            }
        } else if (boss.estadoMovimiento === "PATRULLANDO") {
            boss.x += velBoss * 0.85 * boss.direccionX;
            if (boss.x <= 30) {
                boss.x = 30;
                boss.direccionX = 1;
            } else if (boss.x >= ANCHO_PANTALLA - BOSS_ANCHO - 30) {
                boss.x = ANCHO_PANTALLA - BOSS_ANCHO - 30;
                boss.direccionX = -1;
            }
        }

        if (boss.y > -BOSS_ALTO / 2 && !bombaEfectoActiva) {
            if (boss.modoRafagaDirecta) {
                boss.tiempoEntreDisparosDirectos += dt;
                if (boss.tiempoEntreDisparosDirectos >= 120) {
                    boss.tiempoEntreDisparosDirectos = 0;
                    dispararDirectoAlJugador(boss);
                    boss.disparosDirectosRestantes--;

                    if (boss.disparosDirectosRestantes <= 0) {
                        boss.modoRafagaDirecta = false;
                        boss.contadorRafagas = 0;
                        boss.tiempoDisparo = 0;
                    }
                }
            } else {
                boss.tiempoDisparo += dt;
                if (boss.tiempoDisparo >= INTERVALO_DISPARO_BOSS) {
                    boss.tiempoDisparo = 0;
                    dispararCirculoBoss(boss);
                    boss.contadorRafagas++;

                    if (boss.contadorRafagas >= 5) {
                        boss.contadorRafagas = 0;
                        boss.modoRafagaDirecta = true;
                        boss.disparosDirectosRestantes = 6;
                        boss.tiempoEntreDisparosDirectos = 120;
                    }
                }
            }
        }

        boss.tiempoExplosion += dt;

        const hitboxBoss = {
            x: boss.x + (BOSS_ANCHO - hbBossAncho) / 2,
            y: boss.y + (BOSS_ALTO - hbBossAlto) / 2,
            ancho: hbBossAncho,
            alto: hbBossAlto
        };

        for (let j = balasMarisa.length - 1; j >= 0; j--) {
            let bm = balasMarisa[j];
            const hitboxEstrella = {
                x: bm.x + 3,
                y: bm.y + 3,
                ancho: 10,
                alto: 10
            };

            if (
                hitboxEstrella.x < hitboxBoss.x + hitboxBoss.ancho &&
                hitboxEstrella.x + hitboxEstrella.ancho > hitboxBoss.x &&
                hitboxEstrella.y < hitboxBoss.y + hitboxBoss.alto &&
                hitboxEstrella.y + hitboxEstrella.alto > hitboxBoss.y
            ) {
                boss.hp--;
                balasMarisa.splice(j, 1);

                if (boss.tiempoExplosion >= 140) {
                    boss.tiempoExplosion = 0;
                    crearExplosionEnemigo(
                        boss.x + (Math.random() * 24 - 12),
                        boss.y + (Math.random() * 24 - 12)
                    );
                }

                if (boss.hp <= 0) {
                    crearExplosionEnemigo(boss.x, boss.y);
                    crearExplosionEnemigo(boss.x - 14, boss.y - 10);
                    crearExplosionEnemigo(boss.x + 14, boss.y + 10);
                    boss = null;
                    bombas++;
                    sumarPuntos(PUNTOS_POR_BOSS);
                    break;
                }
            }
        }

        if (
            boss &&
            estadoJugador === "NORMAL" &&
            !bombaEfectoActiva &&
            hitboxMarisa.x < hitboxBoss.x + hitboxBoss.ancho &&
            hitboxMarisa.x + hitboxMarisa.ancho > hitboxBoss.x &&
            hitboxMarisa.y < hitboxBoss.y + hitboxBoss.alto &&
            hitboxMarisa.y + hitboxMarisa.alto > hitboxBoss.y
        ) {
            recibirGolpeJugador();
            if (juegoTerminado) return;
        }
    }

    if (fantasmas.length === 0 && !boss && oleadaActivaCargada && !bombaEfectoActiva) {
        completarOleadaActual();
    }

    for (let i = balasEnemigas.length - 1; i >= 0; i--) {
        let b = balasEnemigas[i];
        b.x += b.vx;
        b.y += b.vy;

        if (b.x < -20 || b.x > ANCHO_PANTALLA + 20 || b.y < -20 || b.y > ALTO_PANTALLA + 20) {
            balasEnemigas.splice(i, 1);
            continue;
        }

        const hbAncho = 10;
        const hbAlto = 10;

        const hitboxBala = {
            x: b.x + (14 - hbAncho) / 2,
            y: b.y + (14 - hbAlto) / 2,
            ancho: hbAncho,
            alto: hbAlto
        };

        if (
            estadoJugador === "NORMAL" &&
            !bombaEfectoActiva &&
            hitboxMarisa.x < hitboxBala.x + hitboxBala.ancho &&
            hitboxMarisa.x + hitboxMarisa.ancho > hitboxBala.x &&
            hitboxMarisa.y < hitboxBala.y + hitboxBala.alto &&
            hitboxMarisa.y + hitboxMarisa.alto > hitboxBala.y
        ) {
            recibirGolpeJugador();
            balasEnemigas.splice(i, 1);
            if (juegoTerminado) return;
        }
    }
}

function dibujar() {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, ANCHO_PANTALLA, ALTO_PANTALLA);

    if (backSheet.complete && backSheet.naturalWidth > 0 && backSheet.naturalHeight > 0) {
        const bw = backSheet.naturalWidth;
        const bh = backSheet.naturalHeight;
        for (let x = 0; x < ANCHO_PANTALLA; x += bw) {
            for (let y = scrollFondoY - bh; y < ALTO_PANTALLA; y += bh) {
                ctx.drawImage(backSheet, x, y, bw, bh);
            }
        }
    }

    if (esperandoInicio) {
        ctx.save();
        ctx.fillStyle = "#eceff4";
        ctx.font = "bold 22px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("PRESIONA Z PARA INICIAR", ANCHO_PANTALLA / 2, ALTO_PANTALLA / 2 - 12);

        ctx.fillStyle = "#a9b1d6";
        ctx.font = "12px sans-serif";
        ctx.fillText("Flechas: Mover | Z: Disparar | X: Bomba | P: Pausa | M: Mute", ANCHO_PANTALLA / 2, ALTO_PANTALLA / 2 + 16);
        ctx.restore();
        return;
    }

    for (let i = 0; i < fantasmas.length; i++) {
        let f = fantasmas[i];
        if (enemySheet.complete && enemySheet.naturalWidth > 0) {
            ctx.drawImage(
                enemySheet,
                FANTASMA_FUENTE_X, FANTASMA_FUENTE_Y, FANTASMA_ANCHO, FANTASMA_ALTO,
                f.x, f.y, FANTASMA_ANCHO, FANTASMA_ALTO
            );
        }
    }

    if (boss) {
        if (enemySheet.complete && enemySheet.naturalWidth > 0) {
            ctx.drawImage(
                enemySheet,
                BOSS_FUENTE_X, BOSS_FUENTE_Y, BOSS_ANCHO, BOSS_ALTO,
                boss.x, boss.y, BOSS_ANCHO, BOSS_ALTO
            );
        }
    }

    for (let i = 0; i < balasMarisa.length; i++) {
        let bm = balasMarisa[i];
        if (spriteSheet.complete && spriteSheet.naturalWidth > 0) {
            ctx.drawImage(
                spriteSheet,
                ESTRELLA_FUENTE_X, ESTRELLA_FUENTE_Y, ESTRELLA_ANCHO, ESTRELLA_ALTO,
                bm.x, bm.y, ESTRELLA_ANCHO, ESTRELLA_ALTO
            );
        }
    }

    const balaFuenteX = 0;
    const balaFuenteY = 24;
    const balaAncho = 16;
    const balaAlto = 16;

    for (let i = 0; i < balasEnemigas.length; i++) {
        let b = balasEnemigas[i];
        if (bulletSheet.complete && bulletSheet.naturalWidth > 0) {
            ctx.drawImage(
                bulletSheet,
                balaFuenteX, balaFuenteY, balaAncho, balaAlto,
                b.x, b.y, balaAncho, balaAlto
            );
        }
    }

    for (let i = 0; i < explosionesEnemigos.length; i++) {
        let exp = explosionesEnemigos[i];
        if (bulletSheet.complete && bulletSheet.naturalWidth > 0) {
            const frameIndex = Math.min(
                NUM_FRAMES_EXPLOSION - 1,
                Math.floor((exp.tiempo / DURACION_EXPLOSION) * NUM_FRAMES_EXPLOSION)
            );
            const frameX = EXP_INICIO_X + (frameIndex * ANCHO_FRAME_EXP);

            ctx.drawImage(
                bulletSheet,
                frameX, EXP_INICIO_Y, ANCHO_FRAME_EXP, ALTO_FRAME_EXP,
                exp.x, exp.y, ANCHO_FRAME_EXP, ALTO_FRAME_EXP
            );
        }
    }

    if (estadoJugador === "NORMAL" || estadoJugador === "INVENCIBLE") {
        const visible = estadoJugador === "NORMAL" || Math.floor(tiempoInvencible / 100) % 2 === 0;

        if (visible) {
            let fuenteY = 32;
            let fuenteX = 0;

            if (teclas.ArrowLeft) {
                fuenteX = 40;
            } else if (teclas.ArrowRight) {
                fuenteX = 80;
            }

            ctx.drawImage(
                spriteSheet,
                fuenteX, fuenteY, SPRITE_ANCHO, SPRITE_ALTO,
                jugadorX, jugadorY, SPRITE_ANCHO, SPRITE_ALTO
            );
        }
    }

    if (explosionActiva && bulletSheet.complete && bulletSheet.naturalWidth > 0) {
        const frameIndex = Math.min(
            NUM_FRAMES_EXPLOSION - 1,
            Math.floor((tiempoExplosion / DURACION_EXPLOSION) * NUM_FRAMES_EXPLOSION)
        );
        const frameX = EXP_INICIO_X + (frameIndex * ANCHO_FRAME_EXP);

        ctx.drawImage(
            bulletSheet,
            frameX, EXP_INICIO_Y, ANCHO_FRAME_EXP, ALTO_FRAME_EXP,
            explosionX, explosionY, ANCHO_FRAME_EXP, ALTO_FRAME_EXP
        );
    }

    if (bombaAnimacionActiva) {
        const progreso = Math.min(1, tiempoBomba / DURACION_ANIMACION_BOMBA);
        const radioMaximo = Math.hypot(ANCHO_PANTALLA, ALTO_PANTALLA);
        const factorExpansion = Math.min(1, progreso * 4.5);
        const radioActual = Math.max(10, radioMaximo * factorExpansion);
        const alfa = Math.max(0, 1 - progreso);

        ctx.save();
        ctx.fillStyle = `rgba(255, 255, 255, ${(alfa * 0.25).toFixed(3)})`;
        ctx.fillRect(0, 0, ANCHO_PANTALLA, ALTO_PANTALLA);

        ctx.beginPath();
        ctx.arc(bombaOrigenX, bombaOrigenY, radioActual, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${(alfa * 0.65).toFixed(3)})`;
        ctx.fill();

        ctx.lineWidth = 5;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(alfa * 0.95).toFixed(3)})`;
        ctx.stroke();
        ctx.restore();
    }

    if (juegoPausado) {
        ctx.save();
        ctx.fillStyle = "rgba(15, 16, 22, 0.65)";
        ctx.fillRect(0, 0, ANCHO_PANTALLA, ALTO_PANTALLA);

        ctx.fillStyle = "#eceff4";
        ctx.font = "bold 24px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("PAUSA", ANCHO_PANTALLA / 2, ALTO_PANTALLA / 2 - 10);

        ctx.fillStyle = "#a9b1d6";
        ctx.font = "13px sans-serif";
        ctx.fillText("Presiona P para reanudar", ANCHO_PANTALLA / 2, ALTO_PANTALLA / 2 + 16);
        ctx.restore();
    }
}

spriteSheet.onload = () => {
    bucleJuego();
};