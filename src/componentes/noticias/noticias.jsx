"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Detalles from "@/componentes/DetallesGenerales/Detalles";
import stylesNoticias from "../CSSComponentes/noticias.module.css";
import axios from "axios";
import { useCmsSocket } from "@/hooks/useCmsSocket";

const obtenerIdNoticia = (item) => {
  const valor = Number(item?.id_noticia ?? item?.id);
  return Number.isInteger(valor) && valor > 0 ? valor : null;
};

const formatearPrimerNombreYApellido = (item, nombreRespaldo = "") => {
  const rawNombre =
    typeof item?.nombre === "string" && item.nombre.trim()
      ? item.nombre.trim()
      : typeof item?.nombre_usuario === "string" && item.nombre_usuario.trim()
        ? item.nombre_usuario.trim()
        : typeof item?.autor === "string" && item.autor.trim()
          ? item.autor.trim()
          : typeof item?.nombreCompleto === "string" &&
              item.nombreCompleto.trim()
            ? item.nombreCompleto.trim()
            : "";

  const rawApellido =
    typeof item?.apellido === "string" && item.apellido.trim()
      ? item.apellido.trim()
      : typeof item?.apellido_usuario === "string" &&
          item.apellido_usuario.trim()
        ? item.apellido_usuario.trim()
        : "";

  if (rawNombre && rawApellido) {
    const primerNombre = rawNombre.split(/\s+/)[0];
    const primerApellido = rawApellido.split(/\s+/)[0];
    return `${primerNombre} ${primerApellido}`.trim();
  }

  const textoFuente =
    rawNombre ||
    rawApellido ||
    (typeof nombreRespaldo === "string" ? nombreRespaldo.trim() : "");

  if (!textoFuente) {
    return "Usuario";
  }

  const partes = textoFuente.split(/\s+/).filter(Boolean);
  if (partes.length === 1) {
    return partes[0];
  }
  if (partes.length >= 4) {
    return `${partes[0]} ${partes[2]}`;
  }
  return `${partes[0]} ${partes[1]}`;
};

const normalizarFoto = (valor, version = 0) => {
  if (typeof valor !== "string" || !valor.trim()) {
    return "/Imagenes/epigrafe73.png";
  }

  const limpia = valor.trim();
  if (/^https?:\/\//i.test(limpia) || limpia.startsWith("data:image/")) {
    return limpia;
  }

  const rutaConBarra = limpia.startsWith("/")
    ? limpia
    : `/FotosdePerfil/${limpia}`;

  const codificada = rutaConBarra
    .split("/")
    .map((segmento, idx) =>
      idx === 0 ? segmento : encodeURIComponent(segmento),
    )
    .join("/");

  return version > 0 ? `${codificada}?v=${version}` : codificada;
};

const normalizarLista = (valor) => {
  if (Array.isArray(valor)) {
    return valor.filter((item) => typeof item === "string" && item.trim());
  }
  if (typeof valor !== "string" || !valor.trim()) {
    return [];
  }
  const limpio = valor.trim();
  if (limpio.startsWith("[")) {
    try {
      const parsed = JSON.parse(limpio);
      if (Array.isArray(parsed)) {
        return parsed.filter((item) => typeof item === "string" && item.trim());
      }
    } catch {
      // Si no es JSON válido, se trata como cadena simple
    }
  }
  return [limpio];
};

const convertirEmbedYoutube = (url) => {
  if (typeof url !== "string") return "";
  if (url.includes("youtube.com/watch?v=")) {
    return url.replace("watch?v=", "embed/");
  }
  if (url.includes("youtu.be/")) {
    const id = url.split("youtu.be/")[1]?.split(/[?&]/)[0];
    return id ? `https://www.youtube.com/embed/${id}` : url;
  }
  return url;
};

const NoticiasPublicadas = ({
  noticia = [],
  nombreDeUsuario = "",
  usuario,
  enviandoBorrado,
}) => {
  const idsEliminadosRef = useRef(new Set());
  const [listaNoticias, setListaNoticias] = useState(() =>
    Array.isArray(noticia) ? noticia : [],
  );
  const [versionFotoPorPersona, setVersionFotoPorPersona] = useState({});

  useEffect(() => {
    const entrante = Array.isArray(noticia) ? noticia : [];
    const eliminados = idsEliminadosRef.current;

    setListaNoticias(
      entrante.filter((item) => {
        const idItem = obtenerIdNoticia(item);
        return idItem === null || !eliminados.has(idItem);
      }),
    );
  }, [noticia]);

  useCmsSocket((evento) => {
    if (!evento || typeof evento !== "object") return;

    if (evento.type === "noticia_eliminada") {
      const idEliminado = Number(evento.id_noticia ?? evento.idNoticia);
      if (!Number.isInteger(idEliminado) || idEliminado <= 0) return;

      idsEliminadosRef.current.add(idEliminado);
      setListaNoticias((prev) =>
        prev.filter((item) => obtenerIdNoticia(item) !== idEliminado),
      );
    }

    if (evento.type === "foto_perfil_actualizada") {
      const idPersona = Number(evento.id_persona ?? evento.idPersona);
      const nuevaFoto = evento.fotoPerfil ?? evento.foto_perfil;
      if (!Number.isInteger(idPersona) || idPersona <= 0 || !nuevaFoto) return;

      setVersionFotoPorPersona((prev) => ({
        ...prev,
        [idPersona]: (prev[idPersona] || 0) + 1,
      }));

      setListaNoticias((prev) =>
        prev.map((item) => {
          const autorId = Number(item?.id_persona ?? item?.idPersona);
          return autorId === idPersona
            ? { ...item, fotoPerfil: nuevaFoto, foto_perfil: nuevaFoto }
            : item;
        }),
      );
    }
  });

  const borrarNoticia = async (idNoticia) => {
    const idNum = Number(idNoticia);
    if (!Number.isInteger(idNum) || idNum <= 0) return;

    const estadoAnterior = listaNoticias;
    idsEliminadosRef.current.add(idNum);

    setListaNoticias((prev) =>
      prev.filter((item) => obtenerIdNoticia(item) !== idNum),
    );

    try {
      const respuestaBorrado = await axios.delete(`/API/noticias/${idNum}`);
      if (typeof enviandoBorrado === "const") {
        await enviandoBorrado(respuestaBorrado, idNum);
      }
    } catch (error) {
      idsEliminadosRef.current.delete(idNum);
      setListaNoticias(estadoAnterior);
      console.error(
        "Error al borrar la noticia:",
        error?.response?.status,
        error?.response?.data?.error || error.message,
      );
    }
  };

  if (!Array.isArray(listaNoticias) || listaNoticias.length === 0) {
    return null;
  }

  return (
    <>
      {listaNoticias.map((elementoNoticia, index) => {
        const idNoticiaActual = obtenerIdNoticia(elementoNoticia);
        const autorId = Number(
          elementoNoticia?.id_persona ?? elementoNoticia?.idPersona,
        );
        const rolUsuario = Number(usuario?.idRol ?? usuario?.id_rol);
        const puedeBorrar =
          Boolean(usuario) &&
          !Number.isNaN(rolUsuario) &&
          rolUsuario !== 2 &&
          rolUsuario !== 3;

        const nombreAutor = formatearPrimerNombreYApellido(
          elementoNoticia,
          nombreDeUsuario,
        );

        const version =
          Number.isInteger(autorId) && autorId > 0
            ? versionFotoPorPersona[autorId] || 0
            : 0;
        const srcFoto = normalizarFoto(
          elementoNoticia?.fotoPerfil ?? elementoNoticia?.foto_perfil,
          version,
        );

        const descripcion =
          elementoNoticia?.descripcion_noticia ??
          elementoNoticia?.mensaje ??
          "";

        const enlaces = normalizarLista(
          elementoNoticia?.enlace ?? elementoNoticia?.enlaces,
        );
        const imagenes = normalizarLista(
          elementoNoticia?.imagen ?? elementoNoticia?.imagenUrl,
        );
        const videos = normalizarLista(elementoNoticia?.video);
        const videosYoutube = normalizarLista(
          elementoNoticia?.urlVideo ?? elementoNoticia?.youtubeUrl,
        );

        const tieneMedia =
          imagenes.length > 0 || videos.length > 0 || videosYoutube.length > 0;

        return (
          <section
            key={idNoticiaActual ?? index}
            className={stylesNoticias.seccionPrincipal}
          >
            <section className={stylesNoticias.seccionGrid}>
              <section
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  width: "100%",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.5rem 0.75rem",
                  marginBottom: "0.85rem",
                  minWidth: 0,
                }}
              >
                <section
                  className={`${stylesNoticias.enlace} ${stylesNoticias.usuarioPerfil}`}
                  style={{
                    border: "none",
                    minHeight: "2.75rem",
                    height: "auto",
                    margin: 0,
                    padding: "0.25rem 0.5rem",
                    minWidth: 0,
                    maxWidth: "100%",
                    justifyContent: "flex-start",
                    alignItems: "center",
                    gap: "0.55rem",
                    cursor: "default",
                  }}
                >
                  <Image
                    className={stylesNoticias.imagenes}
                    width={36}
                    height={36}
                    style={{
                      width: "36px",
                      height: "36px",
                      aspectRatio: "1 / 1",
                      objectFit: "cover",
                      borderRadius: "999px",
                      flexShrink: 0,
                    }}
                    src={srcFoto}
                    alt={nombreAutor}
                    unoptimized
                  />
                  <span
                    style={{
                      minWidth: 0,
                      overflowWrap: "anywhere",
                      wordBreak: "break-word",
                      textAlign: "left",
                      lineHeight: 1.25,
                    }}
                  >
                    {nombreAutor}
                  </span>
                </section>

                {puedeBorrar && (
                  <button
                    type="button"
                    title="Eliminar Noticia"
                    className={`${stylesNoticias.enlace} ${stylesNoticias.seccionBorrar} ${stylesNoticias.usuarioPerfil}`}
                    style={{
                      border: "none",
                      minHeight: "2.35rem",
                      height: "auto",
                      margin: 0,
                      padding: "0.4rem 0.75rem",
                      display: "inline-flex",
                      flex: "0 1 auto",
                      minWidth: 0,
                      maxWidth: "100%",
                      justifyContent: "center",
                      alignItems: "center",
                      whiteSpace: "normal",
                      overflowWrap: "anywhere",
                      cursor: "pointer",
                    }}
                    onClick={() =>
                      borrarNoticia(
                        idNoticiaActual ?? elementoNoticia.id_noticia,
                      )
                    }
                  >
                    Eliminar
                  </button>
                )}
              </section>

              <section style={{ minWidth: 0, width: "100%" }}>
                {descripcion && <Detalles descripcion={descripcion} />}
                {enlaces.map((enlaceItem, idx) => (
                  <div
                    key={`${enlaceItem}-${idx}`}
                    style={{ minWidth: 0, overflowWrap: "anywhere" }}
                  >
                    <a
                      className={stylesNoticias.links}
                      href={enlaceItem}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        overflowWrap: "anywhere",
                        wordBreak: "break-word",
                      }}
                    >
                      {enlaceItem}
                    </a>
                  </div>
                ))}
              </section>

              {tieneMedia && (
                <section className={stylesNoticias.lineaPunteada} />
              )}

              <section
                className={stylesNoticias.seccionGridImagenes}
                style={{ minWidth: 0, width: "100%" }}
              >
                {imagenes.map((archivo, idx) => (
                  <section
                    key={`${archivo}-${idx}`}
                    style={{ minWidth: 0, width: "100%" }}
                  >
                    {archivo.toLowerCase().includes(".mp4") ? (
                      <video
                        className={stylesNoticias.imagen}
                        src={archivo}
                        style={{
                          width: "100%",
                          maxWidth: "100%",
                          height: "auto",
                          objectFit: "contain",
                          display: "block",
                        }}
                        controls
                      />
                    ) : (
                      <img
                        className={stylesNoticias.imagen}
                        src={archivo}
                        alt={`Adjunto de noticia ${idx + 1}`}
                        style={{
                          width: "100%",
                          maxWidth: "100%",
                          height: "auto",
                          objectFit: "cover",
                          display: "block",
                        }}
                      />
                    )}
                  </section>
                ))}

                {videos.map((archivoVideo, idx) => (
                  <section
                    key={`${archivoVideo}-${idx}`}
                    style={{ minWidth: 0, width: "100%" }}
                  >
                    <video
                      className={stylesNoticias.imagen}
                      src={archivoVideo}
                      style={{
                        width: "100%",
                        maxWidth: "100%",
                        height: "auto",
                        objectFit: "contain",
                        display: "block",
                      }}
                      controls
                    />
                  </section>
                ))}

                {videosYoutube.map((videoYoutube, idx) => (
                  <section
                    key={`${videoYoutube}-${idx}`}
                    style={{ minWidth: 0, width: "100%" }}
                  >
                    <iframe
                      style={{
                        width: "100%",
                        maxWidth: "100%",
                        aspectRatio: "16 / 9",
                        height: "auto",
                        border: 0,
                        display: "block",
                      }}
                      src={convertirEmbedYoutube(videoYoutube)}
                      title={`youtube-video-${idNoticiaActual ?? index}-${idx}`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className={stylesNoticias.imagen}
                    />
                  </section>
                ))}
              </section>
            </section>
          </section>
        );
      })}
    </>
  );
};

export default NoticiasPublicadas;
