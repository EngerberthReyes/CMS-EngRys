"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Detalles from "@/componentes/DetallesGenerales/Detalles";
import stylesPost from "../CSSComponentes/post.module.css";
import axios from "axios";
import { useCmsSocket } from "@/hooks/useCmsSocket";

const obtenerIdPublicacion = (item) => {
  const valor = Number(item?.id_publicacion ?? item?.id);
  return Number.isInteger(valor) && valor > 0 ? valor : null;
};

const formatearPrimerNombreYApellido = (elementoPost, respaldo = "") => {
  const rawNombre =
    typeof elementoPost?.nombre === "string" && elementoPost.nombre.trim()
      ? elementoPost.nombre.trim()
      : typeof elementoPost?.nombre_usuario === "string" &&
          elementoPost.nombre_usuario.trim()
        ? elementoPost.nombre_usuario.trim()
        : "";

  const rawApellido =
    typeof elementoPost?.apellido === "string" && elementoPost.apellido.trim()
      ? elementoPost.apellido.trim()
      : typeof elementoPost?.apellido_usuario === "string" &&
          elementoPost.apellido_usuario.trim()
        ? elementoPost.apellido_usuario.trim()
        : "";

  if (rawNombre && rawApellido) {
    const primerNombre = rawNombre.split(/\s+/)[0];
    const primerApellido = rawApellido.split(/\s+/)[0];
    return `${primerNombre} ${primerApellido}`.trim();
  }

  const texto =
    rawNombre ||
    rawApellido ||
    (typeof elementoPost?.autor === "string" && elementoPost.autor.trim()) ||
    (typeof elementoPost?.nombreCompleto === "string" &&
      elementoPost.nombreCompleto.trim()) ||
    (typeof elementoPost?.nombreCompletoUsuario === "string" &&
      elementoPost.nombreCompletoUsuario.trim()) ||
    (typeof respaldo === "string" ? respaldo.trim() : "");

  if (!texto) return "Usuario";

  const partes = texto.split(/\s+/).filter(Boolean);
  if (partes.length === 1) return partes[0];
  if (partes.length >= 4) return `${partes[0]} ${partes[2]}`;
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

const extraerListaUrls = (valor) => {
  if (Array.isArray(valor)) {
    return valor.filter((item) => typeof item === "string" && item.trim());
  }
  if (typeof valor !== "string" || !valor.trim()) {
    return [];
  }
  const texto = valor.trim();
  if (texto.startsWith("[")) {
    try {
      const parsed = JSON.parse(texto);
      if (Array.isArray(parsed)) {
        return parsed.filter((item) => typeof item === "string" && item.trim());
      }
    } catch {
      // Si no es JSON válido, se trata como una única URL/ruta
    }
  }
  return [texto];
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

const Post = ({ post = [], usuario, enviandoBorrado }) => {
  const idsEliminadosRef = useRef(new Set());
  const [listaPosts, setListaPosts] = useState(() =>
    Array.isArray(post) ? post : [],
  );
  const [versionFotoPorPersona, setVersionFotoPorPersona] = useState({});

  useEffect(() => {
    const entrante = Array.isArray(post) ? post : [];
    const eliminados = idsEliminadosRef.current;

    setListaPosts(
      entrante.filter((item) => {
        const idItem = obtenerIdPublicacion(item);
        return idItem === null || !eliminados.has(idItem);
      }),
    );
  }, [post]);

  useCmsSocket((evento) => {
    if (!evento || typeof evento !== "object") return;

    if (evento.type === "publicacion_creada" && evento.publicacion) {
      const nueva = evento.publicacion;
      const idNueva = obtenerIdPublicacion(nueva);
      if (idNueva !== null && idsEliminadosRef.current.has(idNueva)) {
        return;
      }

      setListaPosts((prev) => {
        if (
          idNueva !== null &&
          prev.some((item) => obtenerIdPublicacion(item) === idNueva)
        ) {
          return prev;
        }
        return [nueva, ...prev];
      });
    }

    if (evento.type === "publicacion_eliminada") {
      const idEliminado = Number(evento.id_publicacion ?? evento.idPublicacion);
      if (!Number.isInteger(idEliminado) || idEliminado <= 0) return;

      idsEliminadosRef.current.add(idEliminado);
      setListaPosts((prev) =>
        prev.filter((item) => obtenerIdPublicacion(item) !== idEliminado),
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

      setListaPosts((prev) =>
        prev.map((item) => {
          const autorId = Number(item?.id_persona ?? item?.idPersona);
          return autorId === idPersona
            ? { ...item, fotoPerfil: nuevaFoto, foto_perfil: nuevaFoto }
            : item;
        }),
      );
    }
  });

  const borrarPublicacion = async (idPublicacion) => {
    const idNum = Number(idPublicacion);
    if (!Number.isInteger(idNum) || idNum <= 0) return;

    const estadoAnterior = listaPosts;
    idsEliminadosRef.current.add(idNum);

    setListaPosts((prev) =>
      prev.filter((item) => obtenerIdPublicacion(item) !== idNum),
    );

    try {
      const respuestaBorrado = await axios.delete(
        `/API/publicaciones/${idNum}`,
      );
      if (typeof enviandoBorrado === "const") {
        await enviandoBorrado(respuestaBorrado, idNum);
      }
    } catch (error) {
      idsEliminadosRef.current.delete(idNum);
      setListaPosts(estadoAnterior);
      console.error(
        "Error al borrar la publicación:",
        error?.response?.status,
        error?.response?.data?.error || error.message,
      );
    }
  };

  if (!Array.isArray(listaPosts) || listaPosts.length === 0) {
    return null;
  }

  return (
    <>
      {listaPosts.map((elementoPost, index) => {
        const idPostActual = obtenerIdPublicacion(elementoPost);
        const idAutor = Number(
          elementoPost?.id_persona ?? elementoPost?.idPersona,
        );
        const idUsuarioActual = Number(
          usuario?.idPersona ?? usuario?.id_persona,
        );
        const rolUsuario = Number(usuario?.idRol ?? usuario?.id_rol);

        const puedeBorrar =
          Boolean(usuario) &&
          (rolUsuario === 1 ||
            (Number.isInteger(idAutor) &&
              idAutor > 0 &&
              idAutor === idUsuarioActual));

        const nombreAutor = formatearPrimerNombreYApellido(elementoPost);

        const version =
          Number.isInteger(idAutor) && idAutor > 0
            ? versionFotoPorPersona[idAutor] || 0
            : 0;
        const srcFoto = normalizarFoto(
          elementoPost?.fotoPerfil || elementoPost?.foto_perfil,
          version,
        );

        const descripcion =
          elementoPost?.descripcion_publicacion ?? elementoPost?.mensaje ?? "";

        const enlaces = extraerListaUrls(
          elementoPost?.enlace ?? elementoPost?.enlaces,
        );
        const imagenes = extraerListaUrls(
          elementoPost?.imagen ?? elementoPost?.imagenUrl,
        );
        const videos = extraerListaUrls(elementoPost?.video);
        const videosYoutube = extraerListaUrls(
          elementoPost?.urlVideo ?? elementoPost?.youtubeUrl,
        );

        const tieneMedia =
          imagenes.length > 0 || videos.length > 0 || videosYoutube.length > 0;

        return (
          <section
            key={idPostActual ?? index}
            className={stylesPost.seccionPrincipal}
          >
            <section className={stylesPost.seccionGrid}>
              <section
                style={{
                  display: "flex",
                  width: "100%",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.75rem",
                }}
              >
                <section
                  className={`${stylesPost.enlace} ${stylesPost.usuarioPerfil}`}
                  style={{
                    border: "none",
                    wordBreak: "keep-all",
                    height: "4rem",
                    margin: "0 0 1rem 0",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    cursor: "default",
                  }}
                >
                  <Image
                    className={stylesPost.imagenes}
                    width={35}
                    height={35}
                    style={{ objectFit: "cover" }}
                    src={srcFoto}
                    alt={nombreAutor}
                    unoptimized
                  />
                  <section style={{ wordBreak: "keep-all" }}>
                    <section>{nombreAutor}</section>
                  </section>
                </section>

                {puedeBorrar && (
                  <section
                    className={`${stylesPost.enlace} ${stylesPost.seccionBorrar} ${stylesPost.usuarioPerfil}`}
                    style={{
                      border: "none",
                      wordBreak: "keep-all",
                      margin: "0 0 1rem 0",
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      cursor: "pointer",
                    }}
                    onClick={() =>
                      borrarPublicacion(
                        idPostActual ?? elementoPost.id_publicacion,
                      )
                    }
                  >
                    <section style={{ wordBreak: "keep-all" }}>
                      <section>Eliminar Publicación</section>
                    </section>
                  </section>
                )}
              </section>

              <section>
                {descripcion && <Detalles Descripcion={descripcion} />}
                {enlaces.map((enlaceItem, idx) => (
                  <div key={`${enlaceItem}-${idx}`}>
                    <a
                      className={stylesPost.links}
                      href={enlaceItem}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {enlaceItem}
                    </a>
                  </div>
                ))}
              </section>

              {tieneMedia && <section className={stylesPost.lineaPunteada} />}

              <section className={stylesPost.seccionGridImagenes}>
                {imagenes.map((archivo, idx) => (
                  <section key={`${archivo}-${idx}`}>
                    {archivo.toLowerCase().includes(".mp4") ? (
                      <video
                        className={stylesPost.imagen}
                        src={archivo}
                        style={{ objectFit: "contain" }}
                        controls
                      />
                    ) : (
                      <img
                        className={stylesPost.imagen}
                        src={archivo}
                        alt={`Adjunto de publicación ${idx + 1}`}
                      />
                    )}
                  </section>
                ))}

                {videos.map((archivoVideo, idx) => (
                  <section key={`${archivoVideo}-${idx}`}>
                    <video
                      className={stylesPost.imagen}
                      src={archivoVideo}
                      style={{ objectFit: "contain" }}
                      controls
                    />
                  </section>
                ))}

                {videosYoutube.map((videoYoutube, idx) => (
                  <section key={`${videoYoutube}-${idx}`}>
                    <iframe
                      style={{ width: "100%", aspectRatio: "16 / 9" }}
                      src={convertirEmbedYoutube(videoYoutube)}
                      title={`youtube-video-${idPostActual ?? index}-${idx}`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className={stylesPost.imagen}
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

export default Post;
