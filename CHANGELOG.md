# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Fixed

- A Grünbeck server that never answers no longer blocks the integration for up to five minutes: every request now gives up after 15 seconds.

## [1.1.0] - 2026-12-04

### Added

- Grünbeck softliQ integration: sign in with the Grünbeck cloud account, one device per softener (salt autonomy, remaining capacity, soft water counter, regeneration count and state).
- Scene triggers: regeneration started, regeneration finished, salt running low.
- Scene actions: refresh the softeners, start a regeneration.
- Dashboard widget "Water softener".
- Descriptions, manifest texts and documentation in English, French, German and Spanish; new cover image.

### Removed

- The demo devices, weather provider and example scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-grunbeck-softliq/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-grunbeck-softliq/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-grunbeck-softliq/releases/tag/v1.1.0
