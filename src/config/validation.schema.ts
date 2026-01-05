import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),

  // Supabase configuration
  SUPABASE_URL: Joi.string().required().uri(),
  SUPABASE_ANON_KEY: Joi.string().required(),
  SUPABASE_SERVICE_ROLE_KEY: Joi.string().required(),

  // JWT configuration
  JWT_SECRET: Joi.string().required(),

  // Redis configuration (optional for now)
  // REDIS_URL: Joi.string().optional().uri(),
});
