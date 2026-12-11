# Werkstatt 07 – Technisches Zeichnen

Schüler-App: index.html. Lehrkraft-App: lehrkraft.html. GitHub Pages: Settings → Pages → Deploy from a branch → main / (root).

Das Erklärvideo (material/erklaervideo.mp4) und das analoge Arbeitsblatt fehlen noch. Erst nach Integration in config.js video setzen und worksheetReady auf true ändern. Der geschützte Testmodus der Lehrkraft-App erlaubt Tests ohne Schülerdaten.

Die Supabase-Tabellen tech_teachers, tech_sessions und tech_progress wurden separat eingerichtet, einschließlich RLS und Löschauftrag nach sieben Tagen. Vor dem Unterricht tatsächlichen iPad-Test und Live-Verbindung prüfen. Keine Passwörter oder service_role-Schlüssel im Repository ablegen.

Druck der Zeichenvorlagen: DIN A4 quer, 100 %, Kontrolllinie 100 mm. Maßkontrollen: 180, 20, 15, 65, 115, 165, 10, 8 mm. Die App ist eine Lernhilfe, kein manipulationssicheres Prüfungssystem.

## Aktualisierung 11.12.2026
Die Schüler-App startet ohne Namen oder Sitzungscode. Mit dem festen Schülerlink wird der Fortschritt lokal gespeichert; für anonymen Live-Fortschritt den optionalen Sitzungslink über die Lehrkraft-App kopieren. Die App zeigt dazu automatisch eine Gerätekennung. Drei neue Stufen Einfach / Mittel / Schwer. Alle Vorlagen sind A4 hoch, Maßstab 1:1, Zeichnung um 90 Grad gedreht. Video und analoges Video-Arbeitsblatt bleiben bis zur Freigabe gesperrt.
