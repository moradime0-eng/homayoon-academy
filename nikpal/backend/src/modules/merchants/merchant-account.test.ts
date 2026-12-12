import request from 'supertest';
import express from 'express';
import { merchantsRouter } from './merchant.routes';
import { tokenService } from '../auth/token.service';
import { UserModel } from '../users/user.model';
import { MerchantModel } from './merchant.model';
import { auditService } from '../audit/audit.service';

jest.mock('../users/user.model', () => ({
  UserModel: {
    findById: jest.fn(),
    exists: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findOneAndUpdate: jest.fn(),
  },
}));

jest.mock('./merchant.model', () => ({
  MerchantModel: {
    findOne: jest.fn(),
    exists: jest.fn(),
  },
}));

jest.mock('../roles/role.model', () => ({
  RoleModel: {
    findOne: jest.fn().mockResolvedValue({ _id: 'role-merchant', key: 'merchant', permissions: [] }),
  },
}));

jest.mock('../audit/audit.service', () => ({
  auditService: {
    record: jest.fn().mockResolvedValue(undefined),
  },
}));

describe('merchant account management', () => {
  const app = express();
  app.use(express.json());
  app.use('/api/merchants', merchantsRouter);

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(tokenService, 'verifyAccessToken').mockReturnValue({ sub: '507f1f77bcf86cd799439011', role: 'admin' } as any);
    (UserModel.findById as jest.Mock).mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      _id: '507f1f77bcf86cd799439011',
      id: '507f1f77bcf86cd799439011',
      merchantId: undefined,
      status: 'active',
      role: { key: 'admin', permissions: [{ key: 'merchant.update' }, { key: 'merchant.view' }] },
    });
    (MerchantModel.findOne as jest.Mock).mockResolvedValue({
      _id: '507f1f77bcf86cd799439012',
      merchantId: 'merchant-1',
      businessName: 'Alpha Merchant',
      ownerFullName: 'Ali Rezaei',
      email: 'merchant@example.com',
      mobile: '09120000000',
    });
    (auditService.record as jest.Mock).mockResolvedValue(undefined);
  });

  it('creates a merchant panel account with a hashed password and unique username', async () => {
    (UserModel.exists as jest.Mock).mockResolvedValueOnce(false);
    (UserModel.create as jest.Mock).mockResolvedValueOnce({
      _id: 'user-merchant-1',
      username: 'merchant-a',
      merchantId: 'merchant-1',
      status: 'active',
    });

    const response = await request(app)
      .post('/api/merchants/merchant-1/account')
      .set('Authorization', 'Bearer valid-token')
      .send({ username: 'merchant-a', password: 'StrongPass1!', confirmPassword: 'StrongPass1!' });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.account.username).toBe('merchant-a');
    expect(response.body.data.account.passwordHash).toBeUndefined();
    expect(UserModel.create).toHaveBeenCalled();
  });

  it('rejects duplicate merchant usernames', async () => {
    (UserModel.exists as jest.Mock).mockResolvedValueOnce(true);

    const response = await request(app)
      .post('/api/merchants/merchant-1/account')
      .set('Authorization', 'Bearer valid-token')
      .send({ username: 'duplicate-user', password: 'StrongPass1!', confirmPassword: 'StrongPass1!' });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
  });
});
