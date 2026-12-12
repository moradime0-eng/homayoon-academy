import {
  classifyProviderError,
  createProviderCommunicationLog,
  extractSoapProviderCode,
} from './provider-communication-log';

describe('provider communication diagnostics', () => {
  it('keeps known provider code 421 and its message', () => {
    const result = extractSoapProviderCode('<Envelope><return>421</return></Envelope>');

    expect(result.providerCode).toBe('421');
    expect(result.providerMessage).toBe('شناسه پایانه نامعتبر است.');
  });

  it('keeps unknown provider codes visible', () => {
    const result = extractSoapProviderCode('<Envelope><return>XYZ</return></Envelope>');

    expect(result.providerCode).toBe('XYZ');
    expect(result.providerMessage).toBe('کد پاسخ نامشخص.');
  });

  it('classifies SOAP faults separately', () => {
    expect(classifyProviderError({ rawResponse: '<soap:Fault><faultstring>Bad request</faultstring></soap:Fault>' }))
      .toBe('SOAP_ERROR');
  });

  it('classifies timeout failures as network errors', () => {
    expect(classifyProviderError({ error: new Error('ETIMEDOUT') })).toBe('NETWORK_ERROR');
  });

  it('classifies non-success HTTP responses as application errors', () => {
    expect(classifyProviderError({ httpStatus: 502 })).toBe('APPLICATION_ERROR');
  });

  it('returns safe diagnostics and masks sensitive XML fields', () => {
    const log = createProviderCommunicationLog({
      provider: 'mellat',
      method: 'bpVerifyRequest',
      endpoint: 'https://bank.example.test/soap',
      httpStatus: 200,
      durationMs: 42,
      requestBody: '<userPassword>secret</userPassword>',
      rawResponse: '<Envelope><return>421</return><token>secret-token</token></Envelope>',
    });

    expect(log.errorCategory).toBe('PROVIDER_ERROR');
    expect(log.providerError?.category).toBe('PROVIDER_ERROR');
    expect(log.rawResponse).toContain('<return>421</return>');
    expect(log.rawResponse).toContain('<token>********</token>');
    expect(log.rawResponse).not.toContain('secret-token');
  });
});
