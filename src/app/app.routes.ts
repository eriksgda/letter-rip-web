import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { SignupComponent } from './pages/signup/signup.component';
import { GameComponent } from './pages/game/game.component';
import { reverseAuthguardGuard } from './services/guard/reverse-authguard.guard';

export const routes: Routes = [
    {
        path:"login",
        component: LoginComponent,
        canActivate: [reverseAuthguardGuard]
    },
    {
        path:"signup",
        component: SignupComponent,
        canActivate: [reverseAuthguardGuard]
    },
    {
        path:"game",
        component: GameComponent
    },
    { path: "", redirectTo: "/signup", pathMatch: "full" },
    { path: "**", redirectTo: "/game" }
];
