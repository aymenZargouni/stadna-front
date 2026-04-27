import { Injectable } from '@angular/core';

type FaceApiModule = typeof import('face-api.js');

/**
 * Official weight files are not shipped inside the `face-api.js` npm package (only JS).
 * We load them from jsDelivr (GitHub mirror) — same files as the old `/weights` folder.
 *
 * To load offline, download https://github.com/justadudewhohacks/face-api.js/tree/master/weights
 * into `public/face-models` and set `FACE_MODEL_BASE` below to `/face-models`.
 */
const FACE_MODEL_BASE =
  'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@v0.22.2/weights';

/**
 * Loads face-api.js models once and extracts 128-d face descriptors (compatible with backend).
 */
@Injectable({
  providedIn: 'root'
})
export class FaceIdService {
  private modelsReady: Promise<void> | null = null;

  private async faceApi(): Promise<FaceApiModule> {
    return import('face-api.js');
  }

  /** Load TinyFaceDetector + landmarks + recognition nets. */
  loadModels(): Promise<void> {
    if (!this.modelsReady) {
      this.modelsReady = this.loadModelsInner();
    }
    return this.modelsReady;
  }

  private async loadModelsInner(): Promise<void> {
    const faceapi = await this.faceApi();
    const base = FACE_MODEL_BASE;
    await faceapi.nets.tinyFaceDetector.loadFromUri(base);
    await faceapi.nets.faceLandmark68Net.loadFromUri(base);
    await faceapi.nets.faceRecognitionNet.loadFromUri(base);
  }

  /**
   * @returns 128 numbers, or null if no suitable face in frame
   */
  async captureDescriptor(video: HTMLVideoElement): Promise<number[] | null> {
    await this.loadModels();
    const faceapi = await this.faceApi();
    const result = await faceapi
      .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({ scoreThreshold: 0.45 }))
      .withFaceLandmarks()
      .withFaceDescriptor();
    if (!result) {
      return null;
    }
    return Array.from(result.descriptor);
  }
}
