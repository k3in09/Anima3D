import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';


/* CONFIGURACIÓN DE LOS VISORES 3D
   Cambiando estos valores se ajustan todos los visores a la vez. */

const CONFIG = {
    colorFondo: 0xf5b74d,       // mismo color de fondo que .visor en style.css
    sombras: true,              // sombras suaves debajo de los modelos
    corregirMateriales: true,   // arreglos automáticos de materiales mal exportados
    fps: 24,                    // fps de Blender (solo para mostrar el número de fotograma)
    muestrasEncuadre: 16,       // instantes de la animación que se revisan para encuadrar la cámara
    verticesPorMalla: 2000,     // vértices que se revisan por malla con huesos al encuadrar
    // Dirección desde la que mira la cámara: de frente, un poco a la derecha y desde arriba
    direccionCamara: new THREE.Vector3(0.6, 0.45, 1).normalize()
};

const RUTA_DRACO = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/';


const PROPIEDADES_TEXTURA = [
    'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap',
    'specularColorMap', 'specularIntensityMap', 'clearcoatMap', 'transmissionMap'
];


document.addEventListener('DOMContentLoaded', () => {

    /*1. NAVEGACIÓN ENTRE SECCIONES */
    const secciones = document.querySelectorAll('.tab');
    const botonesMenu = document.querySelectorAll('.nav__btn');
    const visores3D = {};

    function mostrarSeccion(id) {
        const destino = document.getElementById(id);
        if (!destino) return;

        secciones.forEach(seccion => {
            seccion.classList.remove('tab--active');
        });

        destino.classList.add('tab--active');

        botonesMenu.forEach(boton => {
            boton.classList.toggle(
                'nav__btn--active',
                boton.dataset.target === id
            );
        });

        destino.querySelectorAll('.visor__modelo').forEach(contenedor => {
            const visor = visores3D[contenedor.id];
            if (visor) {
                visor.redimensionar();
            }
        });
    }

    document.querySelectorAll('[data-target]').forEach(enlace => {
        enlace.addEventListener('click', evento => {
            evento.preventDefault();
            mostrarSeccion(enlace.dataset.target);
        });
    });


    /*2. PANEL DE DESCRIPCIÓN DE TÉCNICAS*/

    const informacionTecnicas = {
        materiales: {
            nombre: 'Materiales y texturas',
            descripcion:
                'Técnica que permite definir la apariencia visual de los objetos 3D mediante materiales, colores y texturas.',
            elementos: [
                'Materiales',
                'Texturas',
                'Color y apariencia'
            ],
            destino: 'materiales'
        },
        keyframe: {
            nombre: 'Keyframe',
            descripcion:
                'Técnica que permite crear animaciones estableciendo cambios en un objeto a lo largo del tiempo.',
            elementos: [
                'Fotogramas clave',
                'Interpolación'
            ],
            destino: 'keyframe'
        },
        fisica: {
            nombre: 'Física',
            descripcion:
                'Permite configurar el comportamiento físico de los objetos dentro de una escena.',
            elementos: [
                'Bounciness',
                'Fricción',
                'Damping',
                'Cell Fracture'
            ],
            destino: 'fisica'
        },
        rigging: {
            nombre: 'Rigging',
            descripcion:
                'Proceso de crear una estructura de huesos y controles para animar modelos 3D.',
            elementos: [
                'Cuatro modelos 3D',
                'Archivos GLB',
                'Videos y proceso de creación'
            ],
            destino: 'rigging'
        }
    };

    const nombrePanel = document.querySelector('.panel__tema-nombre');
    const textoPanel = document.querySelector('.panel__texto');
    const listaPanel = document.querySelector('.panel__lista');
    const botonPanel = document.querySelector('.panel__ir');

    document.querySelectorAll('.tema-card--grande').forEach(tarjeta => {
        tarjeta.addEventListener('click', () => {
            const tecnica = informacionTecnicas[tarjeta.dataset.descripcion];
            if (!tecnica) return;

            if (nombrePanel) nombrePanel.textContent = tecnica.nombre;
            if (textoPanel) textoPanel.textContent = tecnica.descripcion;

            if (listaPanel) {
                listaPanel.replaceChildren();
                tecnica.elementos.forEach(elemento => {
                    const li = document.createElement('li');
                    li.className = 'panel__item';
                    li.textContent = elemento;
                    listaPanel.appendChild(li);
                });
            }

            if (botonPanel) botonPanel.dataset.target = tecnica.destino;
        });
    });

    /* 3. VIDEOS */

    function obtenerIdYoutube(url) {
        try {
            const enlace = new URL(url);
            if (enlace.hostname.includes('youtu.be')) {
                return enlace.pathname.slice(1);
            }
            if (enlace.pathname.includes('/embed/')) {
                return enlace.pathname.split('/embed/')[1].split('/')[0];
            }
            if (enlace.pathname.includes('/shorts/')) {
                return enlace.pathname.split('/shorts/')[1].split('/')[0];
            }
            return enlace.searchParams.get('v');
        } catch {
            return null;
        }
    }

    function cargarFuenteVideo(ruta, reproductor, titulo = 'Video explicativo') {
        if (!reproductor) return;
        reproductor.replaceChildren();

        if (!ruta) {
            const p = document.createElement('p');
            p.textContent = 'Agrega la ruta del video en el atributo data-video del HTML.';
            reproductor.appendChild(p);
            return;
        }

        const esYoutube = ruta.includes('youtube.com') || ruta.includes('youtu.be');

        if (esYoutube) {
            const id = obtenerIdYoutube(ruta);
            if (!id) {
                reproductor.textContent = 'El enlace de YouTube no es válido.';
                return;
            }
            const iframe = document.createElement('iframe');
            iframe.src = `https://www.youtube.com/embed/${id}`;
            iframe.title = titulo;
            iframe.allow =
                'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
            iframe.allowFullscreen = true;
            reproductor.appendChild(iframe);
        } else {
            const video = document.createElement('video');
            video.src = ruta;
            video.controls = true;
            video.playsInline = true;
            video.preload = 'metadata';
            reproductor.appendChild(video);
        }
    }

    document.querySelectorAll('.subtemas[id^="botones-"]').forEach(grupoBotones => {
        const botones = grupoBotones.querySelectorAll('.subtema__btn[data-subtema]');
        if (botones.length === 0) return;

        const seccion = grupoBotones.closest('.tab');
        const paneles = seccion ? seccion.querySelectorAll('.leccion-panel') : [];

        botones.forEach(boton => {
            boton.addEventListener('click', () => {
                botones.forEach(b => b.classList.remove('subtema__btn--activo'));
                boton.classList.add('subtema__btn--activo');

                const idPanel = boton.dataset.subtema;
                paneles.forEach(panel => {
                    panel.classList.toggle('leccion-panel--activa', panel.id === idPanel);
                });
            });
        });
    });

    document.querySelectorAll('.video__btn[data-video]').forEach(botonVideo => {
        botonVideo.addEventListener('click', () => {
            const contenedorLista = botonVideo.closest('.lista-videos');
            if (contenedorLista) {
                contenedorLista.querySelectorAll('.video__btn').forEach(b => {
                    b.classList.remove('video__btn--activo');
                });
            }
            botonVideo.classList.add('video__btn--activo');

            const idReproductor = botonVideo.dataset.visorVideo;
            const reproductor = idReproductor
                ? document.getElementById(idReproductor)
                : botonVideo.parentElement?.nextElementSibling;

            cargarFuenteVideo(
                botonVideo.dataset.video,
                reproductor,
                botonVideo.textContent.trim()
            );
        });
    });

    // Detalle de Metallic / Roughness / Emission en "Color y apariencia"//
    const botonesColorDetalle = document.querySelectorAll('#mat-color .video__btn[data-color-detalle]');
    const panelesColorDetalle = document.querySelectorAll('#mat-color .color-detalle');

    botonesColorDetalle.forEach(boton => {
        boton.addEventListener('click', () => {
            const objetivoId = boton.dataset.colorDetalle;
            panelesColorDetalle.forEach(panel => {
                panel.classList.toggle('color-detalle--activo', panel.id === objetivoId);
            });
        });
    });


    /*4. VISORES 3D*/

    const loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(RUTA_DRACO);
    loader.setDRACOLoader(dracoLoader);

    const visoresPorContenedor = new Map();

    // Avisa cuando un visor entra o sale de la pantalla (también cuando su sección se oculta).
    const observadorVisibilidad = new IntersectionObserver(entradas => {
        entradas.forEach(entrada => {
            const visor = visoresPorContenedor.get(entrada.target);
            if (visor) visor.cambiarVisibilidad(entrada.isIntersecting);
        });
    }, { rootMargin: '200px' });

    // Avisa cada vez que cambia el tamaño de un visor
    const observadorTamano = new ResizeObserver(entradas => {
        entradas.forEach(entrada => {
            const visor = visoresPorContenedor.get(entrada.target);
            if (visor) visor.redimensionar();
        });
    });

    document.querySelectorAll('.visor__modelo').forEach(contenedor => {
        const visor = crearVisor(contenedor, loader);
        visores3D[contenedor.id] = visor;
        visoresPorContenedor.set(contenedor, visor);
        observadorVisibilidad.observe(contenedor);
        observadorTamano.observe(contenedor);
    });

    // Un solo bucle de dibujo para todos los visores
    const reloj = new THREE.Clock();
    function bucleDeDibujo() {
        requestAnimationFrame(bucleDeDibujo);
        const delta = Math.min(reloj.getDelta(), 0.1); // evita saltos al volver a la pestaña
        visoresPorContenedor.forEach(visor => visor.actualizar(delta));
    }
    bucleDeDibujo();

    // Para revisar un visor desde la consola (F12): anima3D['visor-rigging'].info()
    window.anima3D = visores3D;


    /* 5. SECCIÓN RIGGING*/

    const botonesRigging = document.querySelectorAll('#botones-rigging .subtema__btn[data-rigging-panel]');
    const nombreModeloRigging = document.getElementById('nombre-modelo-rigging');
    const procesosRigging = document.querySelectorAll('.rigging-proceso');
    const panelesVideosRigging = document.querySelectorAll('.rigging-videos-panel');
    const bloqueVisorRigging = document.getElementById('visor-rigging-bloque');

    botonesRigging.forEach((boton, indice) => {
        boton.addEventListener('click', () => {
            botonesRigging.forEach(b => b.classList.remove('subtema__btn--activo'));
            boton.classList.add('subtema__btn--activo');

            const baseId = boton.dataset.riggingPanel; 
            const nombreModelo = boton.dataset.modeloNombre || `Modelo ${indice + 1}`;
            const rutaModelo = boton.dataset.modeloRuta;
            const esExplicacion = baseId === 'explicacion';

            if (nombreModeloRigging) {
                nombreModeloRigging.textContent = nombreModelo;
            }

            procesosRigging.forEach(articulo => {
                articulo.classList.toggle(
                    'rigging-proceso--activo',
                    articulo.id === `${baseId}-info`
                );
            });

            panelesVideosRigging.forEach(panel => {
                panel.classList.toggle(
                    'rigging-videos-panel--activo',
                    panel.id === `${baseId}-videos`
                );
            });


            if (bloqueVisorRigging) {
                bloqueVisorRigging.style.display = esExplicacion ? 'none' : '';
            }


            if (!esExplicacion && rutaModelo && visores3D['visor-rigging']) {
                visores3D['visor-rigging'].cargarModelo(rutaModelo);
            }
        });
    });


    /*
       6. BOTONES EXTERNOS DE CONTROL (opcionales)
       Cualquier botón con data-accion="play|pause|reset|rotar|zoom|encuadrar"
       y data-visor="id-del-visor" sigue funcionando.*/

    document.querySelectorAll('.controles__btn[data-accion]').forEach(boton => {
        boton.addEventListener('click', () => {
            const visor = visores3D[boton.dataset.visor];
            const accion = boton.dataset.accion;
            if (visor && typeof visor[accion] === 'function') {
                visor[accion]();
            }
        });
    });

});

/*VISOR 3D Cada contenedor .visor__modelo tiene su propio visor.*/

function crearVisor(contenedor, loader) {

   
    let renderizador = null;
    let escena = null;
    let camara = null;
    let controles = null;
    let luzSol = null;

    // Modelo y animaciones
    let modelo = null;
    let mixer = null;
    let clips = [];               
    let clipsEscena = [];         
    let clipsActivos = [];       
    let gruposEnConflicto = [];   
    const duracionNatural = new Map();
    let duracionActual = 0;
    let pausado = false;
    let encuadre = null;         
    let notas = [];              
    let objetosQueCaen = 0;       

    // Control de carga
    let visible = false;
    let rutaSolicitada = null;
    let solicitudCarga = 0;
    let ultimaActualizacionUI = 0;

    const ui = crearInterfaz(contenedor);


    /*  Crear escena, cámara, luces y renderizador  */

    function iniciar() {
        if (renderizador) return;

        escena = new THREE.Scene();
        escena.background = new THREE.Color(CONFIG.colorFondo);

        camara = new THREE.PerspectiveCamera(45, 1, 0.01, 1000);
        camara.position.set(0, 2, 6);

        renderizador = new THREE.WebGLRenderer({ antialias: true });
        renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderizador.outputColorSpace = THREE.SRGBColorSpace;
        // AgX es la misma transformación de color que usa Blender por defecto
        renderizador.toneMapping = THREE.AgXToneMapping ?? THREE.ACESFilmicToneMapping;
        renderizador.toneMappingExposure = 1;
        renderizador.shadowMap.enabled = CONFIG.sombras;
        renderizador.shadowMap.type = THREE.PCFSoftShadowMap;
        Object.assign(renderizador.domElement.style, {
            display: 'block',
            width: '100%',
            height: '100%'
        });
        contenedor.appendChild(renderizador.domElement);

        // Mapa de entorno: un estudio virtual que ilumina el modelo desde todas
        // las direcciones y se refleja en los materiales (como el HDRI de Blender)
        const generadorPMREM = new THREE.PMREMGenerator(renderizador);
        escena.environment = generadorPMREM.fromScene(new RoomEnvironment(renderizador), 0.04).texture;
        generadorPMREM.dispose();

        // Luz de cielo suave + una luz principal que proyecta sombras
        escena.add(new THREE.HemisphereLight(0xffffff, 0x8a6a40, 0.4));
        luzSol = new THREE.DirectionalLight(0xffffff, 2);
        luzSol.position.set(5, 10, 7);
        luzSol.castShadow = CONFIG.sombras;
        luzSol.shadow.mapSize.set(2048, 2048);
        escena.add(luzSol, luzSol.target);

        controles = new OrbitControls(camara, renderizador.domElement);
        controles.enableDamping = true;

        redimensionar();
    }

    function redimensionar() {
        if (!renderizador) return;
        const ancho = contenedor.clientWidth;
        const alto = contenedor.clientHeight;
        if (!ancho || !alto) return;

        renderizador.setSize(ancho, alto, false);
        camara.aspect = ancho / alto;
        camara.updateProjectionMatrix();
    }

    function cambiarVisibilidad(estaVisible) {
        visible = estaVisible;
        if (!visible) return;

        iniciar();
        redimensionar();

        // Carga diferida: el modelo se descarga la primera vez que el visor se ve
        if (!rutaSolicitada && contenedor.dataset.modelo) {
            cargarModelo(contenedor.dataset.modelo);
        }
    }


    /* ---------- Cargar un modelo .glb ---------- */

    function cargarModelo(ruta) {
        if (!ruta) return;
        iniciar();
        if (ruta === rutaSolicitada) return; // ya está cargado o cargándose

        rutaSolicitada = ruta;
        const cargaActual = ++solicitudCarga;
        mostrarEstado(ui, 'Cargando modelo…');

        loader.load(
            ruta,
            gltf => {
                // Si mientras tanto se pidió otro modelo, este se descarta
                if (cargaActual !== solicitudCarga) {
                    liberarObjeto(gltf.scene);
                    return;
                }
                try {
                    prepararModelo(gltf, ruta);
                    ocultarEstado(ui);
                } catch (error) {
                    console.error(`[Anima3D] Error al preparar ${ruta}:`, error);
                    mostrarEstado(ui, `El modelo se descargó, pero no se pudo mostrar: ${error.message}`, true);
                }
            },
            progreso => {
                if (cargaActual !== solicitudCarga) return;
                const megas = (progreso.loaded / 1e6).toFixed(1);
                const texto = progreso.total
                    ? `Cargando modelo… ${Math.round((progreso.loaded / progreso.total) * 100)} % (${megas} MB)`
                    : `Cargando modelo… ${megas} MB`;
                mostrarEstado(ui, texto);
            },
            error => {
                if (cargaActual !== solicitudCarga) return;
                console.error(`[Anima3D] No se pudo cargar ${ruta}:`, error);
                rutaSolicitada = null; // permite reintentar más tarde
                const ayuda = location.protocol === 'file:'
                    ? ' Abre la página con un servidor local (por ejemplo, Live Server): con doble clic (file://) el navegador bloquea los archivos .glb.'
                    : ' Revisa que la ruta y el nombre del archivo sean correctos.';
                mostrarEstado(ui, `No se pudo cargar «${ruta}».${ayuda}`, true);
            }
        );
    }

    function prepararModelo(gltf, ruta) {
        quitarModeloActual();

        modelo = gltf.scene;
        notas = CONFIG.corregirMateriales ? ajustarMallasYMateriales(modelo, renderizador) : [];
        escena.add(modelo);

        configurarAnimaciones(gltf.animations || []);
        activarSeleccion('escena');

        encuadre = calcularEncuadre();
        aplicarEncuadre();

        ui.barra.hidden = false;
        actualizarInterfaz(true);
        registrarDiagnostico(ruta);
    }

    function quitarModeloActual() {
        if (mixer) {
            mixer.stopAllAction();
            mixer.uncacheRoot(modelo);
        }
        if (modelo) {
            escena.remove(modelo);
            liberarObjeto(modelo);
        }
        modelo = null;
        mixer = null;
        clips = [];
        clipsEscena = [];
        clipsActivos = [];
        gruposEnConflicto = [];
        duracionNatural.clear();
        duracionActual = 0;
        encuadre = null;
        notas = [];
        objetosQueCaen = 0;
    }


    /*  Animaciones */

    function configurarAnimaciones(lista) {
        clips = lista;
        clips.forEach(clip => duracionNatural.set(clip, clip.duration));
        mixer = clips.length > 0 ? new THREE.AnimationMixer(modelo) : null;

        // Los clips que mueven los mismos huesos u objetos no se pueden reproducir juntos:
        // three.js los mezclaría al 50 % y el modelo se deformaría.
        // De cada grupo en conflicto se elige el clip más largo para la "Escena completa".
        const grupos = agruparClipsEnConflicto(clips);
        gruposEnConflicto = grupos.filter(grupo => grupo.length > 1);
        const elegidos = new Set(grupos.map(grupo =>
            grupo.reduce((mejor, clip) =>
                duracionNatural.get(clip) > duracionNatural.get(mejor) ? clip : mejor
            )
        ));
        clipsEscena = clips.filter(clip => elegidos.has(clip));

        // Lista desplegable para elegir qué reproducir
        ui.selector.replaceChildren();
        ui.selector.add(new Option(
            `Escena completa (${clipsEscena.length} de ${clips.length} clips)`,
            'escena'
        ));
        clips.forEach((clip, indice) => {
            const fuera = elegidos.has(clip) ? '' : ' · fuera de la escena';
            const texto = `Solo «${clip.name || 'sin nombre'}» (${duracionNatural.get(clip).toFixed(2)} s)${fuera}`;
            ui.selector.add(new Option(texto, String(indice)));
        });
        ui.selector.value = 'escena';
        ui.selector.hidden = clips.length < 2;
    }

    function activarSeleccion(valor) {
        if (!mixer) {
            clipsActivos = [];
            duracionActual = 0;
            actualizarInterfaz(true);
            return;
        }

        // Detener todo devuelve cada hueso y objeto a su pose original
        mixer.stopAllAction();

        clipsActivos = valor === 'escena' ? clipsEscena : [clips[Number(valor)]];
        duracionActual = Math.max(...clipsActivos.map(clip => duracionNatural.get(clip)));

        clips.forEach(clip => {
            clip.duration = duracionNatural.get(clip);
        });

        clipsActivos.forEach(clip => {
            // Todos los clips activos duran lo mismo que el más largo: así se repiten
            // juntos, como la línea de tiempo de Blender (los cortos esperan en su último fotograma)
            clip.duration = duracionActual;
            mixer.clipAction(clip).reset().setLoop(THREE.LoopRepeat, Infinity).play();
        });

        mixer.setTime(0);
        pausado = false;
        actualizarInterfaz(true);
    }

    function tiempoActual() {
        if (!mixer || clipsActivos.length === 0) return 0;
        return mixer.clipAction(clipsActivos[0]).time;
    }

    /* Encuadre de la cámara */

    // Calcula una caja que envuelve todo lo que se mueve durante la animación
    // (personajes con huesos y objetos animados), revisando varios instantes.
    // Lo que cae por debajo del suelo (piezas que se salen del plano y siguen
    // cayendo sin fin) no cuenta, para que la cámara no se aleje cientos de metros.
    function calcularEncuadre() {
        const { interesantes, estaticas } = mallasDeInteres();
        const tiempoGuardado = tiempoActual();

        modelo.updateMatrixWorld(true);
        let limiteSuelo = -Infinity;
        if (estaticas.length > 0) {
            const cajaEstatica = new THREE.Box3();
            estaticas.forEach(malla => expandirCajaConMalla(cajaEstatica, malla));
            if (!cajaEstatica.isEmpty()) {
                const tolerancia = Math.max(0.25, cajaEstatica.getSize(new THREE.Vector3()).length() * 0.03);
                limiteSuelo = cajaEstatica.min.y - tolerancia;
            }
        }

        let caja = recorrerAnimacion(interesantes, limiteSuelo);
        if (caja.isEmpty()) caja = recorrerAnimacion(interesantes, -Infinity);

        if (mixer) mixer.setTime(tiempoGuardado);
        modelo.updateMatrixWorld(true);

        if (caja.isEmpty()) caja.setFromObject(modelo);
        if (caja.isEmpty()) caja.set(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1));
        return caja;
    }

    function recorrerAnimacion(mallas, limiteSuelo) {
        const caja = new THREE.Box3();
        const muestras = mixer && duracionActual > 0 ? CONFIG.muestrasEncuadre : 1;
        objetosQueCaen = 0;

        for (let i = 0; i < muestras; i++) {
            if (muestras > 1) {
                mixer.setTime((duracionActual * 0.999 * i) / (muestras - 1));
            }
            modelo.updateMatrixWorld(true);
            mallas.forEach(malla => expandirCajaConMalla(caja, malla, limiteSuelo));
        }

        // Cuenta cuántos objetos terminan por debajo del suelo (solo para el diagnóstico)
        if (Number.isFinite(limiteSuelo)) {
            mallas.forEach(malla => {
                const cajaMalla = new THREE.Box3();
                expandirCajaConMalla(cajaMalla, malla);
                if (cajaMalla.max.y < limiteSuelo) objetosQueCaen++;
            });
        }
        return caja;
    }

    // Mallas que importan para el encuadre: las que tienen huesos y las que se mueven.
    // Así un suelo gigante no hace que el objeto animado se vea diminuto.
    function mallasDeInteres() {
        const nodosPorNombre = new Map();
        modelo.traverse(objeto => {
            nodosPorNombre.set(objeto.uuid, objeto);
            if (objeto.name && !nodosPorNombre.has(objeto.name)) nodosPorNombre.set(objeto.name, objeto);
        });

        const animados = new Set();
        clipsActivos.forEach(clip => {
            clip.tracks.forEach(pista => {
                const { nodeName } = THREE.PropertyBinding.parseTrackName(pista.name);
                const nodo = nodosPorNombre.get(nodeName);
                if (nodo) animados.add(nodo);
            });
        });

        const interesantes = [];
        const estaticas = [];
        modelo.traverseVisible(objeto => {
            if (!objeto.isMesh) return;
            if (objeto.isSkinnedMesh) {
                interesantes.push(objeto);
                return;
            }
            for (let padre = objeto; padre; padre = padre.parent) {
                if (animados.has(padre)) {
                    interesantes.push(objeto);
                    return;
                }
            }
            estaticas.push(objeto);
        });

        // Si nada se mueve, se encuadra todo el modelo
        if (interesantes.length === 0) return { interesantes: estaticas, estaticas: [] };
        return { interesantes, estaticas };
    }

    function aplicarEncuadre() {
        if (!encuadre) return;
        redimensionar();

        const centro = encuadre.getCenter(new THREE.Vector3());
        const tamano = encuadre.getSize(new THREE.Vector3());
        const radio = Math.max(encuadre.getBoundingSphere(new THREE.Sphere()).radius, 0.01);

        // Si el movimiento es largo en una dirección, la cámara lo mira de lado
        // para que se vea completo y más grande (como una vista lateral de Blender)
        const direccion = CONFIG.direccionCamara.clone();
        if (tamano.z > tamano.x * 1.5) direccion.set(1, 0.45, 0.35).normalize();
        else if (tamano.x > tamano.z * 1.5) direccion.set(0.35, 0.45, 1).normalize();

        const distancia = distanciaParaVerCaja(encuadre, centro, direccion, camara);

        camara.position.copy(centro).addScaledVector(direccion, distancia);
        camara.near = distancia / 100;
        camara.far = distancia * 50;
        camara.updateProjectionMatrix();

        controles.target.copy(centro);
        controles.minDistance = radio * 0.05;
        controles.maxDistance = distancia * 10;
        controles.autoRotate = false;
        controles.update();

        // La luz principal y su sombra se ajustan al tamaño de la escena
        luzSol.target.position.copy(centro);
        luzSol.position.copy(centro)
            .add(new THREE.Vector3(0.5, 1, 0.6).normalize().multiplyScalar(radio * 3));
        const camaraSombra = luzSol.shadow.camera;
        camaraSombra.left = -radio * 1.5;
        camaraSombra.right = radio * 1.5;
        camaraSombra.top = radio * 1.5;
        camaraSombra.bottom = -radio * 1.5;
        camaraSombra.near = radio * 0.1;
        camaraSombra.far = radio * 8;
        camaraSombra.updateProjectionMatrix();
        luzSol.shadow.bias = -0.0005;
        luzSol.shadow.normalBias = radio * 0.002;
    }


    /* ---------- Bucle y controles ---------- */

    function actualizar(delta) {
        if (!visible || !renderizador) return;
        if (mixer && !pausado) mixer.update(delta);
        controles.update();
        renderizador.render(escena, camara);
        actualizarInterfaz(false);
    }

    function actualizarInterfaz(forzar) {
        const ahora = performance.now();
        if (!forzar && ahora - ultimaActualizacionUI < 100) return;
        ultimaActualizacionUI = ahora;

        const hayAnimacion = Boolean(mixer) && duracionActual > 0;
        ui.botonPlay.hidden = !hayAnimacion;
        ui.linea.hidden = !hayAnimacion;
        ui.reloj.hidden = !hayAnimacion;
        if (!hayAnimacion) return;

        const tiempo = tiempoActual();
        ui.botonPlay.textContent = pausado ? '▶ Reproducir' : '⏸ Pausar';
        ui.linea.max = String(duracionActual);
        ui.linea.value = String(tiempo);
        ui.reloj.textContent =
            `${tiempo.toFixed(2)} / ${duracionActual.toFixed(2)} s · fotograma ≈ ${Math.round(tiempo * CONFIG.fps)}`;
    }

    function reproducir() {
        pausado = false;
        actualizarInterfaz(true);
    }

    function pausar() {
        pausado = true;
        actualizarInterfaz(true);
    }

    function reiniciar() {
        if (mixer) {
            mixer.setTime(0);
            pausado = false;
        }
        aplicarEncuadre();
        actualizarInterfaz(true);
    }

    function encuadrar() {
        if (!modelo) return;
        encuadre = calcularEncuadre();
        aplicarEncuadre();
    }

    ui.botonPlay.addEventListener('click', () => (pausado ? reproducir() : pausar()));
    ui.botonReiniciar.addEventListener('click', reiniciar);
    ui.botonEncuadrar.addEventListener('click', encuadrar);
    ui.selector.addEventListener('change', () => {
        activarSeleccion(ui.selector.value);
        encuadrar();
    });
    ui.linea.addEventListener('input', () => {
        if (!mixer) return;
        pausado = true; // al mover la línea de tiempo la animación se pausa en ese instante
        mixer.setTime(Number(ui.linea.value));
        actualizarInterfaz(true);
    });


    /* ---------- Diagnóstico en la consola (F12) ---------- */

    function registrarDiagnostico(ruta) {
        const tamano = encuadre.getSize(new THREE.Vector3());
        console.groupCollapsed(`[Anima3D] ${ruta} — ${clips.length} clip(s)`);
        if (clips.length > 0) {
            console.table(clips.map(clip => ({
                clip: clip.name,
                'duración (s)': Number(duracionNatural.get(clip).toFixed(2)),
                pistas: clip.tracks.length,
                'en escena completa': clipsEscena.includes(clip) ? 'sí' : 'NO'
            })));
        }
        gruposEnConflicto.forEach(grupo => {
            const elegido = grupo.find(clip => clipsEscena.includes(clip));
            console.warn(
                `Estos clips animan los mismos huesos u objetos: ${grupo.map(c => `«${c.name}»`).join(', ')}. ` +
                `Juntos se mezclarían y deformarían el modelo, así que en «Escena completa» solo se usa «${elegido.name}».`
            );
        });
        if (objetosQueCaen > 0) {
            console.warn(`${objetosQueCaen} objeto(s) se salen del suelo y siguen cayendo (así viene horneada la simulación). No se tienen en cuenta para encuadrar la cámara.`);
        }
        notas.forEach(nota => console.warn(nota));
        console.info(`Zona encuadrada: ${tamano.x.toFixed(2)} × ${tamano.y.toFixed(2)} × ${tamano.z.toFixed(2)} m`);
        console.groupEnd();
    }

    function info() {
        return {
            ruta: rutaSolicitada,
            clips: clips.map(clip => ({
                nombre: clip.name,
                duracion: duracionNatural.get(clip),
                enEscena: clipsEscena.includes(clip)
            })),
            conflictos: gruposEnConflicto.map(grupo => grupo.map(clip => clip.name)),
            correcciones: [...notas],
            objetosQueCaen,
            encuadre: encuadre ? encuadre.getSize(new THREE.Vector3()).toArray() : null
        };
    }

    // Funciones que se pueden usar desde fuera (botones del HTML o la consola)
    return {
        cargarModelo,
        redimensionar,
        cambiarVisibilidad,
        actualizar,
        play: reproducir,
        pause: pausar,
        reset: reiniciar,
        encuadrar,
        rotar: () => {
            if (controles) controles.autoRotate = !controles.autoRotate;
        },
        zoom: () => {
            if (!camara) return;
            camara.position.lerp(controles.target, 0.2); // acerca la cámara hacia el centro
            controles.update();
        },
        info
    };
}

/* FUNCIONES DE APOYO*/

// Crea el aviso de carga (encima del visor) y la barra de control (debajo)
function crearInterfaz(contenedor) {
    const estado = document.createElement('div');
    estado.className = 'visor__estado';
    estado.hidden = true;
    contenedor.appendChild(estado);

    const barra = document.createElement('div');
    barra.className = 'visor__barra';
    barra.hidden = true;

    const crearBoton = (texto, titulo) => {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'visor__boton';
        boton.textContent = texto;
        boton.title = titulo;
        return boton;
    };

    const botonPlay = crearBoton('⏸ Pausar', 'Pausar o reproducir la animación');
    const botonReiniciar = crearBoton('↺ Reiniciar', 'Volver al inicio de la animación y a la vista inicial');
    const botonEncuadrar = crearBoton('⌖ Encuadrar', 'Ajustar la cámara para ver toda la animación');

    const selector = document.createElement('select');
    selector.className = 'visor__clip';
    selector.setAttribute('aria-label', 'Animación que se reproduce');

    const linea = document.createElement('input');
    linea.type = 'range';
    linea.className = 'visor__tiempo';
    linea.min = '0';
    linea.max = '1';
    linea.step = '0.001';
    linea.value = '0';
    linea.setAttribute('aria-label', 'Línea de tiempo de la animación');

    const reloj = document.createElement('span');
    reloj.className = 'visor__reloj';

    barra.append(botonPlay, botonReiniciar, botonEncuadrar, selector, linea, reloj);
    contenedor.insertAdjacentElement('afterend', barra);

    return { estado, barra, botonPlay, botonReiniciar, botonEncuadrar, selector, linea, reloj };
}

function mostrarEstado(ui, texto, esError = false) {
    ui.estado.textContent = texto;
    ui.estado.classList.toggle('visor__estado--error', esError);
    ui.estado.hidden = false;
}

function ocultarEstado(ui) {
    ui.estado.hidden = true;
}

// Agrupa los clips que comparten al menos una pista (mismo hueso u objeto y misma propiedad)
function agruparClipsEnConflicto(clips) {
    const padre = clips.map((_, indice) => indice);
    const raiz = indice => (padre[indice] === indice ? indice : (padre[indice] = raiz(padre[indice])));
    const duenoDePista = new Map();

    clips.forEach((clip, indice) => {
        clip.tracks.forEach(pista => {
            const otro = duenoDePista.get(pista.name);
            if (otro === undefined) {
                duenoDePista.set(pista.name, indice);
            } else {
                padre[raiz(indice)] = raiz(otro);
            }
        });
    });

    const grupos = new Map();
    clips.forEach((clip, indice) => {
        const r = raiz(indice);
        if (!grupos.has(r)) grupos.set(r, []);
        grupos.get(r).push(clip);
    });
    return [...grupos.values()];
}

const _vertice = new THREE.Vector3();
const _cajaTemporal = new THREE.Box3();

// Agranda la caja con la posición real de la malla en este instante.
// En mallas con huesos se calcula la pose deformada (no la pose de reposo).
// Lo que queda por debajo de limiteSuelo no cuenta.
function expandirCajaConMalla(caja, malla, limiteSuelo = -Infinity) {
    const posiciones = malla.geometry?.attributes?.position;
    if (!posiciones) return;

    if (malla.isSkinnedMesh) {
        const paso = Math.max(1, Math.floor(posiciones.count / CONFIG.verticesPorMalla));
        for (let i = 0; i < posiciones.count; i += paso) {
            malla.getVertexPosition(i, _vertice); // aplica la deformación de los huesos
            _vertice.applyMatrix4(malla.matrixWorld);
            if (_vertice.y >= limiteSuelo) caja.expandByPoint(_vertice);
        }
        return;
    }

    if (!malla.geometry.boundingBox) malla.geometry.computeBoundingBox();
    _cajaTemporal.copy(malla.geometry.boundingBox).applyMatrix4(malla.matrixWorld);
    if (_cajaTemporal.max.y < limiteSuelo) return;
    _cajaTemporal.min.y = Math.max(_cajaTemporal.min.y, limiteSuelo);
    caja.union(_cajaTemporal);
}

const _esquina = new THREE.Vector3();

// Distancia mínima para que la caja completa quepa en la vista de la cámara
// (más ajustada que usar una esfera: el objeto se ve más grande)
function distanciaParaVerCaja(caja, centro, direccion, camara) {
    const adelante = direccion.clone().negate();
    const derecha = new THREE.Vector3().crossVectors(adelante, camara.up).normalize();
    const arriba = new THREE.Vector3().crossVectors(derecha, adelante);
    const tanVertical = Math.tan(THREE.MathUtils.degToRad(camara.fov) / 2);
    const tanHorizontal = tanVertical * camara.aspect;

    let distancia = 0;
    for (let i = 0; i < 8; i++) {
        _esquina.set(
            i & 1 ? caja.max.x : caja.min.x,
            i & 2 ? caja.max.y : caja.min.y,
            i & 4 ? caja.max.z : caja.min.z
        ).sub(centro);
        const x = Math.abs(_esquina.dot(derecha));
        const y = Math.abs(_esquina.dot(arriba));
        const z = _esquina.dot(direccion);
        distancia = Math.max(distancia, z + x / tanHorizontal, z + y / tanVertical);
    }
    return Math.max(distancia * 1.1, 0.05);
}

// Ajustes de mallas y correcciones de materiales que suelen fallar al pasar de Blender a la web
function ajustarMallasYMateriales(raiz, renderizador) {
    const notas = [];
    const anisotropia = Math.min(8, renderizador.capabilities.getMaxAnisotropy());
    const revisados = new Set();

    raiz.traverse(objeto => {
        if (!objeto.isMesh) return;

        objeto.castShadow = CONFIG.sombras;
        objeto.receiveShadow = CONFIG.sombras;

        // three.js calcula la "caja" de un personaje con huesos una sola vez, en la pose inicial.
        // Si el personaje camina o se estira, esa caja queda atrás y el personaje desaparece.
        if (objeto.isSkinnedMesh) objeto.frustumCulled = false;

        const materiales = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
        materiales.forEach(material => {
            if (!material || revisados.has(material)) return;
            revisados.add(material);
            const nombre = material.name || 'sin nombre';

            // Texturas más nítidas cuando se ven en ángulo (suelos, canchas)
            PROPIEDADES_TEXTURA.forEach(propiedad => {
                if (material[propiedad]) material[propiedad].anisotropy = anisotropia;
            });

            // Metallic por encima de 1 no es válido y vuelve negra la superficie
            if (material.metalness > 1) {
                notas.push(`Material «${nombre}»: Metallic = ${material.metalness.toFixed(2)} (el máximo es 1). Se ajustó a 1 para que no salga negro.`);
                material.metalness = 1;
            }

            // Un personaje con Transmission se ve transparente, como de vidrio
            if (objeto.isSkinnedMesh && material.transmission > 0) {
                notas.push(`Material «${nombre}» (personaje): Transmission = ${material.transmission}. Lo volvía transparente como vidrio y se desactivó. En Blender pon Transmission Weight en 0.`);
                material.transmission = 0;
                material.transmissionMap = null;
                material.needsUpdate = true;
            }

            // Alpha Blend en un cuerpo opaco: sin esto se ven partes internas a través de la piel
            if (objeto.isSkinnedMesh && material.transparent && material.opacity >= 0.99 && !material.depthWrite) {
                notas.push(`Material «${nombre}» (personaje): exportado con transparencia (BLEND). Se activó depthWrite para que no se vean partes internas a través del cuerpo.`);
                material.depthWrite = true;
            }

            // Solo aviso: no se cambia. Un IOR muy alto CON color especular es como Blender convierte
            // los materiales "especular/brillo": el reflejo lo decide el color especular y se ve igual que en Blender.
            const tieneEspecular = Boolean(material.specularColorMap) ||
                (material.specularColor !== undefined && material.specularColor.getHex() !== 0xffffff);
            if (material.ior > 3 && !tieneEspecular) {
                notas.push(`Material «${nombre}»: IOR = ${material.ior} sin color especular (lo normal es 1.45–1.5). Revísalo en Blender: puede dar brillos exagerados.`);
            }
        });
    });

    return notas;
}

// Libera de la memoria de video las geometrías, materiales, texturas y esqueletos
function liberarObjeto(raiz) {
    raiz.traverse(objeto => {
        if (objeto.geometry) objeto.geometry.dispose();
        if (objeto.isSkinnedMesh && objeto.skeleton) objeto.skeleton.dispose();

        if (!objeto.material) return;
        const materiales = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
        materiales.forEach(material => {
            Object.values(material).forEach(valor => {
                if (valor && valor.isTexture) valor.dispose();
            });
            material.dispose();
        });
    });
}