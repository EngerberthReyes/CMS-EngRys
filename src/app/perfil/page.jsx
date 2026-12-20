"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import axios from "axios";
import "../CSS/aplicacion.css";
import stylesPerfil from "../CSS/styles-perfil.module.css";
import { useRouter } from "next/navigation";
import Detalles from "@/componentes/DetallesGenerales/Detalles";
import { Tiptap } from "@/componentes/DetallesGenerales/TipTap";
import { validarUrlRed, validarCampoUrl } from "@/utilidades/validarUrlRed";

const MESES_PERFIL = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const CAMPOS_PERFIL = {
  nombreCompletoUsuario: "Nombre Completo",
  cedula: "Cédula",
  correoElectronicoDeUsuario: "Correo Electrónico",
  fechaNacimiento: "Fecha de Nacimiento",
  claveDesencriptada: "Contraseña",
  nacional: "Nacionalidad",
  genero: "Sexo",
  nombrePais: "País",
  nombreEstado: "Estado",
  nombreCiudad: "Ciudad",
  nombreMunicipio: "Municipio",
  nombreParroquia: "Parroquia",
  numeroCodigoPostal: "Código Postal",
  direccionCompleta: "Dirección Completa",
  sitioWeb: "Su Sitio Web",
  facebook: "Perfil de Facebook",
  instagram: "Perfil de Instagram",
  x: "Perfil de X",
  tiktok: "Perfil de TikTok",
};

const CAMPOS_REDES = ["x", "instagram", "facebook", "sitioWeb", "tiktok"];

// Estos campos se muestran siempre, aunque estén vacíos, para poder agregarlos
const CAMPOS_SIEMPRE_VISIBLES = ["direccionCompleta", ...CAMPOS_REDES];

const normalizarSrcFotoPerfil = (valor) => {
  if (typeof valor !== "string" || !valor.trim()) {
    return "/Imagenes/epigrafe73.png";
  }

  const limpia = valor.trim();

  if (/^https?:\/\//i.test(limpia) || limpia.startsWith("data:image/")) {
    return limpia;
  }

  const rutaConBarra = limpia.startsWith("/")
    ? limpia
    : `/FotosDePerfil/${limpia}`;

  return rutaConBarra
    .split("/")
    .map((segmento, idx) =>
      idx === 0 ? segmento : encodeURIComponent(segmento),
    )
    .join("/");
};

const agregarCacheBuster = (url, version) => {
  if (!url || typeof url !== "string") return "/Imagenes/epigrafe73.png";
  if (url.startsWith("data:image/") || !version || version <= 0) {
    return url;
  }
  const separador = url.includes("?") ? "&" : "?";
  return `${url}${separador}v=${version}`;
};

const extraerObjetoUsuario = (data) => {
  if (!data || typeof data !== "object") return null;
  if (data.usuario && typeof data.usuario === "object") return data.usuario;
  if (data.sesionUsuario && typeof data.sesionUsuario === "object") {
    return data.sesionUsuario;
  }
  if (data.datos && typeof data.datos === "object") return data.datos;
  return data;
};

const obtenerNombreCompletoUsuario = (u) => {
  if (!u || typeof u !== "object") return "";
  const directo =
    u.nombreCompletoUsuario ??
    u.nombre_completo ??
    u.nombreCompleto ??
    u.nombres ??
    u.nombre_usuario ??
    "";
  if (typeof directo === "string" && directo.trim()) {
    return directo.trim();
  }
  const combinado = `${u.nombre ?? ""} ${u.apellido ?? ""}`.trim();
  return combinado;
};

const obtenerCorreoUsuario = (u) => {
  if (!u || typeof u !== "object") return "";
  return (
    u.correoElectronicoDeUsuario ??
    u.correo_electronico ??
    u.correo ??
    u.email ??
    ""
  );
};

const normalizarUrlExterna = (url) => {
  if (typeof url !== "string") return "#";
  const limpia = url.trim();
  if (!limpia) return "#";
  if (/^https?:\/\//i.test(limpia)) return limpia;
  return `https://${limpia}`;
};

const extraerTextoDescripcion = (data) => {
  if (!data) return "";
  if (typeof data === "string") return data;
  if (typeof data === "object") {
    if (typeof data.descripcion_personal === "string") {
      return data.descripcion_personal;
    }
    if (typeof data.descripcionPersonal === "string") {
      return data.descripcionPersonal;
    }
    if (typeof data.descripcion === "string") {
      return data.descripcion;
    }
    if (typeof data.data === "string") {
      return data.data;
    }
    if (data.data && typeof data.data.descripcion_personal === "string") {
      return data.data.descripcion_personal;
    }
  }
  return "";
};

const obtenerMensajeError = (error, respaldo) => {
  return (
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    respaldo
  );
};

// Acepta "2006-09-16" o "2006-09-16T04:00:00.000Z" y devuelve "16-Septiembre-2006"
const formatearFechaNacimiento = (valor) => {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(valor ?? ""));
  if (!coincidencia) return valor ?? "";
  const [, anio, mes, dia] = coincidencia;
  return `${dia}-${MESES_PERFIL[Number(mes) - 1] ?? mes}-${anio}`;
};

// Redes sociales y sitio web: enlace si existe, campo si se edita, "No agregado" si está vacío
const BloqueRedes = ({
  valorCampo,
  editandoEsteCampo,
  campoRegistro,
  mensajeError,
  estilosInputEdicion,
  estilosTextoLectura,
}) => {
  const errorVisible = mensajeError ? (
    <p
      role="alert"
      style={{
        margin: "0.35rem 0 0",
        color: "#e03131",
        fontSize: "0.84rem",
        fontWeight: 600,
      }}
    >
      {mensajeError}
    </p>
  ) : null;

  if (editandoEsteCampo) {
    return (
      <>
        <input
          defaultValue={valorCampo ?? ""}
          {...campoRegistro}
          className={stylesPerfil.inputClave}
          style={{
            ...estilosInputEdicion,
            ...(mensajeError ? { border: "1px solid #e03131" } : {}),
          }}
          type="text"
          placeholder="https://..."
        />
        {errorVisible}
      </>
    );
  }

  if (valorCampo) {
    return (
      <>
        <a
          href={normalizarUrlExterna(valorCampo)}
          className={stylesPerfil.enlaceExterno}
          style={estilosTextoLectura}
          target="_blank"
          rel="noopener noreferrer"
        >
          {valorCampo}
        </a>
        {errorVisible}
      </>
    );
  }

  return (
    <>
      <p style={{ ...estilosTextoLectura, opacity: 0.6 }}>No agregado</p>
      {errorVisible}
    </>
  );
};

const Perfil = () => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    mode: "onChange",
  });

  const enrutadorMaster = useRouter();

  const [temaActual, setTemaActual] = useState("claro");
  const [nombreImagen, setNombreImagen] = useState("");
  const [imagen, setImagen] = useState("");
  const [versionFoto, setVersionFoto] = useState(0);
  const [description, setDescription] = useState("");
  const [direccionActualizada, setDireccionActualizada] = useState("");
  const [elementoActivo, setElementoActivo] = useState(null);
  const [interruptorCambio, setInterruptorCambio] = useState(false);
  const [usuario, setUsuario] = useState(null);
  const [mostrarClave, setMostrarClave] = useState(false);
  const [nombreDeUsuario, setNombreDeUsuario] = useState("");
  const [fotoDePerfilCambio, setFotoDePerfilCambio] = useState(false);
  const [fechaActual, setFechaActual] = useState("");
  const [descripcionPerfilModificacion, setDescripcionPerfilModificacion] =
    useState({ descripcion_personal: "" });
  const [editorDescripcionPerfil, setEditorDescripcionPerfil] = useState(false);
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);
  const [guardandoDescripcion, setGuardandoDescripcion] = useState(false);
  const [mensajeEstado, setMensajeEstado] = useState({ tipo: "", texto: "" });

  useEffect(() => {
    const fechaHoy = new Date().toISOString().split("T")[0];
    setFechaActual(fechaHoy);
  }, []);

  useEffect(() => {
    const nombreCompleto = obtenerNombreCompletoUsuario(usuario);
    if (!nombreCompleto) {
      setNombreDeUsuario("");
      return;
    }
    const partes = nombreCompleto.trim().split(/\s+/);
    setNombreDeUsuario(
      `${partes[0] || ""} ${partes[2] || partes[1] || ""}`.trim(),
    );
  }, [usuario]);

  useEffect(() => {
    if (!usuario) return;
    const nombreCompleto = obtenerNombreCompletoUsuario(usuario);
    const correo = obtenerCorreoUsuario(usuario);

    reset({
      nombreCompletoUsuario: nombreCompleto,
      cedula: usuario.cedula || "",
      correoElectronicoDeUsuario: correo,
      fechaNacimiento:
        usuario.fechaNacimiento || usuario.fecha_nacimiento || "",
      claveDesencriptada: usuario.claveDesencriptada || "",
      nacional: usuario.nacional || usuario.nacionalidad || "",
      genero: usuario.genero || usuario.sexo || "",
      nombrePais: usuario.nombrePais || usuario.nombre_pais || "",
      nombreEstado: usuario.nombreEstado || usuario.nombre_estado || "",
      nombreCiudad: usuario.nombreCiudad || usuario.nombre_ciudad || "",
      nombreMunicipio:
        usuario.nombreMunicipio || usuario.nombre_municipio || "",
      nombreParroquia:
        usuario.nombreParroquia || usuario.nombre_parroquia || "",
      numeroCodigoPostal:
        usuario.numeroCodigoPostal ?? usuario.numero_codigo_postal ?? "",
      sitioWeb: usuario.sitioWeb ?? usuario.sitio_web ?? "",
      facebook: usuario.facebook || "",
      instagram: usuario.instagram || "",
      x: usuario.x || "",
      tiktok: usuario.tiktok || "",
    });
  }, [usuario, reset]);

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

  const obtenerPerfil = useCallback(async () => {
    try {
      const respuesta = await axios.get("/API/cookiesActualizar");
      const rawUsuario = extraerObjetoUsuario(respuesta.data);
      if (rawUsuario) {
        const nombreFull = obtenerNombreCompletoUsuario(rawUsuario);
        const correoFull = obtenerCorreoUsuario(rawUsuario);
        const fotoFull = rawUsuario.fotoPerfil || rawUsuario.foto_perfil || "";
        const dirFull =
          rawUsuario.direccionCompleta || rawUsuario.direccion_completa || "";

        const usuarioNormalizado = {
          ...rawUsuario,
          nombreCompletoUsuario: nombreFull,
          correoElectronicoDeUsuario: correoFull,
          fotoPerfil: fotoFull,
          direccionCompleta: dirFull,
        };

        setUsuario(usuarioNormalizado);
        setImagen(fotoFull);
        setDireccionActualizada(dirFull);
      }
    } catch (error) {
      console.error("Error al obtener el perfil:", error);
    }
  }, []);

  useEffect(() => {
    obtenerPerfil();
  }, [obtenerPerfil, fotoDePerfilCambio]);

  const obtenerDescripcionPersonal = useCallback(async () => {
    try {
      const obtenerDescripcion = await axios.get("/API/descripcionBD");
      const texto = extraerTextoDescripcion(obtenerDescripcion.data);
      setDescripcionPerfilModificacion({ descripcion_personal: texto });
    } catch (error) {
      console.error("Error al obtener la descripción:", error);
    }
  }, []);

  useEffect(() => {
    obtenerDescripcionPersonal();
  }, [obtenerDescripcionPersonal]);

  useEffect(() => {
    if (!mensajeEstado.texto) return;

    const tiempo = setTimeout(() => {
      setMensajeEstado({ tipo: "", texto: "" });
    }, 4000);

    return () => clearTimeout(tiempo);
  }, [mensajeEstado.texto]);

  const guardarDescripcionPersonal = async () => {
    if (guardandoDescripcion) return;
    setMensajeEstado({ tipo: "", texto: "" });
    try {
      setGuardandoDescripcion(true);
      const textoActual =
        descripcionPerfilModificacion?.descripcion_personal ?? "";
      const respuestaDescripcion = await axios.put("/API/descripcionBD", {
        descripcionPerfilModificacion: textoActual,
        descripcion_personal: textoActual,
        descripcion: textoActual,
      });
      const textoGuardado =
        extraerTextoDescripcion(respuestaDescripcion.data) || textoActual;
      setDescripcionPerfilModificacion({
        descripcion_personal: textoGuardado,
      });
      setEditorDescripcionPerfil(false);
      setMensajeEstado({
        tipo: "ok",
        texto: "Descripción personal guardada.",
      });
    } catch (error) {
      const msg = obtenerMensajeError(
        error,
        "No se pudo guardar la descripción personal.",
      );
      console.error("Error al guardar descripción:", error);
      setMensajeEstado({ tipo: "error", texto: msg });
    } finally {
      setGuardandoDescripcion(false);
    }
  };

  const agregarImagen = async (event) => {
    const archivo = event.target.files?.[0];
    const correoActual = obtenerCorreoUsuario(usuario);
    if (!archivo || !correoActual) return;

    setMensajeEstado({ tipo: "", texto: "" });
    try {
      setNombreImagen(archivo.name);
      const formData = new FormData();
      formData.set("archivo", archivo);
      formData.set("correoElectronico", correoActual);

      const respuesta = await axios.put("/API/perfil", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const correoElectronico =
        respuesta.data?.correoElectronico || correoActual;
      const nuevaFoto = respuesta.data?.fotoPerfil;

      if (nuevaFoto) {
        setImagen(nuevaFoto);
        setUsuario((prev) =>
          prev ? { ...prev, fotoPerfil: nuevaFoto } : prev,
        );
      }

      await axios.post("/API/cookiesActualizar", { correoElectronico });
      setVersionFoto((prev) => prev + 1);
      setFotoDePerfilCambio((prev) => !prev);
      setMensajeEstado({
        tipo: "ok",
        texto: "Foto de perfil actualizada.",
      });
    } catch (error) {
      const msg = obtenerMensajeError(
        error,
        "No se pudo actualizar la foto de perfil.",
      );
      console.error(
        "Error al cambiar foto de perfil:",
        error.response?.data || error,
      );
      setMensajeEstado({ tipo: "error", texto: msg });
    } finally {
      event.target.value = "";
    }
  };

  const cambiarElemento = (index) => {
    setMensajeEstado({ tipo: "", texto: "" });
    setElementoActivo(index);
    setInterruptorCambio(true);
    if (!description && usuario?.direccionCompleta) {
      setDescription(usuario.direccionCompleta);
    }
  };

  const cancelarEdicionCampos = () => {
    setInterruptorCambio(false);
    setElementoActivo(null);
    setMostrarClave(false);
    setDescription(direccionActualizada || usuario?.direccionCompleta || "");
    if (usuario) {
      reset({
        nombreCompletoUsuario: obtenerNombreCompletoUsuario(usuario),
        cedula: usuario.cedula || "",
        correoElectronicoDeUsuario: obtenerCorreoUsuario(usuario),
        fechaNacimiento:
          usuario.fechaNacimiento || usuario.fecha_nacimiento || "",
        claveDesencriptada: usuario.claveDesencriptada || "",
        nacional: usuario.nacional || usuario.nacionalidad || "",
        genero: usuario.genero || usuario.sexo || "",
        nombrePais: usuario.nombrePais || usuario.nombre_pais || "",
        nombreEstado: usuario.nombreEstado || usuario.nombre_estado || "",
        nombreCiudad: usuario.nombreCiudad || usuario.nombre_ciudad || "",
        nombreMunicipio:
          usuario.nombreMunicipio || usuario.nombre_municipio || "",
        nombreParroquia:
          usuario.nombreParroquia || usuario.nombre_parroquia || "",
        numeroCodigoPostal:
          usuario.numeroCodigoPostal ?? usuario.numero_codigo_postal ?? "",
        sitioWeb: usuario.sitioWeb ?? usuario.sitio_web ?? "",
        facebook: usuario.facebook || "",
        instagram: usuario.instagram || "",
        x: usuario.x || "",
        tiktok: usuario.tiktok || "",
      });
    }
  };

  const enviarDatos = async (datos) => {
    if (guardandoPerfil) return;
    setMensajeEstado({ tipo: "", texto: "" });
    try {
      setGuardandoPerfil(true);
      const direccionCompleta =
        description || direccionActualizada || usuario?.direccionCompleta || "";

      // Normaliza los enlaces (agrega https:// si falta) antes de guardarlos
      const datosListos = { ...datos };
      for (const campo of CAMPOS_REDES) {
        const resultado = validarUrlRed(campo, datosListos[campo]);
        if (resultado.ok && !resultado.vacio)
          datosListos[campo] = resultado.url;
      }

      await axios.put("/API/cookiesHaciaBD", {
        ...datosListos,
        direccionCompleta,
      });

      const respuesta = await axios.get("/API/cookiesActualizar");
      const rawUsuario = extraerObjetoUsuario(respuesta.data);

      if (rawUsuario) {
        const fotoFull = rawUsuario.fotoPerfil || rawUsuario.foto_perfil || "";
        const dirFull =
          rawUsuario.direccionCompleta || rawUsuario.direccion_completa || "";

        setUsuario({
          ...rawUsuario,
          nombreCompletoUsuario: obtenerNombreCompletoUsuario(rawUsuario),
          correoElectronicoDeUsuario: obtenerCorreoUsuario(rawUsuario),
          fotoPerfil: fotoFull,
          direccionCompleta: dirFull,
        });
        setImagen(fotoFull);
        setDireccionActualizada(dirFull);
        setEditorDescripcionPerfil(false);
      }

      setInterruptorCambio(false);
      setElementoActivo(null);
      setMensajeEstado({
        tipo: "ok",
        texto: "Cambios guardados correctamente.",
      });
    } catch (error) {
      const msg = obtenerMensajeError(
        error,
        "Error al guardar los cambios del perfil.",
      );
      console.error("Error al actualizar datos:", error);
      setMensajeEstado({ tipo: "error", texto: msg });
    } finally {
      setGuardandoPerfil(false);
    }
  };

  const cerrarPerfil = async () => {
    try {
      await axios.get("/API/cerrarPerfil");
      setUsuario(null);
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    } finally {
      enrutadorMaster.push("/");
    }
  };

  const mostrarPassword = () => {
    setMostrarClave((prev) => !prev);
  };

  const cambiarDescripcionPersonal = () => {
    setMensajeEstado({ tipo: "", texto: "" });
    setEditorDescripcionPerfil(true);
  };

  const fotoRaw = usuario?.fotoPerfil || usuario?.foto_perfil || imagen || "";
  const baseAvatar = normalizarSrcFotoPerfil(fotoRaw);
  const srcAvatar = agregarCacheBuster(baseAvatar, versionFoto);
  const altAvatar = nombreImagen || nombreDeUsuario || "Imagen de Perfil";
  const correoMostrado = obtenerCorreoUsuario(usuario);
  const iconoEditar =
    temaActual === "oscuro"
      ? "/editar-theme-white.svg"
      : "/editar-theme-black.svg";

  const estilosTextoLectura = {
    margin: 0,
    fontSize: "0.95rem",
    lineHeight: 1.5,
    fontWeight: 500,
    wordBreak: "break-word",
    overflowWrap: "anywhere",
  };

  const estilosInputEdicion = {
    width: "100%",
    padding: "0.55rem 0.75rem",
    borderRadius: "8px",
    border:
      temaActual === "oscuro"
        ? "1px solid rgba(255, 255, 255, 0.2)"
        : "1px solid rgba(15, 23, 42, 0.18)",
    backgroundColor:
      temaActual === "oscuro"
        ? "rgba(255, 255, 255, 0.06)"
        : "rgba(255, 255, 255, 0.9)",
    color: temaActual === "oscuro" ? "#f8fafc" : "#0f172a",
    fontSize: "0.95rem",
    outline: "none",
  };

  const estilosFilaAcciones = {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "0.65rem",
    marginTop: "0.85rem",
  };

  const estilosBotonGuardar = {
    padding: "0.55rem 1.1rem",
    borderRadius: "8px",
    border: "none",
    backgroundColor: "#2563eb",
    color: "#ffffff",
    fontWeight: 600,
    fontSize: "0.9rem",
    cursor: "pointer",
  };

  const estilosBotonCancelar = {
    padding: "0.55rem 1.1rem",
    borderRadius: "8px",
    border:
      temaActual === "oscuro"
        ? "1px solid rgba(255, 255, 255, 0.22)"
        : "1px solid rgba(15, 23, 42, 0.2)",
    backgroundColor: "transparent",
    color: temaActual === "oscuro" ? "#e2e8f0" : "#1e293b",
    fontWeight: 600,
    fontSize: "0.9rem",
    cursor: "pointer",
  };

  return (
    <section className={stylesPerfil.contenedorGeneral}>
      <header className={stylesPerfil.header}>
        <Link className={stylesPerfil.enlaceNormal} href="/">
          <h1 className={stylesPerfil.tituloHeader}>EpíComputers</h1>
        </Link>

        <nav
          aria-label="Navegación principal"
          className={`${stylesPerfil.seccionEnlace} ${stylesPerfil.seccionEnlaceAumentada}`}
        >
          <Link className={stylesPerfil.enlace} href="/noticias">
            Noticias
          </Link>
          <Link className={stylesPerfil.enlace} href="/sobre_nosotros">
            Sobre Nosotros
          </Link>
          <Link className={stylesPerfil.enlace} href="/contactanos">
            Contáctanos
          </Link>
        </nav>

        <section className={stylesPerfil.seccionEnlace}>
          {usuario ? (
            <>
              <Link
                className={`${stylesPerfil.enlace} ${stylesPerfil.usuarioPerfil}`}
                href="/perfil"
              >
                <Image
                  className={stylesPerfil.imagenes}
                  width={36}
                  height={36}
                  src={srcAvatar}
                  alt={altAvatar}
                  unoptimized
                />
                <section className={stylesPerfil.usuarioDatos}>
                  <span>{nombreDeUsuario || "Usuario"}</span>
                  <span className={stylesPerfil.usuarioCorreo}>
                    {correoMostrado}
                  </span>
                </section>
              </Link>
              <button
                type="button"
                className={`${stylesPerfil.enlace} ${stylesPerfil.usuarioPerfil}`}
                onClick={cerrarPerfil}
              >
                Cerrar Sesión
              </button>
            </>
          ) : (
            <>
              <Link className={stylesPerfil.enlace} href="/iniciar_sesion">
                Iniciar Sesión
              </Link>
              <Link className={stylesPerfil.enlace} href="/registro">
                Registrarse
              </Link>
            </>
          )}
        </section>
      </header>

      <main className={stylesPerfil.mainPrincipal}>
        {mensajeEstado.texto && (
          <p
            role="status"
            style={{
              margin: "0 0 1rem 0",
              padding: "0.65rem 1rem",
              borderRadius: "8px",
              fontWeight: 600,
              position: "fixed",
              left: "0.5rem",
              bottom: "0.5rem",
              backgroundColor:
                mensajeEstado.tipo === "error"
                  ? "rgba(220, 38, 38, 0.14)"
                  : "rgba(22, 163, 74, 0.14)",
              color: mensajeEstado.tipo === "error" ? "#fca5a5" : "#86efac",
            }}
          >
            {mensajeEstado.texto}
          </p>
        )}

        <section className={stylesPerfil.main}>
          <section className={stylesPerfil.seccionSecundaria}>
            <section className={stylesPerfil.seccionAjustes}>
              <h1 className={stylesPerfil.titulo}>Perfil</h1>
              <section className={stylesPerfil.seccionFlex}>
                <section className={stylesPerfil.seccionImagen}>
                  <label
                    className={stylesPerfil.label}
                    htmlFor="cambiarImagen"
                    title="Cambiar Foto de Perfil"
                  >
                    <Image
                      className={stylesPerfil.imagenesPerfil}
                      width={160}
                      height={160}
                      src={srcAvatar}
                      alt={altAvatar}
                      unoptimized
                    />
                    <section>
                      <input
                        id="cambiarImagen"
                        className={stylesPerfil.inputFile}
                        onChange={agregarImagen}
                        accept=".gif, .png, .apng, .jpg, .jpeg"
                        type="file"
                      />
                    </section>
                  </label>
                </section>

                <section className={stylesPerfil.seccionPerfilIzquierdo}>
                  <h2 className={stylesPerfil.subtituloBloque}>Tu Usuario:</h2>
                  <section className={stylesPerfil.seccionElementos}>
                    {usuario && (
                      <p className={stylesPerfil.textoUsuario}>
                        {nombreDeUsuario || "Usuario"}
                      </p>
                    )}
                  </section>
                </section>

                <section className={stylesPerfil.seccionPerfilIzquierdo}>
                  <h2 className={stylesPerfil.subtituloBloque}>Sobre Mí:</h2>
                  <section className={stylesPerfil.seccionElementos}>
                    {editorDescripcionPerfil ? (
                      <section className={stylesPerfil.editorSobreMi}>
                        <Tiptap
                          contenido={
                            descripcionPerfilModificacion?.descripcion_personal ||
                            ""
                          }
                          setDescription={(valor) =>
                            setDescripcionPerfilModificacion({
                              descripcion_personal: valor,
                            })
                          }
                        />
                        <section style={estilosFilaAcciones}>
                          <button
                            type="button"
                            disabled={guardandoDescripcion}
                            className={stylesPerfil.botonCancelar}
                            style={{
                              position: "static",
                              fontSize: "inherit",
                              zIndex: "0",
                            }}
                            onClick={() => setEditorDescripcionPerfil(false)}
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            disabled={guardandoDescripcion}
                            className={stylesPerfil.botonGuardar}
                            style={estilosBotonGuardar}
                            onClick={guardarDescripcionPersonal}
                          >
                            {guardandoDescripcion
                              ? "Guardando..."
                              : "Guardar Cambios"}
                          </button>
                        </section>
                      </section>
                    ) : (
                      <section className={stylesPerfil.vistaSobreMi}>
                        <Detalles
                          Descripcion={
                            descripcionPerfilModificacion?.descripcion_personal ||
                            "Descripción Personal"
                          }
                        />
                        <button
                          type="button"
                          className={stylesPerfil.botonIcono}
                          onClick={cambiarDescripcionPersonal}
                          aria-label="Editar descripción personal"
                        >
                          <Image
                            className={stylesPerfil.icono_edit}
                            width={20}
                            height={20}
                            src={iconoEditar}
                            alt="Editar descripción"
                          />
                        </button>
                      </section>
                    )}
                  </section>
                </section>
              </section>
            </section>
          </section>

          <section className={stylesPerfil.seccionTerciaria}>
            <section className={stylesPerfil.seccionAjustes}>
              <h1 className={stylesPerfil.tituloSeccionFlexEnterno}>
                Información Personal
              </h1>
              <section className={stylesPerfil.seccionFlex}>
                <form
                  onSubmit={handleSubmit(enviarDatos)}
                  className={stylesPerfil.seccionFlexInterna}
                >
                  {usuario &&
                    Object.entries(CAMPOS_PERFIL).map(
                      ([iterador, titulo], index) => {
                        const valorCampo =
                          usuario[iterador] ??
                          (iterador === "numeroCodigoPostal"
                            ? usuario.numero_codigo_postal
                            : iterador === "sitioWeb"
                              ? usuario.sitio_web
                              : undefined);

                        if (
                          !valorCampo &&
                          !CAMPOS_SIEMPRE_VISIBLES.includes(iterador)
                        ) {
                          return null;
                        }

                        const editandoEsteCampo =
                          interruptorCambio && elementoActivo === index;

                        return (
                          <section
                            key={iterador}
                            className={stylesPerfil.seccionElemento}
                          >
                            <h2 className={stylesPerfil.tituloSeccionFlex}>
                              {titulo}:
                            </h2>
                            <section
                              style={{
                                display: "flex",
                                justifyContent: "center",
                                alignItems: "center",
                                gap: "1rem",
                              }}
                            >
                              <section style={{ flex: 1, minWidth: 0 }}>
                                {iterador === "claveDesencriptada" &&
                                  (editandoEsteCampo ? (
                                    <section
                                      className={stylesPerfil.campoConIcono}
                                    >
                                      <input
                                        defaultValue={
                                          usuario.claveDesencriptada
                                        }
                                        {...register(iterador, {
                                          required: "Introduzca una Contraseña",
                                        })}
                                        className={stylesPerfil.inputClave}
                                        style={estilosInputEdicion}
                                        type={
                                          mostrarClave ? "text" : "password"
                                        }
                                      />
                                      <button
                                        type="button"
                                        className={stylesPerfil.botonIcono}
                                        onClick={mostrarPassword}
                                        aria-label={
                                          mostrarClave
                                            ? "Ocultar contraseña"
                                            : "Mostrar contraseña"
                                        }
                                      >
                                        <Image
                                          className={
                                            stylesPerfil.icono_password
                                          }
                                          width={20}
                                          height={20}
                                          src={
                                            mostrarClave
                                              ? temaActual === "oscuro"
                                                ? "/BlancoAbierto.svg"
                                                : "/OjoNegroAbierto.svg"
                                              : temaActual === "oscuro"
                                                ? "/BlancoAbiertoOblicua.svg"
                                                : "/OjoNegroAbiertoOblicuo.svg"
                                          }
                                          alt={
                                            mostrarClave
                                              ? "Ocultar Contraseña"
                                              : "Mostrar Contraseña"
                                          }
                                        />
                                      </button>
                                    </section>
                                  ) : (
                                    <p style={estilosTextoLectura}>••••••••</p>
                                  ))}

                                {iterador === "correoElectronicoDeUsuario" &&
                                  (editandoEsteCampo ? (
                                    <input
                                      defaultValue={correoMostrado}
                                      {...register(iterador)}
                                      className={stylesPerfil.inputClave}
                                      style={estilosInputEdicion}
                                      type="email"
                                    />
                                  ) : (
                                    <p style={estilosTextoLectura}>
                                      {correoMostrado}
                                    </p>
                                  ))}

                                {iterador === "numeroCodigoPostal" &&
                                  (editandoEsteCampo ? (
                                    <input
                                      defaultValue={valorCampo}
                                      {...register(iterador)}
                                      className={stylesPerfil.inputClave}
                                      style={estilosInputEdicion}
                                      type="text"
                                    />
                                  ) : (
                                    <p style={estilosTextoLectura}>
                                      {valorCampo}
                                    </p>
                                  ))}

                                {iterador === "fechaNacimiento" &&
                                  (editandoEsteCampo ? (
                                    <input
                                      defaultValue={String(
                                        valorCampo ?? "",
                                      ).slice(0, 10)}
                                      {...register(iterador)}
                                      max={fechaActual}
                                      className={stylesPerfil.inputClave}
                                      style={estilosInputEdicion}
                                      type="date"
                                    />
                                  ) : (
                                    <p style={estilosTextoLectura}>
                                      {formatearFechaNacimiento(valorCampo)}
                                    </p>
                                  ))}

                                {iterador === "cedula" &&
                                  (editandoEsteCampo ? (
                                    <input
                                      defaultValue={usuario.cedula}
                                      {...register(iterador)}
                                      className={stylesPerfil.inputClave}
                                      style={estilosInputEdicion}
                                      type="text"
                                    />
                                  ) : (
                                    <p style={estilosTextoLectura}>
                                      {usuario.cedula}
                                    </p>
                                  ))}

                                {CAMPOS_REDES.includes(iterador) && (
                                  <BloqueRedes
                                    valorCampo={valorCampo}
                                    editandoEsteCampo={editandoEsteCampo}
                                    campoRegistro={register(iterador, {
                                      validate: validarCampoUrl(iterador),
                                    })}
                                    mensajeError={errors[iterador]?.message}
                                    estilosInputEdicion={estilosInputEdicion}
                                    estilosTextoLectura={estilosTextoLectura}
                                  />
                                )}

                                {iterador === "direccionCompleta" &&
                                  (editandoEsteCampo ? (
                                    <section
                                      className={stylesPerfil.editorContenedor}
                                    >
                                      <Tiptap
                                        setDescription={setDescription}
                                        contenido={description}
                                      />
                                    </section>
                                  ) : (
                                    <section
                                      className={stylesPerfil.detalleTexto}
                                    >
                                      <Detalles
                                        Descripcion={
                                          direccionActualizada ||
                                          usuario?.direccionCompleta ||
                                          ""
                                        }
                                      />
                                    </section>
                                  ))}

                                {iterador === "nacional" &&
                                  (editandoEsteCampo ? (
                                    <select
                                      defaultValue={valorCampo}
                                      className={stylesPerfil.selectCampo}
                                      style={estilosInputEdicion}
                                      id="nacionalidad"
                                      {...register(iterador, {
                                        required: "Seleccione Una Nacionalidad",
                                      })}
                                    >
                                      <option value="Venezolano">
                                        Venezolana
                                      </option>
                                      <option value="Extranjero">
                                        Extranjero
                                      </option>
                                    </select>
                                  ) : (
                                    <p style={estilosTextoLectura}>
                                      {valorCampo}
                                    </p>
                                  ))}

                                {![
                                  "claveDesencriptada",
                                  "correoElectronicoDeUsuario",
                                  "fechaNacimiento",
                                  "cedula",
                                  "nacional",
                                  "direccionCompleta",
                                  "numeroCodigoPostal",
                                  ...CAMPOS_REDES,
                                ].includes(iterador) &&
                                  (editandoEsteCampo ? (
                                    <input
                                      defaultValue={valorCampo}
                                      {...register(iterador)}
                                      className={stylesPerfil.inputClave}
                                      style={estilosInputEdicion}
                                      type="text"
                                    />
                                  ) : (
                                    <p style={estilosTextoLectura}>
                                      {valorCampo}
                                    </p>
                                  ))}
                              </section>

                              <button
                                type="button"
                                className={stylesPerfil.botonIcono}
                                onClick={() => cambiarElemento(index)}
                                aria-label={`Editar ${titulo}`}
                              >
                                <Image
                                  className={stylesPerfil.icono_edit}
                                  width={20}
                                  height={20}
                                  src={iconoEditar}
                                  alt={`Editar ${titulo}`}
                                />
                              </button>
                            </section>
                          </section>
                        );
                      },
                    )}

                  {interruptorCambio && (
                    <section
                      className={stylesPerfil.accionesEdicion}
                      style={estilosFilaAcciones}
                    >
                      <button
                        disabled={guardandoPerfil}
                        className={stylesPerfil.botonGuardarFijo}
                        type="submit"
                      >
                        {guardandoPerfil ? "Guardando..." : "Guardar Cambios"}
                      </button>
                      <button
                        type="button"
                        disabled={guardandoPerfil}
                        className={stylesPerfil.botonCancelar}
                        style={estilosBotonCancelar}
                        onClick={cancelarEdicionCampos}
                      >
                        Cancelar
                      </button>
                    </section>
                  )}
                </form>
              </section>
            </section>
          </section>
        </section>
      </main>
    </section>
  );
};

export default Perfil;
