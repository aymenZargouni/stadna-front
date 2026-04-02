# API Integration Guide

## Setup Complete

Your Angular frontend is now configured to consume APIs from your Spring Boot backend running on `http://localhost:8081/api`.

## Available Services

### 1. FantasyGameService
Located: `src/app/services/fantasy-game.service.ts`

```typescript
constructor(private fantasyGameService: FantasyGameService) {}

// Get all fantasy games
this.fantasyGameService.getAll().subscribe(games => {
  console.log(games);
});

// Get single game by ID
this.fantasyGameService.getById(1).subscribe(game => {
  console.log(game);
});

// Create new game
const newGame = { name: 'Super League', description: 'Fantasy competition' };
this.fantasyGameService.create(newGame).subscribe(created => {
  console.log('Game created:', created);
});

// Update game
this.fantasyGameService.update(1, updatedData).subscribe(updated => {
  console.log('Game updated:', updated);
});

// Delete game
this.fantasyGameService.delete(1).subscribe(() => {
  console.log('Game deleted');
});
```

### 2. FantasyGameTeamService
Located: `src/app/services/fantasy-game-team.service.ts`

```typescript
constructor(private gameTeamService: FantasyGameTeamService) {}

// Get all teams
this.gameTeamService.getAll().subscribe(teams => {
  console.log(teams);
});

// Get teams for a specific game
this.gameTeamService.getByGameId(1).subscribe(teams => {
  console.log('Teams in game 1:', teams);
});

// Create new team
const newTeam = { gameId: 1, teamId: 5, name: 'Dream Team' };
this.gameTeamService.create(newTeam).subscribe(created => {
  console.log('Team created:', created);
});
```

## Usage in Components

### Example: Display Fantasy Games in Home Component

```typescript
import { Component, OnInit } from '@angular/core';
import { FantasyGameService } from '../../services/fantasy-game.service';
import { FantasyGame } from '../../models/fantasy-game.model';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  games: FantasyGame[] = [];
  loading = true;
  error: string | null = null;

  constructor(private fantasyGameService: FantasyGameService) {}

  ngOnInit(): void {
    this.loadGames();
  }

  loadGames(): void {
    this.fantasyGameService.getAll().subscribe({
      next: (data) => {
        this.games = data;
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Failed to load games';
        this.loading = false;
        console.error(error);
      }
    });
  }
}
```

### HTML Template Example

```html
<div *ngIf="loading" class="text-center">
  <p>Loading games...</p>
</div>

<div *ngIf="error" class="alert alert-danger">
  {{ error }}
</div>

<div *ngIf="!loading && games.length > 0" class="games-grid">
  <div *ngFor="let game of games" class="game-card">
    <h3>{{ game.name }}</h3>
    <p>{{ game.description }}</p>
    <p>Start: {{ game.startDate | date }}</p>
  </div>
</div>
```

## Error Handling

All services include proper error handling. Errors are logged and returned as observables:

```typescript
this.fantasyGameService.getAll().subscribe({
  next: (data) => {
    // Handle success
  },
  error: (error) => {
    // Handle error
    console.error('API Error:', error);
  },
  complete: () => {
    // Handle completion
  }
});
```

## Configuration

- Backend URL: `http://localhost:8081/api`
- Edit in: `src/app/services/api.config.ts`

To change the API URL for production:

```typescript
// api.config.ts
export const API_CONFIG = {
  baseUrl: 'https://api.production.com/api'
};
```

## Next Steps

1. **Add more services** as needed for other modules (Users, Teams, Stadiums, etc.)
2. **Update components** to use the services
3. **Add interceptors** for authentication headers if needed
4. **Add loading states** and error messages to UI
5. **Test with Postman** or similar tool to verify backend endpoints

## Expected Backend Endpoints

Your Spring Boot backend should provide these endpoints:

```
GET    /api/fantasy-games
GET    /api/fantasy-games/{id}
POST   /api/fantasy-games
PUT    /api/fantasy-games/{id}
DELETE /api/fantasy-games/{id}

GET    /api/fantasy-game-teams
GET    /api/fantasy-game-teams/{id}
GET    /api/fantasy-game-teams/game/{gameId}
POST   /api/fantasy-game-teams
PUT    /api/fantasy-game-teams/{id}
DELETE /api/fantasy-game-teams/{id}
```
