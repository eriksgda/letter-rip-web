import {ApplicationConfig, importProvidersFrom, provideZoneChangeDetection} from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideToastr } from 'ngx-toastr';
import { provideAnimations } from '@angular/platform-browser/animations';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  CircleHelp,
  CircleQuestionMark,
  Clock,
  CornerDownLeft,
  Delete,
  Ellipsis,
  Eye,
  EyeOff,
  Flag,
  Flame,
  Gamepad2,
  Gift,
  History,
  Info,
  Keyboard,
  Languages,
  Lock,
  LockKeyhole,
  LogIn,
  LogOut,
  LucideAngularModule,
  Mail,
  Medal,
  Menu,
  Monitor,
  Moon,
  Play,
  RotateCcw,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Target,
  Trash2,
  Trophy,
  User,
  UserRound,
  X
} from 'lucide-angular';
import { authInterceptor } from './interceptors/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    provideToastr({
      positionClass: 'toast-bottom-right',
      progressBar: true,
      timeOut: 3000,
      preventDuplicates: true
    }),
    provideAnimations(),
    importProvidersFrom(LucideAngularModule.pick({
      ArrowLeft, ArrowRight, BookOpen, CalendarDays, Check, CircleHelp, CircleQuestionMark, Clock, CornerDownLeft, Delete,
      Ellipsis, Eye, EyeOff, Flag, Flame, Gamepad2, Gift, History, Info, Keyboard, Languages, Lock, LockKeyhole, LogIn, LogOut,
      Mail, Medal, Menu, Monitor, Moon, Play, RotateCcw, Settings, Share2, ShieldCheck, Sparkles, Star, Sun, Target, Trash2, Trophy, User,
      UserRound, X
    }))
  ]
};
