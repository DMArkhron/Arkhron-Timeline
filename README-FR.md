# 🕰️ Arkhron — Timeline — Foundry VTT

[Português (Brasil)](README.md) · [English](README-EN.md) · [Español](README-ES.md) · [Русский](README-RU.md) · [Deutsch](README-DE.md) · [Français](README-FR.md) · [Italiano](README-IT.md)

Chronologies de campagne et de monde. Notez guerres, catastrophes, naissances et séances avec date, description, image et étiquettes à icône, et ne montrez aux joueurs que ce qu'ils peuvent savoir.

## 🎯 Fonctionnalités

- Événements avec date en texte libre, description avec liens Foundry et image ou vidéo avec point de focus.
- Étiquettes avec couleur et icône (Catastrophe, Guerre, Politique…), prêtes à l'emploi et modifiables.
- Un clic remplit la date à partir du calendrier du monde ; l'ordre chronologique accepte les années négatives.
- Ères couvrant plusieurs événements.
- Mode mystère : les joueurs voient que l'événement existe, sans titre, description, image ni date.
- Événements cachés et permissions par joueur.
- Affichez une chronologie sur l'écran de tous les joueurs d'un coup, ou publiez une carte d'événement dans le chat.
- Liens vers journaux, pages, acteurs, objets, scènes et tables.
- Import/export JSON et migration depuis Timeline Builder.
- Filtres par ère, zoom (Ctrl + molette) et espacement selon le temps.
- Un clic envoie les événements datés vers Calendaria.
- Glissez un journal dans la description pour créer un lien.
- Interface en sept langues ; chaque utilisateur choisit la sienne dans les paramètres du module (Language / Idioma / Язык).

## ⚙️ Compatibilité

Foundry VTT V13 et V14 (13.341 à 14.371), tout système de jeu.

## 📦 Installation

Dans Foundry, ouvrez **Modules complémentaires → Installer un module** et collez cette URL dans **URL du manifeste** :

```text
https://github.com/DMArkhron/Arkhron-Timeline/releases/latest/download/module.json
```

Installation manuelle : téléchargez le [ZIP de la 0.3.0](https://github.com/DMArkhron/Arkhron-Timeline/releases/download/v0.3.0/module.zip) et extrayez-le dans `Data/modules/arkhron-timeline`.

## 🎮 Premiers pas

Ouvrez-le avec les boutons en haut de l'onglet **Journaux** ou avec le bouton **Chronologie (Arkhron)** dans les contrôles des Notes. Les contrôles de gauche ne fonctionnent qu'avec une scène active.

## ⚠️ Avertissement

Les données sont stockées dans un paramètre du monde, que Foundry envoie à tous les joueurs. Les événements cachés et les parties en mystère ne sont cachés qu'à l'écran : une personne avec des connaissances techniques peut les lire dans la console du navigateur.

## 👤 Crédits et licence

**Développé par DM Arkhron.** Inspiré de [Timeline Builder](https://github.com/brunocalado/timeline-builder), de Bruno Calado. Le code a été écrit de zéro ; aucune partie de Timeline Builder n'a été copiée.

[Licence Arkhron d’accès et de distribution gratuits v1.0](LICENSES/Arkhron.fr.md)

Signalez les problèmes dans les [Issues](https://github.com/DMArkhron/Arkhron-Timeline/issues).
