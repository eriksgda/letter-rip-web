import { importProvidersFrom } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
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

export const TEST_ICON_PROVIDERS = importProvidersFrom(LucideAngularModule.pick({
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
}));

export const TEST_TOASTR_PROVIDER = {
  provide: ToastrService,
  useValue: {
    success: () => {},
    error: () => {},
    warning: () => {},
    info: () => {}
  }
};

export function provideTestHttp() {
  return [provideHttpClient(), provideHttpClientTesting()];
}

export function provideTestRouter() {
  return provideRouter([]);
}
