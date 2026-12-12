import argon2 from 'argon2';
import { MerchantModel } from './merchant.model';
import { merchantService } from './merchant.service';

jest.mock('./merchant.model', () => ({
  MerchantModel: {
    exists: jest.fn(),
    findOne: jest.fn(),
  },
}));
jest.mock('../audit/audit.service', () => ({
  auditService: { record: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock('./merchant-counter.model', () => ({ MerchantCounterModel: {} }));
jest.mock('../../platform/config/config', () => ({
  getConfig: jest.fn().mockReturnValue({ merchant: { codePrefix: 'NKP-', codePadLength: 8 } }),
}));

const mockExists = MerchantModel.exists as jest.Mock;
const mockFindOne = MerchantModel.findOne as jest.Mock;

describe('merchant API credentials', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockExists.mockResolvedValue(null);
  });

  it('generates credentials without storing the secret in plaintext', async () => {
    const merchant: any = {
      _id: '507f1f77bcf86cd799439011',
      merchantId: 'merchant-1',
      businessName: 'فروشگاه نمونه',
      apiKeyCount: 0,
      save: jest.fn().mockResolvedValue(undefined),
    };
    mockFindOne.mockResolvedValue(merchant);

    const result = await merchantService.generateApiCredentials(merchant._id, '507f1f77bcf86cd799439012');

    expect(result?.apiSecret).toBeTruthy();
    expect(result?.merchant.apiKey).toMatch(/^nkp_/);
    expect(merchant.apiSecretHash).not.toBe(result?.apiSecret);
    await expect(argon2.verify(merchant.apiSecretHash, result!.apiSecret)).resolves.toBe(true);
    expect(merchant.apiKeyActive).toBe(true);
    expect(merchant.save).toHaveBeenCalled();
  });

  it('invalidates the previous secret when regenerating', async () => {
    const merchant: any = {
      _id: '507f1f77bcf86cd799439011',
      merchantId: 'merchant-1',
      businessName: 'فروشگاه نمونه',
      apiKeyCount: 1,
      save: jest.fn().mockResolvedValue(undefined),
    };
    mockFindOne.mockResolvedValue(merchant);

    const first = await merchantService.generateApiCredentials(merchant._id, '507f1f77bcf86cd799439012');
    const firstSecret = first!.apiSecret;
    const firstKey = first!.merchant.apiKey;
    const second = await merchantService.generateApiCredentials(merchant._id, '507f1f77bcf86cd799439012');

    expect(second!.merchant.apiKey).not.toBe(firstKey);
    expect(second!.apiSecret).not.toBe(firstSecret);
    await expect(argon2.verify(merchant.apiSecretHash, firstSecret)).resolves.toBe(false);
    await expect(argon2.verify(merchant.apiSecretHash, second!.apiSecret)).resolves.toBe(true);
    expect(merchant.apiKeyCount).toBe(3);
  });
});
