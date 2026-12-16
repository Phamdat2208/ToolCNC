/**
 * Quy tắc SKU phía client, khớp với SkuGenerator ở backend.
 * SKU = {mã danh mục}-{mã thương hiệu}-{MPN}, backend là nguồn sự thật; ở đây chỉ để kiểm tra form và xem trước.
 */
export class SkuUtils {
  /** Mã viết tắt đã chuẩn hóa (viết hoa). */
  static readonly CODE_PATTERN = /^[A-Z0-9]{2,10}$/;
  /** Mã viết tắt người dùng nhập (chấp nhận chữ thường, sẽ được viết hoa khi gửi). */
  static readonly CODE_INPUT_PATTERN = /^[A-Za-z0-9]{2,10}$/;
  static readonly MPN_PATTERN = /^[A-Za-z0-9._-]{1,50}$/;

  static normalizeCode(raw: string | null | undefined): string {
    return (raw ?? '').trim().toUpperCase();
  }

  static isValidMpn(raw: string | null | undefined): boolean {
    return SkuUtils.MPN_PATTERN.test((raw ?? '').trim());
  }

  /** Trả null khi thiếu hoặc sai định dạng bất kỳ thành phần nào. */
  static buildPreview(
    categoryCode: string | null | undefined,
    brandCode: string | null | undefined,
    mpn: string | null | undefined,
  ): string | null {
    const category = SkuUtils.normalizeCode(categoryCode);
    const brand = SkuUtils.normalizeCode(brandCode);
    const mpnValue = (mpn ?? '').trim();

    const isComplete =
      SkuUtils.CODE_PATTERN.test(category) &&
      SkuUtils.CODE_PATTERN.test(brand) &&
      SkuUtils.isValidMpn(mpnValue);
    return isComplete ? `${category}-${brand}-${mpnValue}`.toUpperCase() : null;
  }
}
