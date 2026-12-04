# Grünbeck softliQ

Adoucisseurs Grünbeck softliQ via le cloud : niveau de sel, consommation, régénération

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Grünbeck softliQ** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** et saisissez l'e-mail et le mot de passe de votre compte Grünbeck (application softliQ). Vous pouvez régler l'intervalle de rafraîchissement (une minute minimum) et le seuil d'alerte de sel bas, en jours. Le bouton **Tester la connexion** se connecte et compte vos adoucisseurs. L'intégration passe uniquement par le **cloud** Grünbeck : rien n'est lu sur le réseau local.

## Utilisation

Chaque adoucisseur de votre compte devient un appareil avec : autonomie en sel (jours), capacité restante (%), compteur d'eau adoucie, nombre de régénérations et régénération en cours. Ajoutez-les à vos tableaux de bord et à vos scènes.

### Scènes et tableaux de bord

- **Déclencheurs** : _Régénération démarrée_, _Régénération terminée_, _Sel bientôt épuisé_ (autonomie au seuil d'alerte ou en dessous). Chacun se filtre par adoucisseur.
- **Actions** : _Actualiser les adoucisseurs_ et _Lancer une régénération_.
- **Widget** : _Adoucisseur_ affiche l'autonomie en sel, la capacité restante, l'état de la régénération et un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-grunbeck-softliq/issues). Cette intégration n'est pas éditée par Grünbeck.
