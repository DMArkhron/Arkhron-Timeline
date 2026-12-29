# 🕰️ Arkhron — Timeline — Foundry VTT

[Português (Brasil)](README.md) · [English](README-EN.md) · [Español](README-ES.md) · [Русский](README-RU.md) · [Deutsch](README-DE.md) · [Français](README-FR.md) · [Italiano](README-IT.md)

Líneas de tiempo de campaña y de mundo. Registra guerras, catástrofes, nacimientos y sesiones con fecha, descripción, imagen y etiquetas con iconos, y muestra a los jugadores solo lo que pueden saber.

## 🎯 Funciones

- Eventos con fecha en texto libre, descripción con enlaces de Foundry e imagen o vídeo con punto de enfoque.
- Etiquetas con color e icono (Catástrofe, Guerra, Política…), listas para usar y editables.
- Un clic rellena la fecha con el calendario del mundo; el orden cronológico acepta años negativos.
- Eras que abarcan varios eventos.
- Modo misterio: los jugadores ven que el evento existe, sin título, descripción, imagen ni fecha.
- Eventos ocultos y permisos por jugador.
- Muestra una línea de tiempo en la pantalla de todos a la vez o publica una tarjeta del evento en el chat.
- Enlaces a diarios, páginas, actores, objetos, escenas y tablas.
- Importación y exportación en JSON y migración desde Timeline Builder.
- Filtros por era, zoom (Ctrl + rueda) y espaciado por tiempo.
- Un clic envía los eventos con fecha a Calendaria.
- Arrastra un diario a la descripción para crear un enlace.
- Interfaz en siete idiomas; cada usuario elige el suyo en los ajustes del módulo (Language / Idioma / Язык).

## ⚙️ Compatibilidad

Foundry VTT V13 y V14 (13.341 a 14.371), cualquier sistema de juego.

## 📦 Instalación

En Foundry, abre **Módulos adicionales → Instalar módulo** y pega esta URL en **URL del manifiesto**:

```text
https://github.com/DMArkhron/Arkhron-Timeline/releases/latest/download/module.json
```

Instalación manual: descarga el [ZIP de la 0.3.0](https://github.com/DMArkhron/Arkhron-Timeline/releases/download/v0.3.0/module.zip) y extráelo en `Data/modules/arkhron-timeline`.

## 🎮 Primeros pasos

Ábrelo con los botones de la parte superior de la pestaña **Diarios** o con el botón **Línea de tiempo (Arkhron)** en los controles de Notas. Los controles de la izquierda solo funcionan con una escena activa.

## ⚠️ Aviso

Los datos se guardan en un ajuste del mundo, que Foundry envía a todos los jugadores. Los eventos ocultos y las partes en misterio solo se ocultan en pantalla: alguien con conocimientos técnicos puede leerlos en la consola del navegador.

## 👤 Créditos y licencia

**Desarrollado por DM Arkhron.** Inspirado en [Timeline Builder](https://github.com/brunocalado/timeline-builder), de Bruno Calado. El código se escribió desde cero; no se copió ninguna parte de Timeline Builder.

[Licencia Arkhron de acceso y distribución gratuitos v1.0](LICENSES/Arkhron.es.md)

Informa de problemas en las [Issues](https://github.com/DMArkhron/Arkhron-Timeline/issues).
