# 🕰️ Arkhron — Timeline — Foundry VTT

[Português (Brasil)](README.md) · [English](README-EN.md) · [Español](README-ES.md) · [Русский](README-RU.md) · [Deutsch](README-DE.md) · [Français](README-FR.md) · [Italiano](README-IT.md)

Linee temporali di campagna e di mondo. Registra guerre, catastrofi, nascite e sessioni con data, descrizione, immagine ed etichette con icona, e mostra ai giocatori solo ciò che possono sapere.

## 🎯 Funzionalità

- Eventi con data in testo libero, descrizione con link di Foundry e immagine o video con punto di messa a fuoco.
- Etichette con colore e icona (Catastrofe, Guerra, Politica…), pronte all'uso e modificabili.
- Un clic compila la data dal calendario del mondo; l'ordine cronologico accetta anni negativi.
- Ere che coprono più eventi.
- Modalità mistero: i giocatori vedono che l'evento esiste, senza titolo, descrizione, immagine o data.
- Eventi nascosti e permessi per giocatore.
- Mostra una linea temporale sullo schermo di tutti in una volta o pubblica una scheda dell'evento in chat.
- Collegamenti a diari, pagine, attori, oggetti, scene e tabelle.
- Importazione/esportazione JSON e migrazione da Timeline Builder.
- Filtri per era, zoom (Ctrl + rotella) e spaziatura in base al tempo.
- Un clic invia gli eventi datati a Calendaria.
- Trascina un diario nella descrizione per creare un link.
- Interfaccia in sette lingue; ogni utente sceglie la sua nelle impostazioni del modulo (Language / Idioma / Язык).

## ⚙️ Compatibilità

Foundry VTT V13 e V14 (da 13.341 a 14.371), qualsiasi sistema di gioco.

## 📦 Installazione

In Foundry, apri **Moduli aggiuntivi → Installa modulo** e incolla questo URL in **URL del manifesto**:

```text
https://github.com/DMArkhron/Arkhron-Timeline/releases/latest/download/module.json
```

Installazione manuale: scarica lo [ZIP della 0.3.0](https://github.com/DMArkhron/Arkhron-Timeline/releases/download/v0.3.0/module.zip) ed estrailo in `Data/modules/arkhron-timeline`.

## 🎮 Primi passi

Aprilo con i pulsanti in cima alla scheda **Diari** o con il pulsante **Linea temporale (Arkhron)** nei controlli delle Note. I controlli a sinistra funzionano solo con una scena attiva.

## ⚠️ Avviso

I dati sono salvati in un'impostazione del mondo, che Foundry invia a tutti i giocatori. Gli eventi nascosti e le parti in mistero sono nascosti solo sullo schermo: chi ha conoscenze tecniche può leggerli nella console del browser.

## 👤 Crediti e licenza

**Sviluppato da DM Arkhron.** Ispirato a [Timeline Builder](https://github.com/brunocalado/timeline-builder) di Bruno Calado. Il codice è stato scritto da zero; nessuna parte di Timeline Builder è stata copiata.

[Licenza Arkhron di accesso e distribuzione gratuiti v1.0](LICENSES/Arkhron.it.md)

Segnala i problemi nelle [Issues](https://github.com/DMArkhron/Arkhron-Timeline/issues).
