import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { routes } from './app.routes';

describe('app routes', () => {
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      providers: [provideRouter(routes)]
    }).compileComponents();
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('redirects the root path to /signup', async () => {
    await router.navigateByUrl('/');

    expect(router.url).toBe('/signup');
  });

  it('redirects unknown paths to /game', async () => {
    await router.navigateByUrl('/unknown-path');

    expect(router.url).toBe('/game');
  });
});
