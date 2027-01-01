import type { EntityManager } from 'typeorm';
import type { Page } from '../../../../shared/page';
import type {
  SkuDirectory,
  SkuFilter,
  SkuLabel,
  SkuPage,
} from '../../application/ports/sku-directory';
import { Conditions } from './conditions';

type LabelRow = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly color: string | null;
  readonly size_label: string | null;
};

// Each SKU has exactly one product and one current code, so the joins cannot multiply rows.
const LABELLED_SKUS = `skus s
  JOIN products p ON p.id = s.product_id
  JOIN sku_codes c ON c.sku_id = s.id AND c.valid_to IS NULL`;

export class TypeOrmSkuDirectory implements SkuDirectory {
  constructor(private readonly manager: EntityManager) {}

  async find(skuId: number): Promise<SkuLabel | null> {
    const where = new Conditions();
    where.add(`s.id = ${where.value(skuId)}`);
    const [label] = await this.select(where);
    return label ?? null;
  }

  async findPage(filter: SkuFilter, { page, limit }: Page): Promise<SkuPage> {
    const where = new Conditions();
    where.addContains('c.code', filter.codePart);
    where.addContains('p.name_key', filter.nameKey);
    const [count] = await this.manager.query<{ total: string }[]>(
      `SELECT count(*) AS total FROM ${LABELLED_SKUS} ${where.sql}`,
      where.values,
    );
    const range = `LIMIT ${where.value(limit)} OFFSET ${where.value((page - 1) * limit)}`;
    return { skus: await this.select(where, range), total: Number(count?.total) };
  }

  private async select(where: Conditions, range = ''): Promise<SkuLabel[]> {
    const rows = await this.manager.query<LabelRow[]>(
      `SELECT s.id, c.code, p.name, s.color, s.size_label
       FROM ${LABELLED_SKUS} ${where.sql} ORDER BY s.id ${range}`,
      where.values,
    );
    return rows.map(({ id, code, name, color, size_label }) => ({
      skuId: Number(id),
      code,
      productName: name,
      color,
      size: size_label,
    }));
  }
}
