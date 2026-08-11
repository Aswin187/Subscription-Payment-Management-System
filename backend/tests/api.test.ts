import request from 'supertest';
import app from '../src/app';
import sequelize from '../src/config/database';
import { Plan, User, Customer, Subscription, Payment, WebhookEvent } from '../src/models';
import bcrypt from 'bcryptjs';

describe('Technical Assessment Integration Tests', () => {
  let adminToken: string;
  let customerToken: string;
  let testCustomerId: number;
  let testSubscriptionId: number;
  let testOrderId: string;

  beforeAll(async () => {
    // Force test environment
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test_jwt_secret_key_12345';
    process.env.RAZORPAY_KEY_ID = 'dummy_key';
    process.env.RAZORPAY_KEY_SECRET = 'dummy_secret';
    process.env.RAZORPAY_WEBHOOK_SECRET = 'mock_secret';

    // Clear and build DB
    await sequelize.sync({ force: true });

    // Seed Tiers
    await Plan.bulkCreate([
      { id: 1, name: 'Basic', amount: 499 },
      { id: 2, name: 'Pro', amount: 999 },
      { id: 3, name: 'Enterprise', amount: 1999 },
    ]);

    const hashedPassword = await bcrypt.hash('Password123!', 10);

    // Seed Admin
    await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: hashedPassword,
      role: 'ADMIN',
      status: 'ACTIVE',
    });

    // Seed Customer Profile
    const customer = await Customer.create({
      name: 'Customer User',
      email: 'customer@example.com',
      phone: '1234567890',
      status: 'ACTIVE',
    });
    testCustomerId = customer.id;

    // Seed Customer User
    await User.create({
      name: 'Customer User',
      email: 'customer@example.com',
      password: hashedPassword,
      role: 'CUSTOMER',
      customerId: customer.id,
      status: 'ACTIVE',
    });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('1. Authentication Endpoints', () => {
    it('✓ Successful login should return JWT and user info', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@example.com',
          password: 'Password123!',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.user.email).toBe('admin@example.com');
      expect(response.body.data.user.role).toBe('ADMIN');

      adminToken = response.body.data.token;
    });

    it('✓ Invalid login credentials should be rejected', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@example.com',
          password: 'WrongPassword!',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid email or password');
    });

    it('✓ Protected endpoints should reject requests missing a token', async () => {
      const response = await request(app).get('/api/customers');
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('token is missing');
    });
  });

  describe('2. Customer Management Endpoints', () => {
    it('✓ Create customer successfully', async () => {
      const response = await request(app)
        .post('/api/customers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Jane Doe',
          email: 'jane@example.com',
          phone: '9999999999',
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBeDefined();
      expect(response.body.data.name).toBe('Jane Doe');
      expect(response.body.data.email).toBe('jane@example.com');
    });

    it('✓ Get customer profile by ID successfully', async () => {
      const response = await request(app)
        .get(`/api/customers/${testCustomerId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Customer User');
    });

    it('✓ Create customer with validation failure (invalid email) should return 422', async () => {
      const response = await request(app)
        .post('/api/customers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Invalid User',
          email: 'not-an-email',
          phone: '1111111111',
        });

      expect(response.status).toBe(422);
      expect(response.body.success).toBe(false);
      expect(response.body.errors).toBeDefined();
      expect(response.body.errors[0].field).toContain('email');
    });

    it('✓ Create customer with duplicate email should return 409 Conflict', async () => {
      const response = await request(app)
        .post('/api/customers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Duplicate Jane',
          email: 'jane@example.com', // Already registered above
          phone: '0000000000',
        });

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already exists');
    });
  });

  describe('3. Subscriptions & Payments Flow', () => {
    beforeAll(async () => {
      // Log in as Customer to get Customer Token
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'customer@example.com',
          password: 'Password123!',
        });
      customerToken = res.body.data.token;
    });

    it('✓ Create customer subscription successfully as PENDING status', async () => {
      const response = await request(app)
        .post('/api/subscriptions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: testCustomerId,
          planId: 2, // Pro Plan (₹999/month)
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('PENDING');
      expect(response.body.data.amount).toBe(999);
      expect(response.body.data.plan).toBe('Pro');

      testSubscriptionId = response.body.data.id;
    });

    it('✓ Create Razorpay payment order on backend successfully', async () => {
      const response = await request(app)
        .post('/api/payments/create-order')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          subscriptionId: testSubscriptionId,
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.orderId).toBeDefined();
      expect(response.body.data.amount).toBe(99900); // 999 * 100 paise

      testOrderId = response.body.data.orderId;
    });

    it('✓ Verify signature and update payment status to SUCCESS & subscription to ACTIVE', async () => {
      const response = await request(app)
        .post('/api/payments/verify')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          razorpay_order_id: testOrderId,
          razorpay_payment_id: 'pay_mock_123456',
          razorpay_signature: 'mock_signature',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Verify DB updates
      const updatedSub = await Subscription.findByPk(testSubscriptionId);
      expect(updatedSub?.status).toBe('ACTIVE');

      const updatedPayment = await Payment.findOne({ where: { orderId: testOrderId } });
      expect(updatedPayment?.status).toBe('SUCCESS');
    });

    it('✓ Webhook captures payment status and implements idempotency checks', async () => {
      // Create new subscription for webhook test
      const subRes = await Subscription.create({
        customerId: testCustomerId,
        planId: 1,
        plan: 'Basic',
        amount: 499,
        status: 'PENDING',
      });

      const orderIdWebhook = 'order_webhook_99999';
      await Payment.create({
        customerId: testCustomerId,
        subscriptionId: subRes.id,
        orderId: orderIdWebhook,
        amount: 499,
        status: 'CREATED',
      });

      const webhookPayload = {
        id: 'evt_test_event_12345',
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_web_captured_11',
              order_id: orderIdWebhook,
              amount: 49900,
              status: 'captured',
            },
          },
        },
      };

      // First webhook delivery -> Processed successfully
      const response1 = await request(app)
        .post('/api/webhooks/razorpay')
        .set('x-razorpay-signature', 'mock_signature')
        .send(webhookPayload);

      expect(response1.status).toBe(200);
      expect(response1.body.success).toBe(true);
      expect(response1.body.message).toContain('payment.captured handled');

      // Verify db changes
      const updatedWebhookSub = await Subscription.findByPk(subRes.id);
      expect(updatedWebhookSub?.status).toBe('ACTIVE');

      // Second webhook delivery (duplicate) -> Ignored gracefully
      const response2 = await request(app)
        .post('/api/webhooks/razorpay')
        .set('x-razorpay-signature', 'mock_signature')
        .send(webhookPayload);

      expect(response2.status).toBe(200);
      expect(response2.body.success).toBe(true);
      expect(response2.body.message).toContain('Event already processed');
    });
  });
});
