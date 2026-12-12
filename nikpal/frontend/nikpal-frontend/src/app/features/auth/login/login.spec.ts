import { render, screen } from '@testing-library/angular';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { Login } from './login';

describe('Login', () => {
  it('renders Persian login labels', async () => {
    await render(Login, { providers: [provideHttpClient(), provideRouter([])] });

    expect(screen.getByText('ورود به نیک‌پال')).toBeTruthy();
    expect(screen.getByText('ورود')).toBeTruthy();
  });
});
