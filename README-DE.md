# 🕰️ Arkhron — Timeline — Foundry VTT

[Português (Brasil)](README.md) · [English](README-EN.md) · [Español](README-ES.md) · [Русский](README-RU.md) · [Deutsch](README-DE.md) · [Français](README-FR.md) · [Italiano](README-IT.md)

Zeitleisten für Kampagne und Welt. Halte Kriege, Katastrophen, Geburten und Sitzungen mit Datum, Beschreibung, Bild und Schlagwörtern mit Symbol fest und zeige den Spielern nur, was sie wissen dürfen.

## 🎯 Funktionen

- Ereignisse mit Datum als Freitext, Beschreibung mit Foundry-Links und Bild oder Video mit Fokuspunkt.
- Schlagwörter mit Farbe und Symbol (Katastrophe, Krieg, Politik…), sofort nutzbar und anpassbar.
- Ein Klick übernimmt das Datum aus dem Weltkalender; die chronologische Reihenfolge erlaubt negative Jahre.
- Epochen, die mehrere Ereignisse umfassen.
- Mysterium-Modus: Die Spieler sehen, dass das Ereignis existiert, aber ohne Titel, Beschreibung, Bild oder Datum.
- Verborgene Ereignisse und Berechtigungen pro Spieler.
- Zeige eine Zeitleiste allen Spielern gleichzeitig oder poste eine Ereigniskarte im Chat.
- Verknüpfungen zu Journalen, Seiten, Akteuren, Gegenständen, Szenen und Tabellen.
- JSON-Import/-Export und Migration aus Timeline Builder.
- Filter nach Epoche, Zoom (Strg + Mausrad) und Abstand nach Zeit.
- Ein Klick sendet datierte Ereignisse an Calendaria.
- Ziehe ein Journal in die Beschreibung, um einen Link zu erstellen.
- Oberfläche in sieben Sprachen; jeder Benutzer wählt seine in den Moduleinstellungen (Language / Idioma / Язык).

## ⚙️ Kompatibilität

Foundry VTT V13 und V14 (13.341 bis 14.371), jedes Spielsystem.

## 📦 Installation

Öffne in Foundry **Add-on-Module → Modul installieren** und füge diese URL in **Manifest-URL** ein:

```text
https://github.com/DMArkhron/Arkhron-Timeline/releases/latest/download/module.json
```

Manuelle Installation: Lade das [ZIP der 0.3.0](https://github.com/DMArkhron/Arkhron-Timeline/releases/download/v0.3.0/module.zip) herunter und entpacke es nach `Data/modules/arkhron-timeline`.

## 🎮 Erste Schritte

Öffne es über die Schaltflächen oben im **Journal**-Tab oder über die Schaltfläche **Zeitleiste (Arkhron)** in den Notizen-Steuerungen. Die Steuerungen links funktionieren nur mit einer aktiven Szene.

## ⚠️ Hinweis

Die Daten liegen in einer Welteinstellung, die Foundry an alle Spieler sendet. Verborgene Ereignisse und Mysterium-Teile sind nur auf dem Bildschirm verborgen: Wer sich technisch auskennt, kann sie in der Browserkonsole lesen.

## 👤 Credits und Lizenz

**Entwickelt von DM Arkhron.** Inspiriert von [Timeline Builder](https://github.com/brunocalado/timeline-builder) von Bruno Calado. Der Code wurde neu geschrieben; kein Teil von Timeline Builder wurde kopiert.

[Arkhron-Lizenz für kostenlosen Zugang und kostenlose Weitergabe v1.0](LICENSES/Arkhron.de.md)

Melde Probleme in den [Issues](https://github.com/DMArkhron/Arkhron-Timeline/issues).
