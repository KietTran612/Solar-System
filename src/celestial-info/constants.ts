import type { GalaxyInfoData } from '@/types';

export const NO_DATA_LABEL = 'Không có dữ liệu';
export const TOOLTIP_DELAY_MS = 400;
export const INFO_PANEL_MOBILE_MAX_WIDTH = 768;

export const SCALE_NOTE =
  'Kích thước và khoảng cách trong Scene được phóng đại để dễ quan sát, không theo tỷ lệ thực.';

export const MILKY_WAY_INFO: GalaxyInfoData = {
  id: 'milky-way',
  name: 'Milky Way',
  type: 'galaxy',
  galaxyType: 'Thiên hà xoắn ốc có thanh',
  diameterLightYears: 105_700,
  estimatedStars: '100-400 tỷ',
  ageBillionYears: 13.6,
  description: 'Thiên hà chứa Hệ Mặt Trời và hàng trăm tỷ ngôi sao.',
};
