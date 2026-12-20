"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import stylesIniciarSesion from "../CSS/styles-iniciar-sesion.module.css";
import { useForm } from "react-hook-form";
import axios from "axios";

const OjoAbierto = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const OjoCerrado = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

const IniciarSesion = () => {
  const {
    register,
    handleSubmit,
    formState: { errors, isValid, isSubmitting },
  } = useForm({
    mode: "onChange",
  });

  const enrutadorMaster = useRouter();

  const [mostrarClave, setMostrarClave] = useState(false);
  const [temaActual, setTemaActual] = useState("claro");
  const [errorCredenciales, setErrorCredenciales] = useState(false);

  const mostrarPassword = () => {
    setMostrarClave((prev) => !prev);
  };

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

  const enviarDatos = async (datos) => {
    const { correo, clave } = datos;

    try {
      setErrorCredenciales(false);
      const datosEnviados = await axios.post("/API/iniciarSesion", {
        correo,
        clave,
      });

      if (!datosEnviados.data?.verificacionDeClave) {
        setErrorCredenciales(true);
      } else {
        setErrorCredenciales(false);
        enrutadorMaster.push("/noticias");
      }
    } catch (error) {
      console.error("Error al iniciar sesión:", error);
      setErrorCredenciales(true);
    }
  };

  return (
    <section className={stylesIniciarSesion.contenedorBody}>
      <section className={stylesIniciarSesion.barraSuperior}>
        <Link className={stylesIniciarSesion.enlace} href="/">
          Página Principal
        </Link>
      </section>

      <form
        className={stylesIniciarSesion.contenedor_form}
        onSubmit={handleSubmit(enviarDatos)}
        noValidate
      >
        <h1 className={stylesIniciarSesion.titulo_form}>Iniciar Sesión</h1>

        <label htmlFor="correo" className={stylesIniciarSesion.label}>
          Correo Electrónico
        </label>
        <input
          id="correo"
          className={stylesIniciarSesion.input_texto}
          type="email"
          {...register("correo", {
            required: "Introduzca su correo electrónico",
            pattern: {
              value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
              message: "Ingrese un correo electrónico válido",
            },
          })}
        />
        {errors.correo && (
          <section className={stylesIniciarSesion.seccionError}>
            <p className={stylesIniciarSesion.errorInput}>
              {errors.correo.message}
            </p>
          </section>
        )}

        <label htmlFor="clave" className={stylesIniciarSesion.labelClave}>
          Contraseña
        </label>
        <section className={stylesIniciarSesion.contenedor_input_password}>
          <input
            id="clave"
            className={`${stylesIniciarSesion.input_texto} ${stylesIniciarSesion.inputPassword}`}
            type={mostrarClave ? "text" : "password"}
            {...register("clave", {
              required: "Introduzca una contraseña",
            })}
          />
          <button
            type="button"
            className={stylesIniciarSesion.botonToggleClave}
            style={{ color: temaActual === "oscuro" ? "#f4f4f6" : "#141418" }}
            onClick={mostrarPassword}
            aria-label={
              mostrarClave ? "Ocultar contraseña" : "Mostrar contraseña"
            }
            title={mostrarClave ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {mostrarClave ? <OjoAbierto /> : <OjoCerrado />}
          </button>
        </section>
        {errors.clave && (
          <section className={stylesIniciarSesion.seccionError}>
            <p className={stylesIniciarSesion.errorInput}>
              {errors.clave.message}
            </p>
          </section>
        )}

        {errorCredenciales && (
          <section className={stylesIniciarSesion.seccionError}>
            <p className={stylesIniciarSesion.errorInput}>
              La contraseña o el correo electrónico son incorrectos
            </p>
          </section>
        )}

        <section className={stylesIniciarSesion.contenedor_passoword_perdida}>
          <Link className={stylesIniciarSesion.link_password} href="/registro">
            ¿Aún no tienes una cuenta?
          </Link>
          <Link
            className={stylesIniciarSesion.link_password}
            href="/recuperar_contrasena"
          >
            ¿Se ha olvidado de su contraseña?
          </Link>
        </section>

        <button
          disabled={!isValid || isSubmitting}
          type="submit"
          className={stylesIniciarSesion.boton}
        >
          {isSubmitting ? "Ingresando..." : "Iniciar Sesión"}
        </button>
      </form>
    </section>
  );
};

export default IniciarSesion;
