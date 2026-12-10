# 3D-Raumplaner

> 🚧 **Noch in Entwicklung.** Du kannst den Raumplaner schon ausprobieren, Funktionen können sich aber noch ändern.

Eine Wohnung im Browser einrichten: im Grundriss planen und sofort in 3D sehen, ob alles passt.

**[Direkt im Browser ausprobieren](https://timtech-98.github.io/raumplaner-3d/)**

Online steht eine Beispielwohnung zum Testen. Gedacht ist das Projekt dafür, dass du es herunterlädst und **mit deinem eigenen Coding-Agenten** wie Claude Code oder Codex an deine Wohnung anpasst.

![3D-Ansicht der Beispielwohnung](docs/wohnung.webp)

## Wofür das gut ist

Passt das Sofa neben die Tür? Geht die Schranktür noch auf? Und wie sieht die Wand in Grün aus? Solche Fragen klärt man besser vor dem Möbelkauf. Deshalb sind hier alle Maße in Zentimetern und der Grundriss maßstabsgetreu.

## Was man damit machen kann

- **Einrichten:** Möbel per Maus verschieben und drehen. Sie rasten an den Wänden ein, und Überschneidungen werden rot markiert.
- **Zwei Ansichten:** Grundriss und 3D nebeneinander oder einzeln, bei Tag und bei Abendlicht
- **Farben testen:** einzelne Wände oder ganze Räume streichen, Böden wechseln
- **Echte Möbel nachbauen:** Maße und Foto aus einem Online-Shop übernehmen
- **Varianten vergleichen:** mehrere Einrichtungen speichern oder als Datei exportieren

![Grundriss und 3D-Ansicht nebeneinander](docs/grundriss.webp)

![Wohnzimmer bei Abendlicht](docs/abend.webp)

Die gezeigte Wohnung ist frei erfunden. Deine Einrichtung wird nur in deinem Browser gespeichert.

## Selbst starten

Du brauchst [Node.js](https://nodejs.org) 22.12 oder neuer (oder 20.19+).

```sh
git clone https://github.com/timtech-98/raumplaner-3d.git
cd raumplaner-3d
npm ci
npm run dev
```

Danach läuft der Raumplaner unter <http://localhost:5173>.

## Mit dem Coding-Agenten anpassen

Einrichten, umstellen und Farben testen geht direkt in der App. Für deinen eigenen Grundriss und genau nachgebaute Möbel lässt du deinen Coding-Agenten ran. Öffne dafür den Projektordner im Agenten und beschreibe, was du brauchst:

> **Deine Wohnung:** „Leg anhand dieses Grundrisses meine Wohnung an. Nimm `src/beispielwohnung.ts` als Vorlage und trag sie in `src/wohnungen.ts` ein. Wenn dir Maße fehlen, frag nach.“

> **Deine Möbel:** „Bau dieses Sofa als neues Möbelstück nach: 210 cm breit, 95 cm tief, 80 cm hoch, grüner Stoff, Holzfüße. Ein Foto hänge ich an.“

Wo was liegt:

| Was | Datei |
| --- | --- |
| Grundriss mit Wänden, Fenstern und Türen | `src/beispielwohnung.ts` als Vorlage |
| Liste der Wohnungen | `src/wohnungen.ts` |
| Möbelkatalog | `src/catalog.ts` |
| Aussehen der Möbel in 3D | `src/three/models.tsx` |
| Aussehen der Möbel im Grundriss | `src/plan/symbols.tsx` |

Wenn du deine Version selbst veröffentlichst, denk daran, dass dein Grundriss dann für alle sichtbar ist.

## Technik

React 19, TypeScript, Three.js mit React Three Fiber, Zustand und Vite. Es gibt weder Server noch Konto.

```
src/
  plan/    2D-Grundriss
  three/   3D-Ansicht, Möbelmodelle und Licht
  ui/      Werkzeugleiste, Möbelkatalog und Einstellungen
```

Die Möbel sind keine fertigen 3D-Modelle, sondern entstehen im Code. Deshalb lassen sich Maße und Farben frei ändern. Gebaut ist das Ganze mit Claude Code.
