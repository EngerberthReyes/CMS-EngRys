import crypto from "crypto";
import { Resend } from "resend";
import { NextResponse } from "next/server";
import { EmailTemplate } from "@/componentes/email/email-template.jsx";
import { consultar } from "@/mysql/base-de-datos";

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const RESEND_FROM =
  process.env.RESEND_FROM || "EpíComputers <onboarding@resend.dev>";
const DB_CMS = process.env.DB_CMS_NAME || "cms";

const extraerFilas = (resultado) => {
  if (Array.isArray(resultado) && Array.isArray(resultado[0])) {
    return resultado[0];
  }
  return Array.isArray(resultado) ? resultado : [];
};

const esCorreoValido = (correo) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
};

const generarCodigoRecuperacion = () => {
  return String(crypto.randomInt(100000, 1000000));
};

const enviarCorreo = async (correo, nombre, codigo) => {
  const resend = new Resend(RESEND_API_KEY);
  const { data, error } = await resend.emails.send({
    from: RESEND_FROM,
    to: [correo],
    subject: "Recuperar Contraseña - EpíComputers",
    react: EmailTemplate({ firstName: nombre, codigo }),
    text: `Tu código de recuperación de contraseña para EpíComputers es: ${codigo}`,
  });

  if (error) {
    console.error("Error devuelto por Resend:", error);
    throw new Error("No se pudo enviar el correo de recuperación.");
  }

  return data;
};

export const POST = async (request) => {
  try {
    if (!RESEND_API_KEY) {
      console.error("Falta configurar RESEND_API_KEY en el entorno.");
      return NextResponse.json(
        { error: "Servicio de correo no configurado." },
        { status: 500 },
      );
    }

    const body = await request.json().catch(() => null);
    const correoElectronico =
      typeof body?.correoElectronico === "string"
        ? body.correoElectronico.trim().toLowerCase()
        : "";

    if (!correoElectronico || !esCorreoValido(correoElectronico)) {
      return NextResponse.json(
        { error: "Correo electrónico inválido." },
        { status: 400 },
      );
    }

    const consultaPersona = `
      SELECT id_persona, nombre, apellido, correo_electronico
      FROM personas
      WHERE LOWER(correo_electronico) = ?
      LIMIT 1;
    `;
    const rawPersona = await consultar(DB_CMS, consultaPersona, [
      correoElectronico,
    ]);
    const filasPersona = extraerFilas(rawPersona);

    // Respuesta neutra para no revelar si el correo está registrado
    if (filasPersona.length === 0) {
      return NextResponse.json(
        {
          mensaje:
            "Si el correo está registrado, recibirás un código de recuperación.",
        },
        { status: 200 },
      );
    }

    const usuario = filasPersona[0];
    const nombreDestino =
      [usuario.nombre, usuario.apellido].filter(Boolean).join(" ").trim() ||
      "Usuario";
    const codigo = generarCodigoRecuperacion();

    // Recomendado: guarda `codigo` junto con `id_persona` y una fecha de expiración
    // en tu base de datos para validarlo en el siguiente paso de recuperación.
    const data = await enviarCorreo(correoElectronico, nombreDestino, codigo);

    return NextResponse.json(
      {
        mensaje:
          "Si el correo está registrado, recibirás un código de recuperación.",
        id: data?.id ?? null,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error en POST de envío de correo:", error);
    return NextResponse.json(
      { error: "No se pudo procesar la solicitud de recuperación." },
      { status: 500 },
    );
  }
};
