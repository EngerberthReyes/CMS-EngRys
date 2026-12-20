"use client";

import stylesNotificacion from "../CSSComponentes/notificaciones.module.css";
import "../../app/animate.min.css";

export const Notificacion = ({
  usuarioRegistrado = false,
  estatusActivo = false,
  mensaje = "Correo Electrónico Enviado Correctamente.",
  visible = true,
}) => {
  if (!visible && !usuarioRegistrado) {
    return null;
  }

  const animacionClase = usuarioRegistrado
    ? "animate__fadeInUp"
    : "animate__fadeOutDown";

  const clasesInternas = [
    stylesNotificacion.sectionInformacionEliminar,
    estatusActivo ? stylesNotificacion.especialMente : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      role="status"
      aria-live="polite"
      style={{
        width: "auto",
        background: "#008000",
        color: "#eeeeee",
      }}
      className={`animate__animated ${stylesNotificacion.sectionEliminar} ${animacionClase}`}
    >
      <section className={clasesInternas}>
        <section className={stylesNotificacion.contenedor}>
          <h2 className={stylesNotificacion.tituloSection}>{mensaje}</h2>
        </section>
      </section>
    </section>
  );
};
