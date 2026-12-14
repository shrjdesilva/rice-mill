import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  RiceProductEntity,
  ShopEntity,
  ShopVisitEntity,
} from './entities/commercial-master.entity.js';
import {
  CreateRiceProductDto,
  CreateShopDto,
  RecordShopVisitDto,
  UpdateShopCreditDto,
} from './dto/commercial-master.dto.js';
import { AuditService } from '../audit/audit.service.js';

function normalizePhone(phone: string): string {
  return phone.trim().replace(/[\s\-()]/g, '');
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class CommercialMasterService {
  constructor(
    @InjectRepository(RiceProductEntity)
    private readonly productRepository: Repository<RiceProductEntity>,
    @InjectRepository(ShopEntity)
    private readonly shopRepository: Repository<ShopEntity>,
    @InjectRepository(ShopVisitEntity)
    private readonly visitRepository: Repository<ShopVisitEntity>,
    private readonly auditService: AuditService,
  ) {}

  // ==================== M28: RICE PRODUCTS & BRANDS ====================

  async listProducts(companyId: string): Promise<RiceProductEntity[]> {
    return this.productRepository.find({
      where: { company_id: companyId },
      order: { sku_code: 'ASC' },
    });
  }

  async createProduct(
    companyId: string,
    actorUserId: string,
    dto: CreateRiceProductDto,
  ): Promise<RiceProductEntity> {
    const sku = dto.sku_code.trim().toUpperCase();
    const existing = await this.productRepository.findOne({
      where: { company_id: companyId, sku_code: sku },
    });
    if (existing) {
      throw new ConflictException(`Product SKU "${sku}" already exists`);
    }

    const barcode = dto.barcode?.trim() || null;
    if (barcode) {
      const barcodeExists = await this.productRepository.findOne({
        where: { company_id: companyId, barcode },
      });
      if (barcodeExists) {
        throw new ConflictException(`Barcode "${barcode}" is already assigned to another SKU`);
      }
    }

    const saved = await this.productRepository.save(
      this.productRepository.create({
        company_id: companyId,
        sku_code: sku,
        barcode,
        name: dto.name.trim(),
        brand_name:
          dto.sales_model === 'BRANDED' ? dto.brand_name?.trim() || null : null,
        sales_model: dto.sales_model,
        rice_variety: dto.rice_variety.trim(),
        grade: dto.grade?.trim() || 'GRADE_A',
        bag_size_kg: round2(dto.bag_size_kg).toFixed(2),
        wholesale_price_lkr: round2(dto.wholesale_price_lkr).toFixed(2),
        retail_price_lkr: round2(dto.retail_price_lkr).toFixed(2),
        status: 'active',
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'RICE_PRODUCT_CREATED',
      entity_type: 'rice_product',
      entity_id: saved.id,
      new_values: {
        sku_code: saved.sku_code,
        sales_model: saved.sales_model,
        wholesale_price_lkr: saved.wholesale_price_lkr,
      },
    });
    return saved;
  }

  // ==================== M29: SHOPS & CUSTOMER REGISTRATION ====================

  async listShops(companyId: string, territory?: string): Promise<ShopEntity[]> {
    return this.shopRepository.find({
      where: territory ? { company_id: companyId, territory } : { company_id: companyId },
      order: { shop_code: 'ASC' },
    });
  }

  async createShop(
    companyId: string,
    actorUserId: string,
    dto: CreateShopDto,
  ): Promise<ShopEntity> {
    const phone = normalizePhone(dto.phone);
    const brn = dto.business_reg_no?.trim().toUpperCase() || null;

    const qb = this.shopRepository
      .createQueryBuilder('shop')
      .where('shop.company_id = :companyId', { companyId });
    if (brn) {
      qb.andWhere('(shop.phone = :phone OR UPPER(shop.business_reg_no) = :brn)', { phone, brn });
    } else {
      qb.andWhere('shop.phone = :phone', { phone });
    }

    const dup = await qb.getOne();
    if (dup) {
      throw new ConflictException(
        `Duplicate shop detected (${dup.shop_code} – ${dup.shop_name}) matching phone or business registration number`,
      );
    }

    const count = await this.shopRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const shopCode = `SHP-${String(count + 1).padStart(5, '0')}`;
    const creditLimit = round2(dto.credit_limit_lkr ?? 0);

    const saved = await this.shopRepository.save(
      this.shopRepository.create({
        company_id: companyId,
        shop_code: shopCode,
        shop_name: dto.shop_name.trim(),
        owner_name: dto.owner_name.trim(),
        business_reg_no: brn,
        phone,
        address: dto.address?.trim() || null,
        district: dto.district?.trim() || null,
        territory: dto.territory?.trim() || null,
        gps_latitude: dto.gps_latitude != null ? String(dto.gps_latitude) : null,
        gps_longitude: dto.gps_longitude != null ? String(dto.gps_longitude) : null,
        shop_category: dto.shop_category || 'RETAIL',
        credit_limit_lkr: creditLimit.toFixed(2),
        credit_days: dto.credit_days ?? 0,
        credit_expiry_date: dto.credit_expiry_date || null,
        credit_status: creditLimit > 0 ? 'ACTIVE' : 'CASH_ONLY',
        approval_status: 'PENDING_APPROVAL',
        submitted_by: actorUserId,
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'SHOP_REGISTERED',
      entity_type: 'shop',
      entity_id: saved.id,
      new_values: {
        shop_code: saved.shop_code,
        shop_name: saved.shop_name,
        credit_limit_lkr: saved.credit_limit_lkr,
      },
    });
    return saved;
  }

  async approveShop(
    id: string,
    companyId: string,
    actorUserId: string,
    approvalNotes: string,
  ): Promise<ShopEntity> {
    const shop = await this.shopRepository.findOne({ where: { id, company_id: companyId } });
    if (!shop) throw new NotFoundException('Shop not found');
    if (shop.approval_status !== 'PENDING_APPROVAL') {
      throw new BadRequestException('Only PENDING_APPROVAL shops can be approved');
    }
    if (shop.submitted_by === actorUserId) {
      throw new ForbiddenException('Segregation of duties: submitter cannot self-approve shop');
    }

    shop.approval_status = 'APPROVED';
    shop.approved_by = actorUserId;
    shop.approved_at = new Date();
    shop.approval_notes = approvalNotes.trim();
    const saved = await this.shopRepository.save(shop);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'SHOP_APPROVED',
      entity_type: 'shop',
      entity_id: saved.id,
      reason: approvalNotes.trim(),
      new_values: { approval_status: 'APPROVED' },
    });
    return saved;
  }

  async rejectShop(
    id: string,
    companyId: string,
    actorUserId: string,
    approvalNotes: string,
  ): Promise<ShopEntity> {
    const shop = await this.shopRepository.findOne({ where: { id, company_id: companyId } });
    if (!shop) throw new NotFoundException('Shop not found');
    if (shop.approval_status !== 'PENDING_APPROVAL') {
      throw new BadRequestException('Only PENDING_APPROVAL shops can be rejected');
    }
    if (shop.submitted_by === actorUserId) {
      throw new ForbiddenException('Segregation of duties: submitter cannot self-review shop');
    }

    shop.approval_status = 'REJECTED';
    shop.approved_by = actorUserId;
    shop.approved_at = new Date();
    shop.approval_notes = approvalNotes.trim();
    return this.shopRepository.save(shop);
  }

  async updateShopCredit(
    id: string,
    companyId: string,
    actorUserId: string,
    dto: UpdateShopCreditDto,
  ): Promise<ShopEntity> {
    const shop = await this.shopRepository.findOne({ where: { id, company_id: companyId } });
    if (!shop) throw new NotFoundException('Shop not found');

    const oldValues = {
      credit_limit_lkr: shop.credit_limit_lkr,
      credit_days: shop.credit_days,
      credit_expiry_date: shop.credit_expiry_date,
      credit_status: shop.credit_status,
    };

    shop.credit_limit_lkr = round2(dto.credit_limit_lkr).toFixed(2);
    shop.credit_days = dto.credit_days;
    shop.credit_expiry_date = dto.credit_expiry_date || null;
    shop.credit_status = dto.credit_status;
    const saved = await this.shopRepository.save(shop);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'SHOP_CREDIT_PROFILE_UPDATED',
      entity_type: 'shop',
      entity_id: saved.id,
      old_values: oldValues,
      new_values: {
        credit_limit_lkr: saved.credit_limit_lkr,
        credit_days: saved.credit_days,
        credit_expiry_date: saved.credit_expiry_date,
        credit_status: saved.credit_status,
      },
    });
    return saved;
  }

  // ==================== M30: FIELD SALES & OFFLINE-SAFE VISITS ====================

  async listShopVisits(companyId: string, shopId?: string): Promise<ShopVisitEntity[]> {
    return this.visitRepository.find({
      where: shopId ? { company_id: companyId, shop_id: shopId } : { company_id: companyId },
      relations: ['shop'],
      order: { visit_date: 'DESC', created_at: 'DESC' },
      take: 100,
    });
  }

  async recordShopVisit(
    companyId: string,
    actorUserId: string,
    dto: RecordShopVisitDto,
  ): Promise<{ deduplicated: boolean; visit: ShopVisitEntity }> {
    // Offline-sync idempotency protection
    if (dto.client_sync_id?.trim()) {
      const existing = await this.visitRepository.findOne({
        where: { company_id: companyId, client_sync_id: dto.client_sync_id.trim() },
      });
      if (existing) {
        return { deduplicated: true, visit: existing };
      }
    }

    const shop = await this.shopRepository.findOne({
      where: { id: dto.shop_id, company_id: companyId },
    });
    if (!shop) throw new NotFoundException('Shop not found in this company');
    if (shop.approval_status !== 'APPROVED') {
      throw new BadRequestException(
        'Shop registration must be APPROVED before recording field visits or orders',
      );
    }

    const saved = await this.visitRepository.save(
      this.visitRepository.create({
        company_id: companyId,
        shop_id: shop.id,
        sales_rep_user_id: actorUserId,
        client_sync_id: dto.client_sync_id?.trim() || null,
        visit_date: dto.visit_date,
        gps_latitude: dto.gps_latitude != null ? String(dto.gps_latitude) : null,
        gps_longitude: dto.gps_longitude != null ? String(dto.gps_longitude) : null,
        physical_stock_bags: dto.physical_stock_bags ?? null,
        stock_condition_notes: dto.stock_condition_notes?.trim() || null,
        order_requested: Boolean(dto.order_requested),
        return_requested: Boolean(dto.return_requested),
        collection_lkr: round2(dto.collection_lkr ?? 0).toFixed(2),
        next_followup_date: dto.next_followup_date || null,
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'SHOP_VISIT_RECORDED',
      entity_type: 'shop_visit',
      entity_id: saved.id,
      new_values: {
        shop_id: shop.id,
        visit_date: saved.visit_date,
        client_sync_id: saved.client_sync_id,
      },
    });
    return { deduplicated: false, visit: saved };
  }
}
