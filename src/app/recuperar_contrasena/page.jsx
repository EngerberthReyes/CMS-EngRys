"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Notificacion } from "@/componentes/notificacionRestrablecer/notificaciones.jsx";
import stylesClave from "../CSS/styles-recuperar-clave.module.css";
import { useForm } from "react-hook-form";
import axios from "axios";
import { useRouter } from "next/navigation";

const RecuperarClave = () => {
  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onChange",
  });

  const enrutadorMaster = useRouter();

  const [temaActual, setTemaActual] = useState("claro");
  const [mensajeCorreoAceptado, setMensajeCorreoAceptado] = useState(false);
  const [pasoFormulario, setPasoFormulario] = useState(1);
  const [tiempoRestante, setTiempoRestante] = useState(600);
  const [codigoConfirmado, setCodigoConfirmado] = useState("");
  const [correoNoValido, setCorreoNoValido] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState("");
  const [email, setEmail] = useState("");
  const [mostrarClave, setMostrarClave] = useState(false);
  const [usuarioRegistrado, setUsuarioRegistrado] = useState(false);
  const [estatusActivo, setEstatusActivo] = useState(false);
  const [actualizandoClave, setActualizandoClave] = useState(false);

  useEffect(() => {
    if (!correoNoValido) return;
    const timeout = setTimeout(() => {
      setCorreoNoValido(false);
    }, 4000);
    return () => clearTimeout(timeout);
  }, [correoNoValido]);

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

  const retroceder = () => {
    setErrorGeneral("");
    clearErrors("codigoEnviado");
    setPasoFormulario(1);
    setTiempoRestante(600);
  };

  const mostrarPassword = () => {
    setMostrarClave((prev) => !prev);
  };

  useEffect(() => {
    if (pasoFormulario !== 2) return;

    if (tiempoRestante <= 0) {
      setCodigoConfirmado("");
      enrutadorMaster.push("/iniciar_sesion");
      return;
    }

    const intervaloDeTiempo = setInterval(() => {
      setTiempoRestante((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(intervaloDeTiempo);
  }, [pasoFormulario, tiempoRestante, enrutadorMaster]);

  const padNumber = (numero) => (numero < 10 ? `0${numero}` : `${numero}`);

  const minutos = Math.floor(tiempoRestante / 60);
  const segundos = tiempoRestante % 60;
  const minutosFormateados = padNumber(minutos);
  const segundosFormateados = padNumber(segundos);

  let mostrarTexto;
  if (minutos === 0 && segundos === 0) {
    mostrarTexto = "Tiempo agotado";
  } else if (minutos > 0) {
    mostrarTexto = `${minutosFormateados}:${segundosFormateados} Minutos Restantes`;
  } else {
    mostrarTexto = `${segundosFormateados} Segundos Restantes`;
  }

  // Paso 1: Solicitar envío de código al backend
  const enviarDatos = async (dato) => {
    setErrorGeneral("");
    setCorreoNoValido(false);

    try {
      const correoElectronico = dato.correo.trim();
      const respuesta = await axios.post("/API/auth", {
        correoElectronico,
      });

      const datos = respuesta.data;
      if (!datos?.enviado) return;

      setUsuarioRegistrado(true);
      setEstatusActivo(true);
      setMensajeCorreoAceptado(true);
      setEmail(datos.usuario?.correo_electronico || correoElectronico);
      setTiempoRestante(600);
      setPasoFormulario(2);
    } catch (error) {
      if (error?.response?.status === 404) {
        setCorreoNoValido(true);
      } else {
        setErrorGeneral(
          error?.response?.data?.error ||
            "No se pudo enviar el correo de recuperación.",
        );
      }
      console.error("Error al solicitar código:", error);
    } finally {
      setTimeout(() => {
        setUsuarioRegistrado(false);
        setEstatusActivo(false);
        setMensajeCorreoAceptado(false);
      }, 4000);
    }
  };

  // Paso 2: Validar formato y guardar código para enviarlo junto a la nueva clave
  const avanzarDesdeCodigo = async () => {
    setErrorGeneral("");
    const esValido = await trigger("codigoEnviado");
    if (!esValido) return;

    const codigoIngresado = String(getValues("codigoEnviado") || "")
      .trim()
      .toUpperCase();

    setCodigoConfirmado(codigoIngresado);
    setPasoFormulario(3);
  };

  // Paso 3: Enviar código + nueva contraseña para actualizar en backend
  const actualizarClaveFuncion = async (data) => {
    setErrorGeneral("");
    const nuevaClaveValor = data?.nuevaClave;
    if (!nuevaClaveValor) return;

    try {
      setActualizandoClave(true);
      await axios.put("/api/auth", {
        email,
        codigo: codigoConfirmado,
        nuevaClave: nuevaClaveValor,
      });
      enrutadorMaster.push("/iniciar_sesion");
    } catch (error) {
      const mensajeServidor =
        error?.response?.data?.error || "Error al restablecer la contraseña.";
      setErrorGeneral(mensajeServidor);

      // Si el código expiró o es inválido, regresa al paso 2
      if (
        mensajeServidor.toLowerCase().includes("código") ||
        mensajeServidor.toLowerCase().includes("expirado")
      ) {
        setError("codigoEnviado", {
          type: "manual",
          message: mensajeServidor,
        });
        setPasoFormulario(2);
      }
      console.error("Error al restablecer contraseña:", error);
    } finally {
      setActualizandoClave(false);
    }
  };

  const manejarSubmitFormulario = (e) => {
    if (pasoFormulario === 1) {
      return handleSubmit(enviarDatos)(e);
    }
    e.preventDefault();
    if (pasoFormulario === 2) {
      avanzarDesdeCodigo();
    } else if (pasoFormulario === 3) {
      handleSubmit(actualizarClaveFuncion)(e);
    }
  };

  return (
    <section className={stylesClave.contenedorBody}>
      <section className={stylesClave.barraSuperior}>
        <Link className={stylesClave.enlace} href="/">
          Página Principal
        </Link>
      </section>

      <form
        className={stylesClave.contenedor_form}
        onSubmit={manejarSubmitFormulario}
        noValidate
      >
        {pasoFormulario === 1 && (
          <>
            <h1 className={stylesClave.titulo_form}>Restablecer Contraseña</h1>

            <label htmlFor="correo" className={stylesClave.label}>
              Correo Electrónico
            </label>
            <input
              id="correo"
              className={stylesClave.input_texto}
              type="email"
              {...register("correo", {
                required: "Introduzca su Correo Electrónico",
                pattern: {
                  value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
                  message: "Formato de Correo Electrónico Inválido",
                },
              })}
            />

            {errors.correo && (
              <section className={stylesClave.seccionError}>
                <p className={stylesClave.errorInput}>
                  {errors.correo.message}
                </p>
              </section>
            )}

            {correoNoValido && (
              <section className={stylesClave.seccionError}>
                <p className={stylesClave.errorInput}>
                  El Correo Electrónico Introducido No Está Registrado
                </p>
              </section>
            )}

            {errorGeneral && (
              <section className={stylesClave.seccionError}>
                <p className={stylesClave.errorInput}>{errorGeneral}</p>
              </section>
            )}

            <section className={stylesClave.contenedor_passoword_perdida}>
              <Link className={stylesClave.link_password} href="/registro">
                ¿Aún no tienes una cuenta?
              </Link>
              <Link
                className={stylesClave.link_password}
                href="/iniciar_sesion"
              >
                ¿Ya tienes una cuenta?
              </Link>
            </section>

            <button
              type="submit"
              disabled={isSubmitting}
              className={stylesClave.boton}
            >
              {isSubmitting ? "Enviando..." : "Enviar Código de Verificación"}
            </button>
          </>
        )}

        {mensajeCorreoAceptado && (
          <Notificacion
            usuarioRegistrado={usuarioRegistrado}
            estatusActivo={estatusActivo}
          />
        )}

        {pasoFormulario === 2 && (
          <>
            <h1 className={stylesClave.titulo_form}>
              El Correo Ha Sido Enviado
            </h1>

            <label htmlFor="codigoEnviarInput" className={stylesClave.label}>
              Introduzca el Código de su Correo, El Código Expirará en{" "}
              {mostrarTexto}
            </label>

            <input
              id="codigoEnviarInput"
              className={stylesClave.input_texto}
              type="text"
              {...register("codigoEnviado", {
                required:
                  "Introduzca el Código Enviado a Su Correo Electrónico",
                minLength: {
                  value: 4,
                  message: "El Código Introducido Es Incorrecto",
                },
              })}
            />

            {errors.codigoEnviado && (
              <section className={stylesClave.seccionError}>
                <p className={stylesClave.errorInput}>
                  {errors.codigoEnviado.message}
                </p>
              </section>
            )}

            {errorGeneral && (
              <section className={stylesClave.seccionError}>
                <p className={stylesClave.errorInput}>{errorGeneral}</p>
              </section>
            )}

            <section className={stylesClave.accionesPaso}>
              <button
                className={stylesClave.boton}
                type="button"
                onClick={retroceder}
              >
                Volver Atrás
              </button>
              <button
                className={stylesClave.boton}
                type="button"
                onClick={avanzarDesdeCodigo}
              >
                Aceptar Código
              </button>
            </section>
          </>
        )}

        {pasoFormulario === 3 && (
          <>
            <h1 className={stylesClave.titulo_form}>Recuperar Contraseña</h1>

            <label htmlFor="clave" className={stylesClave.labelClave}>
              Restablezca su Contraseña
            </label>

            <section className={stylesClave.contenedor_input_password}>
              <input
                id="clave"
                className={`${stylesClave.input_texto} ${stylesClave.inputPassword}`}
                type={mostrarClave ? "text" : "password"}
                {...register("nuevaClave", {
                  required: "Introduzca una Contraseña",
                  minLength: {
                    value: 8,
                    message: "La Contraseña debe tener al menos 8 caracteres",
                  },
                })}
              />

              <button
                type="button"
                className={stylesClave.botonToggleClave}
                onClick={mostrarPassword}
                aria-label={
                  mostrarClave ? "Ocultar contraseña" : "Mostrar contraseña"
                }
              >
                <Image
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
                    mostrarClave ? "Ocultar Contraseña" : "Mostrar Contraseña"
                  }
                />
              </button>
            </section>

            {errors.nuevaClave && (
              <section className={stylesClave.seccionError}>
                <p className={stylesClave.errorInput}>
                  {errors.nuevaClave.message}
                </p>
              </section>
            )}

            {errorGeneral && (
              <section className={stylesClave.seccionError}>
                <p className={stylesClave.errorInput}>{errorGeneral}</p>
              </section>
            )}

            <button
              disabled={actualizandoClave}
              className={stylesClave.boton}
              type="button"
              onClick={handleSubmit(actualizarClaveFuncion)}
            >
              {actualizandoClave ? "Guardando..." : "Restablecer Contraseña"}
            </button>
          </>
        )}
      </form>
    </section>
  );
};

export default RecuperarClave;
