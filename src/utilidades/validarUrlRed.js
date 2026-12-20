// Validador de enlaces de redes sociales y sitio web.
// Se usa tanto en el navegador (formularios) como en el servidor (rutas API),
// para que la comprobación sea la misma en los dos lados.

const REGLAS = {
  facebook: {
    nombre: "Facebook",
    dominios: ["facebook.com", "fb.com"],
    ejemplo: "https://facebook.com/usuario",
  },
  instagram: {
    nombre: "Instagram",
    dominios: ["instagram.com"],
    ejemplo: "https://instagram.com/usuario",
  },
  x: {
    nombre: "X",
    dominios: ["x.com", "twitter.com"],
    ejemplo: "https://x.com/usuario",
  },
  tiktok: {
    nombre: "TikTok",
    dominios: ["tiktok.com"],
    ejemplo: "https://tiktok.com/@usuario",
    prefijoRuta: "/@",
  },
  sitioWeb: {
    nombre: "sitio web",
    dominios: null,
    ejemplo: "https://tusitio.com",
  },
};

// Acepta nombres de formulario (sitioWeb) y de base de datos (sitio_web)
const ALIAS = { sitio_web: "sitioWeb", sitio_Web: "sitioWeb" };

const HOST_VALIDO = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

/**
 * Comprueba un enlace.
 * @returns {{ ok: boolean, vacio?: boolean, url?: string, mensaje?: string }}
 *   - vacío => ok: true, vacio: true (los campos son opcionales)
 *   - correcto => ok: true, url: enlace normalizado (con https://)
 *   - incorrecto => ok: false, mensaje
 */
export function validarUrlRed(campo, valor) {
  const clave = ALIAS[campo] || campo;
  const regla = REGLAS[clave];
  const texto = typeof valor === "string" ? valor.trim() : "";

  if (!texto) return { ok: true, vacio: true, url: "" };

  const mensajeBase = regla
    ? `Enlace de ${regla.nombre} no válido. Ejemplo: ${regla.ejemplo}`
    : "Enlace no válido.";

  if (texto.length > 255 || /\s/.test(texto)) {
    return { ok: false, mensaje: mensajeBase };
  }

  const conProtocolo = /^[a-z][a-z0-9+.-]*:\/\//i.test(texto)
    ? texto
    : `https://${texto}`;

  let url;
  try {
    url = new URL(conProtocolo);
  } catch {
    return { ok: false, mensaje: mensajeBase };
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    return { ok: false, mensaje: mensajeBase };
  }
  if (url.username || url.password) {
    return { ok: false, mensaje: mensajeBase };
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (!HOST_VALIDO.test(host)) {
    return { ok: false, mensaje: mensajeBase };
  }

  if (regla?.dominios) {
    const coincide = regla.dominios.some(
      (dominio) => host === dominio || host.endsWith(`.${dominio}`),
    );
    if (!coincide) {
      return {
        ok: false,
        mensaje: `Debe ser un enlace de ${regla.nombre} (${regla.dominios.join(" o ")}).`,
      };
    }
    // Debe apuntar a un perfil, no solo al dominio
    if (url.pathname.length <= 1) {
      return {
        ok: false,
        mensaje: `Falta el usuario. Ejemplo: ${regla.ejemplo}`,
      };
    }
    if (regla.prefijoRuta && !url.pathname.startsWith(regla.prefijoRuta)) {
      return {
        ok: false,
        mensaje: `El perfil de ${regla.nombre} debe empezar por @. Ejemplo: ${regla.ejemplo}`,
      };
    }
  }

  return { ok: true, url: conProtocolo };
}

// Para react-hook-form: devuelve true o el mensaje de error
export const validarCampoUrl = (campo) => (valor) => {
  const resultado = validarUrlRed(campo, valor);
  return resultado.ok ? true : resultado.mensaje;
};
