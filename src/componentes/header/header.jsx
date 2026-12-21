"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import axios from "axios";
import stylesPaginaPrincipal from "@/app/CSS/styles-pagina-principal.module.css";

const Header = ({ onUsuarioCargado }) => {
  const [usuario, setUsuario] = useState(null);
  const [cargandoUsuario, setCargandoUsuario] = useState(true);

  useEffect(() => {
    const obtenerPerfil = async () => {
      try {
        const respuesta = await axios.get("/API/perfil");
        const datosUsuario = respuesta.data?.sesionUsuario ?? null;
        setUsuario(datosUsuario);
        if (onUsuarioCargado) onUsuarioCargado(datosUsuario);
      } catch (error) {
        console.error("Error al obtener el perfil:", error);
        setUsuario(null);
        if (onUsuarioCargado) onUsuarioCargado(null);
      } finally {
        setCargandoUsuario(false);
      }
    };

    obtenerPerfil();
  }, [onUsuarioCargado]);

  const cerrarPerfil = async () => {
    try {
      await axios.get("/API/cerrarPerfil");
      setUsuario(null);
      if (onUsuarioCargado) onUsuarioCargado(null);
      window.location.reload();
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  const partesNombre = usuario?.nombreCompletoUsuario
    ? usuario.nombreCompletoUsuario.trim().split(/\s+/)
    : [];
  const nombreCorto =
    partesNombre.length > 0
      ? `${partesNombre[0]} ${partesNombre[2] ?? partesNombre[1] ?? ""}`.trim()
      : "";

  return (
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
        {cargandoUsuario ? null : usuario ? (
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
  );
};

export default Header;
