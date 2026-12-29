const PREVENT_DEFAULT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space'
]);

export class Input {
  private readonly keysDown = new Set<string>();
  private readonly keysPressed = new Set<string>();
  private readonly keysReleased = new Set<string>();

  constructor() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  isDown(code: string): boolean {
    return this.keysDown.has(code);
  }

  wasPressed(code: string): boolean {
    return this.keysPressed.has(code);
  }

  wasReleased(code: string): boolean {
    return this.keysReleased.has(code);
  }

  /** Horizontal axis: -1 (left), 0 (neutral), 1 (right). */
  getHorizontalAxis(): number {
    let axis = 0;
    if (this.isDown('ArrowLeft') || this.isDown('KeyA')) axis -= 1;
    if (this.isDown('ArrowRight') || this.isDown('KeyD')) axis += 1;
    return axis;
  }

  /** Clears per-frame edge-triggered states (pressed/released). */
  endFrame(): void {
    this.keysPressed.clear();
    this.keysReleased.clear();
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (PREVENT_DEFAULT_KEYS.has(event.code)) {
      event.preventDefault();
    }
    if (!this.keysDown.has(event.code)) {
      this.keysPressed.add(event.code);
    }
    this.keysDown.add(event.code);
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    this.keysDown.delete(event.code);
    this.keysReleased.add(event.code);
  };

  private handleBlur = (): void => {
    this.keysDown.clear();
    this.keysPressed.clear();
    this.keysReleased.clear();
  };
}
