# 3D-Raumplaner

> 🚧 **Noch in Entwicklung.** Du kannst den Raumplaner schon ausprobieren, Funktionen können sich aber noch ändern.

Eine Wohnung im Browser einrichten: im Grundriss planen und sofort in 3D sehen, ob alles passt.

**[Direkt im Browser ausprobieren](https://timtech-98.github.io/raumplaner-3d/)**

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
npm ci
npm run dev
```

Danach läuft der Raumplaner unter <http://localhost:5173>.

## Eine eigene Wohnung anlegen

Der Grundriss ist im Code hinterlegt. Kopiere [`src/beispielwohnung.ts`](src/beispielwohnung.ts), passe Wände, Fenster, Türen und Räume an und trage die neue Wohnung in [`src/wohnungen.ts`](src/wohnungen.ts) ein.

## Technik

React 19, TypeScript, Three.js mit React Three Fiber, Zustand und Vite. Es gibt weder Server noch Konto.

```
src/
  plan/    2D-Grundriss
  three/   3D-Ansicht, Möbelmodelle und Licht
  ui/      Werkzeugleiste, Möbelkatalog und Einstellungen
```

Die Möbel sind keine fertigen 3D-Modelle, sondern entstehen im Code. Deshalb lassen sich Maße und Farben frei ändern. Gebaut ist das Ganze mit Claude Code.
