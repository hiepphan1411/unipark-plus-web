import { BACKGROUND_IMAGE_MAX_SIDE } from '@shared/constants/background.constants';

/**
 * Thu nhỏ ảnh về cạnh dài tối đa BACKGROUND_IMAGE_MAX_SIDE rồi xuất JPEG.
 * Ảnh chụp điện thoại có thể tới 5-10MB - để nguyên sẽ vượt quota localStorage (~5MB).
 */
export async function compressImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không đọc được ảnh'));
      el.src = url;
    });
    const scale = Math.min(1, BACKGROUND_IMAGE_MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ xử lý ảnh');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Giảm dần chất lượng tới khi dưới ~2MB (data URL base64 nặng hơn file ~33%)
    let quality = 0.85;
    let data = canvas.toDataURL('image/jpeg', quality);
    while (data.length > 2_000_000 && quality > 0.4) {
      quality -= 0.15;
      data = canvas.toDataURL('image/jpeg', quality);
    }
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}
