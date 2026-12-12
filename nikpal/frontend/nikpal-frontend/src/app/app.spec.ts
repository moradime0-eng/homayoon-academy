import { AppComponent } from './app';

describe('AppComponent', () => {
  it('creates the root shell host component', () => {
    const component = new AppComponent();

    expect(component).toBeTruthy();
  });
});
