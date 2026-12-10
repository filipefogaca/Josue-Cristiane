export const GIFT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const imageExtension = (type: string) =>
  ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[type];
