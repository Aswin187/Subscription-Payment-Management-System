import { Op } from 'sequelize';
import { Customer } from '../models';
import { NotFoundError, ConflictError, ForbiddenError } from '../utils/errors';

export interface CustomerQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export interface UserContext {
  id: number;
  email: string;
  role: string;
  customerId?: number | null;
}

export class CustomerService {
  /**
   * Fetch paginated and filtered list of customers.
   */
  public static async getCustomers(options: CustomerQueryOptions) {
    const page = options.page || 1;
    const limit = options.limit || 10;
    const offset = (page - 1) * limit;
    const whereClause: any = {};

    if (options.status) {
      whereClause.status = options.status;
    }

    if (options.search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${options.search}%` } },
        { email: { [Op.like]: `%${options.search}%` } },
        { phone: { [Op.like]: `%${options.search}%` } },
      ];
    }

    const { count, rows } = await Customer.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    });

    return {
      customers: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  /**
   * Register a new customer record.
   */
  public static async createCustomer(data: { name: string; email: string; phone?: string | null; status?: 'ACTIVE' | 'INACTIVE' }) {
    const existing = await Customer.findOne({ where: { email: data.email } });
    if (existing) {
      throw new ConflictError('A customer with this email already exists');
    }

    return await Customer.create({
      name: data.name,
      email: data.email,
      phone: data.phone,
      status: data.status || 'ACTIVE',
    });
  }

  /**
   * Retrieve a customer record by ID, checking authorization constraints.
   */
  public static async getCustomerById(id: number, userContext?: UserContext) {
    if (userContext?.role === 'CUSTOMER' && userContext?.customerId !== id) {
      throw new ForbiddenError('You do not have permission to view this customer profile');
    }

    const customer = await Customer.findByPk(id);
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    return customer;
  }

  /**
   * Update a customer's record details.
   */
  public static async updateCustomer(
    id: number,
    data: { name?: string; email?: string; phone?: string | null; status?: 'ACTIVE' | 'INACTIVE' },
    userContext?: UserContext
  ) {
    if (userContext?.role === 'CUSTOMER' && userContext?.customerId !== id) {
      throw new ForbiddenError('You do not have permission to update this customer profile');
    }

    const customer = await Customer.findByPk(id);
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    if (data.email && data.email !== customer.email) {
      const existing = await Customer.findOne({ where: { email: data.email } });
      if (existing) {
        throw new ConflictError('A customer with this email already exists');
      }
    }

    customer.name = data.name !== undefined ? data.name : customer.name;
    customer.email = data.email !== undefined ? data.email : customer.email;
    customer.phone = data.phone !== undefined ? data.phone : customer.phone;
    customer.status = data.status !== undefined ? data.status : customer.status;

    await customer.save();
    return customer;
  }

  /**
   * Remove a customer record.
   */
  public static async deleteCustomer(id: number) {
    const customer = await Customer.findByPk(id);
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    await customer.destroy();
    return { message: 'Customer deleted successfully' };
  }
}
