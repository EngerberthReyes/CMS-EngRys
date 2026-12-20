/*M!999999\- enable the sandbox mode */
-- MariaDB dump 10.20-13.1.2-MariaDB, for Linux (x86_64)
--
-- Host: localhost    Database: cms
-- ------------------------------------------------------
-- Server version	13.1.2-MariaDB
SET
  @OLD_CHARACTER_SET_CLIENT = @@CHARACTER_SET_CLIENT;

SET
  @OLD_CHARACTER_SET_RESULTS = @@CHARACTER_SET_RESULTS;

SET
  @OLD_COLLATION_CONNECTION = @@COLLATION_CONNECTION;

SET NAMES utf8mb4;

SET
  @OLD_TIME_ZONE = @@TIME_ZONE;

SET
  TIME_ZONE = '+00:00';

SET
  @OLD_UNIQUE_CHECKS = @@UNIQUE_CHECKS,
  UNIQUE_CHECKS = 0;

SET
  @OLD_FOREIGN_KEY_CHECKS = @@FOREIGN_KEY_CHECKS,
  FOREIGN_KEY_CHECKS = 0;

SET
  @OLD_SQL_MODE = @@SQL_MODE,
  SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';

/*M!100616 SET @OLD_NOTE_VERBOSITY=@@NOTE_VERBOSITY, NOTE_VERBOSITY=0 */;

--
-- Table structure for table `asignaciones_roles_permisos`
--
DROP TABLE IF EXISTS `asignaciones_roles_permisos`;

CREATE TABLE `asignaciones_roles_permisos` (
  `id_asignacion_rol_permiso` int(11) NOT NULL AUTO_INCREMENT,
  `id_rol` int(11) NOT NULL,
  `id_permiso` int(11) NOT NULL,
  PRIMARY KEY (`id_asignacion_rol_permiso`),
  KEY `fk_asignaciones_roles_permisos_roles1_idx` (`id_rol`),
  KEY `fk_asignaciones_roles_permisos_permisos1_idx` (`id_permiso`),
  CONSTRAINT `fk_asignaciones_roles_permisos_permisos1` FOREIGN KEY (`id_permiso`) REFERENCES `permisos` (`id_permiso`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_asignaciones_roles_permisos_roles1` FOREIGN KEY (`id_rol`) REFERENCES `roles` (`id_rol`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

--
-- Table structure for table `ciudades`
--
DROP TABLE IF EXISTS `ciudades`;

CREATE TABLE `ciudades` (
  `id_ciudad` int(11) NOT NULL AUTO_INCREMENT,
  `id_estado` int(11) NOT NULL,
  `nombre_ciudad` varchar(100) NOT NULL,
  PRIMARY KEY (`id_ciudad`),
  KEY `fk_ciudades_estados1_idx` (`id_estado`),
  CONSTRAINT `fk_ciudades_estados1` FOREIGN KEY (`id_estado`) REFERENCES `estados` (`id_estado`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

--
-- Table structure for table `codigos_postales`
--
DROP TABLE IF EXISTS `codigos_postales`;

CREATE TABLE `codigos_postales` (
  `id_codigo_postal` int(11) NOT NULL AUTO_INCREMENT,
  `id_parroquia` int(11) DEFAULT NULL,
  `numero_codigo_postal` int(11) DEFAULT NULL,
  PRIMARY KEY (`id_codigo_postal`),
  KEY `fk_codigos_postales_parroquias1_idx` (`id_parroquia`),
  CONSTRAINT `fk_codigos_postales_parroquias1` FOREIGN KEY (`id_parroquia`) REFERENCES `parroquias` (`id_parroquia`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

--
-- Table structure for table `codigos_recuperacion`
--
DROP TABLE IF EXISTS `codigos_recuperacion`;

CREATE TABLE `codigos_recuperacion` (
  `id_codigo` int(11) NOT NULL AUTO_INCREMENT,
  `id_persona` int(11) NOT NULL,
  `codigo` varchar(20) NOT NULL,
  `expira_en` datetime NOT NULL,
  `usado` tinyint(1) DEFAULT 0,
  `creado_en` timestamp NULL DEFAULT current_timestamp (),
  PRIMARY KEY (`id_codigo`),
  KEY `id_persona` (`id_persona`),
  CONSTRAINT `1` FOREIGN KEY (`id_persona`) REFERENCES `personas` (`id_persona`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

--
-- Table structure for table `direcciones`
--
DROP TABLE IF EXISTS `direcciones`;

CREATE TABLE `direcciones` (
  `id_direccion` int(11) NOT NULL AUTO_INCREMENT,
  `id_codigo_postal` int(11) DEFAULT NULL,
  `direccion_completa` varchar(200) NOT NULL,
  PRIMARY KEY (`id_direccion`),
  KEY `fk_direcciones_codigos_postales1_idx` (`id_codigo_postal`),
  CONSTRAINT `fk_direcciones_codigos_postales1` FOREIGN KEY (`id_codigo_postal`) REFERENCES `codigos_postales` (`id_codigo_postal`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

--
-- Table structure for table `estados`
--
DROP TABLE IF EXISTS `estados`;

CREATE TABLE `estados` (
  `id_estado` int(11) NOT NULL AUTO_INCREMENT,
  `id_pais` int(11) NOT NULL,
  `nombre_estado` varchar(100) NOT NULL,
  PRIMARY KEY (`id_estado`),
  KEY `fk_estados_paises1_idx` (`id_pais`),
  CONSTRAINT `fk_estados_paises1` FOREIGN KEY (`id_pais`) REFERENCES `paises` (`id_pais`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

--
-- Table structure for table `generos`
--
DROP TABLE IF EXISTS `generos`;

CREATE TABLE `generos` (
  `id_genero` int(11) NOT NULL AUTO_INCREMENT,
  `tipo_genero` varchar(20) NOT NULL,
  PRIMARY KEY (`id_genero`)
) ENGINE = InnoDB AUTO_INCREMENT = 3 DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

INSERT INTO
  `generos` (`id_genero`, `tipo_genero`)
VALUES
  (1, 'Masculino'),
  (2, 'Femenino');

--
-- Table structure for table `interfaces`
--
DROP TABLE IF EXISTS `interfaces`;

CREATE TABLE `interfaces` (
  `id_interfaz` int(11) NOT NULL AUTO_INCREMENT,
  `nombre_interfaz` varchar(50) NOT NULL,
  PRIMARY KEY (`id_interfaz`)
) ENGINE = InnoDB AUTO_INCREMENT = 5 DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

INSERT INTO
  `interfaces` (`id_interfaz`, `nombre_interfaz`)
VALUES
  (1, 'Noticias'),
  (2, 'Inicio'),
  (3, 'Sobre Nosotros'),
  (4, 'Contactanos');

--
-- Table structure for table `municipios`
--
DROP TABLE IF EXISTS `municipios`;

CREATE TABLE `municipios` (
  `id_municipio` int(11) NOT NULL AUTO_INCREMENT,
  `id_ciudad` int(11) DEFAULT NULL,
  `nombre_municipio` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id_municipio`),
  KEY `fk_municipios_ciudades1_idx` (`id_ciudad`),
  CONSTRAINT `fk_municipios_ciudades1` FOREIGN KEY (`id_ciudad`) REFERENCES `ciudades` (`id_ciudad`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

--
-- Table structure for table `nacionalidades`
--
DROP TABLE IF EXISTS `nacionalidades`;

CREATE TABLE `nacionalidades` (
  `id_nacionalidad` int(11) NOT NULL AUTO_INCREMENT,
  `nacionalidad` varchar(50) NOT NULL,
  PRIMARY KEY (`id_nacionalidad`)
) ENGINE = InnoDB AUTO_INCREMENT = 3 DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

INSERT INTO
  `nacionalidades` (`id_nacionalidad`, `nacionalidad`)
VALUES
  (1, 'Venezolano'),
  (2, 'Extranjero');

--
-- Table structure for table `noticias`
--
DROP TABLE IF EXISTS `noticias`;

CREATE TABLE `noticias` (
  `id_noticia` int(11) NOT NULL AUTO_INCREMENT,
  `id_persona` int(11) DEFAULT NULL,
  `descripcion_noticia` text DEFAULT NULL,
  `fecha` date DEFAULT NULL,
  `enlace` varchar(2000) DEFAULT NULL,
  `imagen` varchar(2000) DEFAULT NULL,
  `urlVideo` varchar(2000) DEFAULT NULL,
  `video` varchar(2000) DEFAULT NULL,
  PRIMARY KEY (`id_noticia`),
  KEY `id_persona` (`id_persona`),
  CONSTRAINT `noticias_ibfk_1` FOREIGN KEY (`id_persona`) REFERENCES `personas` (`id_persona`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

--
-- Table structure for table `options`
--
DROP TABLE IF EXISTS `options`;

CREATE TABLE `options` (
  `id_option` int(11) NOT NULL AUTO_INCREMENT,
  `id_interfaz` int(11) NOT NULL,
  `id_persona` int(11) NOT NULL,
  `titulo` varchar(100) NOT NULL,
  `contenido` text NOT NULL,
  PRIMARY KEY (`id_option`),
  KEY `fk_contenidos_interfaces1_idx` (`id_interfaz`),
  KEY `fk_options_personas1_idx` (`id_persona`),
  CONSTRAINT `fk_contenidos_interfaces1` FOREIGN KEY (`id_interfaz`) REFERENCES `interfaces` (`id_interfaz`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_options_personas1` FOREIGN KEY (`id_persona`) REFERENCES `personas` (`id_persona`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

INSERT INTO
  `options` (
    `id_option`,
    `id_interfaz`,
    `id_persona`,
    `titulo`,
    `contenido`
  )
VALUES
  (
    1,
    2,
    1,
    'La PC Gamer de Tus Sueños',
    '<p>En Epícomputers, nos dedicamos a ofrecer soluciones tecnológicas de vanguardia, adaptadas a las necesidades de cada uno de nuestros clientes. Con un compromiso firme hacia la calidad, la innovación y el servicio excepcional, nos hemos establecido como un referente en el mercado de computadoras y tecnología.</p>'
  ),
  (
    2,
    3,
    1,
    'Innovación',
    'Innovación: En Epícomputers, la innovación es el núcleo de todo lo que hacemos. Entendemos que el mundo de la tecnología avanza rápidamente y que para mantenernos a la vanguardia, debemos adoptar continuamente nuevas ideas y métodos. Por eso, nos dedicamos a explorar y desarrollar las tecnologías más avanzadas para ofrecerte soluciones de última generación.'
  ),
  (
    3,
    3,
    1,
    'Calidad',
    'Calidad: Nos esforzamos por ofrecer productos y servicios de la más alta calidad, garantizando la satisfacción de nuestros clientes.'
  ),
  (
    4,
    3,
    1,
    'Servicio al Cliente',
    'Servicio al Cliente: Priorizamos el trato personalizado y la atención detallada a nuestros clientes, entendiendo que cada proyecto es único y requiere un enfoque individualizado.'
  ),
  (
    5,
    3,
    1,
    'Responsabilidad Social',
    'Responsabilidad Social: Reconocemos nuestro papel en la comunidad y nos comprometemos a contribuir positivamente a través de iniciativas sociales y educativas.'
  ),
  (
    6,
    3,
    1,
    'Historia',
    '<p>EpíComputers es una empresa que ha estado involucrada en el desarrollo y ventas de computadoras desde 2024. A lo largo de su historia, han producido una variedad de sistemas informáticos, incluyendo microcomputadoras personales (PCs), servidores y dispositivos de almacenamiento. La compañía se destacó por sus innovaciones en hardware y software, especialmente en el ámbito de las computadoras para uso profesional y empresarial.</p>'
  ),
  (
    7,
    3,
    1,
    'Misión',
    'Ofrecer una amplia gama de computadoras y productos tecnológicos de alta calidad a precios asequibles, con el objetivo de mejorar la vida cotidiana de nuestros clientes y facilitar su acceso a la tecnología. Nos comprometemos a brindar un excelente servicio al cliente, innovar constantemente en nuestros productos y procesos, y operar de manera sostenible para contribuir positivamente a nuestras comunidades.'
  ),
  (
    8,
    3,
    1,
    'Visión',
    'Aspiramos a liderar el mercado de computadoras mediante la innovación constante, la excelencia en el servicio y la construcción de relaciones duraderas basadas en la confianza y el respeto mutuo. Queremos ser reconocidos no solo por nuestras soluciones tecnológicas avanzadas, sino también por nuestra contribución a la sociedad a través de la promoción de la educación y el acceso a la tecnología.'
  ),
  (
    9,
    4,
    1,
    'correo_electronico',
    'engerberthr73@gmail.com'
  ),
  (10, 4, 1, 'telefono', '+58 2024202420242024'),
  (
    11,
    4,
    1,
    'instagram',
    'https://instagram.com/epicomputers'
  ),
  (
    12,
    4,
    1,
    'facebook',
    'https://facebook.com/epicomputers'
  ),
  (13, 4, 1, 'X', 'https://x.com/epicomputers');

--
-- Table structure for table `paises`
--
DROP TABLE IF EXISTS `paises`;

CREATE TABLE `paises` (
  `id_pais` int(11) NOT NULL AUTO_INCREMENT,
  `nombre_pais` varchar(50) NOT NULL,
  PRIMARY KEY (`id_pais`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

--
-- Table structure for table `parroquias`
--
DROP TABLE IF EXISTS `parroquias`;

CREATE TABLE `parroquias` (
  `id_parroquia` int(11) NOT NULL AUTO_INCREMENT,
  `id_municipio` int(11) DEFAULT NULL,
  `nombre_parroquia` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id_parroquia`),
  KEY `fk_parroquias_municipios1_idx` (`id_municipio`),
  CONSTRAINT `fk_parroquias_municipios1` FOREIGN KEY (`id_municipio`) REFERENCES `municipios` (`id_municipio`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

--
-- Table structure for table `permisos`
--
DROP TABLE IF EXISTS `permisos`;

CREATE TABLE `permisos` (
  `id_permiso` int(11) NOT NULL AUTO_INCREMENT,
  `nombre_permiso` varchar(50) NOT NULL,
  `descripcion_permiso` varchar(200) NOT NULL,
  PRIMARY KEY (`id_permiso`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

--
-- Table structure for table `personas`
--
DROP TABLE IF EXISTS `personas`;

CREATE TABLE `personas` (
  `id_persona` int(11) NOT NULL AUTO_INCREMENT,
  `id_genero` int(11) NOT NULL,
  `id_rol` int(11) NOT NULL,
  `id_nacionalidad` int(11) NOT NULL,
  `id_direccion` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `apellido` varchar(100) NOT NULL,
  `cedula` int(11) NOT NULL,
  `fotoPerfil` varchar(500) DEFAULT NULL,
  `fecha_nacimiento` date NOT NULL,
  `correo_electronico` varchar(150) NOT NULL,
  `clave` varchar(150) NOT NULL,
  `descripcion_personal` varchar(2000) DEFAULT NULL,
  `facebook` varchar(100) DEFAULT NULL,
  `instagram` varchar(100) DEFAULT NULL,
  `x` varchar(100) DEFAULT NULL,
  `tiktok` varchar(100) DEFAULT NULL,
  `sitio_web` varchar(150) DEFAULT NULL,
  `url_imagen_pagina` blob DEFAULT NULL,
  PRIMARY KEY (`id_persona`),
  KEY `fk_personas_generos_idx` (`id_genero`),
  KEY `fk_personas_roles1_idx` (`id_rol`),
  KEY `fk_personas_nacionalidades1_idx` (`id_nacionalidad`),
  KEY `fk_personas_direcciones1_idx` (`id_direccion`),
  CONSTRAINT `fk_personas_direcciones1` FOREIGN KEY (`id_direccion`) REFERENCES `direcciones` (`id_direccion`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_personas_generos` FOREIGN KEY (`id_genero`) REFERENCES `generos` (`id_genero`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_personas_nacionalidades1` FOREIGN KEY (`id_nacionalidad`) REFERENCES `nacionalidades` (`id_nacionalidad`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_personas_roles1` FOREIGN KEY (`id_rol`) REFERENCES `roles` (`id_rol`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

--
-- Table structure for table `publicaciones`
--
DROP TABLE IF EXISTS `publicaciones`;

CREATE TABLE `publicaciones` (
  `id_publicacion` int(11) NOT NULL AUTO_INCREMENT,
  `id_persona` int(11) NOT NULL,
  `descripcion_publicacion` text NOT NULL,
  `fecha` date DEFAULT NULL,
  `enlace` varchar(700) DEFAULT NULL,
  `imagen` mediumtext DEFAULT NULL,
  `video` varchar(255) DEFAULT NULL,
  `urlVideo` varchar(500) DEFAULT NULL,
  PRIMARY KEY (`id_publicacion`),
  KEY `fk_publicaciones_personas1_idx` (`id_persona`),
  CONSTRAINT `fk_publicaciones_personas1` FOREIGN KEY (`id_persona`) REFERENCES `personas` (`id_persona`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

--
-- Table structure for table `roles`
--
DROP TABLE IF EXISTS `roles`;

CREATE TABLE `roles` (
  `id_rol` int(11) NOT NULL AUTO_INCREMENT,
  `nombre_rol` varchar(50) NOT NULL,
  `estatus` tinyint(1) NOT NULL,
  PRIMARY KEY (`id_rol`)
) ENGINE = InnoDB AUTO_INCREMENT = 4 DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

INSERT INTO
  `roles` (`id_rol`, `nombre_rol`, `estatus`)
VALUES
  (1, 'Administrador', 1),
  (2, 'Usuario', 1),
  (3, 'Invitado', 1);

SET
  TIME_ZONE = @OLD_TIME_ZONE;

SET
  SQL_MODE = @OLD_SQL_MODE;

SET
  FOREIGN_KEY_CHECKS = @OLD_FOREIGN_KEY_CHECKS;

SET
  UNIQUE_CHECKS = @OLD_UNIQUE_CHECKS;

SET
  CHARACTER_SET_CLIENT = @OLD_CHARACTER_SET_CLIENT;

SET
  CHARACTER_SET_RESULTS = @OLD_CHARACTER_SET_RESULTS;

SET
  COLLATION_CONNECTION = @OLD_COLLATION_CONNECTION;

/*M!100616 SET NOTE_VERBOSITY=@OLD_NOTE_VERBOSITY */;
