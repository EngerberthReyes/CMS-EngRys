import sanitizeHtml from "sanitize-html";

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

export const sanitizarHtmlEditor = (html, maximo = 5000) => {
  if (typeof html !== "string") return "";

  let limpio = sanitizeHtml(html, OPCIONES).trim();

  const soloTexto = limpio
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
  if (!soloTexto) return "";

  if (limpio.length > maximo) {
    limpio = sanitizeHtml(limpio.slice(0, maximo), OPCIONES).trim();
  }
  return limpio;
};
