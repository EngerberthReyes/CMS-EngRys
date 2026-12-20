import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

const TIPOS_PERMITIDOS = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
]);

const sanitizarNombreArchivo = (nombreOriginal) => {
  const base = path.basename(String(nombreOriginal || "archivo"));
  const limpio = base.replace(/[^a-zA-Z0-9._-]/g, "_");
  const unico = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  return `${unico}-${limpio}`;
};

const guardarArchivosEnCarpeta = async (archivos, subcarpetaPublica) => {
  const rutasGuardadas = [];
  if (!Array.isArray(archivos) || archivos.length === 0) {
    return rutasGuardadas;
  }

  const carpetaFisica = path.join(process.cwd(), "public", subcarpetaPublica);
  await fs.mkdir(carpetaFisica, { recursive: true });

  for (const item of archivos) {
    if (
      !item ||
      typeof item !== "object" ||
      typeof item.arrayBuffer !== "function"
    ) {
      continue;
    }

    if (typeof item.size === "number" && item.size === 0) {
      continue;
    }

    if (item.type && !TIPOS_PERMITIDOS.has(item.type)) {
      continue;
    }

    const nombreSeguro = sanitizarNombreArchivo(item.name);
    const destinoFisico = path.join(carpetaFisica, nombreSeguro);
    const bytes = await item.arrayBuffer();
    const buffer = Buffer.from(bytes);

    await fs.writeFile(destinoFisico, buffer);
    rutasGuardadas.push(path.posix.join("/", subcarpetaPublica, nombreSeguro));
  }

  return rutasGuardadas;
};

export const POST = async (request) => {
  try {
    const formData = await request.formData();
    const imagenes = formData.getAll("imagenes");
    const imagenesNoticias = formData.getAll("imagenesNoticias");

    const [rutasImagenes, rutasImagenesNoticias] = await Promise.all([
      guardarArchivosEnCarpeta(imagenes, "FotosenPublicaciones"),
      guardarArchivosEnCarpeta(imagenesNoticias, "FotosenNoticias"),
    ]);

    return NextResponse.json(
      {
        rutasImagenes,
        rutasImagenesNoticias,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error procesando imágenes:", error);
    return NextResponse.json(
      { error: "Error al procesar y guardar las imágenes." },
      { status: 500 },
    );
  }
};
