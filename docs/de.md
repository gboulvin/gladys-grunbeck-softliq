# Grünbeck softliQ

Grünbeck softliQ über die Cloud: Salzstand, Verbrauch, Regeneration

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Grünbeck softliQ** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und geben Sie E-Mail und Passwort Ihres Grünbeck-Kontos (softliQ-App) ein. Optional stellen Sie das Aktualisierungsintervall (mindestens eine Minute) und die Schwelle der Salzwarnung in Tagen ein. Die Schaltfläche **Verbindung testen** meldet sich an und zählt Ihre Enthärtungsanlagen. Die Integration nutzt nur die Grünbeck-**Cloud**; im lokalen Netzwerk wird nichts gelesen.

## Verwendung

Jede Enthärtungsanlage Ihres Kontos wird zu einem Gerät mit: Salzreichweite (Tage), Restkapazität (%), Weichwasserzähler, Anzahl der Regenerationen und laufende Regeneration. Fügen Sie sie Dashboards und Szenen hinzu.

### Szenen und Dashboards

- **Auslöser**: _Regeneration gestartet_, _Regeneration beendet_, _Salz wird knapp_ (Reichweite an oder unter der Warnschwelle). Jeder lässt sich nach Anlage filtern.
- **Aktionen**: _Enthärtungsanlagen aktualisieren_ und _Regeneration starten_.
- **Widget**: _Enthärtungsanlage_ zeigt Salzreichweite, Restkapazität, Regenerationsstatus und eine Schaltfläche zum Aktualisieren.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-grunbeck-softliq/issues). Diese Integration stammt nicht von Grünbeck.
