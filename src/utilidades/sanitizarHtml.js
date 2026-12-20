import sanitizeHtml from "sanitize-html";

// Solo se permiten las etiquetas que genera el editor (Tiptap). Cualquier otra
// cosa (<script>, <img onerror=...>, estilos, enlaces peligrosos) se elimina.
const OPCIONES = {
  allowedTags: [
    "p",
    "br",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "strike",
    "h2",
    "h3",
    "ul",
    "ol",
    "li",
    "blockquote",
  ],
  allowedAttributes: {},
  disallowedTagsMode: "discard",
};

/**
 * Limpia el HTML del editor conservando el formato (negrita, listas, títulos...).
 * Devuelve "" si no tiene texto real (por ejemplo "<p></p>").
 */
export function sanitizarHtmlEditor(html, maximo = 5000) {
  if (typeof html !== "string") return "";

  let limpio = sanitizeHtml(html, OPCIONES).trim();

  const soloTexto = limpio
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
  if (!soloTexto) return "";

  if (limpio.length > maximo) {
    // Se vuelve a limpiar para cerrar las etiquetas que pudieran quedar cortadas
    limpio = sanitizeHtml(limpio.slice(0, maximo), OPCIONES).trim();
  }
  return limpio;
}
