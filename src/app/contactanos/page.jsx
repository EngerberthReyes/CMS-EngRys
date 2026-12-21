"use client";

import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Notificacion } from "@/componentes/notificacionRestrablecer/notificaciones.jsx";
import stylesContactanos from "../CSS/styles-contactanos.module.css";

const Contactanos = () => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onChange",
  });

  const [contactInfo, setContactInfo] = useState([]);
  const [editValues, setEditValues] = useState([]);
  const [Editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const router = useRouter();
  const [usuario, setUsuario] = useState(null);
  const [perfilCerrado, setPerfilCerrado] = useState(false);
  const [correoNoValido, setCorreoNoValido] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState("");
  const [mensajeCorreoAceptado, setMensajeCorreoAceptado] = useState(false);
  const [usuarioRegistrado, setUsuarioRegistrado] = useState(false);
  const [estatusActivo, setEstatusActivo] = useState(false);
  const [nombreDeUsuario, setNombreDeUsuario] = useState("");

  useEffect(() => {
    if (!correoNoValido) return;
    const timer = setTimeout(() => {
      setCorreoNoValido(false);
    }, 4000);
    return () => clearTimeout(timer);
  }, [correoNoValido]);

  useEffect(() => {
    if (!errorEnvio) return;
    const timer = setTimeout(() => {
      setErrorEnvio("");
    }, 5000);
    return () => clearTimeout(timer);
  }, [errorEnvio]);

  useEffect(() => {
    const obtenerPerfil = async () => {
      if (perfilCerrado) return;
      try {
        const respuesta = await axios.get("/API/perfil");
        setUsuario(respuesta.data?.sesionUsuario ?? null);
      } catch (error) {
        const status = error?.response?.status;
        const data = error?.response?.data;

        if (
          status === 404 ||
          (Array.isArray(data?.resultadoFiltrado) &&
            data.resultadoFiltrado.length === 0)
        ) {
          setCorreoNoValido(true);
          return;
        }

        const mensajeServidor = data?.error || data?.detalle || data?.message;

        setErrorEnvio(
          mensajeServidor ||
            "No se pudo enviar el correo. Revisa los datos o intenta más tarde.",
        );

        console.error("Error al enviar mensaje de contacto:", {
          status,
          data,
          message: error?.message,
        });
      }
    };
    obtenerPerfil();
  }, [perfilCerrado]);

  const obtenerContactInfo = useCallback(async () => {
    try {
      const response = await axios.get("/API/contacto");
      const data = Array.isArray(response.data) ? response.data : [];
      setContactInfo(data);
      setEditValues(data.map((item) => item?.contenido ?? ""));
    } catch (error) {
      console.error("Error al obtener información de contacto:", error);
    }
  }, []);

  useEffect(() => {
    obtenerContactInfo();
  }, [obtenerContactInfo]);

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
    return `${u.nombre ?? ""} ${u.apellido ?? ""}`.trim();
  };

  const formatearNombreCorto = (nombreCompleto = "") => {
    const partes = nombreCompleto.trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return "";
    if (partes.length === 1) return partes[0];
    if (partes.length >= 4) return `${partes[0]} ${partes[2]}`;
    return `${partes[0]} ${partes[1]}`;
  };

  useEffect(() => {
    if (!usuario) {
      setNombreDeUsuario("");
      return;
    }

    const nombreCompleto = obtenerNombreCompletoUsuario(usuario);
    setNombreDeUsuario(formatearNombreCorto(nombreCompleto));
  }, [usuario]);

  const cerrarPerfil = async () => {
    try {
      await axios.get("/API/cerrarPerfil");
      setPerfilCerrado(true);
      setUsuario(null);
      router.push("/");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  const iniciarEdicion = () => {
    setEditValues(contactInfo.map((item) => item?.contenido ?? ""));
    setEditando(true);
  };

  const handleFieldChange = (index, newValue) => {
    setEditValues((prev) =>
      prev.map((val, idx) => (idx === index ? newValue : val)),
    );
  };

  const guardarInformacion = async () => {
    try {
      setGuardando(true);

      const elementosConCambios = contactInfo
        .map((item, idx) => ({
          item,
          nuevoContenido: editValues[idx] ?? item.contenido ?? "",
        }))
        .filter(
          ({ item, nuevoContenido }) =>
            item?.id_option && nuevoContenido !== (item.contenido ?? ""),
        );

      await Promise.all(
        elementosConCambios.map(({ item, nuevoContenido }) =>
          axios.put(`/API/contacto/${item.id_option}`, {
            contenido: nuevoContenido,
          }),
        ),
      );

      const actualizado = contactInfo.map((item, idx) => ({
        ...item,
        contenido: editValues[idx] ?? item.contenido ?? "",
      }));

      setContactInfo(actualizado);
      setEditando(false);
    } catch (error) {
      console.error(
        "Error al guardar contacto:",
        error?.response?.data || error,
      );
    } finally {
      setGuardando(false);
    }
  };

  const enviarDatos = async (datos) => {
    const { nombre, asunto, mensaje, correo, telefono } = datos;
    setCorreoNoValido(false);
    setErrorEnvio("");

    try {
      const respuesta = await axios.post("/API/authContacto", {
        nombre,
        asunto,
        mensaje,
        correo,
        telefono,
      });

      const resultado = respuesta.data;
      if (!resultado) return;

      if (
        Array.isArray(resultado.resultadoFiltrado) &&
        resultado.resultadoFiltrado.length === 0
      ) {
        setCorreoNoValido(true);
        return;
      }

      setUsuarioRegistrado(true);
      setEstatusActivo(true);
      setMensajeCorreoAceptado(true);
      reset();

      setTimeout(() => {
        setUsuarioRegistrado(false);
        setEstatusActivo(false);
        setMensajeCorreoAceptado(false);
      }, 4000);
    } catch (error) {
      const status = error?.response?.status;
      const data = error?.response?.data;

      if (
        status === 404 ||
        (Array.isArray(data?.resultadoFiltrado) &&
          data.resultadoFiltrado.length === 0)
      ) {
        setCorreoNoValido(true);
        return;
      }

      setErrorEnvio(
        data?.error ||
          "No se pudo enviar el correo. Revisa los datos o intenta más tarde.",
      );
      console.error("Error al enviar mensaje de contacto:", data || error);
    }
  };

  const puedeEditar =
    usuario !== null && usuario?.idRol !== 2 && usuario?.idRol !== 3;

  const camposRedes = [
    { label: "Correo Electrónico", esEnlace: false },
    { label: "Teléfono", esEnlace: false },
    { label: "Instagram", esEnlace: true },
    { label: "Facebook", esEnlace: true },
    { label: "X [Former Twitter]", esEnlace: true },
  ];

  return (
    <section className={stylesContactanos.contenedorGeneral}>
      <header className={stylesContactanos.header}>
        <Link href="/" className={stylesContactanos.enlaceNormal}>
          <h1 className={stylesContactanos.tituloHeader}>EpíComputers</h1>
        </Link>
        <nav
          aria-label="Navegación principal"
          className={`${stylesContactanos.seccionEnlace} ${stylesContactanos.seccionEnlaceAumentada}`}
        >
          <Link className={stylesContactanos.enlace} href="/noticias">
            Noticias
          </Link>
          <Link className={stylesContactanos.enlace} href="/sobre_nosotros">
            Sobre Nosotros
          </Link>
          <Link
            className={`${stylesContactanos.enlace} ${stylesContactanos.enlaceActivo}`}
            href="/contactanos"
          >
            Contáctanos
          </Link>
        </nav>

        <section className={stylesContactanos.seccionEnlace}>
          {usuario ? (
            <>
              <Link
                href="/perfil"
                className={`${stylesContactanos.enlace} ${stylesContactanos.usuarioPerfil}`}
              >
                <Image
                  className={stylesContactanos.imagenes}
                  width={36}
                  height={36}
                  src={usuario?.fotoPerfil || "/Imagenes/epigrafe73.png"}
                  alt={nombreDeUsuario || "Imagen de perfil"}
                />
                <section className={stylesContactanos.usuarioDatos}>
                  <span>{nombreDeUsuario}</span>
                  <span className={stylesContactanos.usuarioCorreo}>
                    {usuario.correoElectronicoDeUsuario}
                  </span>
                </section>
              </Link>
              <button
                type="button"
                className={`${stylesContactanos.enlace} ${stylesContactanos.usuarioPerfil}`}
                onClick={cerrarPerfil}
              >
                Cerrar Sesión
              </button>
            </>
          ) : (
            <>
              <Link className={stylesContactanos.enlace} href="/iniciar_sesion">
                Iniciar Sesión
              </Link>
              <Link className={stylesContactanos.enlace} href="/registro">
                Registrarse
              </Link>
            </>
          )}
        </section>
      </header>

      <main className={stylesContactanos.mainPrincipal}>
        <section className={stylesContactanos.main}>
          {usuario && (
            <section className={stylesContactanos.seccionSecundaria}>
              <section className={stylesContactanos.seccionAjustes}>
                <h2 className={stylesContactanos.tituloSeccion}>Contáctanos</h2>

                <form onSubmit={handleSubmit(enviarDatos)} noValidate>
                  <section className={stylesContactanos.campoGrupo}>
                    <label
                      htmlFor="nombre"
                      className={stylesContactanos.etiquetaCampo}
                    >
                      Nombre y Apellido
                    </label>
                    <input
                      id="nombre"
                      type="text"
                      placeholder="Ej. Carlos Mendoza"
                      className={stylesContactanos.input_texto}
                      {...register("nombre", {
                        required: "El nombre es requerido",
                      })}
                    />
                    {errors.nombre && (
                      <p className={stylesContactanos.errorTexto}>
                        {errors.nombre.message}
                      </p>
                    )}
                  </section>

                  <section className={stylesContactanos.campoGrupo}>
                    <label
                      htmlFor="asunto"
                      className={stylesContactanos.etiquetaCampo}
                    >
                      Asunto
                    </label>
                    <input
                      id="asunto"
                      type="text"
                      placeholder="Ej. Consulta sobre soporte técnico"
                      className={stylesContactanos.input_texto}
                      {...register("asunto", {
                        required: "El asunto es requerido",
                      })}
                    />
                    {errors.asunto && (
                      <p className={stylesContactanos.errorTexto}>
                        {errors.asunto.message}
                      </p>
                    )}
                  </section>

                  <section className={stylesContactanos.campoGrupo}>
                    <label
                      htmlFor="mensaje"
                      className={stylesContactanos.etiquetaCampo}
                    >
                      Mensaje
                    </label>
                    <textarea
                      id="mensaje"
                      placeholder="Escribe aquí los detalles de tu consulta o mensaje..."
                      style={{ resize: "none", fieldSizing: "content" }}
                      className={`${stylesContactanos.input_texto} ${stylesContactanos.textareaCampo}`}
                      {...register("mensaje", {
                        required: "El mensaje es requerido",
                      })}
                    />
                    {errors.mensaje && (
                      <p className={stylesContactanos.errorTexto}>
                        {errors.mensaje.message}
                      </p>
                    )}
                  </section>

                  <section className={stylesContactanos.campoGrupo}>
                    <label
                      htmlFor="correo"
                      className={stylesContactanos.etiquetaCampo}
                    >
                      Su Correo Electrónico
                    </label>
                    <input
                      id="correo"
                      type="email"
                      placeholder="Ej. correo@ejemplo.com"
                      className={stylesContactanos.input_texto}
                      {...register("correo", {
                        required: "El correo electrónico es requerido",
                        pattern: {
                          value:
                            /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/,
                          message:
                            "El formato del correo electrónico no es válido",
                        },
                      })}
                    />
                    {correoNoValido && (
                      <p className={stylesContactanos.errorTexto}>
                        El correo electrónico no está registrado
                      </p>
                    )}
                    {errors.correo && (
                      <p className={stylesContactanos.errorTexto}>
                        {errors.correo.message}
                      </p>
                    )}
                  </section>

                  <section className={stylesContactanos.campoGrupo}>
                    <label
                      htmlFor="telefono"
                      className={stylesContactanos.etiquetaCampo}
                    >
                      Teléfono
                    </label>
                    <input
                      id="telefono"
                      type="tel"
                      placeholder="Ej. +58 412 555 0199"
                      className={stylesContactanos.input_texto}
                      {...register("telefono", {
                        required: "El teléfono es requerido",
                        pattern: {
                          value: /^[0-9+\-\s()]+$/,
                          message: "Ingresa un número de teléfono válido",
                        },
                      })}
                    />
                    {errors.telefono && (
                      <p className={stylesContactanos.errorTexto}>
                        {errors.telefono.message}
                      </p>
                    )}
                  </section>

                  {errorEnvio && (
                    <p className={stylesContactanos.errorTexto}>{errorEnvio}</p>
                  )}
                  <section style={{ textAlign: "end" }}>
                    <button
                      type="submit"
                      className={stylesContactanos.botonPrincipal}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? "Enviando..." : "Enviar Correo"}
                    </button>
                  </section>
                </form>

                {mensajeCorreoAceptado && (
                  <Notificacion
                    usuarioRegistrado={usuarioRegistrado}
                    estatusActivo={estatusActivo}
                  />
                )}
              </section>
            </section>
          )}

          <section
            className={stylesContactanos.seccionSecundaria}
            style={{ height: "100%" }}
          >
            <section className={stylesContactanos.seccionAjustes}>
              <h2 className={stylesContactanos.tituloSeccion}>
                Nuestras Redes Sociales
              </h2>

              {Editando && puedeEditar ? (
                <section>
                  {camposRedes.map((campo, idx) => (
                    <section
                      key={campo.label}
                      className={stylesContactanos.campoGrupo}
                    >
                      <label className={stylesContactanos.etiquetaCampo}>
                        {campo.label}
                      </label>
                      <input
                        type="text"
                        className={stylesContactanos.input_texto}
                        value={editValues[idx] ?? ""}
                        onChange={(e) => handleFieldChange(idx, e.target.value)}
                      />
                    </section>
                  ))}

                  <section className={stylesContactanos.accionesEdicion}>
                    <button
                      type="button"
                      className={stylesContactanos.botonPrincipal}
                      onClick={guardarInformacion}
                      disabled={guardando}
                    >
                      {guardando ? "Guardando..." : "Guardar Cambios"}
                    </button>
                    <button
                      type="button"
                      className={stylesContactanos.botonSecundario}
                      onClick={() => setEditando(false)}
                    >
                      Cancelar
                    </button>
                  </section>
                </section>
              ) : (
                <section>
                  {camposRedes.map((campo, idx) => {
                    const valor = contactInfo[idx]?.contenido ?? "";
                    return (
                      <p
                        key={campo.label}
                        className={stylesContactanos.datoContacto}
                      >
                        <strong>{campo.label}:</strong>{" "}
                        {campo.esEnlace && valor ? (
                          <Link
                            href={valor}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={stylesContactanos.enlaceContacto}
                          >
                            {valor}
                          </Link>
                        ) : (
                          <span>{valor}</span>
                        )}
                      </p>
                    );
                  })}

                  {puedeEditar && (
                    <section className={stylesContactanos.accionesEdicion}>
                      <button
                        type="button"
                        className={stylesContactanos.botonPrincipal}
                        onClick={iniciarEdicion}
                      >
                        Editar
                      </button>
                    </section>
                  )}
                </section>
              )}
            </section>
          </section>
        </section>
      </main>
    </section>
  );
};

export default Contactanos;
