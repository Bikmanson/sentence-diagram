import type Konva from 'konva';

/**
 * Rasterizes the current diagram stage to a JPG. In Electron the data URL is
 * handed to the main process for a native save dialog; in a plain browser it
 * falls back to a normal browser download.
 */
export async function exportJpg(stage: Konva.Stage): Promise<void> {
  // Render at 2x; the stage already has a white paper backing so the JPEG
  // (which has no alpha) isn't black.
  const dataUrl = stage.toDataURL({
    mimeType: 'image/jpeg',
    quality: 0.92,
    pixelRatio: 2
  });

  if (window.electronApi?.exportJpg) {
    const result = await window.electronApi.exportJpg(dataUrl);
    if (!result.ok && !result.canceled) {
      throw new Error(result.error ?? 'JPG export failed');
    }
    return;
  }

  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = 'sentence-diagram.jpg';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
