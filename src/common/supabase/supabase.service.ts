import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ConfigService } from '@nestjs/config';
import { Database } from './types';
/**
 *
 *
 * @export
 * @class SupabaseService
 * @implements {OnModuleInit}
 */
@Injectable()
export class SupabaseService implements OnModuleInit {
  private readonly logger = new Logger(SupabaseClient.name);
  private supabaseClient: SupabaseClient<Database>;
  private supabaseServiceClient: SupabaseClient<Database>;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    try {
      const url = this.configService.get<string>('supabase.url');
      const anonKey = this.configService.get<string>('supabase.anonKey');
      const serviceRoleKey = this.configService.get<string>(
        'supabase.serviceRoleKey',
      );

      if (!url || !anonKey || !serviceRoleKey) {
        throw new Error('Missing required Supabase configuration');
      }

      // Client for public operations
      this.supabaseClient = createClient<Database>(url, anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
      });

      // Service client for admin operations
      this.supabaseServiceClient = createClient<Database>(url, serviceRoleKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
      });

      const { error } = await this.supabaseServiceClient
        .from('users')
        .select('count')
        .single();
      if (error && error.code === 'PGRST116') {
        throw error;
      }
      this.logger.log('Connected to Supabase successfully');
    } catch (error) {
      this.logger.error('Failed to connect to Supabase', error);
      throw new Error(`Supabase initialization failed: ${error}`);
    }
  }

  /** Get the Supabase client (respects RLS) */
  get client(): SupabaseClient<Database> {
    if (!this.supabaseClient) {
      throw new Error('Supabase client has not been initialized');
    }
    return this.supabaseClient;
  }

  /** Get the Supabase service client (bypasses RLS) */
  get serviceClient(): SupabaseClient<Database> {
    if (!this.supabaseServiceClient) {
      throw new Error('Supabase service client has not been initialized');
    }
    return this.supabaseServiceClient;
  }

  /** Create a client with a specific user's JWT token */
  createClientWithAuth(token: string): SupabaseClient<Database> {
    const url = this.configService.get<string>('supabase.urrl');
    const anonKey = this.configService.get<string>('supabase.anonKey');
    if (!url || !anonKey) {
      throw new Error('Missing required Supabase configuration');
    }
    return createClient<Database>(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });
  }

  /** Get current user from JWT token */
  async getUserFromToken(token: string) {
    const client = this.createClientWithAuth(token);
    const {
      data: { user },
      error,
    } = await client.auth.getUser();
    if (error) {
      throw new Error(`Failed to get user from token: ${error.message}`);
    }
    return user;
  }
}
