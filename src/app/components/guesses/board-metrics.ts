export interface BoardMetrics {
  tileSizeRem: number;
  tileFontRem: number;
  boardWidthRem: number;
}

export const PHONE_LAYOUT_MAX_WIDTH = 720;

const ROOT_FONT_PX = 16;
const PHONE_CONTENT_PAD_REM = 0.6;
const PHONE_HOST_PAD_REM = 0.15;
const PHONE_SCROLL_PAD_REM = 0.15;
const PHONE_BOARD_PAD_REM = 0.35;
const PHONE_BOARD_BORDER_REM = 0.125;
const PHONE_GAP_REM = 0.22;
const PHONE_VERTICAL_RESERVED_PX = 280;
const PHONE_MIN_TILE_PX = 1.0 * ROOT_FONT_PX;
const PHONE_MAX_TILE_PX = 4.5 * ROOT_FONT_PX;
const PHONE_MIN_FONT_PX = 0.52 * ROOT_FONT_PX;
const PHONE_MAX_FONT_PX = 1.8 * ROOT_FONT_PX;

export function computeBoardMetrics(
  wordLength: number,
  rowCount: number,
  viewportWidth: number,
  viewportHeight: number
): BoardMetrics {
  const cols = Math.max(1, wordLength);
  const rows = Math.max(1, rowCount || cols);

  if (viewportWidth > PHONE_LAYOUT_MAX_WIDTH) {
    const tileSizeRem = Math.max(1.58, Math.min(3.25, 27 / Math.max(wordLength, 5)));
    const tileFontRem = Math.max(0.85, Math.min(1.55, tileSizeRem * 0.48));
    const boardWidthRem = wordLength * tileSizeRem + Math.max(0, wordLength - 1) * 0.4 + 1.15;
    return { tileSizeRem, tileFontRem, boardWidthRem };
  }

  const outerChromePx = (
    2 * PHONE_CONTENT_PAD_REM
    + 2 * PHONE_HOST_PAD_REM
    + 2 * PHONE_SCROLL_PAD_REM
  ) * ROOT_FONT_PX;
  const boardFramePx = (
    2 * PHONE_BOARD_PAD_REM + PHONE_BOARD_BORDER_REM
  ) * ROOT_FONT_PX;
  const gapPx = PHONE_GAP_REM * ROOT_FONT_PX;

  const widthForTiles = viewportWidth - outerChromePx - boardFramePx - 1 - (cols - 1) * gapPx;
  const tileByWidth = widthForTiles / cols;

  const availableHeight = viewportHeight - PHONE_VERTICAL_RESERVED_PX;
  const heightForTiles = availableHeight - boardFramePx - (rows - 1) * gapPx;
  const tileByHeight = heightForTiles / rows;

  const tilePx = Math.min(
    PHONE_MAX_TILE_PX,
    Math.min(tileByWidth, Math.max(tileByHeight, PHONE_MIN_TILE_PX))
  );
  const fontPx = Math.max(
    PHONE_MIN_FONT_PX,
    Math.min(PHONE_MAX_FONT_PX, tilePx * 0.46)
  );

  return {
    tileSizeRem: tilePx / ROOT_FONT_PX,
    tileFontRem: fontPx / ROOT_FONT_PX,
    boardWidthRem: cols * (tilePx / ROOT_FONT_PX)
      + (cols - 1) * PHONE_GAP_REM
      + 2 * PHONE_BOARD_PAD_REM
      + PHONE_BOARD_BORDER_REM
  };
}

export function scrollTopToRevealRow(
  scrollTop: number,
  clientHeight: number,
  scrollHeight: number,
  rowTop: number,
  rowBottom: number,
  marginPx: number = 0
): number | null {
  if (clientHeight <= 0 || scrollHeight <= 0) return null;

  const visibleTop = scrollTop + marginPx;
  const visibleBottom = scrollTop + clientHeight - marginPx;
  let target = scrollTop;

  if (rowTop < visibleTop) {
    target = rowTop - marginPx;
  } else if (rowBottom > visibleBottom) {
    target = rowBottom - clientHeight + marginPx;
  }

  const maxScroll = Math.max(0, scrollHeight - clientHeight);
  target = Math.max(0, Math.min(target, maxScroll));

  return target === scrollTop ? null : target;
}
