/* eslint-disable prettier/prettier */
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../../common/supabase/supabase.service';
import {
  HealthCheckResponseDto,
  HealthStatus,
  ServiceHealth,
} from './dto/health-check-response';

@Injectable()
export class HealthService {
  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly configService: ConfigService,
  ) { }

  /**
   * Basic health check - just returns OK if service is running
   */
  check(): Promise<HealthCheckResponseDto> {
    return Promise.resolve({
      status: HealthStatus.HEALTHY,
      timestamp: new Date().toISOString(),
      environment: this.configService.get<string>('nodeEnv') || 'unknown',
      version: process.env.npm_package_version || '1.0.0',
      uptime: process.uptime(),
    });
  }

  /**
   * Detailed health check - checks all dependencies
   */
  async detailedCheck(): Promise<HealthCheckResponseDto> {
    const services: ServiceHealth = {
      supabase: await this.checkSupabase(),
      supabaseAuth: await this.checkSupabaseAuth(),
      supabaseStorage: await this.checkSupabaseStorage(),
    };

    // Check if Redis is configured
    const redisUrl = this.configService.get<string>('redis.url');
    if (redisUrl) {
      services.redis = await this.checkRedis();
    }

    // Determine overall status
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    const allHealthy = Object.values(services).every(service => service.status === HealthStatus.HEALTHY);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    const anyDown = Object.values(services).some(service => service.status === HealthStatus.UNHEALTHY);

    const overallStatus = anyDown
      ? HealthStatus.UNHEALTHY
      : allHealthy
        ? HealthStatus.HEALTHY
        : HealthStatus.DEGRADED;

    const response: HealthCheckResponseDto = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      environment: this.configService.get<string>('nodeEnv') || 'unknown',
      version: process.env.npm_package_version || '1.0.0',
      uptime: process.uptime(),
      services,
    };

    if (overallStatus === HealthStatus.UNHEALTHY) {
      throw new ServiceUnavailableException(response);
    }

    return response;
  }

  /**
   * Check Supabase database connection
   */
  private async checkSupabase(): Promise<{ status: HealthStatus; responseTime: number; details?: any }> {
    const start = Date.now();

    try {
      // Try to count users table (should work even if empty)
      const { count, error } = await this.supabaseService.serviceClient
        .from('users')
        .select('*', { count: 'exact', head: true });

      const responseTime = Date.now() - start;

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows
        return {
          status: HealthStatus.UNHEALTHY,
          responseTime,
          details: {
            error: error.message,
            code: error.code,
          },
        };
      }

      return {
        status: HealthStatus.HEALTHY,
        responseTime,
        details: {
          connected: true,
          userCount: count || 0,
        },
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to connect to Supabase';
      return {
        status: HealthStatus.UNHEALTHY,
        responseTime: Date.now() - start,
        details: {
          error: errorMessage,
        },
      };
    }
  }

  /**
   * Check Supabase Auth service
   */
  private async checkSupabaseAuth(): Promise<{ status: HealthStatus; responseTime: number; details?: any }> {
    const start = Date.now();

    try {
      // Check if auth service is responding
      const { data, error } = await this.supabaseService.client.auth.getSession();

      const responseTime = Date.now() - start;

      if (error) {
        return {
          status: HealthStatus.UNHEALTHY,
          responseTime,
          details: {
            error: error.message,
          },
        };
      }

      return {
        status: HealthStatus.HEALTHY,
        responseTime,
        details: {
          authServiceAvailable: true,
          data: data
        },
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to connect to Supabase Auth';
      return {
        status: HealthStatus.UNHEALTHY,
        responseTime: Date.now() - start,
        details: {
          error: errorMessage,
        },
      };
    }
  }

  /**
   * Check Supabase Storage service
   */
  private async checkSupabaseStorage(): Promise<{ status: HealthStatus; responseTime: number; details?: any }> {
    const start = Date.now();

    try {
      // List buckets to check storage access
      const { data: buckets, error } = await this.supabaseService.serviceClient
        .storage
        .listBuckets();

      const responseTime = Date.now() - start;

      if (error) {
        return {
          status: HealthStatus.UNHEALTHY,
          responseTime,
          details: {
            error: error.message,
          },
        };
      }

      // Check if required buckets exist
      const requiredBuckets = ['cv', 'chat-images'];
      const existingBuckets = buckets?.map(b => b.name) || [];
      const missingBuckets = requiredBuckets.filter(b => !existingBuckets.includes(b));

      if (missingBuckets.length > 0) {
        return {
          status: HealthStatus.DEGRADED,
          responseTime,
          details: {
            storageAvailable: true,
            missingBuckets,
            existingBuckets,
          },
        };
      }

      return {
        status: HealthStatus.HEALTHY,
        responseTime,
        details: {
          storageAvailable: true,
          buckets: existingBuckets,
        },
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to connect to Supabase Storage';
      return {
        status: HealthStatus.UNHEALTHY,
        responseTime: Date.now() - start,
        details: {
          error: errorMessage,
        },
      };
    }
  }

  /**
   * Check Redis connection (if configured)
   */
  checkRedis(): Promise<{ status: HealthStatus; responseTime: number; details?: any }> {
    // TODO: Implement Redis health check when Redis module is added
    return Promise.resolve({
      status: HealthStatus.HEALTHY,
      responseTime: 0,
      details: {
        message: 'Redis check not implemented yet',
      },
    });
  }
}