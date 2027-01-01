/** A SKU as a buyer sees it now. It is sellable while the SKU and its product are on sale. */
export type SkuOffer = {
  readonly skuId: number;
  readonly productId: number;
  readonly code: string;
  readonly name: string;
  readonly color: string | null;
  readonly size: string | null;
  readonly priceVnd: number;
  readonly sellable: boolean;
  /** The first image of the SKU itself, or else the first one all SKUs share. */
  readonly imageRef: string | null;
};

export interface OfferReader {
  /** SKUs that do not exist are left out. */
  findOffers(skuIds: readonly number[]): Promise<ReadonlyMap<number, SkuOffer>>;
}

/** Reads inside one transaction that the caller opened. */
export interface OfferKeeper extends OfferReader {
  /** Like findOffers, and nobody can change these SKUs until the transaction ends. */
  lockOffers(skuIds: readonly number[]): Promise<ReadonlyMap<number, SkuOffer>>;
}
