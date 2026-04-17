import { Component, effect, input, output, viewChild, ElementRef } from '@angular/core';

@Component({
  selector: 'app-sl-video-modal',
  standalone: true,
  template: `
    @if (open()) {
      <div
        class="video-modal-backdrop"
        (click)="onBackdropClick($event)"
        role="dialog"
        aria-modal="true"
        aria-label="Video de SL"
      >
        <div class="video-modal">
          <button type="button" class="video-modal-close" (click)="close()" aria-label="Cerrar video">×</button>
          <video
            #videoRef
            class="video-modal-player"
            [src]="videoSrc()"
            controls
            autoplay
            muted
            playsinline
          ></video>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .video-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 120;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
        background: rgba(0, 0, 0, 0.82);
        backdrop-filter: blur(4px);
      }

      .video-modal {
        position: relative;
        width: min(96vw, 1280px);
        max-height: 92vh;
        border-radius: 18px;
        overflow: hidden;
        border: 1px solid rgba(255, 255, 255, 0.12);
        background: #050505;
        box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6);
      }

      .video-modal-player {
        display: block;
        width: 100%;
        max-height: 92vh;
        background: #000;
      }

      .video-modal-close {
        position: absolute;
        top: 0.85rem;
        right: 0.85rem;
        z-index: 1;
        width: 2.5rem;
        height: 2.5rem;
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 999px;
        background: rgba(10, 10, 10, 0.8);
        color: #fff;
        font-size: 1.5rem;
        line-height: 1;
        cursor: pointer;
      }

      .video-modal-close:hover {
        background: rgba(24, 24, 24, 0.95);
      }
    `,
  ],
})
export class SlVideoModalComponent {
  readonly open = input(false);
  readonly videoSrc = input('/assets/generated_video.mp4');
  readonly closed = output<void>();

  private readonly videoRef = viewChild<ElementRef<HTMLVideoElement>>('videoRef');

  constructor() {
    effect(() => {
      if (!this.open()) {
        return;
      }
      setTimeout(() => {
        const video = this.videoRef()?.nativeElement;
        if (!video) {
          return;
        }
        video.load();
        video.currentTime = 0;
        void video.play().catch(() => undefined);
      }, 0);
    });
  }

  protected close(): void {
    const video = this.videoRef()?.nativeElement;
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
    this.closed.emit();
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }
}
