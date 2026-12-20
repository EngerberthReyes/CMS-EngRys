-- ============================================================================
-- PostgreSQL DDL & Seed Script converted from MariaDB dump: cms
-- ============================================================================
SET
    client_encoding = 'UTF8';

SET
    standard_conforming_strings = on;

SET
    check_function_bodies = false;

SET
    client_min_messages = warning;

-- ----------------------------------------------------------------------------
-- 1. Catalog & Location Tables
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS public.generos CASCADE;

CREATE TABLE
    public.generos (
        id_genero integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        tipo_genero varchar(20) NOT NULL
    );

INSERT INTO
    public.generos (tipo_genero)
VALUES
    ('Masculino'),
    ('Femenino');

DROP TABLE IF EXISTS public.nacionalidades CASCADE;

CREATE TABLE
    public.nacionalidades (
        id_nacionalidad integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        nacionalidad varchar(50) NOT NULL
    );

INSERT INTO
    public.nacionalidades (nacionalidad)
VALUES
    ('Venezolano'),
    ('Extranjero');

DROP TABLE IF EXISTS public.roles CASCADE;

CREATE TABLE
    public.roles (
        id_rol integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        nombre_rol varchar(50) NOT NULL,
        estatus boolean NOT NULL DEFAULT true
    );

INSERT INTO
    public.roles (nombre_rol, estatus)
VALUES
    ('Administrador', true),
    ('Usuario', true),
    ('Invitado', true);

DROP TABLE IF EXISTS public.permisos CASCADE;

CREATE TABLE
    public.permisos (
        id_permiso integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        nombre_permiso varchar(50) NOT NULL,
        descripcion_permiso varchar(200) NOT NULL
    );

DROP TABLE IF EXISTS public.interfaces CASCADE;

CREATE TABLE
    public.interfaces (
        id_interfaz integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        nombre_interfaz varchar(50) NOT NULL
    );

INSERT INTO
    public.interfaces (nombre_interfaz)
VALUES
    ('Noticias'),
    ('Inicio'),
    ('Sobre Nosotros'),
    ('Contactanos');

DROP TABLE IF EXISTS public.paises CASCADE;

CREATE TABLE
    public.paises (
        id_pais integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        nombre_pais varchar(50) NOT NULL
    );

DROP TABLE IF EXISTS public.estados CASCADE;

CREATE TABLE
    public.estados (
        id_estado integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_pais integer NOT NULL,
        nombre_estado varchar(100) NOT NULL,
        CONSTRAINT fk_estados_paises1 FOREIGN KEY (id_pais) REFERENCES public.paises (id_pais) ON DELETE NO ACTION ON UPDATE NO ACTION
    );

CREATE INDEX fk_estados_paises1_idx ON public.estados (id_pais);

DROP TABLE IF EXISTS public.ciudades CASCADE;

CREATE TABLE
    public.ciudades (
        id_ciudad integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_estado integer NOT NULL,
        nombre_ciudad varchar(100) NOT NULL,
        CONSTRAINT fk_ciudades_estados1 FOREIGN KEY (id_estado) REFERENCES public.estados (id_estado) ON DELETE NO ACTION ON UPDATE NO ACTION
    );

CREATE INDEX fk_ciudades_estados1_idx ON public.ciudades (id_estado);

DROP TABLE IF EXISTS public.municipios CASCADE;

CREATE TABLE
    public.municipios (
        id_municipio integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_ciudad integer DEFAULT NULL,
        nombre_municipio varchar(100) DEFAULT NULL,
        CONSTRAINT fk_municipios_ciudades1 FOREIGN KEY (id_ciudad) REFERENCES public.ciudades (id_ciudad) ON DELETE NO ACTION ON UPDATE NO ACTION
    );

CREATE INDEX fk_municipios_ciudades1_idx ON public.municipios (id_ciudad);

DROP TABLE IF EXISTS public.parroquias CASCADE;

CREATE TABLE
    public.parroquias (
        id_parroquia integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_municipio integer DEFAULT NULL,
        nombre_parroquia varchar(100) DEFAULT NULL,
        CONSTRAINT fk_parroquias_municipios1 FOREIGN KEY (id_municipio) REFERENCES public.municipios (id_municipio) ON DELETE NO ACTION ON UPDATE NO ACTION
    );

CREATE INDEX fk_parroquias_municipios1_idx ON public.parroquias (id_municipio);

DROP TABLE IF EXISTS public.codigos_postales CASCADE;

CREATE TABLE
    public.codigos_postales (
        id_codigo_postal integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_parroquia integer DEFAULT NULL,
        numero_codigo_postal integer DEFAULT NULL,
        CONSTRAINT fk_codigos_postales_parroquias1 FOREIGN KEY (id_parroquia) REFERENCES public.parroquias (id_parroquia) ON DELETE NO ACTION ON UPDATE NO ACTION
    );

CREATE INDEX fk_codigos_postales_parroquias1_idx ON public.codigos_postales (id_parroquia);

DROP TABLE IF EXISTS public.direcciones CASCADE;

CREATE TABLE
    public.direcciones (
        id_direccion integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_codigo_postal integer DEFAULT NULL,
        direccion_completa varchar(200) NOT NULL,
        CONSTRAINT fk_direcciones_codigos_postales1 FOREIGN KEY (id_codigo_postal) REFERENCES public.codigos_postales (id_codigo_postal) ON DELETE NO ACTION ON UPDATE NO ACTION
    );

CREATE INDEX fk_direcciones_codigos_postales1_idx ON public.direcciones (id_codigo_postal);

-- ----------------------------------------------------------------------------
-- 2. Roles, Permissions, Users & Recovery Tables
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS public.asignaciones_roles_permisos CASCADE;

CREATE TABLE
    public.asignaciones_roles_permisos (
        id_asignacion_rol_permiso integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_rol integer NOT NULL,
        id_permiso integer NOT NULL,
        CONSTRAINT fk_asignaciones_roles_permisos_permisos1 FOREIGN KEY (id_permiso) REFERENCES public.permisos (id_permiso) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT fk_asignaciones_roles_permisos_roles1 FOREIGN KEY (id_rol) REFERENCES public.roles (id_rol) ON DELETE NO ACTION ON UPDATE NO ACTION
    );

CREATE INDEX fk_asignaciones_roles_permisos_roles1_idx ON public.asignaciones_roles_permisos (id_rol);

CREATE INDEX fk_asignaciones_roles_permisos_permisos1_idx ON public.asignaciones_roles_permisos (id_permiso);

DROP TABLE IF EXISTS public.personas CASCADE;

CREATE TABLE
    public.personas (
        id_persona integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_genero integer NOT NULL,
        id_rol integer NOT NULL,
        id_nacionalidad integer NOT NULL,
        id_direccion integer NOT NULL,
        nombre varchar(100) NOT NULL,
        apellido varchar(100) NOT NULL,
        cedula integer NOT NULL,
        "fotoPerfil" varchar(500) DEFAULT NULL,
        fecha_nacimiento date NOT NULL,
        correo_electronico varchar(150) NOT NULL,
        clave varchar(150) NOT NULL,
        descripcion_personal varchar(2000) DEFAULT NULL,
        facebook varchar(100) DEFAULT NULL,
        instagram varchar(100) DEFAULT NULL,
        x varchar(100) DEFAULT NULL,
        tiktok varchar(100) DEFAULT NULL,
        sitio_web varchar(150) DEFAULT NULL,
        url_imagen_pagina bytea DEFAULT NULL,
        CONSTRAINT fk_personas_direcciones1 FOREIGN KEY (id_direccion) REFERENCES public.direcciones (id_direccion) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT fk_personas_generos FOREIGN KEY (id_genero) REFERENCES public.generos (id_genero) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT fk_personas_nacionalidades1 FOREIGN KEY (id_nacionalidad) REFERENCES public.nacionalidades (id_nacionalidad) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT fk_personas_roles1 FOREIGN KEY (id_rol) REFERENCES public.roles (id_rol) ON DELETE NO ACTION ON UPDATE NO ACTION
    );

CREATE INDEX fk_personas_generos_idx ON public.personas (id_genero);

CREATE INDEX fk_personas_roles1_idx ON public.personas (id_rol);

CREATE INDEX fk_personas_nacionalidades1_idx ON public.personas (id_nacionalidad);

CREATE INDEX fk_personas_direcciones1_idx ON public.personas (id_direccion);

DROP TABLE IF EXISTS public.codigos_recuperacion CASCADE;

CREATE TABLE
    public.codigos_recuperacion (
        id_codigo integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_persona integer NOT NULL,
        codigo varchar(20) NOT NULL,
        expira_en timestamp without time zone NOT NULL,
        usado boolean DEFAULT false,
        creado_en timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_codigos_recuperacion_personas FOREIGN KEY (id_persona) REFERENCES public.personas (id_persona) ON DELETE NO ACTION ON UPDATE NO ACTION
    );

CREATE INDEX codigos_recuperacion_id_persona_idx ON public.codigos_recuperacion (id_persona);

-- ----------------------------------------------------------------------------
-- 3. CMS Content Tables
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS public.noticias CASCADE;

CREATE TABLE
    public.noticias (
        id_noticia integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_persona integer DEFAULT NULL,
        descripcion_noticia text DEFAULT NULL,
        fecha date DEFAULT NULL,
        enlace varchar(2000) DEFAULT NULL,
        imagen varchar(2000) DEFAULT NULL,
        "urlVideo" varchar(2000) DEFAULT NULL,
        video varchar(2000) DEFAULT NULL,
        CONSTRAINT noticias_ibfk_1 FOREIGN KEY (id_persona) REFERENCES public.personas (id_persona) ON DELETE NO ACTION ON UPDATE NO ACTION
    );

CREATE INDEX noticias_id_persona_idx ON public.noticias (id_persona);

DROP TABLE IF EXISTS public.options CASCADE;

CREATE TABLE
    public.options (
        id_option integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_interfaz integer NOT NULL,
        id_persona integer NOT NULL,
        titulo varchar(100) NOT NULL,
        contenido text NOT NULL,
        CONSTRAINT fk_contenidos_interfaces1 FOREIGN KEY (id_interfaz) REFERENCES public.interfaces (id_interfaz) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT fk_options_personas1 FOREIGN KEY (id_persona) REFERENCES public.personas (id_persona) ON DELETE NO ACTION ON UPDATE NO ACTION
    );

CREATE INDEX fk_contenidos_interfaces1_idx ON public.options (id_interfaz);

CREATE INDEX fk_options_personas1_idx ON public.options (id_persona);

DROP TABLE IF EXISTS public.publicaciones CASCADE;

CREATE TABLE
    public.publicaciones (
        id_publicacion integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_persona integer NOT NULL,
        descripcion_publicacion text NOT NULL,
        fecha date DEFAULT NULL,
        enlace varchar(700) DEFAULT NULL,
        imagen text DEFAULT NULL,
        video varchar(255) DEFAULT NULL,
        "urlVideo" varchar(500) DEFAULT NULL,
        CONSTRAINT fk_publicaciones_personas1 FOREIGN KEY (id_persona) REFERENCES public.personas (id_persona) ON DELETE NO ACTION ON UPDATE NO ACTION
    );

CREATE INDEX fk_publicaciones_personas1_idx ON public.publicaciones (id_persona);

-- ----------------------------------------------------------------------------
-- 4. Base Location & User Seed Data (id_persona = 1)
-- ----------------------------------------------------------------------------
WITH
    ins_pais AS (
        INSERT INTO
            public.paises (nombre_pais)
        VALUES
            ('Venezuela') RETURNING id_pais
    ),
    ins_estado AS (
        INSERT INTO
            public.estados (id_pais, nombre_estado)
        SELECT
            id_pais,
            'Distrito Capital'
        FROM
            ins_pais RETURNING id_estado
    ),
    ins_ciudad AS (
        INSERT INTO
            public.ciudades (id_estado, nombre_ciudad)
        SELECT
            id_estado,
            'Caracas'
        FROM
            ins_estado RETURNING id_ciudad
    ),
    ins_municipio AS (
        INSERT INTO
            public.municipios (id_ciudad, nombre_municipio)
        SELECT
            id_ciudad,
            'Libertador'
        FROM
            ins_ciudad RETURNING id_municipio
    ),
    ins_parroquia AS (
        INSERT INTO
            public.parroquias (id_municipio, nombre_parroquia)
        SELECT
            id_municipio,
            'Catedral'
        FROM
            ins_municipio RETURNING id_parroquia
    ),
    ins_cp AS (
        INSERT INTO
            public.codigos_postales (id_parroquia, numero_codigo_postal)
        SELECT
            id_parroquia,
            1010
        FROM
            ins_parroquia RETURNING id_codigo_postal
    ),
    ins_dir AS (
        INSERT INTO
            public.direcciones (id_codigo_postal, direccion_completa)
        SELECT
            id_codigo_postal,
            'Dirección principal'
        FROM
            ins_cp RETURNING id_direccion
    )
INSERT INTO
    public.personas (
        id_persona,
        id_genero,
        id_rol,
        id_nacionalidad,
        id_direccion,
        nombre,
        apellido,
        cedula,
        fecha_nacimiento,
        correo_electronico,
        clave
    ) OVERRIDING SYSTEM VALUE
SELECT
    1,
    (
        SELECT
            id_genero
        FROM
            public.generos
        WHERE
            tipo_genero = 'Masculino'
        ORDER BY
            id_genero
        LIMIT
            1
    ),
    (
        SELECT
            id_rol
        FROM
            public.roles
        WHERE
            nombre_rol = 'Administrador'
        ORDER BY
            id_rol
        LIMIT
            1
    ),
    (
        SELECT
            id_nacionalidad
        FROM
            public.nacionalidades
        WHERE
            nacionalidad = 'Venezolano'
        ORDER BY
            id_nacionalidad
        LIMIT
            1
    ),
    ins_dir.id_direccion,
    'Admin',
    'Sistema',
    10000000,
    DATE '2000-01-01',
    'admin@epicomputers.example',
    'changeme'
FROM
    ins_dir ON CONFLICT (id_persona) DO NOTHING;

SELECT
    setval (
        pg_get_serial_sequence ('public.personas', 'id_persona'),
        COALESCE(
            (
                SELECT
                    MAX(id_persona)
                FROM
                    public.personas
            ),
            1
        ),
        true
    );

-- ----------------------------------------------------------------------------
-- 5. Seed Data for options (id_persona = 1)
-- ----------------------------------------------------------------------------
INSERT INTO
    public.options (id_interfaz, id_persona, titulo, contenido)
SELECT
    i.id_interfaz,
    p.id_persona,
    d.titulo,
    d.contenido
FROM
    (
        VALUES
            (
                'Inicio',
                'La PC Gamer de Tus Sueños',
                '<p>En Epícomputers, nos dedicamos a ofrecer soluciones tecnológicas de vanguardia, adaptadas a las necesidades de cada uno de nuestros clientes. Con un compromiso firme hacia la calidad, la innovación y el servicio excepcional, nos hemos establecido como un referente en el mercado de computadoras y tecnología.</p>'
            ),
            (
                'Sobre Nosotros',
                'Innovación',
                'Innovación: En Epícomputers, la innovación es el núcleo de todo lo que hacemos. Entendemos que el mundo de la tecnología avanza rápidamente y que para mantenernos a la vanguardia, debemos adoptar continuamente nuevas ideas y métodos. Por eso, nos dedicamos a explorar y desarrollar las tecnologías más avanzadas para ofrecerte soluciones de última generación.'
            ),
            (
                'Sobre Nosotros',
                'Calidad',
                'Calidad: Nos esforzamos por ofrecer productos y servicios de la más alta calidad, garantizando la satisfacción de nuestros clientes.'
            ),
            (
                'Sobre Nosotros',
                'Servicio al Cliente',
                'Servicio al Cliente: Priorizamos el trato personalizado y la atención detallada a nuestros clientes, entendiendo que cada proyecto es único y requiere un enfoque individualizado.'
            ),
            (
                'Sobre Nosotros',
                'Responsabilidad Social',
                'Responsabilidad Social: Reconocemos nuestro papel en la comunidad y nos comprometemos a contribuir positivamente a través de iniciativas sociales y educativas.'
            ),
            (
                'Sobre Nosotros',
                'Historia',
                '<p>EpíComputers es una empresa que ha estado involucrada en el desarrollo y ventas de computadoras desde 2024. A lo largo de su historia, han producido una variedad de sistemas informáticos, incluyendo microcomputadoras personales (PCs), servidores y dispositivos de almacenamiento. La compañía se destacó por sus innovaciones en hardware y software, especialmente en el ámbito de las computadoras para uso profesional y empresarial.</p>'
            ),
            (
                'Sobre Nosotros',
                'Misión',
                'Ofrecer una amplia gama de computadoras y productos tecnológicos de alta calidad a precios asequibles, con el objetivo de mejorar la vida cotidiana de nuestros clientes y facilitar su acceso a la tecnología. Nos comprometemos a brindar un excelente servicio al cliente, innovar constantemente en nuestros productos y procesos, y operar de manera sostenible para contribuir positivamente a nuestras comunidades.'
            ),
            (
                'Sobre Nosotros',
                'Visión',
                'Aspiramos a liderar el mercado de computadoras mediante la innovación constante, la excelencia en el servicio y la construcción de relaciones duraderas basadas en la confianza y el respeto mutuo. Queremos ser reconocidos no solo por nuestras soluciones tecnológicas avanzadas, sino también por nuestra contribución a la sociedad a través de la promoción de la educación y el acceso a la tecnología.'
            ),
            (
                'Contactanos',
                'correo_electronico',
                'contacto@epicomputers.example'
            ),
            ('Contactanos', 'telefono', '+58 2024202420242024'),
            (
                'Contactanos',
                'instagram',
                'https://instagram.com/epicomputers'
            ),
            (
                'Contactanos',
                'facebook',
                'https://facebook.com/epicomputers'
            ),
            ('Contactanos', 'X', 'https://x.com/epicomputers')
    ) AS d (nombre_interfaz, titulo, contenido)
    JOIN public.interfaces i ON i.nombre_interfaz = d.nombre_interfaz
    CROSS JOIN (
        SELECT
            id_persona
        FROM
            public.personas
        WHERE
            correo_electronico = 'admin@epicomputers.example'
        ORDER BY
            id_persona
        LIMIT
            1
    ) AS p;