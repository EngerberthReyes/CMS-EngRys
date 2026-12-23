# CMS - Next.Js 16 [Proyecto]

Un CMS Donde Se Pueden Publicar Muchas Cosas. Creado con Next.JS y MySQL.

Descargue o Clone El Proyecto.

Para Ejecutar:

Usar Xampp Como Programa de Gestión de Base de Datos.

Crear una Base de Datos Llamada: cms, world y venezuela y Dentro de Ellas, Importar Los Siguientes Archivos: cms_limpio_2.sql | venezuelasql | world.sql

Dentro de la Carpeta Usar El Comando Para Descargar Las Dependencias Con: "pnpm i" en Una Terminal, Una Vez Descargadas e Instaladas Las Dependencias

# MariaDB y PowerShell 7

Desde la Raíz:

CMS:

mariadb -u root -pCONTRASEÑA -e "DROP DATABASE IF EXISTS cms; CREATE DATABASE IF NOT EXISTS cms;"; Get-Content src/app/cms.sql | mariadb -u root -pCONTRASEÑA cms;

Venezuela:

mariadb -u root -pCONTRASEÑA -e "DROP DATABASE IF EXISTS venezuela; CREATE DATABASE IF NOT EXISTS venezuela;"; Get-Content src/app/venezuela.sql | mariadb -u root -pCONTRASEÑA venezuela;

World:

mariadb -u root -pCONTRASEÑA -e "DROP DATABASE IF EXISTS world; CREATE DATABASE IF NOT EXISTS world;"; Get-Content src/app/world.sql | mariadb -u root -pCONTRASEÑA world;

Proceda a Ejecutar el Proyecto Usando: "pnpm dev" o "pnpm build y pnpm start" o use npm run dev o "npm run build y npm run start".

Engerberth Reyes 2027.
