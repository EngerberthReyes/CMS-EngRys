"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import axios from "axios";
import { useRouter } from "next/navigation";
import "../CSS/aplicacion.css";
import { Notificacion } from "@/componentes/notificaciones/notificaciones.jsx";
import Header from "@/componentes/header/header";
import { hash } from "bcryptjs";
import { Tiptap } from "@/componentes/DetallesGenerales/TipTap";
import Loading from "@/componentes/loading/loading.jsx";
import stylesRegistro from "../CSS/styles-registro.module.css";
import { validarCampoUrl } from "@/utilidades/validarUrlRed";

const TITULOS_PASOS = {
  1: "Datos personales básicos",
  2: "Ubicación y dirección de residencia",
  3: "Redes sociales y presencia web",
  4: "Credenciales de acceso",
};

const MUNICIPIOS_RESPALDO_VE = {
  "Distrito Capital": ["Libertador"],
  Miranda: ["Sucre", "Baruta", "Chacao", "El Hatillo", "Plaza", "Zamora"],
  Carabobo: [
    "Valencia",
    "Naguanagua",
    "San Diego",
    "Los Guayos",
    "Puerto Cabello",
  ],
  Aragua: ["Girardot", "Santiago Mariño", "José Félix Ribas", "Sucre"],
  Zulia: ["Maracaibo", "San Francisco", "Cabimas"],
  Lara: ["Iribarren", "Palavecino"],
  Anzoátegui: ["Simón Bolívar", "Diego Bautista Urbaneja", "Sotillo"],
  Bolívar: ["Caroní", "Heres"],
};

const PARROQUIAS_RESPALDO_VE = {
  Libertador: [
    "El Recreo",
    "Chacao",
    "Sucre",
    "Caricuao",
    "Antímano",
    "La Vega",
  ],
  Sucre: ["Petare", "Leoncio Martínez", "Caujarito", "Filas de Mariche"],
  Baruta: ["Baruta", "El Cafetal", "Las Minas de Baruta"],
  Chacao: ["Chacao"],
  Valencia: [
    "San José",
    "Catedral",
    "El Socorro",
    "Rafael Urdaneta",
    "Miguel Peña",
  ],
  Maracaibo: [
    "Chiquinquirá",
    "Juana de Ávila",
    "Olegario Villalobos",
    "Coquivacoa",
  ],
  Iribarren: ["Catedral", "Concepción", "Juan de Villegas", "Santa Rosa"],
};

const MESES = [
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

const Registro = () => {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors },
  } = useForm({
    mode: "onChange",
    defaultValues: {
      nacionalidad: "V",
      sexo: "",
      pais: "",
      estado: "",
      ciudad: "",
      municipio: "",
      parroquia: "",
      codigo: "",
    },
  });

  const [usuario, setUsuario] = useState(null);
  const [fechaActual, setFechaActual] = useState("");
  const [diaNac, setDiaNac] = useState("");
  const [mesNac, setMesNac] = useState("");
  const [anioNac, setAnioNac] = useState("");
  const [pasoFormulario, setPasoFormulario] = useState(1);
  const [mostrarClave, setMostrarClave] = useState(false);
  const [mostrarSegundaClave, setMostrarSegundaClave] = useState(false);
  const [description, setDescriptionEstado] = useState("");

  const setDescription = useCallback(
    (valor) => {
      const texto =
        typeof valor === "string"
          ? valor
          : String(valor?.html ?? valor?.target?.value ?? "");
      setDescriptionEstado(texto);
      setValue("direccionDescripcion", texto);
    },
    [setValue],
  );
  const [usuarioRegistrado, setUsuarioRegistrado] = useState(false);
  const [estatusActivo, setEstatusActivo] = useState(false);
  const [mensajeErrorSubmit, setMensajeErrorSubmit] = useState("");
  const [imagenSitioWeb, setImagenSitioWeb] = useState(null);
  const [interruptorLoading, setInterruptorLoading] = useState(false);
  const [enviandoRegistro, setEnviandoRegistro] = useState(false);
  const [registroCompletado, setRegistroCompletado] = useState(false);

  const [cedulas, setCedulas] = useState([]);
  const [mensajeCedula, setMensajeCedula] = useState("");
  const [estatusCedula, setEstatusCedula] = useState(false);

  const [correos, setCorreos] = useState([]);
  const [mensajeCorreo, setMensajeCorreo] = useState("");
  const [estatusCorreo, setEstatusCorreo] = useState(false);

  const [estado, setEstado] = useState([]);
  const [ciudad, setCiudad] = useState([]);
  const [municipio, setMunicipio] = useState([]);
  const [parroquia, setParroquia] = useState([]);
  const [paises, setPaises] = useState([]);

  const [codigoPostal] = useState([
    "1000 - Distrito Capital",
    "1070 - Miranda",
    "1160 - Vargas",
    "2001 - Carabobo",
    "2052 - Falcón",
    "2101 - Aragua",
    "2201 - Cojedes",
    "2301 - Guárico",
    "3001 - Lara",
    "3101 - Trujillo",
    "3137 - Zulia",
    "3201 - Yaracuy",
    "3301 - Portuguesa",
    "5001 - Táchira",
    "5063 - Apure",
    "5101 - Mérida",
    "5201 - Barinas",
    "6001 - Anzoátegui",
    "6101 - Sucre",
    "6201 - Monagas",
    "6301 - Nueva Esparta",
    "8001 - Bolívar",
  ]);

  const enrutadorMaster = useRouter();

  const clave = watch("clave");
  const repetirClave = watch("repetirClave");
  const cedula = watch("cedula");
  const correo = watch("correo");
  const sitioWeb = watch("sitio_web");
  const nacionalidad = watch("nacionalidad");
  const pais = watch("pais");
  const estadoSeleccionado = watch("estado");
  const municipioSeleccionado = watch("municipio");

  const valores = watch();
  const llenos = (...campos) =>
    campos.every((c) => String(valores?.[c] ?? "").trim() !== "");
  const sinErrores = (...campos) => campos.every((c) => !errors[c]);
  const esVenezuelaSel =
    String(valores?.pais || "").toLowerCase() === "venezuela";

  const pasoCompleto = (() => {
    switch (pasoFormulario) {
      case 1:
        return (
          llenos(
            "nombres",
            "apellido",
            "nacionalidad",
            "cedula",
            "sexo",
            "nacimiento",
          ) &&
          sinErrores(
            "nombres",
            "apellido",
            "nacionalidad",
            "cedula",
            "sexo",
            "nacimiento",
          ) &&
          !estatusCedula
        );
      case 2:
        return (
          llenos("pais", "estado", "ciudad") &&
          (!esVenezuelaSel || llenos("municipio", "parroquia", "codigo")) &&
          sinErrores(
            "pais",
            "estado",
            "ciudad",
            "municipio",
            "parroquia",
            "codigo",
          )
        );
      case 3:
        return sinErrores("facebook", "instagram", "x", "tiktok", "sitio_web");
      case 4:
        return (
          llenos("correo", "clave", "repetirClave") &&
          String(valores.clave).length >= 6 &&
          valores.clave === valores.repetirClave &&
          sinErrores("correo", "clave", "repetirClave") &&
          !estatusCorreo &&
          !enviandoRegistro
        );
      default:
        return false;
    }
  })();
  const estiloDeshabilitado = !pasoCompleto
    ? { opacity: 0.5, cursor: "not-allowed" }
    : undefined;

  useEffect(() => {
    const fechaHoy = new Date().toISOString().split("T")[0];
    setFechaActual(fechaHoy);
  }, []);

  const anioActual = new Date().getFullYear();
  const aniosNacimiento = Array.from({ length: 120 }, (_, i) => anioActual - i);
  const diasEnMes =
    mesNac !== ""
      ? new Date(Number(anioNac) || 2000, Number(mesNac), 0).getDate()
      : 31;
  const diasNacimiento = Array.from({ length: diasEnMes }, (_, i) => i + 1);

  useEffect(() => {
    if (diaNac !== "" && Number(diaNac) > diasEnMes) {
      setDiaNac("");
      return;
    }
    if (diaNac !== "" && mesNac !== "" && anioNac !== "") {
      const mm = String(mesNac).padStart(2, "0");
      const dd = String(diaNac).padStart(2, "0");
      setValue("nacimiento", `${anioNac}-${mm}-${dd}`, {
        shouldValidate: true,
      });
    } else {
      setValue("nacimiento", "", { shouldValidate: false });
    }
  }, [diaNac, mesNac, anioNac, diasEnMes, setValue]);

  useEffect(() => {
    const obtenerInformacionBaseDeDatos = async () => {
      try {
        const respuesta = await axios.get("/API/personas");
        const dataPersona = Array.isArray(respuesta.data?.personas)
          ? respuesta.data.personas
          : [];
        const listaPaises = Array.isArray(respuesta.data?.paises)
          ? respuesta.data.paises
          : [];

        setCorreos(
          dataPersona.map((item) => item.correo_electronico).filter(Boolean),
        );
        setCedulas(
          dataPersona
            .map((item) => (item.cedula ? String(item.cedula) : ""))
            .filter(Boolean),
        );

        const nombresPaises = listaPaises
          .map((item) => item.pais || item.nombre_pais || item.name)
          .filter(Boolean);
        setPaises(Array.from(new Set(nombresPaises)));
      } catch (error) {
        console.error("Error al obtener datos de la base de datos:", error);
      }
    };
    obtenerInformacionBaseDeDatos();
  }, []);

  useEffect(() => {
    if (nacionalidad === "V") {
      setValue("pais", "Venezuela", { shouldValidate: true });
    } else {
      setValue("pais", "");
    }
  }, [nacionalidad, setValue]);

  const paisesDisponibles = nacionalidad === "V" ? ["Venezuela"] : paises;

  const pedirUbicacion = async (params, clave) => {
    try {
      const respuesta = await axios.get("/API/personas", { params });
      const filas = Array.isArray(respuesta.data?.[clave])
        ? respuesta.data[clave]
        : [];
      return Array.from(new Set(filas.map((f) => f.nombre).filter(Boolean)));
    } catch (error) {
      console.error(`Error al obtener ${clave}:`, error);
      return [];
    }
  };

  useEffect(() => {
    let cancelado = false;
    setValue("estado", "");
    setValue("ciudad", "");
    setValue("municipio", "");
    setValue("parroquia", "");
    setEstado([]);
    setCiudad([]);
    setMunicipio([]);
    setParroquia([]);
    if (!pais) return;

    (async () => {
      const lista = await pedirUbicacion(
        { recurso: "estados", pais },
        "estados",
      );
      if (!cancelado) setEstado(lista);
    })();
    return () => {
      cancelado = true;
    };
  }, [pais, setValue]);

  useEffect(() => {
    let cancelado = false;
    setValue("ciudad", "");
    setValue("municipio", "");
    setValue("parroquia", "");
    setCiudad([]);
    setMunicipio([]);
    setParroquia([]);
    if (!pais || !estadoSeleccionado) return;

    (async () => {
      const ciudades = await pedirUbicacion(
        { recurso: "ciudades", pais, estado: estadoSeleccionado },
        "ciudades",
      );
      if (!cancelado) setCiudad(ciudades);

      if (String(pais).toLowerCase() === "venezuela") {
        const municipios = await pedirUbicacion(
          { recurso: "municipios", estado: estadoSeleccionado },
          "municipios",
        );
        if (!cancelado) {
          setMunicipio(
            municipios.length > 0
              ? municipios
              : MUNICIPIOS_RESPALDO_VE[estadoSeleccionado] || [],
          );
        }
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [estadoSeleccionado, pais, setValue]);

  useEffect(() => {
    let cancelado = false;
    setValue("parroquia", "");
    setParroquia([]);
    if (
      !pais ||
      String(pais).toLowerCase() !== "venezuela" ||
      !estadoSeleccionado ||
      !municipioSeleccionado
    )
      return;

    (async () => {
      const lista = await pedirUbicacion(
        {
          recurso: "parroquias",
          estado: estadoSeleccionado,
          municipio: municipioSeleccionado,
        },
        "parroquias",
      );
      if (!cancelado) {
        setParroquia(
          lista.length > 0
            ? lista
            : PARROQUIAS_RESPALDO_VE[municipioSeleccionado] || [],
        );
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [municipioSeleccionado, estadoSeleccionado, pais, setValue]);

  useEffect(() => {
    if (cedula && cedulas.includes(String(cedula))) {
      setMensajeCedula("Esta cédula ya está registrada");
      setEstatusCedula(true);
    } else {
      setEstatusCedula(false);
    }
  }, [cedula, cedulas]);

  useEffect(() => {
    if (correo && correos.includes(correo)) {
      setMensajeCorreo("Este correo electrónico ya está registrado");
      setEstatusCorreo(true);
    } else {
      setEstatusCorreo(false);
    }
  }, [correo, correos]);

  useEffect(() => {
    const screenShot = async (url) => {
      setInterruptorLoading(true);
      setImagenSitioWeb(null);
      try {
        const respuesta = await axios.get(
          `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(url)}`,
        );
        const screenshotBase64 =
          respuesta?.data?.lighthouseResult?.audits?.["final-screenshot"]
            ?.details?.data;

        if (screenshotBase64) {
          const base64Imagen = screenshotBase64.split(";base64,").pop();
          const imagenBlob = await fetch(
            `data:image/jpeg;base64,${base64Imagen}`,
          ).then((res) => res.blob());
          setImagenSitioWeb(URL.createObjectURL(imagenBlob));
        }
      } catch (error) {
        console.error("Error obteniendo captura del sitio web:", error);
      } finally {
        setInterruptorLoading(false);
      }
    };

    if (sitioWeb && !errors.sitio_web) {
      const timer = setTimeout(() => screenShot(sitioWeb), 700);
      return () => clearTimeout(timer);
    } else {
      setInterruptorLoading(false);
      setImagenSitioWeb(null);
    }
  }, [sitioWeb, errors.sitio_web]);

  const siguienteFormulario = async () => {
    setMensajeErrorSubmit("");
    if (!pasoCompleto) return;
    let camposAValidar = [];

    if (pasoFormulario === 1) {
      camposAValidar = [
        "nombres",
        "apellido",
        "nacionalidad",
        "cedula",
        "sexo",
        "nacimiento",
      ];
      if (estatusCedula) return;
    } else if (pasoFormulario === 2) {
      camposAValidar = ["pais", "estado", "ciudad"];
      if (String(pais).toLowerCase() === "venezuela") {
        camposAValidar.push("municipio", "parroquia", "codigo");
      }
    } else if (pasoFormulario === 3) {
      camposAValidar = ["facebook", "instagram", "x", "tiktok", "sitio_web"];
    }

    const valido = await trigger(camposAValidar);
    if (valido) {
      setPasoFormulario((prev) => Math.min(prev + 1, 4));
    }
  };

  const formularioPrevio = () => {
    setMensajeErrorSubmit("");
    setPasoFormulario((prev) => Math.max(prev - 1, 1));
  };

  const onSubmit = async (data) => {
    setMensajeErrorSubmit("");

    if (pasoFormulario !== 4) {
      siguienteFormulario();
      return;
    }
    if (!pasoCompleto) return;

    if (estatusCorreo) {
      setMensajeErrorSubmit("Este correo electrónico ya está registrado.");
      return;
    }

    if (data.clave !== data.repetirClave) {
      setMensajeErrorSubmit("Las contraseñas no coinciden.");
      return;
    }

    setEnviandoRegistro(true);
    try {
      const claveHash = await hash(data.clave, 11);
      const respuesta = await axios.post("/API/personas", {
        nombres: data.nombres,
        apellido: data.apellido,
        cedula: data.cedula,
        sexo: data.sexo,
        nacionalidad: data.nacionalidad,
        nacimiento: data.nacimiento,
        direccionDescripcion: data.direccionDescripcion ?? description,
        pais: data.pais,
        estado: data.estado,
        ciudad: data.ciudad,
        municipio: data.municipio || "",
        parroquia: data.parroquia || "",
        codigo: data.codigo || "",
        facebook: data.facebook || "",
        instagram: data.instagram || "",
        x: data.x || "",
        tiktok: data.tiktok || "",
        sitio_web: data.sitio_web || "",
        correo: data.correo,
        claveHash,
        repetirClave: data.repetirClave,
        imagenSitioWeb: null,
      });

      if (respuesta.status === 200 || respuesta.status === 201) {
        setRegistroCompletado(true);
        setUsuarioRegistrado(true);
        setEstatusActivo(true);
        setTimeout(() => {
          enrutadorMaster.push("/iniciar_sesion");
        }, 3000);
      }
    } catch (error) {
      console.error("Error al registrar usuario:", error);
      const datosError = error?.response?.data;
      const msg = [
        datosError?.error ||
          datosError?.mensaje ||
          "Ocurrió un error al grabar los datos.",
        datosError?.paso ? `(paso: ${datosError.paso})` : "",
        datosError?.detalle ? `Detalle: ${datosError.detalle}` : "",
      ]
        .filter(Boolean)
        .join(" ");
      setMensajeErrorSubmit(msg);
      setEstatusActivo(false);
    } finally {
      setEnviandoRegistro(false);
      setTimeout(() => {
        setUsuarioRegistrado(false);
      }, 4000);
    }
  };

  return (
    <>
      <Header onUsuarioCargado={setUsuario} />
      <main className={stylesRegistro.contenedorBody}>
        <nav className={stylesRegistro.barraSuperior}>
          <Link className={stylesRegistro.enlace} href="/">
            Página Principal
          </Link>
          <Link className={stylesRegistro.enlace} href="/iniciar_sesion">
            Iniciar Sesión
          </Link>
        </nav>

        {usuarioRegistrado && (
          <Notificacion
            mensaje="Usuario registrado con éxito. Redirigiendo a iniciar sesión..."
            estatus={estatusActivo}
          />
        )}

        {mensajeErrorSubmit && (
          <section className={stylesRegistro.errorInput} role="alert">
            {mensajeErrorSubmit}
          </section>
        )}

        <form
          className={stylesRegistro.contenedor_form}
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <header className={stylesRegistro.seccionTitulo}>
            <h1 className={stylesRegistro.titulo_form}>Crear Cuenta</h1>
            <span className={stylesRegistro.indicadorPaso}>
              Paso {pasoFormulario} de 4
            </span>
          </header>

          <p className={stylesRegistro.subtituloPaso}>
            {TITULOS_PASOS[pasoFormulario]}
          </p>

          <section className={stylesRegistro.barraProgreso}>
            <section
              className={stylesRegistro.barraProgresoRelleno}
              style={{ width: `${(pasoFormulario / 4) * 100}%` }}
            />
          </section>

          {}
          {pasoFormulario === 1 && (
            <>
              <section className={stylesRegistro.filaDoble}>
                <section className={stylesRegistro.grupoCampo}>
                  <label htmlFor="nombre" className={stylesRegistro.label}>
                    Nombres
                  </label>
                  <input
                    id="nombre"
                    className={stylesRegistro.input_texto}
                    type="text"
                    placeholder="Ej. Juan Carlos"
                    {...register("nombres", {
                      required: "Introduzca su nombre completo",
                      pattern: {
                        value: /^[a-zA-ZñÑáéíóúÁÉÍÓÚ\s]+$/,
                        message: "Solo se permiten letras",
                      },
                    })}
                  />
                  {errors.nombres && (
                    <p className={stylesRegistro.errorInput}>
                      {errors.nombres.message}
                    </p>
                  )}
                </section>

                <section className={stylesRegistro.grupoCampo}>
                  <label htmlFor="apellido" className={stylesRegistro.label}>
                    Apellidos
                  </label>
                  <input
                    id="apellido"
                    className={stylesRegistro.input_texto}
                    type="text"
                    placeholder="Ej. Pérez Gómez"
                    {...register("apellido", {
                      required: "Introduzca sus apellidos",
                      pattern: {
                        value: /^[a-zA-ZñÑáéíóúÁÉÍÓÚ\s]+$/,
                        message: "Solo se permiten letras",
                      },
                    })}
                  />
                  {errors.apellido && (
                    <p className={stylesRegistro.errorInput}>
                      {errors.apellido.message}
                    </p>
                  )}
                </section>
              </section>

              <section className={stylesRegistro.grupoCampo}>
                <label htmlFor="cedula" className={stylesRegistro.label}>
                  Documento de Identidad (Cédula)
                </label>
                <section className={stylesRegistro.seccionNacionalidad}>
                  <select
                    className={`${stylesRegistro.input_texto} ${stylesRegistro.seleccionNacionalidad}`}
                    id="nacionalidad"
                    {...register("nacionalidad", {
                      required: "Seleccione una nacionalidad",
                    })}
                  >
                    <option value="V">V [Venezolano]</option>
                    <option value="E">E [Extranjero]</option>
                  </select>
                  <input
                    id="cedula"
                    className={stylesRegistro.input_texto}
                    type="number"
                    placeholder="Ej. 12345678"
                    {...register("cedula", {
                      required: "Introduzca su cédula",
                      pattern: {
                        value: /^[0-9]{5,9}$/,
                        message: "La cédula debe tener entre 5 y 9 dígitos",
                      },
                    })}
                  />
                </section>
                {errors.cedula && (
                  <p className={stylesRegistro.errorInput}>
                    {errors.cedula.message}
                  </p>
                )}
                {estatusCedula && (
                  <p className={stylesRegistro.errorInput}>{mensajeCedula}</p>
                )}
              </section>

              <section
                className={stylesRegistro.filaDoble}
                style={{ gridTemplateColumns: "1fr" }}
              >
                <section className={stylesRegistro.grupoCampo}>
                  <label className={stylesRegistro.label}>Sexo</label>
                  <section
                    className={stylesRegistro.contenedorInputRadiosInterno}
                  >
                    <label
                      htmlFor="masculino"
                      className={stylesRegistro.labelRadio}
                    >
                      <span>Masculino</span>
                      <input
                        id="masculino"
                        type="radio"
                        value="Masculino"
                        {...register("sexo", {
                          required: "Seleccione su sexo",
                        })}
                      />
                    </label>
                    <label
                      htmlFor="femenino"
                      className={stylesRegistro.labelRadio}
                    >
                      <span>Femenino</span>
                      <input
                        id="femenino"
                        type="radio"
                        value="Femenino"
                        {...register("sexo", {
                          required: "Seleccione su sexo",
                        })}
                      />
                    </label>
                  </section>
                  {errors.sexo && (
                    <p className={stylesRegistro.errorInput}>
                      {errors.sexo.message}
                    </p>
                  )}
                </section>

                <section className={stylesRegistro.grupoCampo}>
                  <label
                    htmlFor="diaNacimiento"
                    className={stylesRegistro.label}
                  >
                    Fecha de Nacimiento
                  </label>
                  <section
                    style={{
                      display: "grid",
                      gridTemplateColumns: "0.8fr 1.5fr 1fr",
                      gap: "0.5rem",
                      width: "100%",
                    }}
                  >
                    <select
                      id="diaNacimiento"
                      aria-label="Día"
                      className={`${stylesRegistro.input_texto} ${stylesRegistro.seleccionNacionalidad}`}
                      value={diaNac}
                      onChange={(e) => setDiaNac(e.target.value)}
                    >
                      <option value="">Día</option>
                      {diasNacimiento.map((d) => (
                        <option key={d} value={d}>
                          {String(d).padStart(2, "0")}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Mes"
                      className={`${stylesRegistro.input_texto} ${stylesRegistro.seleccionNacionalidad}`}
                      value={mesNac}
                      onChange={(e) => setMesNac(e.target.value)}
                    >
                      <option value="">Mes</option>
                      {MESES.map((nombreMes, i) => (
                        <option key={nombreMes} value={i + 1}>
                          {nombreMes}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Año"
                      className={`${stylesRegistro.input_texto} ${stylesRegistro.seleccionNacionalidad}`}
                      value={anioNac}
                      onChange={(e) => setAnioNac(e.target.value)}
                    >
                      <option value="">Año</option>
                      {aniosNacimiento.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </section>
                  <input
                    type="hidden"
                    {...register("nacimiento", {
                      required: "Introduzca su fecha de nacimiento",
                      validate: (valor) =>
                        !valor ||
                        valor <= fechaActual ||
                        "La fecha no puede ser futura",
                    })}
                  />
                  {errors.nacimiento && (
                    <p className={stylesRegistro.errorInput}>
                      {errors.nacimiento.message}
                    </p>
                  )}
                </section>
              </section>

              <section className={stylesRegistro.contenedor_passoword_perdida}>
                <Link
                  className={stylesRegistro.link_password}
                  href="/iniciar_sesion"
                >
                  ¿Ya tienes una cuenta?, Inicia sesión
                </Link>
              </section>

              <section className={stylesRegistro.seccionBoton}>
                <button
                  className={stylesRegistro.boton}
                  type="button"
                  disabled={!pasoCompleto}
                  style={estiloDeshabilitado}
                  onClick={siguienteFormulario}
                >
                  Siguiente →
                </button>
              </section>
            </>
          )}

          {}
          {pasoFormulario === 2 && (
            <>
              <section className={stylesRegistro.grupoCampo}>
                <label htmlFor="pais" className={stylesRegistro.label}>
                  País
                </label>
                <select
                  id="pais"
                  className={`${stylesRegistro.input_texto} ${stylesRegistro.seleccionNacionalidad}`}
                  {...register("pais", { required: "Seleccione un país" })}
                >
                  <option value="">Seleccione un País</option>
                  {paisesDisponibles.map((itemPais) => (
                    <option key={itemPais} value={itemPais}>
                      {itemPais}
                    </option>
                  ))}
                </select>
                {errors.pais && (
                  <p className={stylesRegistro.errorInput}>
                    {errors.pais.message}
                  </p>
                )}
              </section>

              <section className={stylesRegistro.seccionInformacionPais}>
                <section className={stylesRegistro.grupoCampo}>
                  <label htmlFor="estado" className={stylesRegistro.label}>
                    Estado
                  </label>
                  <select
                    id="estado"
                    className={`${stylesRegistro.input_texto} ${stylesRegistro.seleccionNacionalidad}`}
                    {...register("estado", {
                      required: "Seleccione un estado",
                    })}
                  >
                    <option value="">Seleccione un Estado</option>
                    {estado.map((itemEstado) => (
                      <option key={itemEstado} value={itemEstado}>
                        {itemEstado}
                      </option>
                    ))}
                  </select>
                  {errors.estado && (
                    <p className={stylesRegistro.errorInput}>
                      {errors.estado.message}
                    </p>
                  )}
                </section>

                <section className={stylesRegistro.grupoCampo}>
                  <label htmlFor="ciudad" className={stylesRegistro.label}>
                    Ciudad
                  </label>
                  <select
                    id="ciudad"
                    className={`${stylesRegistro.input_texto} ${stylesRegistro.seleccionNacionalidad}`}
                    {...register("ciudad", {
                      required: "Seleccione una ciudad",
                    })}
                  >
                    <option value="">Seleccione una Ciudad</option>
                    {ciudad.map((itemCiudad) => (
                      <option key={itemCiudad} value={itemCiudad}>
                        {itemCiudad}
                      </option>
                    ))}
                  </select>
                  {errors.ciudad && (
                    <p className={stylesRegistro.errorInput}>
                      {errors.ciudad.message}
                    </p>
                  )}
                </section>

                {String(pais).toLowerCase() === "venezuela" && (
                  <>
                    <section className={stylesRegistro.grupoCampo}>
                      <label
                        htmlFor="municipio"
                        className={stylesRegistro.label}
                      >
                        Municipio
                      </label>
                      <select
                        id="municipio"
                        className={`${stylesRegistro.input_texto} ${stylesRegistro.seleccionNacionalidad}`}
                        {...register("municipio", {
                          required: "Seleccione un municipio",
                        })}
                      >
                        <option value="">Seleccione un Municipio</option>
                        {municipio.map((itemMunicipio) => (
                          <option key={itemMunicipio} value={itemMunicipio}>
                            {itemMunicipio}
                          </option>
                        ))}
                      </select>
                      {errors.municipio && (
                        <p className={stylesRegistro.errorInput}>
                          {errors.municipio.message}
                        </p>
                      )}
                    </section>

                    <section className={stylesRegistro.grupoCampo}>
                      <label
                        htmlFor="parroquia"
                        className={stylesRegistro.label}
                      >
                        Parroquia
                      </label>
                      <select
                        id="parroquia"
                        className={`${stylesRegistro.input_texto} ${stylesRegistro.seleccionNacionalidad}`}
                        {...register("parroquia", {
                          required: "Seleccione una parroquia",
                        })}
                      >
                        <option value="">Seleccione una Parroquia</option>
                        {parroquia.map((itemParroquia) => (
                          <option key={itemParroquia} value={itemParroquia}>
                            {itemParroquia}
                          </option>
                        ))}
                      </select>
                      {errors.parroquia && (
                        <p className={stylesRegistro.errorInput}>
                          {errors.parroquia.message}
                        </p>
                      )}
                    </section>

                    <section className={stylesRegistro.grupoCampo}>
                      <label htmlFor="codigo" className={stylesRegistro.label}>
                        Código Postal
                      </label>
                      <select
                        id="codigo"
                        className={`${stylesRegistro.input_texto} ${stylesRegistro.seleccionNacionalidad}`}
                        {...register("codigo", {
                          required: "Seleccione un código postal",
                        })}
                      >
                        <option value="">Seleccione un Código Postal</option>
                        {codigoPostal.map((itemPostal) => (
                          <option key={itemPostal} value={itemPostal}>
                            {itemPostal}
                          </option>
                        ))}
                      </select>
                      {errors.codigo && (
                        <p className={stylesRegistro.errorInput}>
                          {errors.codigo.message}
                        </p>
                      )}
                    </section>
                  </>
                )}
              </section>

              <section className={stylesRegistro.grupoCampo}>
                <label className={stylesRegistro.label}>
                  Dirección Completa
                  <span className={stylesRegistro.opcionalTag}>(Opcional)</span>
                </label>
                <section className={stylesRegistro.contenedorEditor}>
                  <Tiptap
                    setDescription={setDescription}
                    contenido={description}
                  />
                </section>
              </section>

              <section className={stylesRegistro.seccionBoton}>
                <button
                  type="button"
                  className={stylesRegistro.botonSecundario}
                  onClick={formularioPrevio}
                >
                  ← Atrás
                </button>
                <button
                  className={stylesRegistro.boton}
                  type="button"
                  disabled={!pasoCompleto}
                  style={estiloDeshabilitado}
                  onClick={siguienteFormulario}
                >
                  Siguiente →
                </button>
              </section>
            </>
          )}

          {}
          {pasoFormulario === 3 && (
            <>
              <section className={stylesRegistro.filaDoble}>
                <section className={stylesRegistro.grupoCampo}>
                  <label htmlFor="facebook" className={stylesRegistro.label}>
                    Facebook
                    <span className={stylesRegistro.opcionalTag}>
                      (Opcional)
                    </span>
                  </label>
                  <input
                    id="facebook"
                    className={stylesRegistro.input_texto}
                    type="url"
                    placeholder="https://facebook.com/usuario"
                    {...register("facebook", {
                      validate: validarCampoUrl("facebook"),
                    })}
                  />
                  {errors.facebook && (
                    <p className={stylesRegistro.errorInput}>
                      {errors.facebook.message}
                    </p>
                  )}
                </section>

                <section className={stylesRegistro.grupoCampo}>
                  <label htmlFor="instagram" className={stylesRegistro.label}>
                    Instagram
                    <span className={stylesRegistro.opcionalTag}>
                      (Opcional)
                    </span>
                  </label>
                  <input
                    id="instagram"
                    className={stylesRegistro.input_texto}
                    type="url"
                    placeholder="https://instagram.com/usuario"
                    {...register("instagram", {
                      validate: validarCampoUrl("instagram"),
                    })}
                  />
                  {errors.instagram && (
                    <p className={stylesRegistro.errorInput}>
                      {errors.instagram.message}
                    </p>
                  )}
                </section>
              </section>

              <section className={stylesRegistro.filaDoble}>
                <section className={stylesRegistro.grupoCampo}>
                  <label htmlFor="x" className={stylesRegistro.label}>
                    X (Twitter)
                    <span className={stylesRegistro.opcionalTag}>
                      (Opcional)
                    </span>
                  </label>
                  <input
                    id="x"
                    className={stylesRegistro.input_texto}
                    type="url"
                    placeholder="https://x.com/usuario"
                    {...register("x", {
                      validate: validarCampoUrl("x"),
                    })}
                  />
                  {errors.x && (
                    <p className={stylesRegistro.errorInput}>
                      {errors.x.message}
                    </p>
                  )}
                </section>

                <section className={stylesRegistro.grupoCampo}>
                  <label htmlFor="tiktok" className={stylesRegistro.label}>
                    TikTok
                    <span className={stylesRegistro.opcionalTag}>
                      (Opcional)
                    </span>
                  </label>
                  <input
                    id="tiktok"
                    className={stylesRegistro.input_texto}
                    type="url"
                    placeholder="https://tiktok.com/@usuario"
                    {...register("tiktok", {
                      validate: validarCampoUrl("tiktok"),
                    })}
                  />
                  {errors.tiktok && (
                    <p className={stylesRegistro.errorInput}>
                      {errors.tiktok.message}
                    </p>
                  )}
                </section>
              </section>

              <section className={stylesRegistro.grupoCampo}>
                <label htmlFor="sitio_web" className={stylesRegistro.label}>
                  Sitio Web Personal o Portafolio
                  <span className={stylesRegistro.opcionalTag}>(Opcional)</span>
                </label>
                <input
                  id="sitio_web"
                  className={stylesRegistro.input_texto}
                  type="url"
                  placeholder="https://tusitio.com"
                  {...register("sitio_web", {
                    validate: validarCampoUrl("sitioWeb"),
                  })}
                />
                {errors.sitio_web && (
                  <p className={stylesRegistro.errorInput}>
                    {errors.sitio_web.message}
                  </p>
                )}

                {interruptorLoading && <Loading />}
                {imagenSitioWeb && (
                  <section className={stylesRegistro.previewSitioWeb}>
                    <Image
                      src={imagenSitioWeb}
                      alt="Vista previa del sitio web"
                      className={stylesRegistro.imagenPreview}
                      width={400}
                      height={250}
                    />
                  </section>
                )}
              </section>

              <section className={stylesRegistro.seccionBoton}>
                <button
                  type="button"
                  className={stylesRegistro.botonSecundario}
                  onClick={formularioPrevio}
                >
                  ← Atrás
                </button>
                <button
                  className={stylesRegistro.boton}
                  type="button"
                  disabled={!pasoCompleto}
                  style={estiloDeshabilitado}
                  onClick={siguienteFormulario}
                >
                  Siguiente →
                </button>
              </section>
            </>
          )}

          {/* PASO 4: CREDENCIALES DE ACCESO */}
          {pasoFormulario === 4 && (
            <>
              <section className={stylesRegistro.grupoCampo}>
                <label htmlFor="correo" className={stylesRegistro.label}>
                  Correo Electrónico
                </label>
                <input
                  id="correo"
                  className={stylesRegistro.input_texto}
                  type="email"
                  placeholder="correo@ejemplo.com"
                  {...register("correo", {
                    required: "Introduzca su correo electrónico",
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: "Correo electrónico inválido",
                    },
                  })}
                />
                {errors.correo && (
                  <p className={stylesRegistro.errorInput}>
                    {errors.correo.message}
                  </p>
                )}
                {estatusCorreo && (
                  <p className={stylesRegistro.errorInput}>{mensajeCorreo}</p>
                )}
              </section>

              <section className={stylesRegistro.filaDoble}>
                <section className={stylesRegistro.grupoCampo}>
                  <label htmlFor="clave" className={stylesRegistro.label}>
                    Contraseña
                  </label>
                  <section className={stylesRegistro.contenedor_input_password}>
                    <input
                      id="clave"
                      className={`${stylesRegistro.input_texto} ${stylesRegistro.inputPassword}`}
                      type={mostrarClave ? "text" : "password"}
                      placeholder="Mínimo 6 caracteres"
                      {...register("clave", {
                        required: "Introduzca una contraseña",
                        minLength: {
                          value: 6,
                          message: "Mínimo 6 caracteres",
                        },
                      })}
                    />
                    <button
                      type="button"
                      className={stylesRegistro.botonToggleClave}
                      style={{ color: "#f4f4f6" }}
                      onClick={() => setMostrarClave((prev) => !prev)}
                      aria-label={
                        mostrarClave
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                      title={
                        mostrarClave
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                    >
                      {mostrarClave ? <OjoAbierto /> : <OjoCerrado />}
                    </button>
                  </section>
                  {errors.clave && (
                    <p className={stylesRegistro.errorInput}>
                      {errors.clave.message}
                    </p>
                  )}
                </section>

                <section className={stylesRegistro.grupoCampo}>
                  <label
                    htmlFor="repetirClave"
                    className={stylesRegistro.label}
                  >
                    Repetir Contraseña
                  </label>
                  <section className={stylesRegistro.contenedor_input_password}>
                    <input
                      id="repetirClave"
                      className={`${stylesRegistro.input_texto} ${stylesRegistro.inputPassword}`}
                      type={mostrarSegundaClave ? "text" : "password"}
                      placeholder="Repita su contraseña"
                      {...register("repetirClave", {
                        required: "Repita su contraseña",
                        validate: (valor) =>
                          valor === clave || "Las contraseñas no coinciden",
                      })}
                    />
                    <button
                      type="button"
                      className={stylesRegistro.botonToggleClave}
                      style={{ color: "#f4f4f6" }}
                      onClick={() => setMostrarSegundaClave((prev) => !prev)}
                      aria-label={
                        mostrarSegundaClave
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                      title={
                        mostrarSegundaClave
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                    >
                      {mostrarSegundaClave ? <OjoAbierto /> : <OjoCerrado />}
                    </button>
                  </section>
                  {errors.repetirClave && (
                    <p className={stylesRegistro.errorInput}>
                      {errors.repetirClave.message}
                    </p>
                  )}
                </section>
              </section>

              <section className={stylesRegistro.seccionBoton}>
                <button
                  type="button"
                  className={stylesRegistro.botonSecundario}
                  onClick={formularioPrevio}
                >
                  ← Atrás
                </button>
                <button
                  className={stylesRegistro.boton}
                  type="submit"
                  disabled={
                    !pasoCompleto ||
                    enviandoRegistro ||
                    estatusCorreo ||
                    registroCompletado
                  }
                  style={estiloDeshabilitado}
                >
                  {enviandoRegistro
                    ? "Registrando..."
                    : registroCompletado
                      ? "Registro Completado"
                      : "Completar Registro"}
                </button>
              </section>
            </>
          )}
        </form>
      </main>
    </>
  );
};

export default Registro;
