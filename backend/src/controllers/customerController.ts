import { Response, NextFunction } from 'express';
import { Op } from 'sequelize';
import { Customer } from '../models';
import { AuthenticatedRequest } from '../middleware/auth';
import { NotFoundError, ConflictError, ForbiddenError } from '../utils/errors';

export const getCustomers = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string;
    const status = req.query.status as string;

    const offset = (page - 1) * limit;
    const whereClause: any = {};

    if (status) {
      whereClause.status = status;
    }

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } },
      ];
    }

    const { count, rows } = await Customer.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    });

    return res.status(200).json({
      success: true,
      data: {
        customers: rows,
        pagination: {
          total: count,
          page,
          limit,
          totalPages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createCustomer = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { name, email, phone, status } = req.body;

    const existing = await Customer.findOne({ where: { email } });
    if (existing) {
      throw new ConflictError('A customer with this email already exists');
    }

    const customer = await Customer.create({
      name,
      email,
      phone,
      status: status || 'ACTIVE',
    });

    return res.status(201).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    next(error);
  }
};

export const getCustomerById = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);

    if (req.user?.role === 'CUSTOMER' && req.user?.customerId !== id) {
      throw new ForbiddenError('You do not have permission to view this customer profile');
    }

    const customer = await Customer.findByPk(id);
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    return res.status(200).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCustomer = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const { name, email, phone, status } = req.body;

    if (req.user?.role === 'CUSTOMER' && req.user?.customerId !== id) {
      throw new ForbiddenError('You do not have permission to update this customer profile');
    }

    const customer = await Customer.findByPk(id);
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    if (email && email !== customer.email) {
      const existing = await Customer.findOne({ where: { email } });
      if (existing) {
        throw new ConflictError('A customer with this email already exists');
      }
    }

    customer.name = name !== undefined ? name : customer.name;
    customer.email = email !== undefined ? email : customer.email;
    customer.phone = phone !== undefined ? phone : customer.phone;
    customer.status = status !== undefined ? status : customer.status;

    await customer.save();

    return res.status(200).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCustomer = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);

    const customer = await Customer.findByPk(id);
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    await customer.destroy();

    return res.status(200).json({
      success: true,
      data: {
        message: 'Customer deleted successfully',
      },
    });
  } catch (error) {
    next(error);
  }
};
