import { Controller, Get, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @Optional() private readonly dataSource?: DataSource,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  async getHealth() {
    return this.checkHealth();
  }

  @Get('api/v1/health')
  async getApiHealth() {
    return this.checkHealth();
  }

  private async checkHealth() {
    let database = 'unavailable';
    if (this.dataSource?.isInitialized) {
      try {
        await this.dataSource.query('SELECT 1');
        database = 'connected';
      } catch {
        database = 'error';
      }
    }
    return {
      status: database === 'error' ? 'degraded' : 'ok',
      database,
      timestamp: new Date().toISOString(),
    };
  }
}
