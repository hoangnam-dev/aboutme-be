import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum HealthStatus {
  HEALTHY = 'healthy',
  DEGRADED = 'degraded',
  UNHEALTHY = 'unhealthy',
}

export class ServiceHealthDetail {
  @ApiProperty({ enum: HealthStatus })
  status: HealthStatus;

  @ApiProperty({ example: 45, description: 'Response time in milliseconds' })
  responseTime: number;

  @ApiPropertyOptional({ description: 'Additional service-specific details' })
  details?: any;
}

export class ServiceHealth {
  @ApiProperty({ type: ServiceHealthDetail })
  supabase: ServiceHealthDetail;

  @ApiProperty({ type: ServiceHealthDetail })
  supabaseAuth: ServiceHealthDetail;

  @ApiProperty({ type: ServiceHealthDetail })
  supabaseStorage: ServiceHealthDetail;

  @ApiPropertyOptional({ type: ServiceHealthDetail })
  redis?: ServiceHealthDetail;
}

export class HealthCheckResponseDto {
  @ApiProperty({
    enum: HealthStatus,
    example: HealthStatus.HEALTHY,
    description: 'Overall health status of the service',
  })
  status: HealthStatus;

  @ApiProperty({
    example: '2024-12-02T10:30:00.000Z',
    description: 'ISO timestamp of the health check',
  })
  timestamp: string;

  @ApiProperty({
    example: 'production',
    description: 'Current environment',
  })
  environment: string;

  @ApiProperty({
    example: '1.0.0',
    description: 'Application version',
  })
  version: string;

  @ApiProperty({
    example: 3600,
    description: 'Service uptime in seconds',
  })
  uptime: number;

  @ApiPropertyOptional({
    type: ServiceHealth,
    description: 'Individual service health statuses (only in detailed check)',
  })
  services?: ServiceHealth;
}
