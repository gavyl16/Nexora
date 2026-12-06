/* ==========================================================================
   NEXORA · Interacciones
   ========================================================================== */

/* Configuración
   ========================================================================== */

// Correo que recibe las consultas del formulario
const EMAIL = "gabriel.v.a.dev@gmail.com";

/* Utilidades
   ========================================================================== */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

// Limita un valor entre 0 y 1
const limitar = (valor) => Math.max(0, Math.min(1, valor));

// Cuánto se ha recorrido de una sección (0 = inicio, 1 = final)
const avance = (seccion) => {
	const recorrido = seccion.offsetHeight - window.innerHeight || 1;
	return limitar(-seccion.getBoundingClientRect().top / recorrido);
};

const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.documentElement.classList.add("js");

/* Idiomas: gallego por defecto; el resto se carga desde i18n/<idioma>.json
   ========================================================================== */

const IDIOMA_PRINCIPAL = "gl";
const IDIOMAS = ["gl", "es", "en", "pt"];
const traducciones = {};

const guardarIdioma = (codigo) => {
	try {
		localStorage.setItem("nexora-idioma", codigo);
	} catch (error) {
		/* sin almacenamiento: la elección solo dura esta visita */
	}
};

const idiomaGuardado = () => {
	try {
		return localStorage.getItem("nexora-idioma");
	} catch (error) {
		return null;
	}
};

const cargarIdioma = async (codigo) => {
	if (!traducciones[codigo]) {
		const respuesta = await fetch(`i18n/${codigo}.json`);
		if (!respuesta.ok) throw new Error(`No se pudo cargar el idioma ${codigo}`);
		traducciones[codigo] = await respuesta.json();
	}
	return traducciones[codigo];
};

const aplicarIdioma = (codigo, textos) => {
	$$("[data-i18n]").forEach((elemento) => {
		const texto = textos[elemento.dataset.i18n];
		if (texto !== undefined) elemento.innerHTML = texto;
	});

	$$("[data-i18n-attr]").forEach((elemento) => {
		elemento.dataset.i18nAttr.split(";").forEach((par) => {
			const [atributo, clave] = par.split(":");
			if (textos[clave] !== undefined) elemento.setAttribute(atributo, textos[clave]);
		});
	});

	document.documentElement.lang = codigo;
	document.title = textos["meta.titulo"];
	$('meta[name="description"]').setAttribute("content", textos["meta.descripcion"]);

	const datosEstructurados = $('script[type="application/ld+json"]');
	try {
		const datos = JSON.parse(datosEstructurados.textContent);
		datos.description = textos["meta.json"];
		datos.inLanguage = codigo;
		datosEstructurados.textContent = JSON.stringify(datos);
	} catch (error) {
		/* los datos estructurados no son imprescindibles */
	}

	const opciones = $$(".idioma-lista [data-idioma]");
	opciones.forEach((opcion) => {
		opcion.setAttribute("aria-selected", String(opcion.dataset.idioma === codigo));
	});
	$(".idioma-boton .bandera").src = `assets/flags/${codigo}.svg`;
	$(".idioma-codigo").textContent = codigo.toUpperCase();

	/* Los textos cambian de largo: se recalculan las medidas que dependen del diseño */
	window.dispatchEvent(new Event("resize"));
};

const cambiarIdioma = async (codigo) => {
	if (!IDIOMAS.includes(codigo)) return;
	try {
		aplicarIdioma(codigo, await cargarIdioma(codigo));
		guardarIdioma(codigo);
	} catch (error) {
		console.warn(error.message);
	}
};

const selectorIdioma = $(".idioma");
const botonIdioma = $(".idioma-boton");
const listaIdioma = $(".idioma-lista");

const abrirListaIdioma = (abrir) => {
	listaIdioma.hidden = !abrir;
	botonIdioma.setAttribute("aria-expanded", String(abrir));
	if (abrir) {
		($(".idioma-lista [aria-selected='true']") || listaIdioma.firstElementChild).focus();
	}
};

botonIdioma.addEventListener("click", () => abrirListaIdioma(listaIdioma.hidden));

listaIdioma.addEventListener("click", (evento) => {
	const opcion = evento.target.closest("[data-idioma]");
	if (!opcion) return;
	cambiarIdioma(opcion.dataset.idioma);
	abrirListaIdioma(false);
	botonIdioma.focus();
});

listaIdioma.addEventListener("keydown", (evento) => {
	const opciones = [...listaIdioma.children];
	const posicion = opciones.indexOf(document.activeElement);

	if (evento.key === "ArrowDown") {
		evento.preventDefault();
		opciones[(posicion + 1) % opciones.length].focus();
	} else if (evento.key === "ArrowUp") {
		evento.preventDefault();
		opciones[(posicion - 1 + opciones.length) % opciones.length].focus();
	} else if (evento.key === "Enter" || evento.key === " ") {
		evento.preventDefault();
		document.activeElement.click();
	}
});

document.addEventListener("click", (evento) => {
	if (!selectorIdioma.contains(evento.target)) abrirListaIdioma(false);
});

document.addEventListener("keydown", (evento) => {
	if (evento.key === "Escape" && !listaIdioma.hidden) {
		abrirListaIdioma(false);
		botonIdioma.focus();
	}
});

const idiomaInicial = idiomaGuardado();
if (idiomaInicial && idiomaInicial !== IDIOMA_PRINCIPAL) cambiarIdioma(idiomaInicial);

/* Formularios de contacto
   ========================================================================== */

$$(".formulario").forEach((formulario) => {
	formulario.addEventListener("submit", (evento) => {
		evento.preventDefault();

		if (!EMAIL) {
			alert("Formulario pendiente: falta configurar el correo.");
			return;
		}

		const campos = { n: "Nombre", t: "Teléfono", s: "Interés", m: "Proyecto" };
		const datos = [...new FormData(formulario)]
			.map(([nombre, valor]) => `${campos[nombre] || nombre}: ${valor}`)
			.join("\n");

		window.location.href = `mailto:${EMAIL}?subject=Consulta web&body=${encodeURIComponent(datos)}`;
	});
});

/* Aparición de elementos al entrar en pantalla
   ========================================================================== */

const observador = new IntersectionObserver(
	(entradas) => {
		entradas.forEach((entrada) => {
			if (entrada.isIntersecting) {
				entrada.target.classList.add("visible");
			}
		});
	},
	{ threshold: 0.15 },
);

$$(".aparece").forEach((elemento) => observador.observe(elemento));

/* Fondo: se desenfoca al salir de la portada
   ========================================================================== */

const desenfocarFondo = () => {
	document.body.classList.toggle("desplazado", window.scrollY > window.innerHeight * 0.5);
};

/* Servicios: filas que se rellenan
   ========================================================================== */

const rellenarServicios = () => {
	$$(".servicio").forEach((fila) => {
		const distancia = window.innerHeight * 0.9 - fila.getBoundingClientRect().top;
		fila.style.setProperty("--relleno", limitar(distancia / (window.innerHeight * 0.4)));
	});
};

/* Trabajos: recorrido horizontal
   ========================================================================== */

const moverTrabajos = () => {
	if (movimientoReducido) return;

	const progreso = avance($(".trabajos"));
	const fila = $(".trabajos-fila");
	const sobrante = Math.max(0, fila.scrollWidth - window.innerWidth);

	fila.style.transform = `translateX(${-progreso * sobrante}px)`;
	$(".progreso-relleno").style.transform = `scaleX(${progreso})`;

	const total = $$(".proyecto").length;
	const actual = Math.round(progreso * (total - 1)) + 1;
	const conCero = (numero) => String(numero).padStart(2, "0");
	$(".recorrido-contador").textContent = `${conCero(actual)} / ${conCero(total)}`;
};

/* Trabajos: las tarjetas se levantan y hacen zoom en el centro
   ========================================================================== */

const animarTarjetas = () => {
	if (movimientoReducido) return;

	const enColumna = window.matchMedia("(max-width: 850px)").matches;
	const seccion = $(".trabajos").getBoundingClientRect();
	const entrada = limitar((window.innerHeight - seccion.top) / window.innerHeight);
	// La salida es la entrada al revés: empieza cuando la sección deja de estar fija
	const salida = limitar((window.innerHeight - seccion.bottom) / window.innerHeight);
	const desplazamientoFila = $(".trabajos-fila").getBoundingClientRect().left;

	$$(".proyecto").forEach((tarjeta) => {
		// Distancia al centro de la pantalla: 0 = centrada, 1 = lejos
		let distancia;
		if (enColumna) {
			const caja = tarjeta.getBoundingClientRect();
			distancia = (caja.top + caja.height / 2 - window.innerHeight / 2) / window.innerHeight;
		} else {
			const centro = desplazamientoFila + tarjeta.offsetLeft + tarjeta.offsetWidth / 2;
			distancia = (centro - window.innerWidth / 2) / (window.innerWidth * 0.6);
		}

		const cercania = 1 - limitar(Math.abs(distancia));
		const pendiente = enColumna ? 0 : 1 - entrada;
		const fuera = enColumna ? 0 : salida;
		const altura = (1 - cercania) * (enColumna ? 30 : 50) + pendiente * 220 - fuera * 220;
		const zoom = enColumna ? 0.92 + cercania * 0.1 : 0.84 + cercania * 0.2;

		tarjeta.style.transform = `perspective(1200px) translateY(${altura}px) rotateX(${(pendiente - fuera) * 28}deg) scale(${zoom - fuera * 0.14})`;
		const opacidad = enColumna ? 0.7 + cercania * 0.3 : 0.45 + cercania * 0.55;
		tarjeta.style.opacity = opacidad * (1 - fuera * 0.8);
	});
};

/* Proceso: una luz guía el recorrido y descubre cada nodo
   ========================================================================== */

// Posición de cada nodo dentro del mapa
const NODOS = [
	[330, 230],
	[1070, 230],
	[1070, 670],
	[330, 670],
];
const CENTRO = [700, 450];

// Paradas: inicio, los cuatro nodos y vista general final
const PARADAS = 6;

const mezclar = (inicio, fin, t) => inicio + (fin - inicio) * t;

// Punto del camino de la luz: 0 = centro, 1 a 4 = nodos, 5 = vuelta completa
const puntoDelCamino = (camino) => {
	const tramos = $$(".mapa-tramo");
	const actual = Math.max(0, Math.min(tramos.length - 1, Math.floor(camino)));
	const tramo = tramos[actual];
	return tramo.getPointAtLength(limitar(camino - actual) * tramo.getTotalLength());
};

const descubrir = (indice, visible) => {
	[".nodo", ".mapa-radio", ".mapa-marca", ".mapa-particula"].forEach((selector) => {
		$$(selector)[indice].classList.toggle("descubierto", visible);
	});
};

// Versión en lista (móvil): la luz baja por la línea
const recorrerLista = () => {
	const mapa = $(".mapa");
	const caja = mapa.getBoundingClientRect();
	const luz = Math.max(0, Math.min(caja.height, window.innerHeight * 0.7 - caja.top));
	mapa.style.setProperty("--luz", `${luz}px`);

	$$(".nodo").forEach((nodo, i) => {
		descubrir(i, movimientoReducido || luz > nodo.offsetTop + 30);
	});
};

const recorrerMapa = () => {
	const seccion = $(".proceso");
	const conMapa = !movimientoReducido && window.innerWidth > 850;
	seccion.classList.toggle("mapa-vivo", conMapa);

	if (!conMapa) {
		$(".mapa").style.transform = "";
		recorrerLista();
		return;
	}

	const ancho = document.documentElement.clientWidth;
	const alto = window.innerHeight;
	const general = Math.min(ancho / 1750, (alto - 170) / 820);
	// Al acercarse deben caber el nodo y sus ramas
	const cercano = Math.min(1.4, (ancho * 0.92) / 940, (alto * 0.72) / 360);

	// Tramo actual y avance dentro de él, con una pausa en cada parada
	const punto = avance(seccion) * (PARADAS - 1);
	const indice = Math.min(PARADAS - 2, Math.floor(punto));
	const bruto = limitar((punto - indice - 0.15) / 0.65);
	const t = bruto * bruto * (3 - 2 * bruto);
	const camino = indice + t;
	const luz = puntoDelCamino(camino);

	// La cámara sigue a la luz; al final se aleja para mostrar el mapa completo
	let x = luz.x;
	let y = luz.y;
	let escala = cercano * (1 - 0.22 * Math.sin(Math.PI * t));

	if (indice === 0) {
		escala = mezclar(general, cercano, t);
	} else if (indice === PARADAS - 2) {
		x = mezclar(NODOS[3][0], CENTRO[0], t);
		y = mezclar(NODOS[3][1], CENTRO[1], t);
		escala = mezclar(cercano, general, t);
	}

	// En las vistas generales el mapa baja para dejar sitio al título
	const lejania = limitar((cercano - escala) / (cercano - general || 1));
	const centroY = alto / 2 + (indice === 0 || indice === 4 ? lejania * 55 : 0);

	$(".mapa").style.transform =
		`translate(${ancho / 2 - x * escala}px, ${centroY - y * escala}px) scale(${escala})`;

	const enfocado = camino > 0.5 && camino < 4.5;
	seccion.classList.toggle("enfocado", enfocado);

	NODOS.forEach((_, i) => {
		descubrir(i, camino >= i + 0.9);
		$$(".nodo")[i].classList.toggle("activo", enfocado && Math.round(camino) === i + 1);
	});

	$$(".mapa-indice li").forEach((paso, i) => {
		paso.classList.toggle("hecho", camino >= i + 0.9);
		paso.classList.toggle("activo", enfocado && Math.round(camino) === i + 1);
	});

	// La luz dibuja el camino a su paso y deja una estela
	$(".mapa-luz").setAttribute("transform", `translate(${luz.x} ${luz.y})`);

	[".mapa-tramo", ".mapa-brillo"].forEach((selector) => {
		$$(selector).forEach((tramo, i) => {
			tramo.style.strokeDashoffset = 1.01 - limitar(camino - i) * 1.01;
		});
	});

	$$(".mapa-estela").forEach((resto, i) => {
		const posicionResto = puntoDelCamino(Math.max(0, camino - (i + 1) * 0.025));
		resto.setAttribute("cx", posicionResto.x);
		resto.setAttribute("cy", posicionResto.y);
	});
};

/* Luz que sigue al cursor (solo en la portada)
   ========================================================================== */

$(".portada").addEventListener("pointermove", (evento) => {
	const zona = evento.currentTarget.getBoundingClientRect();
	const luz = $(".fondo-luz");

	luz.style.setProperty("--x", `${evento.clientX - zona.left}px`);
	luz.style.setProperty("--y", `${evento.clientY - zona.top}px`);
});

/* Desplazamiento pausado con la rueda, como en un vídeo de presentación
   ========================================================================== */

// Ajustes: baja VELOCIDAD o sube SUAVIDAD para que vaya más lento
const VELOCIDAD = 0.7; // parte del giro de la rueda que se aplica
const SUAVIDAD = 420; // milisegundos que tarda en alcanzar el destino

let posicion = 0;
let destino = 0;
let instante = 0;
let animacion = null;

const detenerDeslizamiento = () => {
	cancelAnimationFrame(animacion);
	animacion = null;
};

const deslizar = (ahora) => {
	const transcurrido = Math.min(50, ahora - instante);
	instante = ahora;
	posicion += (destino - posicion) * (1 - Math.exp(-transcurrido / SUAVIDAD));

	const terminado = Math.abs(destino - posicion) < 0.5;
	window.scrollTo({ top: terminado ? destino : posicion, behavior: "instant" });
	animacion = terminado ? null : requestAnimationFrame(deslizar);
};

const alGirarRueda = (evento) => {
	// Se respetan el zoom y el desplazamiento dentro de un campo de texto
	if (evento.ctrlKey || evento.target.closest("textarea")) return;
	evento.preventDefault();

	if (!animacion) {
		posicion = destino = window.scrollY;
	}

	const unidad = [1, 32, window.innerHeight][evento.deltaMode];
	const giro = Math.max(-150, Math.min(150, evento.deltaY * unidad));
	const maximo = document.documentElement.scrollHeight - window.innerHeight;
	destino = Math.max(0, Math.min(maximo, destino + giro * VELOCIDAD));

	if (!animacion) {
		instante = performance.now();
		animacion = requestAnimationFrame(deslizar);
	}
};

if (!movimientoReducido) {
	window.addEventListener("wheel", alGirarRueda, { passive: false });

	// Teclado, barra lateral, enlaces y pantallas táctiles recuperan el control
	["keydown", "pointerdown", "touchstart"].forEach((tipo) => {
		window.addEventListener(tipo, detenerDeslizamiento, { passive: true });
	});
}

/* Preguntas frecuentes: filtro por tema y una sola respuesta abierta
   ========================================================================== */

const preguntas = $$(".faq-item");

$$(".faq-filtro").forEach((boton) => {
	boton.addEventListener("click", () => {
		$$(".faq-filtro").forEach((otro) => otro.classList.toggle("activo", otro === boton));

		preguntas.forEach((pregunta) => {
			const coincide =
				boton.dataset.filtro === "todas" || pregunta.dataset.tema === boton.dataset.filtro;
			pregunta.hidden = !coincide;
			if (!coincide) pregunta.open = false;
		});
	});
});

preguntas.forEach((pregunta) => {
	pregunta.addEventListener("toggle", () => {
		if (!pregunta.open) return;
		preguntas.forEach((otra) => {
			if (otra !== pregunta) otra.open = false;
		});
	});
});

// La primera respuesta se muestra abierta
preguntas[0].open = true;

/* Eventos de desplazamiento
   ========================================================================== */

const actualizar = () => {
	desenfocarFondo();
	rellenarServicios();
	moverTrabajos();
	animarTarjetas();
	recorrerMapa();
};

window.addEventListener("scroll", actualizar, { passive: true });
window.addEventListener("resize", actualizar);
actualizar();
