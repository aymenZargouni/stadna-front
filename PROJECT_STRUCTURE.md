# Project Structure - Backoffice & Frontoffice Separation

## Overview
This project uses a feature-based module architecture to cleanly separate the **Backoffice (Admin)** and **Frontoffice (Public)** sections of the application.

## Folder Structure

```
src/app/
├── shared/                          # Shared across all modules
│   ├── services/
│   │   ├── api.config.ts           # API base URL configuration
│   │   ├── fantasy-game.service.ts
│   │   ├── fantasy-game-team.service.ts
│   │   └── api-error-handler.service.ts
│   ├── models/
│   │   ├── fantasy-game.model.ts
│   │   └── fantasy-game-team.model.ts
│   └── shared.module.ts
│
├── backoffice/                      # Admin Panel (Lazy loaded at /admin)
│   ├── pages/
│   │   ├── dashboard/
│   │   ├── stadiums/
│   │   ├── teams/
│   │   ├── tournaments/
│   │   ├── matches/
│   │   ├── store/
│   │   ├── news/
│   │   ├── forum/
│   │   ├── users/
│   │   └── settings/
│   ├── layout/
│   │   └── admin-layout/             # Sidebar, header for admin section
│   ├── backoffice.module.ts
│   └── backoffice-routing.module.ts
│
├── frontoffice/                     # Public Website (Lazy loaded at root /)
│   ├── pages/
│   │   ├── home/
│   │   ├── stadiums/
│   │   ├── teams/
│   │   ├── tournaments/
│   │   ├── store/
│   │   ├── news/
│   │   └── forum/
│   ├── layout/
│   │   ├── navbar/                  # Used in AppComponent (shared)
│   │   └── footer/                  # Used in AppComponent (shared)
│   ├── frontoffice.module.ts
│   └── frontoffice-routing.module.ts
│
├── auth/                            # Authentication pages
│   ├── pages/
│   │   ├── login/
│   │   └── register/
│   ├── auth.module.ts
│   └── auth-routing.module.ts
│
├── core/                            # (Optional) For guards, interceptors
│   ├── guards/
│   └── interceptors/
│
├── app.component.ts                 # Root component with conditinal navbar/footer
├── app.component.html
├── app.module.ts                    # Declares navbar, footer, login, register
├── app-routing.module.ts            # Main routing with lazy loading
└── ...
```

## Routing Architecture

### Main Routes (app-routing.module.ts)

```typescript
const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'admin', loadChildren: () => BackofficeModule },  // Lazy loaded
  { path: '', loadChildren: () => FrontofficeModule },      // Lazy loaded
];
```

### Frontoffice Routes (lazy loaded at `/`)
- `/` → Home
- `/stadiums` → Stadiums list
- `/teams` → Teams list
- `/tournaments` → Tournaments list
- `/store` → Store/Shop
- `/news` → News section
- `/forum` → Forum section

### Backoffice Routes (lazy loaded at `/admin`)
- `/admin` → Redirects to dashboard
- `/admin/dashboard` → Admin dashboard
- `/admin/stadiums` → Stadium management
- `/admin/teams` → Team management
- `/admin/tournaments` → Tournament management
- `/admin/matches` → Match scheduling
- `/admin/store` → Store management
- `/admin/news` → News management
- `/admin/forum` → Forum moderation
- `/admin/users` → User & role management
- `/admin/settings` → System settings

### Authentication Routes (eagerly loaded)
- `/login` → Login page
- `/register` → Registration page

## Layout Behavior

### Public Pages (Frontoffice)
- **Navbar**: Displayed at top with public navigation
- **Content**: Router outlet displays page content
- **Footer**: Displayed at bottom
- **When**: Applied to all routes except those starting with `/admin`

### Admin Pages (Backoffice)
- **Navbar**: Hidden
- **Sidebar**: Admin-specific sidebar navigation in AdminLayoutComponent
- **Header**: Admin-specific header with search and user menu
- **Content**: Router outlet for admin pages
- **When**: Applied to routes starting with `/admin`

### Authentication Pages
- **Navbar**: Displayed (public style)
- **Footer**: Displayed
- **Used for**: `/login` and `/register`

## Module Organization

### SharedModule
- Contains services and models used across the application
- Provides HttpClientModule for all modules
- **Not declared**: Components (each module declares its own)

### BackofficeModule
- Declares all admin page components
- Declares AdminLayoutComponent for admin-specific layout
- Imports BackofficeRoutingModule

### FrontofficeModule
- Declares all public page components
- Does NOT declare navbar/footer (defined in AppModule)
- Imports FrontofficeRoutingModule

### AuthModule (Optional for future expansion)
- Reserved for auth-related components
- Currently LoginComponent and RegisterComponent are in AppModule

## Component Sharing

| Component | Included In | Location | Purpose |
|-----------|------------|----------|---------|
| NavbarComponent | AppComponent | frontoffice/layout | Public header navigation |
| FooterComponent | AppComponent | frontoffice/layout | Public footer |
| AdminLayoutComponent | BackofficeModule | backoffice/layout | Admin panel wrapper |
| LoginComponent | AppModule | auth/pages | Login page |
| RegisterComponent | AppModule | auth/pages | Registration page |
| All other pages | Their respective modules | frontoffice/pages or backoffice/pages | Page content |

## API Services

All services are in `shared/services/` and use `providedIn: 'root'` for tree-shaking:

- **FantasyGameService**: Handle fantasy game CRUD operations
- **FantasyGameTeamService**: Handle fantasy game team operations
- **ApiErrorHandlerService**: Centralized error handling
- **ApiConfig**: Base URL configuration (`http://localhost:8081/api`)

## Lazy Loading Benefits

✅ **Smaller initial bundle**: Only AppComponent + navbar/footer + auth pages load upfront
✅ **Faster first paint**: FrontofficeModule loads on demand
✅ **Better admin access**: BackofficeModule (admin section) loads only when accessed
✅ **Scalable**: Easy to add new feature modules

## How to Add New Pages

### Add a Frontoffice Page (e.g., Reservations)

1. Create folder: `frontoffice/pages/reservations/`
2. Create component files: `.ts`, `.html`, `.css`
3. Declare in `FrontofficeModule`
4. Add route to `frontoffice-routing.module.ts`: `{ path: 'reservations', component: ReservationsComponent }`
5. Component will automatically have navbar + footer

### Add a Backoffice Page (e.g., Analytics)

1. Create folder: `backoffice/pages/analytics/`
2. Create component files: `.ts`, `.html`, `.css`
3. Declare in `BackofficeModule`
4. Add route to `backoffice-routing.module.ts`: `{ path: 'analytics', component: AnalyticsComponent }`
5. Component will automatically have admin layout (sidebar + header)

### Add a Shared Service

1. Create in `shared/services/`
2. Use `providedIn: 'root'` decorator
3. Inject into any component via constructor:
   ```typescript
   constructor(private myService: MyService) {}
   ```

## Important Notes

- **Navbar/Footer imports**: Located in `frontoffice/layout` but declared in `AppModule` for shared use
- **Admin detection**: App component checks if URL starts with `/admin` to hide navbar/footer
- **Module lazy loading**: See `app-routing.module.ts` for preloading strategies if needed
- **Shared module**: Does not declare components to avoid module conflicts

---

**Created**: 2026-04-02
**Last Updated**: During project restructuring
