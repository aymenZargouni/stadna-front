import {
  Component,
  EventEmitter,
  OnDestroy,
  Output,
  ViewChild,
  ElementRef,
  inject
} from '@angular/core';
import { FaceIdService } from '../../services/face-id.service';

@Component({
  selector: 'app-face-capture',
  templateUrl: './face-capture.component.html',
  styleUrl: './face-capture.component.css'
})
export class FaceCaptureComponent implements OnDestroy {
  private readonly faceId = inject(FaceIdService);

  @ViewChild('video') videoRef!: ElementRef<HTMLVideoElement>;

  @Output() readonly captured = new EventEmitter<number[]>();
  @Output() readonly captureError = new EventEmitter<string>();

  stream: MediaStream | null = null;
  streamActive = false;
  loadingModels = false;
  capturing = false;

  ngOnDestroy(): void {
    this.stopCamera();
  }

  async startCamera(): Promise<void> {
    this.captureError.emit('');
    try {
      this.loadingModels = true;
      await this.faceId.loadModels();
      this.loadingModels = false;

      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      const el = this.videoRef?.nativeElement;
      if (!el) return;
      el.srcObject = this.stream;
      await el.play();
      this.streamActive = true;
    } catch (e) {
      this.loadingModels = false;
      this.captureError.emit(
        e instanceof Error ? e.message : 'Camera permission denied or unavailable.'
      );
    }
  }

  stopCamera(): void {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.streamActive = false;
    const el = this.videoRef?.nativeElement;
    if (el) {
      el.srcObject = null;
    }
  }

  async capture(): Promise<void> {
    const el = this.videoRef?.nativeElement;
    if (!el || !this.streamActive) {
      this.captureError.emit('Start the camera first.');
      return;
    }
    this.capturing = true;
    this.captureError.emit('');
    try {
      const descriptor = await this.faceId.captureDescriptor(el);
      if (!descriptor) {
        this.captureError.emit('No face detected. Face the camera with good light.');
        return;
      }
      this.captured.emit(descriptor);
    } catch (e) {
      this.captureError.emit(e instanceof Error ? e.message : 'Capture failed.');
    } finally {
      this.capturing = false;
    }
  }
}
