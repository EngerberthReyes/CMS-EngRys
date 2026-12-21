"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import axios from "axios";
import DetallesTres from "@/componentes/DetallesGenerales/DetallesTres";
import DetallesCuatro from "@/componentes/DetallesGenerales/DetallesCuatro";
import { Tiptap } from "@/componentes/DetallesGenerales/TipTap";
import { useRouter } from "next/navigation";
import "../CSS/aplicacion.css";
import stylesNosotros from "../CSS/styles-sobre-nosotros.module.css";

const SobreNosotros = () => {
  const router = useRouter();
  const [usuario, setUsuario] = useState(null);
  const [perfilCerrado, setPerfilCerrado] = useState(false);
  const [description, setDescription] = useState("");
  const [currentEditIndex, setCurrentEditIndex] = useState(null);
  const [descriptions, setDescriptions] = useState([]);
  const [nombreDeUsuario, setNombreDeUsuario] = useState("");

  const [descriptionA, setDescriptionA] = useState("");
  const [currentEditIndexA, setCurrentEditIndexA] = useState(null);
  const [descriptionsA, setDescriptionsA] = useState([
    {
      id: 6,
      titulo: "Historia",
      urlApi: "/API/descripcionInicial/6",
      contenido: "",
    },
    {
      id: 7,
      titulo: "Misión",
      urlApi: "/API/descripcionInicial/7",
      contenido: "",
    },
    {
      id: 8,
      titulo: "Visión",
      urlApi: "/API/descripcionInicial/8",
      contenido: "",
    },
  ]);

  const listItemsData = [
    { label: "Innovación", apiUrl: "/API/descripcionInicial/2" },
    { label: "Calidad", apiUrl: "/API/descripcionInicial/3" },
    { label: "Servicio al Cliente", apiUrl: "/API/descripcionInicial/4" },
    { label: "Responsabilidad Social", apiUrl: "/API/descripcionInicial/5" },
  ];

  useEffect(() => {
    const obtenerPerfil = async () => {
      if (perfilCerrado) return;
      try {
        const respuesta = await axios.get("../API/perfil");
        setUsuario(respuesta.data.sesionUsuario || null);
      } catch (error) {
        console.error("Error al obtener perfil:", error);
      }
    };
    obtenerPerfil();
  }, [perfilCerrado]);

  useEffect(() => {
    if (usuario) {
      const nombreCompleto = usuario.nombreCompletoUsuario || "";
      const partes = nombreCompleto.trim().split(/\s+/);
      setNombreDeUsuario(
        partes.length >= 3
          ? `${partes[0]} ${partes[2]}`
          : `${partes[0] || ""} ${partes[1] || ""}`.trim(),
      );
    }
  }, [usuario]);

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

  useEffect(() => {
    const fetchDescriptions = async () => {
      try {
        const responses = await Promise.all(
          listItemsData.map((item) => axios.get(item.apiUrl)),
        );
        const data = responses.map((response) => response.data);
        setDescriptions(data.flat(1));
      } catch (error) {
        console.error("Error al cargar servicios:", error);
      }
    };
    fetchDescriptions();
  }, []);

  useEffect(() => {
    const fetchDescriptionsA = async () => {
      try {
        const responses = await Promise.all(
          descriptionsA.map((item) => axios.get(item.urlApi)),
        );
        const data = responses.map((response) => response.data);
        setDescriptionsA(data.flat(1));
      } catch (error) {
        console.error("Error al cargar identidad corporativa:", error);
      }
    };
    fetchDescriptionsA();
  }, []);

  const cerrarPerfil = async () => {
    try {
      await axios.get("../API/cerrarPerfil");
      setPerfilCerrado(true);
      setUsuario(null);
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    } finally {
      router.push("/");
    }
  };

  const cambiarElemento = (index) => {
    setCurrentEditIndex(index);
    setDescription(descriptions[index]?.contenido || "");
  };

  const guardarCambios = async () => {
    try {
      if (currentEditIndex === null || currentEditIndex === undefined) return;
      const item = listItemsData[currentEditIndex];
      if (!item) return;

      const response = await axios.put(item.apiUrl, {
        contenido: description,
        description,
      });

      const actualizado = response.data?.data ?? response.data ?? {};
      const newDescriptions = [...descriptions];
      newDescriptions[currentEditIndex] = {
        ...newDescriptions[currentEditIndex],
        ...actualizado,
        contenido: actualizado.contenido ?? description,
      };
      setDescriptions(newDescriptions);
      setCurrentEditIndex(null);
    } catch (error) {
      console.error("Error al guardar cambios:", error);
    }
  };

  const cambiarElementoA = (index) => {
    setCurrentEditIndexA(index);
    setDescriptionA(descriptionsA[index]?.contenido || "");
  };

  const guardarCambiosA = async (index) => {
    try {
      const item = descriptionsA[index];
      const optionId = item?.id_option ?? item?.id;
      if (!optionId) return;

      const response = await axios.put(`/API/descripcionInicial/${optionId}`, {
        contenido: descriptionA,
        titulo: item?.titulo ?? item?.title,
      });

      const actualizado = response.data?.data ?? {};
      const newDescriptions = [...descriptionsA];
      newDescriptions[index] = {
        ...newDescriptions[index],
        ...actualizado,
        contenido: actualizado.contenido ?? descriptionA,
      };
      setDescriptionsA(newDescriptions);
      setCurrentEditIndexA(null);
    } catch (error) {
      console.error("Error al guardar cambios de identidad:", error);
    }
  };

  const esAdministrador =
    usuario !== null &&
    usuario !== undefined &&
    usuario.idRol !== 2 &&
    usuario.idRol !== 3;

  return (
    <section className={stylesNosotros.contenedorBody}>
      <header className={stylesNosotros.header}>
        <Link href="/" className={stylesNosotros.enlaceNormal}>
          <h1 className={stylesNosotros.tituloHeader}>EpíComputers</h1>
        </Link>

        <nav className={stylesNosotros.seccionEnlace}>
          <Link className={stylesNosotros.enlace} href="/noticias">
            Noticias
          </Link>
          <Link
            className={`${stylesNosotros.enlace} ${stylesNosotros.enlaceActivo}`}
            href="/sobre_nosotros"
          >
            Sobre Nosotros
          </Link>
          <Link className={stylesNosotros.enlace} href="/contactanos">
            Contáctanos
          </Link>
        </nav>

        <section className={stylesNosotros.seccionEnlace}>
          {usuario ? (
            <>
              <Link
                href="/perfil"
                className={`${stylesNosotros.enlace} ${stylesNosotros.usuarioPerfil}`}
              >
                <Image
                  className={stylesNosotros.imagenes}
                  width={34}
                  height={34}
                  src={usuario?.fotoPerfil || "/Imagenes/epigrafe73.png"}
                  alt="Foto de perfil"
                />
                <span className={stylesNosotros.infoUsuario}>
                  <span className={stylesNosotros.nombreUsuario}>
                    {nombreDeUsuario}
                  </span>
                  <span className={stylesNosotros.correoUsuario}>
                    {usuario.correoElectronicoDeUsuario}
                  </span>
                </span>
              </Link>
              <button
                type="button"
                className={stylesNosotros.enlace}
                onClick={cerrarPerfil}
              >
                Cerrar Sesión
              </button>
            </>
          ) : (
            <>
              <Link className={stylesNosotros.enlace} href="/iniciar_sesion">
                Iniciar Sesión
              </Link>
              <Link className={stylesNosotros.enlace} href="/registro">
                Registrarse
              </Link>
            </>
          )}
        </section>
      </header>
      <main className={stylesNosotros.mainPrincipal}>
        <main className={stylesNosotros.contenedorPrincipal}>
          <section className={stylesNosotros.bannerHero}>
            <h1 className={stylesNosotros.tituloHero}>Sobre EpíComputers</h1>
            <p className={stylesNosotros.subtituloHero}>
              Conoce nuestros valores, servicios y el propósito que impulsa cada
              solución tecnológica.
            </p>
          </section>

          <section className={stylesNosotros.gridContenido}>
            {}
            <section className={stylesNosotros.tarjetaSeccion}>
              <h2 className={stylesNosotros.tituloSeccion}>
                Servicios de Nuestra Empresa
              </h2>

              <ul className={stylesNosotros.listaElementos}>
                {descriptions.map((item, index) => (
                  <li key={index} className={stylesNosotros.bloqueItem}>
                    {currentEditIndex === index ? (
                      <section>
                        <section className={stylesNosotros.contenedorEditor}>
                          <Tiptap setDescription={setDescription} />
                        </section>
                        <section className={stylesNosotros.accionesEdicion}>
                          <button
                            type="button"
                            className={stylesNosotros.botonCancelar}
                            onClick={() => setCurrentEditIndex(null)}
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            className={stylesNosotros.botonGuardar}
                            onClick={guardarCambios}
                          >
                            Guardar Cambios
                          </button>
                        </section>
                      </section>
                    ) : (
                      <section className={stylesNosotros.cuerpoBloque}>
                        <section className={stylesNosotros.contenidoTexto}>
                          <DetallesTres
                            Descripcion={
                              item?.contenido || "Descripción no disponible"
                            }
                          />
                        </section>

                        {esAdministrador && (
                          <button
                            type="button"
                            className={stylesNosotros.botonEditar}
                            onClick={() => cambiarElemento(index)}
                            title="Editar sección"
                            aria-label="Editar sección"
                          >
                            <Image
                              className={stylesNosotros.icono_edit}
                              width={20}
                              height={20}
                              src={
                                temaActual === "oscuro"
                                  ? "/editar-theme-white.svg"
                                  : "/editar-theme-black.svg"
                              }
                              alt="Editar"
                            />
                          </button>
                        )}
                      </section>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            {}
            <section className={stylesNosotros.tarjetaSeccion}>
              <h2 className={stylesNosotros.tituloSeccion}>EpíComputers...</h2>

              <section className={stylesNosotros.listaElementos}>
                {descriptionsA.map((item, index) => (
                  <article key={index} className={stylesNosotros.bloqueItem}>
                    {currentEditIndexA === index ? (
                      <section>
                        <section className={stylesNosotros.contenedorEditor}>
                          <Tiptap setDescription={setDescriptionA} />
                        </section>
                        <section className={stylesNosotros.accionesEdicion}>
                          <button
                            type="button"
                            className={stylesNosotros.botonCancelar}
                            onClick={() => setCurrentEditIndexA(null)}
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            className={stylesNosotros.botonGuardar}
                            onClick={() => guardarCambiosA(index)}
                          >
                            Guardar Cambios
                          </button>
                        </section>
                      </section>
                    ) : (
                      <>
                        <header className={stylesNosotros.encabezadoBloque}>
                          <h3 className={stylesNosotros.tituloBloque}>
                            {item.titulo || item.title}
                          </h3>

                          {esAdministrador && (
                            <button
                              type="button"
                              className={stylesNosotros.botonEditar}
                              onClick={() => cambiarElementoA(index)}
                              title={`Editar ${item.titulo || item.title}`}
                              aria-label={`Editar ${item.titulo || item.title}`}
                            >
                              <Image
                                className={stylesNosotros.icono_edit}
                                width={20}
                                height={20}
                                src={
                                  temaActual === "oscuro"
                                    ? "/editar-theme-white.svg"
                                    : "/editar-theme-black.svg"
                                }
                                alt="Editar"
                              />
                            </button>
                          )}
                        </header>

                        <section className={stylesNosotros.contenidoTexto}>
                          <DetallesCuatro
                            descripcion={
                              item?.contenido || "Descripción no disponible"
                            }
                          />
                        </section>
                      </>
                    )}
                  </article>
                ))}
              </section>
            </section>
          </section>
        </main>
      </main>
    </section>
  );
};

export default SobreNosotros;
