"use client";

import Image from "next/image";
import Link from "next/link";
import Post from "@/componentes/post/post.jsx";
import NoticiasPublicadas from "@/componentes/noticias/noticias.jsx";
import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import "../CSS/aplicacion.css";
import { Tiptap } from "@/componentes/DetallesGenerales/TipTap";
import { useRouter } from "next/navigation";
import stylesNoticias from "../CSS/styles-noticias.module.css";
import useSWR, { mutate } from "swr";
import { useCmsSocket } from "@/hooks/useCmsSocket";

const fetcher = (url) => axios.get(url).then((res) => res.data);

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
            : typeof item?.nombreCompletoUsuario === "string" &&
                item.nombreCompletoUsuario.trim()
              ? item.nombreCompletoUsuario.trim()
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

const extraerMediaDesdeRutas = (rutas, urlsExternas, youtubeUrls) => {
  const listaRutas = Array.isArray(rutas)
    ? rutas.filter((item) => typeof item === "string" && item.trim().length > 0)
    : [];

  const primeraImagen =
    listaRutas.find((ruta) => !/\.(mp4|webm|ogg)(\?.*)?$/i.test(ruta)) ||
    (Array.isArray(urlsExternas) && urlsExternas.length > 0
      ? urlsExternas[0]
      : null);

  const primerVideo =
    listaRutas.find((ruta) => /\.(mp4|webm|ogg)(\?.*)?$/i.test(ruta)) || null;

  const primerUrlVideo =
    Array.isArray(youtubeUrls) && youtubeUrls.length > 0
      ? youtubeUrls[0]
      : null;

  return {
    imagen: primeraImagen,
    video: primerVideo,
    urlVideo: primerUrlVideo,
  };
};

const analizarContenidoEditor = (contenidoRaw) => {
  const contenidoActual = typeof contenidoRaw === "string" ? contenidoRaw : "";
  const textoPlano = contenidoActual.replace(/<[^>]*>/g, "").trim();

  const regexUrl = /(https?:\/\/[^\s]+)/g;
  const urlExtensions = /\.(jpeg|jpg|gif|png|bmp|webp)(\?.*)?$/i;
  const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.?be)\/.+$/;

  const urls = textoPlano.match(regexUrl) || [];
  const imagenUrl = [];
  const enlaces = [];
  const youtubeUrl = [];

  urls.forEach((url) => {
    if (urlExtensions.test(url)) {
      imagenUrl.push(url);
    } else if (youtubeRegex.test(url)) {
      youtubeUrl.push(url);
    } else {
      enlaces.push(url);
    }
  });

  const combinedRegex = new RegExp(
    `${regexUrl.source}|${urlExtensions.source}|${youtubeRegex.source}`,
    "gi",
  );
  const textoLimpio =
    contenidoActual.replace(combinedRegex, "").trim() || textoPlano;

  return {
    textoPlano,
    textoLimpio,
    imagenUrl,
    enlaces,
    youtubeUrl,
  };
};

const Noticias = () => {
  const enrutadorMaster = useRouter();
  const [post, setPost] = useState([]);
  const [noticia, setNoticia] = useState([]);
  const [nombreImagen, setNombreImagen] = useState("");
  const [imagen, setImagen] = useState([]);
  const [previewsPost, setPreviewsPost] = useState([]);
  const [interructor, setInterructor] = useState(true);
  const [imagenesPorExceso, setImagenesPorExceso] = useState(12);
  const [imagenesRuta, setImagenesRuta] = useState([]);
  const [temaActual, setTemaActual] = useState("claro");
  const [mensaje, setMensaje] = useState("");
  const [mensajeNoticia, setMensajeNoticia] = useState("");
  const [enviandoPost, setEnviandoPost] = useState(false);
  const [enviandoNoticia, setEnviandoNoticia] = useState(false);
  const [resetPostKey, setResetPostKey] = useState(0);
  const [resetNoticiaKey, setResetNoticiaKey] = useState(0);
  const [versionFotoPorPersona, setVersionFotoPorPersona] = useState({});

  const [imagenNoticia, setImagenNoticia] = useState([]);
  const [previewsNoticia, setPreviewsNoticia] = useState([]);
  const [nombreImagenNoticia, setNombreImagenNoticia] = useState("");
  const [imagenRutaNoticia, setImagenRutaNoticia] = useState([]);
  const [interructorNoticia, setInterructorNoticia] = useState(true);
  const [imagenesPorExcesoNoticias, setImagenesPorExcesoNoticias] =
    useState(12);

  useEffect(() => {
    const consultaModoOscuro = window.matchMedia(
      "(prefers-color-scheme: dark)",
    );

    const manejarCambioDeTema = (event) => {
      const modoOscuro = event.matches;
      document.body.classList.toggle("modo-oscuro", modoOscuro);
      setTemaActual(modoOscuro ? "oscuro" : "claro");
    };

    manejarCambioDeTema(consultaModoOscuro);
    consultaModoOscuro.addEventListener("change", manejarCambioDeTema);

    return () => {
      consultaModoOscuro.removeEventListener("change", manejarCambioDeTema);
    };
  }, []);

  useEffect(() => {
    const urls = imagen.map((archivo) => ({
      url: URL.createObjectURL(archivo),
      isVideo: archivo.name.toLowerCase().endsWith(".mp4"),
    }));
    setPreviewsPost(urls);
    return () => {
      urls.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [imagen]);

  useEffect(() => {
    const urls = imagenNoticia.map((archivo) => ({
      url: URL.createObjectURL(archivo),
      isVideo: archivo.name.toLowerCase().endsWith(".mp4"),
    }));
    setPreviewsNoticia(urls);
    return () => {
      urls.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [imagenNoticia]);

  const agregarImagenNoticia = async (event) => {
    const archivos = event.target.files;
    if (!archivos || archivos.length === 0) return;

    try {
      const archivosRecorridos = Array.from(archivos);
      const nuevasImagenes = [...imagenNoticia, ...archivosRecorridos];
      const imagenesRestantes = nuevasImagenes.slice(0, 12);
      setImagenesPorExcesoNoticias(12 - imagenesRestantes.length);

      const nombres = imagenesRestantes.map((archivo) => archivo.name);

      const formData = new FormData();
      imagenesRestantes.forEach((file) => {
        formData.append("imagenesNoticias", file);
      });

      const respuesta = await axios.post("/API/ImagenYVideo", formData);

      const { rutasImagenesNoticias } = respuesta.data || {};
      setNombreImagenNoticia(nombres.join(", "));
      setImagenNoticia(imagenesRestantes);
      setImagenRutaNoticia(
        Array.isArray(rutasImagenesNoticias) ? rutasImagenesNoticias : [],
      );
      setInterructorNoticia(false);
    } catch (error) {
      console.error(
        "Error al subir archivos de noticia:",
        error?.response?.status,
        error?.response?.data?.error || error.message,
      );
    } finally {
      event.target.value = "";
    }
  };

  const agregarArchivo = async (event) => {
    const archivos = event.target.files;
    if (!archivos || archivos.length === 0) return;

    try {
      const archivosRecorridos = Array.from(archivos);
      const nuevasImagenes = [...imagen, ...archivosRecorridos];
      const imagenesRestantes = nuevasImagenes.slice(0, 12);
      setImagenesPorExceso(12 - imagenesRestantes.length);

      const nombres = imagenesRestantes.map((archivo) => archivo.name);

      const formData = new FormData();
      imagenesRestantes.forEach((file) => {
        formData.append("imagenes", file);
      });

      const respuesta = await axios.post("/API/ImagenYVideo", formData);

      const { rutasImagenes } = respuesta.data || {};
      setNombreImagen(nombres.join(", "));
      setImagen(imagenesRestantes);
      setImagenesRuta(Array.isArray(rutasImagenes) ? rutasImagenes : []);
      setInterructor(false);
    } catch (error) {
      console.error(
        "Error al subir archivos:",
        error?.response?.status,
        error?.response?.data?.error || error.message,
      );
    } finally {
      event.target.value = "";
    }
  };

  const [usuario, setUsuario] = useState(null);
  const [perfilCerrado, setPerfilCerrado] = useState(false);

  const obtenerPerfil = useCallback(async () => {
    if (perfilCerrado) return;
    try {
      const respuesta = await axios.get("/API/perfil");
      setUsuario(respuesta.data?.sesionUsuario ?? null);
    } catch (error) {
      console.error(
        "Error al obtener perfil:",
        error?.response?.status,
        error?.response?.data?.error || error.message,
      );
    }
  }, [perfilCerrado]);

  useEffect(() => {
    obtenerPerfil();
  }, [obtenerPerfil]);

  useCmsSocket((evento) => {
    if (!evento || typeof evento !== "object") return;

    if (evento.type === "foto_perfil_actualizada") {
      const idPersona = Number(evento.id_persona ?? evento.idPersona);
      const nuevaFoto = evento.fotoPerfil ?? evento.foto_perfil;
      if (!Number.isInteger(idPersona) || idPersona <= 0 || !nuevaFoto) return;

      setVersionFotoPorPersona((prev) => ({
        ...prev,
        [idPersona]: (prev[idPersona] || 0) + 1,
      }));

      setPost((prev) =>
        prev.map((item) =>
          Number(item.id_persona) === idPersona
            ? { ...item, fotoPerfil: nuevaFoto, foto_perfil: nuevaFoto }
            : item,
        ),
      );

      mutate("/API/publicaciones");

      setUsuario((prev) => {
        if (!prev) return prev;
        const userId = Number(prev?.idPersona ?? prev?.id_persona);
        if (userId === idPersona) {
          return { ...prev, fotoPerfil: nuevaFoto, foto_perfil: nuevaFoto };
        }
        return prev;
      });
    }
  });

  const cerrarPerfil = async () => {
    try {
      await axios.get("/API/cerrarPerfil");
      setPerfilCerrado(true);
      setUsuario(null);
      enrutadorMaster.push("/");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  const enviarNoticia = async (e) => {
    if (e?.preventDefault) e.preventDefault();

    const { textoPlano, textoLimpio, imagenUrl, enlaces, youtubeUrl } =
      analizarContenidoEditor(mensajeNoticia);

    const tieneMediaNoticia =
      imagenNoticia.length > 0 ||
      imagenRutaNoticia.length > 0 ||
      imagenUrl.length > 0 ||
      youtubeUrl.length > 0 ||
      enlaces.length > 0;

    if (!textoPlano && !tieneMediaNoticia) {
      return;
    }

    const media = extraerMediaDesdeRutas(
      imagenRutaNoticia,
      imagenUrl,
      youtubeUrl,
    );

    try {
      setEnviandoNoticia(true);
      const payload = {
        descripcion_noticia: textoPlano ? textoLimpio : "",
        fecha: new Date().toISOString().slice(0, 10),
        enlace: enlaces[0] || null,
        imagen: media.imagen,
        video: media.video,
        urlVideo: media.urlVideo,
      };

      await axios.post("/API/noticias", payload);
      await mutate("/API/noticias");

      setNombreImagenNoticia("");
      setImagenNoticia([]);
      setMensajeNoticia("");
      setImagenRutaNoticia([]);
      setImagenesPorExcesoNoticias(12);
      setInterructorNoticia(true);
      setResetNoticiaKey((prev) => prev + 1);
    } catch (error) {
      console.error(
        "Error al enviar la noticia:",
        error?.response?.status,
        error?.response?.data?.error || error.message,
      );
    } finally {
      setEnviandoNoticia(false);
    }
  };

  const enviarPost = async (e) => {
    if (e?.preventDefault) e.preventDefault();

    const { textoPlano, textoLimpio, imagenUrl, enlaces, youtubeUrl } =
      analizarContenidoEditor(mensaje);

    const tieneMediaPost =
      imagen.length > 0 ||
      imagenesRuta.length > 0 ||
      imagenUrl.length > 0 ||
      youtubeUrl.length > 0 ||
      enlaces.length > 0;

    if (!textoPlano && !tieneMediaPost) {
      return;
    }

    const media = extraerMediaDesdeRutas(imagenesRuta, imagenUrl, youtubeUrl);

    try {
      setEnviandoPost(true);
      const payload = {
        descripcion_publicacion: textoPlano ? textoLimpio : "",
        fecha: new Date().toISOString().slice(0, 10),
        enlace: enlaces[0] || null,
        imagen: media.imagen,
        video: media.video,
        urlVideo: media.urlVideo,
      };

      await axios.post("/API/publicaciones", payload);
      await mutate("/API/publicaciones");

      setNombreImagen("");
      setImagen([]);
      setMensaje("");
      setImagenesRuta([]);
      setImagenesPorExceso(12);
      setInterructor(true);
      setResetPostKey((prev) => prev + 1);
    } catch (error) {
      console.error(
        "Error al enviar la publicación:",
        error?.response?.status,
        error?.response?.data?.error || error.message,
      );
    } finally {
      setEnviandoPost(false);
    }
  };

  const [nombreDeUsuario, setNombreDeUsuario] = useState("");
  useEffect(() => {
    if (!usuario) {
      setNombreDeUsuario("");
      return;
    }
    setNombreDeUsuario(formatearPrimerNombreYApellido(usuario));
  }, [usuario]);

  const actualizadorPublicacion = (enviandoBorrado, idBorrado) => {
    if (idBorrado) {
      setPost((prev) =>
        prev.filter(
          (item) =>
            Number(item.id_publicacion ?? item.id) !== Number(idBorrado),
        ),
      );
    }
    mutate("/API/publicaciones");
  };

  const { data: posters } = useSWR("/API/publicaciones", fetcher);

  useEffect(() => {
    if (!Array.isArray(posters)) return;
    const ordenados = [...posters].sort(
      (a, b) => b.id_publicacion - a.id_publicacion,
    );
    setPost(ordenados);
  }, [posters]);

  const actualizadorNoticia = (enviandoBorrado, idBorrado) => {
    if (idBorrado) {
      setNoticia((prev) =>
        prev.filter(
          (item) => Number(item.id_noticia ?? item.id) !== Number(idBorrado),
        ),
      );
    }
    mutate("/API/noticias");
  };

  const { data: noticiasActual } = useSWR("/API/noticias", fetcher);

  useEffect(() => {
    if (!Array.isArray(noticiasActual)) return;
    const ordenadas = [...noticiasActual].sort(
      (a, b) => b.id_noticia - a.id_noticia,
    );
    setNoticia(ordenadas);
  }, [noticiasActual]);

  const textoSinEtiquetas =
    typeof mensaje === "string" ? mensaje.replace(/<[^>]*>/g, "").trim() : "";
  const tieneArchivosPost =
    imagen.length > 0 || imagenesRuta.length > 0 || !interructor;
  const puedeEnviarPost =
    !enviandoPost && (textoSinEtiquetas.length > 0 || tieneArchivosPost);

  const textoNoticiaSinEtiquetas =
    typeof mensajeNoticia === "string"
      ? mensajeNoticia.replace(/<[^>]*>/g, "").trim()
      : "";
  const tieneArchivosNoticia =
    imagenNoticia.length > 0 ||
    imagenRutaNoticia.length > 0 ||
    !interructorNoticia;
  const puedeEnviarNoticia =
    !enviandoNoticia &&
    (textoNoticiaSinEtiquetas.length > 0 || tieneArchivosNoticia);

  const puedePublicarNoticias =
    usuario !== null && usuario?.idRol !== 2 && usuario?.idRol !== 3;

  const idUsuarioActual = Number(usuario?.idPersona ?? usuario?.id_persona);
  const versionUsuario =
    Number.isInteger(idUsuarioActual) && idUsuarioActual > 0
      ? versionFotoPorPersona[idUsuarioActual] || 0
      : 0;
  const srcAvatarUsuario = normalizarFoto(
    usuario?.fotoPerfil ?? usuario?.foto_perfil,
    versionUsuario,
  );

  useEffect(() => {
    if (post.length > 0 || noticia.length > 0) {
      document.body.style.overflow = "auto";
    } else {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [post.length, noticia.length]);

  return (
    <section className={stylesNoticias.contenedorGeneral}>
      <header className={stylesNoticias.header}>
        <Link className={stylesNoticias.enlaceNormal} href="/">
          <h1 className={stylesNoticias.tituloHeader}>EpíComputers</h1>
        </Link>

        <section className={stylesNoticias.seccionEnlace}>
          {usuario ? (
            <>
              <Link
                className={`${stylesNoticias.enlace} ${stylesNoticias.usuarioPerfil}`}
                href="/perfil"
              >
                <Image
                  className={stylesNoticias.imagenes}
                  width={36}
                  height={36}
                  src={srcAvatarUsuario}
                  alt={nombreDeUsuario || "Imagen de Perfil Por Defecto"}
                  unoptimized
                />
                <section className={stylesNoticias.usuarioDatos}>
                  <span>{nombreDeUsuario}</span>
                  <span className={stylesNoticias.usuarioCorreo}>
                    {usuario.correoElectronicoDeUsuario}
                  </span>
                </section>
              </Link>
              <button
                type="button"
                className={`${stylesNoticias.enlace} ${stylesNoticias.usuarioPerfil}`}
                onClick={cerrarPerfil}
              >
                Cerrar Sesión
              </button>
            </>
          ) : (
            <>
              <Link className={stylesNoticias.enlace} href="/iniciar_sesion">
                Iniciar Sesión
              </Link>
              <Link className={stylesNoticias.enlace} href="/registro">
                Registrarse
              </Link>
            </>
          )}
        </section>
      </header>

      <main className={stylesNoticias.mainPrincipal}>
        <section className={stylesNoticias.main}>
          <section className={stylesNoticias.barraLateralIzquierda}>
            <section className={stylesNoticias.seccionSecundaria}>
              <h2 className={stylesNoticias.tituloIndice}>Índice</h2>
            </section>

            <section className={stylesNoticias.seccionSecundaria}>
              <section className={stylesNoticias.seccionAjustes}>
                <section className={stylesNoticias.seccionFlex}>
                  <nav
                    aria-label="Secciones de navegación"
                    className={stylesNoticias.seccionEnlaceAumentada}
                  >
                    <Link
                      className={`${stylesNoticias.enlace} ${stylesNoticias.enlaceIndice}`}
                      href="/"
                    >
                      Página Principal
                    </Link>
                    <Link
                      className={`${stylesNoticias.enlace} ${stylesNoticias.enlaceIndice} ${stylesNoticias.enlaceActivo}`}
                      href="/noticias"
                    >
                      Noticias
                    </Link>
                    <Link
                      className={`${stylesNoticias.enlace} ${stylesNoticias.enlaceIndice}`}
                      href="/sobre_nosotros"
                    >
                      Sobre Nosotros
                    </Link>
                    <Link
                      className={`${stylesNoticias.enlace} ${stylesNoticias.enlaceIndice}`}
                      href="/contactanos"
                    >
                      Contáctanos
                    </Link>
                  </nav>
                </section>
              </section>
            </section>
          </section>

          <section className={stylesNoticias.seccionCentral}>
            <section className={stylesNoticias.seccionPrincipal}>
              {usuario ? (
                <section className={stylesNoticias.seccionGrid}>
                  <h2
                    className={`${stylesNoticias.tituloSeccion} ${
                      usuario ? stylesNoticias.logueado : ""
                    }`.trim()}
                  >
                    Publica Algo...
                  </h2>

                  <section className={stylesNoticias.seccionPost}>
                    <form
                      className={stylesNoticias.formulario}
                      onSubmit={enviarPost}
                    >
                      <section className={stylesNoticias.editorContenedor}>
                        <Tiptap
                          resetKey={resetPostKey}
                          setDescription={setMensaje}
                        />
                      </section>

                      <button
                        disabled={!puedeEnviarPost}
                        className={`${stylesNoticias.enlace} ${stylesNoticias.botonEnviar}  ${stylesNoticias.botonCompleto}`}
                        type="submit"
                      >
                        {enviandoPost ? "Enviando..." : "Enviar"}
                      </button>
                    </form>

                    {previewsPost.length > 0 && (
                      <>
                        <section className={stylesNoticias.lineaPunteada} />
                        <section className={stylesNoticias.seccionGridImagenes}>
                          {previewsPost.map((item, index) => (
                            <section
                              key={`${item.url}-${index}`}
                              className={stylesNoticias.imagen}
                            >
                              {item.isVideo ? (
                                <video
                                  className={stylesNoticias.medioPreview}
                                  src={item.url}
                                  controls
                                />
                              ) : (
                                <img
                                  className={stylesNoticias.medioPreview}
                                  alt={`Vista previa ${index + 1}`}
                                  src={item.url}
                                />
                              )}
                            </section>
                          ))}
                        </section>

                        <section
                          className={stylesNoticias.seccionImagenAdvertencia}
                        >
                          <p className={stylesNoticias.parrafoImagen}>
                            Solo Se Puede Agregar 12 Archivos
                          </p>
                          <p
                            className={
                              imagenesPorExceso === 0
                                ? stylesNoticias.parrafoAdvertencia
                                : stylesNoticias.parrafoImagen
                            }
                          >
                            Puede Agregar:{" "}
                            {imagenesPorExceso < 10
                              ? `0${imagenesPorExceso}`
                              : imagenesPorExceso}{" "}
                            Archivos Más
                          </p>
                        </section>
                      </>
                    )}
                  </section>

                  <section className={stylesNoticias.lineaPunteada} />

                  <section className={stylesNoticias.seccionElementos}>
                    <section className={stylesNoticias.item}>
                      <label
                        className={stylesNoticias.inputFile}
                        htmlFor="imagen"
                      />
                      <input
                        id="imagen"
                        multiple
                        accept=".png, .mp4, .gif, .apng, .jpg, .jpeg"
                        onChange={agregarArchivo}
                        type="file"
                      />
                      <Image
                        width={18}
                        height={20}
                        src={
                          temaActual !== "oscuro"
                            ? "/plus-solid-white.svg"
                            : "/plus-solid-black.svg"
                        }
                        alt="Agregar Archivo"
                      />
                      <p className={stylesNoticias.tituloAgregar}>
                        Agregar Archivo
                      </p>
                    </section>
                  </section>
                </section>
              ) : (
                <section className={stylesNoticias.seccionGrid}>
                  <h2 className={stylesNoticias.tituloSeccion}>
                    Inicie Sesión o Regístrese Para Hacer Publicaciones
                  </h2>
                </section>
              )}
            </section>

            {post.length > 0 ? (
              <section className={stylesNoticias.bloqueFeed}>
                <Post
                  post={post}
                  nombreDeUsuario={nombreDeUsuario}
                  usuario={usuario}
                  enviandoBorrado={actualizadorPublicacion}
                />
              </section>
            ) : (
              <section className={stylesNoticias.seccionGrid}>
                <h2 className={stylesNoticias.tituloSeccion}>
                  Sin Publicaciones.
                </h2>
              </section>
            )}
          </section>

          <section className={stylesNoticias.barraLateralDerecha}>
            <section className={stylesNoticias.seccionSecundaria}>
              <section className={stylesNoticias.seccionAjustes}>
                <h2 className={stylesNoticias.tituloIndice}>Noticias</h2>
              </section>
            </section>

            <section className={stylesNoticias.seccionSecundaria}>
              <section className={stylesNoticias.seccionAjustes}>
                <section className={stylesNoticias.seccionFlex}>
                  {puedePublicarNoticias ? (
                    <section className={stylesNoticias.seccionGrid}>
                      <h3 className={stylesNoticias.tituloNoticiaLateral}>
                        Publicar Noticias
                      </h3>

                      <section className={stylesNoticias.seccionPost}>
                        <form
                          className={stylesNoticias.formularioColumna}
                          onSubmit={enviarNoticia}
                        >
                          <section className={stylesNoticias.editorContenedor}>
                            <Tiptap
                              resetKey={resetNoticiaKey}
                              setDescription={setMensajeNoticia}
                            />
                          </section>

                          <button
                            disabled={!puedeEnviarNoticia}
                            className={`${stylesNoticias.enlace} ${stylesNoticias.botonEnviar} ${stylesNoticias.botonCompleto}`}
                            type="submit"
                          >
                            {enviandoNoticia
                              ? "Publicando..."
                              : "Publicar Noticia"}
                          </button>
                        </form>

                        {previewsNoticia.length > 0 && (
                          <>
                            <section className={stylesNoticias.lineaPunteada} />
                            <section
                              className={stylesNoticias.seccionGridImagenes}
                            >
                              {previewsNoticia.map((item, index) => (
                                <section
                                  key={`${item.url}-${index}`}
                                  className={stylesNoticias.imagen}
                                >
                                  {item.isVideo ? (
                                    <video
                                      className={stylesNoticias.medioPreview}
                                      src={item.url}
                                      controls
                                    />
                                  ) : (
                                    <img
                                      className={stylesNoticias.medioPreview}
                                      alt={`Vista previa noticia ${index + 1}`}
                                      src={item.url}
                                    />
                                  )}
                                </section>
                              ))}
                            </section>

                            <section
                              className={
                                stylesNoticias.seccionImagenAdvertencia
                              }
                            >
                              <p className={stylesNoticias.parrafoImagen}>
                                Solo Se Puede Agregar 12 Archivos
                              </p>
                              <p
                                className={
                                  imagenesPorExcesoNoticias === 0
                                    ? stylesNoticias.parrafoAdvertencia
                                    : stylesNoticias.parrafoImagen
                                }
                              >
                                Puede Agregar:{" "}
                                {imagenesPorExcesoNoticias < 10
                                  ? `0${imagenesPorExcesoNoticias}`
                                  : imagenesPorExcesoNoticias}{" "}
                                Archivos Más
                              </p>
                            </section>
                          </>
                        )}
                      </section>

                      <section className={stylesNoticias.lineaPunteada} />

                      <section className={stylesNoticias.seccionElementos}>
                        <section className={stylesNoticias.item}>
                          <label
                            className={stylesNoticias.inputFile}
                            htmlFor="imagenNoticia"
                          />
                          <input
                            id="imagenNoticia"
                            multiple
                            accept=".png, .mp4, .gif, .apng, .jpg, .jpeg"
                            onChange={agregarImagenNoticia}
                            type="file"
                          />
                          <Image
                            width={18}
                            height={20}
                            src={
                              temaActual !== "oscuro"
                                ? "/plus-solid-white.svg"
                                : "/plus-solid-black.svg"
                            }
                            alt="Agregar Archivo"
                          />
                          <h4 className={stylesNoticias.tituloAgregar}>
                            Agregar Archivo
                          </h4>
                        </section>
                      </section>
                    </section>
                  ) : (
                    noticia.length === 0 && (
                      <h3 className={stylesNoticias.mensajeVacio}>
                        Aún No Hay Noticias Disponibles.
                      </h3>
                    )
                  )}
                </section>
              </section>
              {noticia.length > 0 && (
                <section
                  className={stylesNoticias.listaNoticiasScroll}
                  style={{
                    marginTop:
                      puedePublicarNoticias &&
                      (noticia.length > 0 || previewsNoticia.length > 0)
                        ? "1rem"
                        : "0",
                  }}
                >
                  <NoticiasPublicadas
                    noticia={noticia}
                    usuario={usuario}
                    enviandoBorrado={actualizadorNoticia}
                  />
                </section>
              )}
            </section>
          </section>
        </section>
      </main>
    </section>
  );
};

export default Noticias;
