declare module 'jalali-moment' {
  interface JalaliMoment {
    locale(locale: string): JalaliMoment;
    format(fmt?: string): string;
    toISOString(): string;
    valueOf(): number;
    isValid(): boolean;
    year(): number;
    month(): number;
    date(): number;
  }

  function moment(inp?: string | Date | number | null): JalaliMoment;

  export = moment;
}