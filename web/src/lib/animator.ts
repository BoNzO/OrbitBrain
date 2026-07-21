export interface AnimatorConfig {
  spritesheetUrl: string;
  frameCount: number;
  frameWidth: number;
  frameHeight: number;
  fps: number;
}

export class PlanetAnimator {
  private image: HTMLImageElement | null = null;
  private currentFrame = 0;
  private lastFrameTime = 0;
  private animationId: number | null = null;

  constructor(private config: AnimatorConfig) {}

  async load(): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        this.image = img;
        resolve();
      };
      img.onerror = reject;
      img.src = this.config.spritesheetUrl;
    });
  }

  start(canvas: HTMLCanvasElement, scale = 1): void {
    const ctx = canvas.getContext("2d");
    if (!ctx || !this.image) return;
    const { frameWidth, frameHeight, frameCount, fps } = this.config;
    canvas.width = frameWidth * scale;
    canvas.height = frameHeight * scale;
    const interval = 1000 / fps;

    const render = (ts: number) => {
      if (ts - this.lastFrameTime >= interval) {
        this.currentFrame = (this.currentFrame + 1) % frameCount;
        this.lastFrameTime = ts;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          this.image!,
          this.currentFrame * frameWidth,
          0,
          frameWidth,
          frameHeight,
          0,
          0,
          frameWidth * scale,
          frameHeight * scale,
        );
      }
      this.animationId = requestAnimationFrame(render);
    };
    this.animationId = requestAnimationFrame(render);
  }

  stop(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }
}
