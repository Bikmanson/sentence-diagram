import type Konva from 'konva';

/**
 * Rasterizes the current diagram stage to a JPG. In Electron the data URL is
 * handed to the main process for a native save dialog; in a plain browser it
 * falls back to a normal browser download.
 */
export async function exportJpg(
  stage: Konva.Stage,
  bounds: { width: number; height: number }
): Promise<void> {
  // The on-screen stage is panned/zoomed and sized to fill its container,
  // which is usually larger than the diagram itself. Exporting that full
  // canvas as-is would include areas outside the white paper backing, and
  // since JPEG has no alpha channel those areas render solid black. Reset
  // the transform and crop to the diagram's own bounds so the paper backing
  // always fully covers the exported image, then restore the live view.
  const prevScaleX = stage.scaleX();
  const prevScaleY = stage.scaleY();
  const prevX = stage.x();
  const prevY = stage.y();

  stage.scale({ x: 1, y: 1 });
  stage.position({ x: 0, y: 0 });
  stage.batchDraw();

  const dataUrl = stage.toDataURL({
    x: 0,
    y: 0,
    width: bounds.width,
    height: bounds.height,
    mimeType: 'image/jpeg',
    quality: 0.92,
    pixelRatio: 2
  });

  stage.scale({ x: prevScaleX, y: prevScaleY });
  stage.position({ x: prevX, y: prevY });
  stage.batchDraw();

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
