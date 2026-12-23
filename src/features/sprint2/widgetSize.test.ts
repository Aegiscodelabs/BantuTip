import { expect, it } from 'vitest';
import { defaultLayout } from '@/lib/integrations/sprint2';
import { widgetSize } from '@/lib/integrations/widgetSize';

it('fits old portrait QR and panoramic media layouts inside the canvas', () => {
  for (const w of defaultLayout().widgets) {
    if (w.id !== 'qr' && w.id !== 'media') continue;
    for (const width of [280, 590, 1000, 1920]) {
      const fitted = widgetSize({ ...w, width, height: 310, x: 1580, y: 712 });
      expect(fitted.height).toBe(Math.round(fitted.width * (w.id === 'media' ? 0.7 : 0.5)));
      expect(fitted.x + fitted.width).toBeLessThanOrEqual(1920);
      expect(fitted.y + fitted.height).toBeLessThanOrEqual(1080);
      expect(widgetSize(fitted)).toEqual(fitted);
    }
  }
});
