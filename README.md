<p align="center">
  <img src="media/icon-192.png" width="120" alt="Quran Reader">
</p>

<h1 align="center">Quran Reader</h1>

<p align="center">
  <em>Application Android open source, légère et sans publicité pour lire le Saint Coran hors ligne avec une interface claire et épurée.</em>
</p>

<p align="center">
  <a href="https://github.com/zdig1/quranreader/releases/latest">
    <img src="https://img.shields.io/github/v/release/zdig1/quranreader?label=version&color=2e7d32" alt="Release">
  </a>
  <img src="https://img.shields.io/badge/License-GPLv3-blue.svg" alt="License: GPL v3">
  <img src="https://img.shields.io/badge/Platform-Android%20%7C%20Web-green.svg" alt="Platform">
  <a href="https://github.com/zdig1/quranreader/releases">
    <img src="https://img.shields.io/github/downloads/zdig1/quranreader/total?color=2e7d32" alt="Downloads">
  </a>
  <a href="https://github.com/zdig1/quranreader/stargazers">
    <img src="https://img.shields.io/github/stars/zdig1/quranreader?style=social" alt="Stars">
  </a>
</p>

> **Dernière version :** v1.1.5 — voir les [notes de version](https://github.com/zdig1/quranreader/releases/latest).

---

## Table des matières

- [Aperçu](#aperçu)
- [Fonctionnalités](#fonctionnalités)
- [Applications disponibles](#applications-disponibles)
- [Plateformes](#plateformes)
- [Installation](#installation)
- [Développement](#développement)
- [Captures d'écran](#captures-décran)
- [Structure du dépôt](#structure-du-dépôt)
- [Feuille de route](#feuille-de-route)
- [Technologies](#technologies)
- [Licence](#licence)
- [Crédits](#crédits)
- [Contribuer](#contribuer)
- [Sécurité](#sécurité)
- [Liens](#liens)

---

## Aperçu

**Quran Reader** est une suite d'applications légères et open source conçues pour faciliter la lecture et l'étude du Saint Coran, avec le support de plusieurs récitations (Riwayat).

L'objectif est de fournir une expérience de lecture **claire, épurée, hors ligne, sans publicité et sans suivi** — pour une utilisation quotidienne sereine.

<p align="center">
  <img src="https://raw.githubusercontent.com/zdig1/quranreader/main/media/Screenshot.webp" alt="Quran Reader — aperçu" width="600">
</p>

---

## Fonctionnalités

- **Plusieurs Riwayat** : Hafs, Warsh et Qalun.
- **Mushaf haute résolution** : pages claires pour une lecture confortable.
- **Lecture hors ligne** : accès aux pages du Coran sans connexion Internet.
- **Recherche coranique** : recherche dans les versets et le texte.
- **Tafsir** : interprétation Al-Muyassar intégrée.
- **Signets** : sauvegarde de votre progression et de vos versets favoris.
- **Statistiques de lecture** : suivi de votre activité.
- **Mode nuit** : lecture confortable en faible luminosité.
- **Récitation audio** : écoute en ligne + **téléchargement hors ligne** des sourates.
- **Minuterie de sommeil** : arrêt automatique de la lecture.
- **Mémorisation (تكرار وحفظ)** : répétition structurée par verset et par passage.
- **Réglages fins** : taille du texte, type de police, thème (clair / sépia / nuit).
- **Export / Import** : sauvegarde JSON de vos données utilisateur.

---

## Applications disponibles

Le projet fournit plusieurs versions pour la lecture du Coran :

| Application | Riwaya | Source du Mushaf |
|---|---|---|
| **Hafs** | حفص عن عاصم | Dar Al-Maarifa (Syrie) |
| **Warsh** | ورش عن نافع | Dar Al-Maarifa (Syrie) |
| **Qalun** | قالون عن نافع | Noumam Edition (Tunisie) |

---

## Plateformes

- **Android (APK)** — via les [Releases](https://github.com/zdig1/quranreader/releases)
- **Application Web** — sur [GitHub Pages](https://zdig1.github.io/quranreader/)
- **iOS** — voir le guide d'installation [PWA](https://quran-58c7cd.gitlab.io/webapp.html)

---

## Installation

### Android (APK)

1. Téléchargez le dernier APK depuis [Releases](https://github.com/zdig1/quranreader/releases/latest).
2. Autorisez l'installation depuis des sources inconnues (Paramètres → Sécurité).
3. Installez et ouvrez l'application.

### Web

Ouvrez directement : **https://zdig1.github.io/quranreader/**

### iOS

Consultez le guide dédié : **https://quran-58c7cd.gitlab.io/webapp.html**

---

## Développement

### Prérequis

- [Node.js](https://nodejs.org/) (pour le serveur local)
- [Apache Cordova](https://cordova.apache.org/) (pour le build Android)

### Tester localement (Web)

```bash
git clone https://github.com/zdig1/quranreader.git
cd quranreader

# Option 1 — Node
npx serve .

# Option 2 — Python
python3 -m http.server 8080
```

Puis ouvrez `http://localhost:8080` dans votre navigateur.

### Build Android (Cordova)

```bash
npm install -g cordova
cordova platform add android
cordova build android
```

### Modules principaux

| Fichier | Rôle |
|---|---|
| `bootstrap.js` | Chargement ordonné des modules |
| `main.js` | Point d'entrée, initialisation de l'app |
| `reader.js` | Rendu des pages du Mushaf |
| `overlays.js` | Gestion des overlays (sourates, juz, signets, tafsir, etc.) |
| `settings.js` | Écran de paramètres |
| `audio.js` | Lecteur audio |
| `audio-offline.js` | Gestion des téléchargements hors ligne |
| `calculator.js` | Calculs (juz, hizb, sajda, pages) |
| `context-menu.js` | Menu contextuel par verset |
| `stats.js` | Statistiques de lecture |
| `tafsir-search.js` | Recherche et tafsir |
| `ui-kit.js` | Helpers UI partagés |
| `version.js` | Version de l'app |

---

## Captures d'écran

| Lecture | Mode nuit | Audio |
|---|---|---|
| ![Reading](https://quran-58c7cd.gitlab.io/images/0.webp) | ![Night](https://quran-58c7cd.gitlab.io/images/2.webp) | ![Audio](https://quran-58c7cd.gitlab.io/images/m6.webp) |

| Recherche | Tafsir | Statistiques |
|---|---|---|
| ![Search](https://quran-58c7cd.gitlab.io/images/m8.webp) | ![Tafsir](https://quran-58c7cd.gitlab.io/images/m9.webp) | ![Stats](https://quran-58c7cd.gitlab.io/images/m5.webp) |

---

## Structure du dépôt

```
quranreader/
├── data/                 # Données JSON (versets, tafsir, index, etc.)
├── media/                # Images, icônes, polices
├── quran_pages/          # Pages du Mushaf (images)
├── audio.js              # Lecteur audio
├── audio-offline.js      # Téléchargements audio hors ligne
├── bootstrap.js          # Chargement des modules
├── calculator.js         # Calculs (juz, hizb, sajda, pages)
├── context-menu.js       # Menu contextuel par verset
├── index.html            # Entrée de l'application
├── main.js               # Initialisation
├── manifest.webmanifest  # Manifeste PWA
├── overlays.js           # Overlays (sourates, juz, signets, tafsir…)
├── reader.js             # Rendu du Mushaf
├── settings.js           # Paramètres
├── stats.js              # Statistiques
├── style.css             # Feuilles de style
├── sw.js                 # Service Worker (cache hors ligne)
├── tafsir-search.js      # Recherche & tafsir
├── ui-kit.js             # Helpers UI
├── version.js            # Version de l'app
├── CONTRIBUTING.md
├── LICENSE
├── SECURITY.md
└── README.md
```

---

## Feuille de route

- [x] Hafs, Warsh, Qalun
- [x] Lecture hors ligne
- [x] Recherche coranique
- [x] Tafsir Al-Muyassar
- [x] Audio (en ligne)
- [x] Audio hors ligne (téléchargement des sourates)
- [x] Mémorisation structurée (répétition par verset / passage)
- [x] Minuterie de sommeil
- [x] Mode nuit / sépia
- [x] Export / Import des données utilisateur
- [ ] Amélioration continue de l'accessibilité

---

## Technologies

- **Apache Cordova** — packaging Android
- **HTML5 / CSS3 / JavaScript (vanilla)**
- **IndexedDB** — stockage hors ligne (audio téléchargé)
- **Service Worker** — cache PWA
- **PWA** — installable sur iOS / Android / Desktop

---

## Licence

Le code source est distribué sous **GNU General Public License v3.0 (GPL-3.0)**.

Voir le fichier [LICENSE](LICENSE) pour les détails.

> Les ressources coraniques tierces, les images du Mushaf, les traductions et les enregistrements audio peuvent être soumises à des licences et conditions de distribution distinctes.

---

## Crédits

- **Texte coranique** : [Quran.ksu.edu.sa](https://quran.ksu.edu.sa/) — King Saud University
- **Mushaf Hafs & Warsh** : [Dar Al-Maarifa](https://easyquran.com/)
- **Mushaf Qalun** : [Noumam Edition](https://www.noumam.tn/)
- **Tafsir** : Al-Muyassar
- **Récitations audio** : [EveryAyah.com](https://everyayah.com/)
- **Polices** : UthmanicHafs, NotoKufiArabic

Veuillez vous référer aux fournisseurs d'origine pour leurs conditions d'utilisation respectives.

---

## Contribuer

Les contributions, rapports de bugs et suggestions sont les bienvenus.

1. **Forkez** le projet
2. **Créez une branche** (`git checkout -b feature/ma-fonctionnalite`)
3. **Commitez** vos changements (`git commit -m 'Ajouter une fonctionnalité'`)
4. **Pushez** (`git push origin feature/ma-fonctionnalite`)
5. **Ouvrez une Pull Request**

Voir [CONTRIBUTING.md](CONTRIBUTING.md) pour plus de détails.

> Si vous trouvez un bug ou avez une idée d'amélioration, ouvrez une [issue](https://github.com/zdig1/quranreader/issues) ou soumettez une Pull Request.

---

## Sécurité

Pour signaler une vulnérabilité, veuillez consulter [SECURITY.md](SECURITY.md).

---

## Liens

- **Site web (vitrine)** : https://quran-58c7cd.gitlab.io/
- **Dépôt GitHub** : https://github.com/zdig1/quranreader
- **Releases** : https://github.com/zdig1/quranreader/releases
- **Application Web** : https://zdig1.github.io/quranreader/

---

<p align="center">
  <strong>Free software for everyone.</strong><br>
  <em>GDZ 🍉</em>
</p>
