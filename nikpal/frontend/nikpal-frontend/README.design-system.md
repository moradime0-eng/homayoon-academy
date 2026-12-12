# NikPal Design System

## Vision
The enterprise shell is designed as a Persian-first, RTL financial admin foundation. It uses a restrained color palette, rounded surfaces, soft elevation, and reusable UI primitives.

## Theme
- Primary color: #00A86B
- Background: #F4F6F8
- Surface: #FFFFFF
- Typography: Vazirmatn

## Components
- AppCard
- StatCard
- PageHeader
- EmptyState
- SearchInput

## Navigation architecture
- Navigation is configured in src/app/core/navigation/nav-items.ts.
- The shell renders it as a collapsible, RTL-friendly admin sidebar.
- Nested children are prepared for future expansion.

## Folder organization
- src/app/layout/app-shell/: application shell and layout chrome
- src/app/shared/components/: generic reusable UI building blocks
- src/app/features/: placeholder feature surfaces
