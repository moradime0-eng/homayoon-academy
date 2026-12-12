import express from 'express';
import request from 'supertest';
import { MerchantModel } from '../merchants/merchant.model';
import { merchantApiKeyGuard } from './merchant-api.middleware';

jest.mock('../merchants/merchant.model', () => ({
  MerchantModel: {
    findOne: jest.fn(),
    updateOne: jest.fn(),
  },
}));

const mockFindOne = MerchantModel.findOne as jest.Mock;
const mockUpdateOne = MerchantModel.updateOne as jest.Mock;

function createApp() {
  const app = express();
  app.get('/me', merchantApiKeyGuard, (req, res) => {
    const merchant = (req as any).merchant;
    res.json({ success: true, merchant: { merchantId: merchant.merchantId, name: merchant.businessName } });
  });
  return app;
}

describe('merchant API key middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUpdateOne.mockResolvedValue({ acknowledged: true });
  });

  it('returns 401 without Authorization', async () => {
    const response = await request(createApp()).get('/me');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(mockFindOne).not.toHaveBeenCalled();
  });

  it('returns 401 for an invalid or inactive API key', async () => {
    mockFindOne.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });

    const response = await request(createApp()).get('/me').set('Authorization', 'Bearer invalid-key');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(mockFindOne).toHaveBeenCalledWith(expect.objectContaining({ apiKey: 'invalid-key', apiKeyActive: true }));
  });

  it('attaches the merchant and updates last-used time for a valid key', async () => {
    mockFindOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: 'merchant-db-id',
        merchantId: 'merchant-1',
        businessName: 'فروشگاه نمونه',
        apiKey: 'nkp_test',
        apiKeyActive: true,
      }),
    });

    const response = await request(createApp()).get('/me').set('Authorization', 'Bearer nkp_test');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      merchant: { merchantId: 'merchant-1', name: 'فروشگاه نمونه' },
    });
    expect(mockUpdateOne).toHaveBeenCalledWith(
      { _id: 'merchant-db-id' },
      { $set: { apiKeyLastUsedAt: expect.any(Date) } },
    );
  });
});
