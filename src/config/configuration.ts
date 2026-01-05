export default () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  supabase: {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    accessToken: process.env.SUPABASE_ACCESS_TOKEN,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
  },
  // redis: {
  //   url: process.env.REDIS_URL,
  // },
});
