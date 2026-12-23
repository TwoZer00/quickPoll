# Política de Privacidad

**Última actualización:** Diciembre 2026

## 1. Descripción general

QuickPoll ("nosotros") ofrece una plataforma para crear y participar en encuestas de múltiples tipos (opción múltiple, nube de palabras, valoración, ranking, quiz y sesiones de quiz). Las encuestas tienen una duración configurable y se cierran automáticamente al expirar ese tiempo.

Valoramos tu privacidad y nos comprometemos a proteger cualquier información recopilada al usar nuestro servicio.

## 2. Información que recopilamos

Minimizamos la recopilación de datos y solo usamos la información necesaria para prestar el servicio.

Al usar QuickPoll:

- Usamos **Supabase** para autenticación y almacenamiento de datos.
- Usamos **inicio de sesión anónimo**, por lo que no recopilamos información personal como nombre, correo electrónico o datos de contacto.
- Usamos **Cloudinary** para alojar imágenes adjuntas a las opciones de encuesta.
- Usamos **Umami Analytics** para análisis de uso respetuoso con la privacidad — sin cookies, sin datos personales, sin rastreo entre sitios.
- Si el creador de una encuesta configura un **webhook**, QuickPoll enviará los resultados mediante POST a la URL externa que haya indicado al cerrarse la encuesta. No controlamos esos endpoints externos.
- Si accedes a QuickPoll a través de la **API pública**, la aplicación consumidora puede enviar un `external_user_id` para identificar votantes en su sistema. QuickPoll almacena este identificador únicamente para garantizar la unicidad del voto y no lo vincula a ninguna identidad personal.

## 3. Cómo usamos la información

Usamos los datos recopilados para:

- Operar y mantener la plataforma de encuestas.
- Prevenir spam o abuso.
- Analizar el rendimiento y patrones de uso de la app (de forma agregada y anónima).

**No** vendemos, alquilamos ni cedemos tu información a terceros.

## 4. Cookies y almacenamiento local

QuickPoll usa `localStorage` para recordar las encuestas que creaste o en las que votaste (historial persistente que sobrevive al reinicio del navegador), tu preferencia de idioma y ajustes de visualización. No se usan cookies de rastreo.

## 5. Almacenamiento y seguridad de datos

- Tus datos se almacenan de forma segura en la infraestructura de Supabase (PostgreSQL en AWS).
- Nos apoyamos en la seguridad integrada de Supabase, políticas RLS y cifrado para proteger los datos.
- Las respuestas a encuestas se conservan el tiempo necesario para el funcionamiento del servicio.
- Si una encuesta se crea con **autodestrucción** activada, todos los datos asociados (preguntas, opciones, respuestas) se eliminan de forma permanente y automática tras el retraso configurado.

## 6. Datos públicos

Los resultados de las encuestas se hacen **públicos** al cerrarse, salvo que:

- La encuesta tenga **autodestrucción** activada — en ese caso todos los datos se eliminan permanentemente y no quedan resultados públicos.
- La encuesta sea **ciega** — los resultados permanecen ocultos para los participantes mientras la encuesta está abierta, pero se hacen públicos al cerrarse (salvo que también tenga autodestrucción activada).

No incluyas información personal o sensible en tus preguntas o respuestas si no deseas que sea compartida.

## 7. Privacidad de menores

QuickPoll no está dirigido a menores de 13 años. No recopilamos información de menores de forma consciente. Si crees que un menor ha proporcionado datos a través de nuestro servicio, contáctanos para eliminarlos.

## 8. Servicios de terceros

Nuestra app utiliza los siguientes servicios de terceros:

- **Supabase** (Supabase Inc.) — Autenticación, base de datos y tiempo real. [Política de privacidad de Supabase](https://supabase.com/privacy)
- **Cloudinary** (Cloudinary Ltd.) — Alojamiento y optimización de imágenes. [Política de privacidad de Cloudinary](https://cloudinary.com/privacy)
- **Umami** — Analítica respetuosa con la privacidad, sin cookies ni datos personales. [Privacidad de Umami](https://umami.is/privacy)
- **Netlify** — Alojamiento. [Política de privacidad de Netlify](https://www.netlify.com/privacy/)

## 9. Cambios en esta política

Podemos actualizar esta Política de Privacidad en cualquier momento. El uso continuado de la app tras la publicación de cambios implica la aceptación de la política actualizada.

## 10. Contacto

Para preguntas o dudas sobre esta Política de Privacidad, contáctanos en: [twozer00.dev](https://twozer00.dev)
