# CMS - Next.Js 16 [Proyecto]

Un CMS Donde Se Pueden Publicar Muchas Cosas. Creado con Next.JS y MySQL.

Descargue o Clone El Proyecto.

Para Ejecutar:

Usar Xampp o Laragon Como Programa de Gestión de Base de Datos.

Crear una Base de Datos Llamada: cms, world y venezuela y Dentro de Ellas, Importar Los Siguientes Archivos: cms.sql | venezuela.sql | world.sql

Dentro de la Carpeta Usar El Comando Para Descargar Las Dependencias Con: "pnpm i" en Una Terminal, Una Vez Descargadas e Instaladas Las Dependencias

# MariaDB y PowerShell 7

Desde la Raíz:

CMS:

mariadb -u root -pCONTRASEÑA -e "DROP DATABASE IF EXISTS cms; CREATE DATABASE cms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"; Get-Content src/app/cms.sql | mariadb -u root -pCONTRASEÑA cms;

Venezuela:

mariadb -u root -pCONTRASEÑA -e "DROP DATABASE IF EXISTS venezuela; CREATE DATABASE venezuela CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"; Get-Content src/app/venezuela.sql | mariadb -u root -pCONTRASEÑA venezuela;

World:

mariadb -u root -pCONTRASEÑA -e "DROP DATABASE IF EXISTS world; CREATE DATABASE world CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"; Get-Content src/app/world.sql | mariadb -u root -pCONTRASEÑA world;

Todo en una linea:

mariadb -u root -pCONTRASEÑA -e "DROP DATABASE IF EXISTS cms; CREATE DATABASE cms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; DROP DATABASE IF EXISTS venezuela; CREATE DATABASE venezuela CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; DROP DATABASE IF EXISTS world; CREATE DATABASE world CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"; Get-Content src/app/cms.sql | mariadb -u root -pCONTRASEÑA cms; Get-Content src/app/venezuela.sql | mariadb -u root -pCONTRASEÑA venezuela; Get-Content src/app/world.sql | mariadb -u root -pCONTRASEÑA world;

<!--
    Podría ser necesario:

    ALTER USER 'USUARIO'@'localhost' IDENTIFIED VIA mysql_native_password USING PASSWORD('CONTRASEÑA');
    ALTER USER 'USUARIO'@'127.0.0.1' IDENTIFIED VIA mysql_native_password USING PASSWORD('CONTRASEÑA');
    FLUSH PRIVILEGES;
-->

Proceda a Ejecutar el Proyecto Usando: "pnpm dev" o "pnpm build y pnpm start".

Engerberth Reyes 2027.
