"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import "./CSS/aplicacion.css";
import DetallesInicio from "@/componentes/DetallesGenerales/DetallesInicio";
import stylesPaginaPrincipal from "./CSS/styles-pagina-principal.module.css";
import { Tiptap } from "@/componentes/DetallesGenerales/TipTap";

const PaginaPrincipal = () => {
  const [usuario, setUsuario] = useState(null);
  const [description, setDescription] = useState("");
  const [descripcionInicial, setDescripcionInicial] = useState("");
  const [editandoDescripcion, setEditandoDescripcion] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const obtenerPerfil = useCallback(async () => {
    try {
      const respuesta = await axios.get("/API/perfil");
      setUsuario(respuesta.data?.sesionUsuario ?? null);
    } catch (error) {
      console.error("Error al obtener el perfil:", error);
      setUsuario(null);
    }
  }, []);

  const [temaActual, setTemaActual] = useState("claro");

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

  const obtenerDescripcionInicial = useCallback(async () => {
    try {
      const respuesta = await axios.get("/API/descripcionInicial/1");
      const contenido =
        respuesta.data?.[0]?.contenido ??
        respuesta.data?.contenido ??
        respuesta.data?.[0]?.descripcion ??
        respuesta.data?.descripcion ??
        "";
      const textoSeguro = typeof contenido === "string" ? contenido : "";
      setDescripcionInicial(textoSeguro);
      setDescription(textoSeguro);
    } catch (error) {
      console.error("Error al obtener la descripción inicial:", error);
    }
  }, []);

  useEffect(() => {
    obtenerPerfil();
    obtenerDescripcionInicial();
  }, [obtenerPerfil, obtenerDescripcionInicial]);

  const cerrarPerfil = async () => {
    try {
      await axios.get("/API/cerrarPerfil");
      setUsuario(null);
      window.location.reload();
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  const alternarEdicion = () => {
    if (editandoDescripcion) {
      setDescription(descripcionInicial);
    } else {
      setDescription(descripcionInicial);
    }
    setEditandoDescripcion((prev) => !prev);
  };

  const guardarDescripcionInicial = async () => {
    try {
      setGuardando(true);
      const respuesta = await axios.put("/API/descripcionInicial/1", {
        description,
      });
      const actualizadoRaw =
        respuesta.data?.[0]?.contenido ??
        respuesta.data?.contenido ??
        respuesta.data?.[0]?.descripcion ??
        respuesta.data?.descripcion ??
        description;
      const actualizado =
        typeof actualizadoRaw === "string" ? actualizadoRaw : description;

      setDescripcionInicial(actualizado);
      setDescription(actualizado);
      setEditandoDescripcion(false);
    } catch (error) {
      console.error("Error al guardar la descripción:", error);
    } finally {
      setGuardando(false);
    }
  };

  const partesNombre = usuario?.nombreCompletoUsuario
    ? usuario.nombreCompletoUsuario.trim().split(/\s+/)
    : [];
  const nombreCorto =
    partesNombre.length > 0
      ? `${partesNombre[0]} ${partesNombre[2] ?? partesNombre[1] ?? ""}`.trim()
      : "";

  const puedeEditar =
    usuario !== null && usuario?.idRol !== 2 && usuario?.idRol !== 3;

  return (
    <section className={stylesPaginaPrincipal.contenedorGeneral}>
      <header className={stylesPaginaPrincipal.header}>
        <Link className={stylesPaginaPrincipal.enlaceNormal} href="/">
          <h1 className={stylesPaginaPrincipal.tituloHeader}>EpíComputers</h1>
        </Link>

        <nav
          aria-label="Navegación principal"
          className={`${stylesPaginaPrincipal.seccionEnlace} ${stylesPaginaPrincipal.seccionEnlaceAumentada}`}
        >
          <Link className={stylesPaginaPrincipal.enlace} href="/noticias">
            Noticias
          </Link>
          <Link className={stylesPaginaPrincipal.enlace} href="/sobre_nosotros">
            Sobre Nosotros
          </Link>
          <Link className={stylesPaginaPrincipal.enlace} href="/contactanos">
            Contáctanos
          </Link>
        </nav>

        <section className={stylesPaginaPrincipal.seccionEnlace}>
          {usuario ? (
            <>
              <Link
                className={`${stylesPaginaPrincipal.enlace} ${stylesPaginaPrincipal.usuarioPerfil}`}
                href="/perfil"
              >
                <Image
                  className={stylesPaginaPrincipal.imagenes}
                  width={36}
                  height={36}
                  src={usuario?.fotoPerfil || "/Imagenes/epigrafe73.png"}
                  alt={nombreCorto || "Imagen de perfil"}
                />
                <section className={stylesPaginaPrincipal.usuarioDatos}>
                  <span>{nombreCorto}</span>
                  <span className={stylesPaginaPrincipal.usuarioCorreo}>
                    {usuario.correoElectronicoDeUsuario}
                  </span>
                </section>
              </Link>

              <button
                type="button"
                className={`${stylesPaginaPrincipal.enlace} ${stylesPaginaPrincipal.usuarioPerfil}`}
                onClick={cerrarPerfil}
              >
                Cerrar Sesión
              </button>
            </>
          ) : (
            <>
              <Link
                className={stylesPaginaPrincipal.enlace}
                href="/iniciar_sesion"
              >
                Iniciar Sesión
              </Link>
              <Link className={stylesPaginaPrincipal.enlace} href="/registro">
                Registrarse
              </Link>
            </>
          )}
        </section>
      </header>

      <main className={stylesPaginaPrincipal.main}>
        <section className={stylesPaginaPrincipal.seccionSecundariaAjuste}>
          <section className={stylesPaginaPrincipal.seccionPrincipal}>
            <section className={stylesPaginaPrincipal.seccionFlexPrincipal}>
              <section className={stylesPaginaPrincipal.secctionInformacion}>
                <span className={stylesPaginaPrincipal.insigniaHero}>
                  Equipos a medida
                </span>

                <h2 className={stylesPaginaPrincipal.tituloSeccion}>
                  La PC Gamer de Tus Sueños - EpíComputers
                </h2>

                {editandoDescripcion ? (
                  <section className="App">
                    <Tiptap
                      setDescription={setDescription}
                      initialContent={description}
                    />
                  </section>
                ) : (
                  <DetallesInicio Descripcion={descripcionInicial} />
                )}

                {puedeEditar && (
                  <section className={stylesPaginaPrincipal.accionesEdicion}>
                    <button
                      type="button"
                      className={stylesPaginaPrincipal.botonEditar}
                      onClick={alternarEdicion}
                      aria-label="Cambiar descripción inicial"
                    >
                      <Image
                        width={18}
                        height={18}
                        src={
                          temaActual === "oscuro"
                            ? "/editar-theme-white.svg"
                            : "/editar-theme-black.svg"
                        }
                        alt="Editar"
                      />
                      <span>{editandoDescripcion ? "Cancelar" : "Editar"}</span>
                    </button>

                    {editandoDescripcion && (
                      <button
                        type="button"
                        className={stylesPaginaPrincipal.botonGuardar}
                        onClick={guardarDescripcionInicial}
                        disabled={guardando}
                      >
                        {guardando ? "Guardando..." : "Guardar Cambios"}
                      </button>
                    )}
                  </section>
                )}
              </section>

              <section className={stylesPaginaPrincipal.seccionElementos}>
                <section className={stylesPaginaPrincipal.marcoImagen}>
                  <Image
                    className={stylesPaginaPrincipal.elemento}
                    src="/Imagenes/PCGamer.png"
                    width={900}
                    height={720}
                    loading="eager"
                    alt="PC Gamer armada por EpíComputers"
                  />
                </section>
              </section>
            </section>
          </section>
        </section>
      </main>
    </section>
  );
};

export default PaginaPrincipal;
