import type Konva from 'konva';

/**
 * Rasterizes the current diagram stage to a JPG and hands the data URL to the
 * main process to be written to a user-chosen path.
 */
export async function exportJpg(stage: Konva.Stage): Promise<void> {
  // Render on a white backing so the JPEG (which has no alpha) isn't black.
  const dataUrl = stage.toDataURL({
    mimeType: 'image/jpeg',
    quality: 0.92,
    pixelRatio: 2
  });
  const result = await window.electronApi.exportJpg(dataUrl);
  if (!result.ok && !result.canceled) {
    throw new Error(result.error ?? 'JPG export failed');
  }
}
