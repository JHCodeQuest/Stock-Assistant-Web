import type { MobileNet } from '@tensorflow-models/mobilenet';

let modelPromise: Promise<MobileNet> | null = null;

export function loadMobileNet(): Promise<MobileNet> {
  if (!modelPromise) {
    modelPromise = (async () => {
      const [tf, mobilenet] = await Promise.all([
        import('@tensorflow/tfjs'),
        import('@tensorflow-models/mobilenet'),
      ]);
      // WebGL is fastest, but some GPUs/drivers fail or hang on it; fall back to CPU.
      try {
        const ok = await tf.setBackend('webgl');
        if (!ok) await tf.setBackend('cpu');
      } catch {
        await tf.setBackend('cpu');
      }
      await tf.ready();
      return mobilenet.load({ version: 2, alpha: 1.0 });
    })().catch((error) => {
      modelPromise = null;
      throw error;
    });
  }
  return modelPromise;
}
