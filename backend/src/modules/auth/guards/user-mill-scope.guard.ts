import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';

type ScopedRequest = {
  method: string;
  path: string;
  user?: { userId?: string; companyId?: string };
  query: Record<string, string | string[] | undefined>;
  params: Record<string, string | undefined>;
  body: Record<string, unknown>;
};

@Injectable()
export class UserMillScopeGuard implements CanActivate {
  constructor(private readonly dataSource: DataSource) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ScopedRequest>();
    const { userId, companyId } = request.user ?? {};
    if (!userId || !companyId) {
      throw new ForbiddenException('Authenticated user scope is missing');
    }

    const assigned = await this.dataSource.query(
      `SELECT m.id
       FROM user_mill_access uma
       INNER JOIN mills m ON m.id = uma.mill_id
       INNER JOIN users u
         ON u.id = uma.user_id
        AND u.company_id = ?
        AND u.is_active = 1
        AND u.deleted_at IS NULL
       WHERE uma.user_id = ? AND uma.company_id = ?
         AND uma.status = 'active' AND uma.deleted_at IS NULL
         AND m.company_id = ? AND m.status = 'active' AND m.deleted_at IS NULL`,
      [companyId, userId, companyId, companyId],
    );
    const allowedMillIds = new Set<string>(
      assigned.map((row: { id: string }) => row.id),
    );
    if (allowedMillIds.size === 0) {
      throw new ForbiddenException('No active mill access has been assigned');
    }

    const route = request.path.replace(/\/+$/, '');
    const listRoutes = new Set([
      '/api/v1/inventory-production/summary',
      '/api/v1/inventory-production/paddy-lots',
      '/api/v1/inventory-production/stock-movements',
      '/api/v1/inventory-production/production-batches',
      '/api/v1/quality-finished-goods/lots',
      '/api/v1/quality-finished-goods/packaging-runs',
    ]);

    if (request.method === 'GET' && listRoutes.has(route)) {
      const requestedMill = request.query.mill_id;
      if (Array.isArray(requestedMill)) {
        throw new BadRequestException('Select one mill at a time');
      }
      if (requestedMill) {
        this.assertAssigned(allowedMillIds, requestedMill);
      } else if (allowedMillIds.size === 1) {
        request.query.mill_id = [...allowedMillIds][0];
      } else {
        throw new BadRequestException('Select an assigned mill using mill_id');
      }
      return true;
    }

    const millId = await this.resolveResourceMillId(request, route, companyId);
    this.assertAssigned(allowedMillIds, millId);
    return true;
  }

  private assertAssigned(allowedMillIds: Set<string>, millId: string): void {
    if (!allowedMillIds.has(millId)) {
      throw new ForbiddenException('Access to this mill has not been assigned');
    }
  }

  private async resolveResourceMillId(
    request: ScopedRequest,
    route: string,
    companyId: string,
  ): Promise<string> {
    if (request.method === 'POST' && route === '/api/v1/inventory-production/paddy-lots') {
      return this.requireBodyMillId(request);
    }
    if (request.method === 'POST' && route === '/api/v1/inventory-production/production-batches') {
      const millId = this.requireBodyMillId(request);
      await this.assertRelatedMill(
        'paddy_lots',
        request.body.paddy_lot_id,
        millId,
        companyId,
      );
      return millId;
    }
    if (request.method === 'POST' && route === '/api/v1/inventory-production/stock-movements') {
      return this.lookupMill('paddy_lots', request.body.paddy_lot_id, companyId);
    }
    if (request.method === 'POST' && route === '/api/v1/quality-finished-goods/lots') {
      const rows = await this.dataSource.query(
        `SELECT b.mill_id
         FROM production_outputs po
         INNER JOIN production_batches b ON b.id = po.production_batch_id
         WHERE po.id = ? AND b.company_id = ? AND b.deleted_at IS NULL
         LIMIT 1`,
        [request.body.source_production_output_id, companyId],
      );
      return this.requireRowMill(rows);
    }
    if (request.method === 'POST' && route === '/api/v1/quality-finished-goods/packaging-runs') {
      return this.lookupMill(
        'finished_goods_lots',
        request.body.source_finished_goods_lot_id,
        companyId,
      );
    }

    const resourceRoutes: Array<{
      pattern: RegExp;
      table: 'paddy_lots' | 'stock_movements' | 'production_batches' | 'finished_goods_lots';
    }> = [
      {
        pattern: /^\/api\/v1\/inventory-production\/paddy-lots\/([^/]+)(?:\/status)?$/,
        table: 'paddy_lots',
      },
      {
        pattern: /^\/api\/v1\/inventory-production\/stock-movements\/([^/]+)(?:\/reverse)?$/,
        table: 'stock_movements',
      },
      {
        pattern: /^\/api\/v1\/inventory-production\/production-batches\/([^/]+)(?:\/status|\/outputs|\/variance\/review)?$/,
        table: 'production_batches',
      },
      {
        pattern: /^\/api\/v1\/quality-finished-goods\/lots\/([^/]+)(?:\/inspections)?$/,
        table: 'finished_goods_lots',
      },
    ];
    for (const resource of resourceRoutes) {
      const match = route.match(resource.pattern);
      if (match) return this.lookupMill(resource.table, match[1], companyId);
    }
    throw new ForbiddenException('Mill scope is not defined for this operation');
  }

  private requireBodyMillId(request: ScopedRequest): string {
    const millId = request.body.mill_id;
    if (typeof millId !== 'string' || !millId) {
      throw new BadRequestException('A mill_id is required');
    }
    return millId;
  }

  private async assertRelatedMill(
    table: 'paddy_lots',
    id: unknown,
    expectedMillId: string,
    companyId: string,
  ): Promise<void> {
    const millId = await this.lookupMill(table, id, companyId);
    if (millId !== expectedMillId) {
      throw new BadRequestException('The selected paddy lot belongs to a different mill');
    }
  }

  private async lookupMill(
    table: 'paddy_lots' | 'stock_movements' | 'production_batches' | 'finished_goods_lots',
    id: unknown,
    companyId: string,
  ): Promise<string> {
    if (typeof id !== 'string' || !id) {
      throw new BadRequestException('A valid resource identifier is required');
    }
    const rows = await this.dataSource.query(
      `SELECT mill_id FROM ${table}
       WHERE id = ? AND company_id = ? AND deleted_at IS NULL
       LIMIT 1`,
      [id, companyId],
    );
    return this.requireRowMill(rows);
  }

  private requireRowMill(rows: Array<{ mill_id: string }>): string {
    if (rows.length === 0) throw new NotFoundException('Mill-scoped resource was not found');
    return rows[0].mill_id;
  }
}
