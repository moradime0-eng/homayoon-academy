# Internationalization and RTL foundation

## Translation architecture
- Translation resources live in src/assets/i18n/ as JSON files.
- The app uses ngx-translate with a language service to manage runtime switching and persistence.
- The current supported languages are fa and en, and the structure is ready for future additions.

## Folder structure
- src/app/core/i18n/ contains the language service and the translation integration hooks.
- src/app/shared/components/language-switcher/ contains the reusable language switcher.
- src/assets/i18n/ stores translation dictionaries keyed by namespace.

## RTL strategy
- The language service updates document.documentElement.dir and lang on every language change.
- The global stylesheet applies Persian-friendly typography and direction-aware layout defaults.
- Angular Material components are expected to follow the document direction automatically.

## Language switching strategy
- The default language is Persian (fa).
- The browser language is detected on first load when no local selection is available.
- The selected language is persisted in localStorage for return visits.

## Future language support
- Add a new locale JSON file under src/assets/i18n/.
- Extend the supported language list in the language service.
- Add the translation keys in the new locale file and keep the namespace structure consistent.
