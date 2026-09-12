import type { SVGProps } from "react";
import { ICON_PATHS } from "./icon-paths";
import type { IconName } from "./icon-paths";

// ============================================================
// Icon - bộ icon stroke 1 path, dùng riêng cho shell (nav/dock/palette)
//
// Shell cần icon vẽ được ở kích thước lẻ (17/18/21px) và đổi màu theo
// currentColor nên dùng path tự vẽ thay vì lucide-react. Nội dung trang
// vẫn dùng lucide-react như cũ.
// ============================================================
interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  size?: number;
  strokeWidth?: number;
}

export function Icon({
  name,
  size = 20,
  strokeWidth = 1.75,
  ...rest
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
