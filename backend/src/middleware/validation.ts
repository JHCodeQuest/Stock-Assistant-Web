import { RequestHandler } from 'express';
import Joi from 'joi';

export const validateBody = (schema: Joi.ObjectSchema): RequestHandler => (req, res, next) => {
  const { error, value } = schema.required().validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    res.status(400).json({
      error: 'Invalid request body',
      fields: error.details.map((detail) => detail.path.join('.')),
    });
    return;
  }
  req.body = value;
  next();
};

export const validateParams = (schema: Joi.ObjectSchema): RequestHandler => (req, res, next) => {
  const { error, value } = schema.required().validate(req.params, {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    res.status(400).json({
      error: 'Invalid request parameters',
      fields: error.details.map((detail) => detail.path.join('.')),
    });
    return;
  }
  req.params = value;
  next();
};

export const validateQuery = (schema: Joi.ObjectSchema): RequestHandler => (req, res, next) => {
  const { error, value } = schema.required().validate(req.query, {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    res.status(400).json({
      error: 'Invalid query parameters',
      fields: error.details.map((detail) => detail.path.join('.')),
    });
    return;
  }
  req.query = value;
  next();
};

const email = Joi.string().trim().email({ tlds: { allow: false } }).max(120).required();
const password = Joi.string().max(72, 'utf8').required();

export const registerBody = Joi.object({
  email,
  password: password.min(8),
  name: Joi.string().trim().max(100).allow(''),
  // Invitation verification remains in the controller and returns 403 when it fails.
  inviteCode: Joi.any(),
});

export const loginBody = Joi.object({ email, password });

const stockCount = Joi.number().integer().min(0).max(2147483647).strict();
const optionalText = (max: number) => Joi.string().trim().max(max).allow('');

const LOCAL_IMAGE_PATH = /^\/uploads\/images\/[A-Za-z0-9_-]+\.(png|jpe?g|webp)$/i;

const isAllowedImageUrl = (value: string): boolean => {
  if (LOCAL_IMAGE_PATH.test(value)) {
    return true;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'res.cloudinary.com') {
      return false;
    }
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    if (cloudName) {
      return parsed.pathname.startsWith(`/${cloudName}/`);
    }
    return parsed.pathname.length > 1;
  } catch {
    return false;
  }
};

export const inventoryBody = Joi.object({
  name: Joi.string().trim().max(150).required(),
  sku: Joi.string().trim().max(30).required(),
  quantity: stockCount.required(),
  min_stock_level: stockCount,
  unit_price: Joi.number().min(0).max(99999999.99).precision(2).strict(),
  category: optionalText(50),
  location: optionalText(15),
  description: optionalText(500),
  image_url: Joi.string()
    .max(255)
    .custom((value: string, helpers) => {
      if (!isAllowedImageUrl(value)) {
        return helpers.error('any.invalid');
      }
      return value;
    })
    .allow(''),
});

export const adjustmentBody = Joi.object({
  productId: Joi.number().integer().positive().max(2147483647).required(),
  adjustmentType: Joi.string().valid('add', 'remove', 'set').required(),
  quantity: stockCount.required().when('adjustmentType', {
    is: 'set',
    then: Joi.number().min(0),
    otherwise: Joi.number().min(1),
  }),
  reason: optionalText(200),
});

export const matchImageBody = Joi.object({
  filename: Joi.string().trim().max(255).required(),
});

export const productIdParams = Joi.object({
  productId: Joi.string()
    .custom((value: string, helpers) => {
      if (!/^[1-9]\d*$/.test(value)) {
        return helpers.error('any.invalid');
      }
      const num = Number(value);
      if (!Number.isSafeInteger(num) || num > 2147483647) {
        return helpers.error('number.max');
      }
      return String(num);
    })
    .required(),
});

export const searchQuery = Joi.object({
  query: Joi.string().max(100).allow(''),
});
