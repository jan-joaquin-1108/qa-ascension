# 0003: Local-first persistence with portable save files

Status: accepted (2026-12-13)

## Decision

All progress lives in IndexedDB (Dexie) on the player's device and is written on every answer. Cross-device use and backups go through exported JSON save files, validated with Zod and migrated step by step on import. Mastery is derived from the stored attempt history, not stored, so the mastery algorithm can change without a data migration. There is no cloud sync.

## Consequences

- Works offline, costs nothing to host, and needs no accounts or secrets.
- Browsers may clear site data. The app says so in Settings and encourages exports.
- Every persisted shape change needs a new Dexie version and a save migration. Tests cover round-trips and rejection of foreign or newer files.
