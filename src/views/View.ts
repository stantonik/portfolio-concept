/*
 * View.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { Raycaster, Scene } from "three";

export type ViewState = "idle" | "loading" | "complete"

export abstract class View {
    protected margin: { right: number, top: number, left: number, bottom: number};

    private width!: number;
    private height!: number;
    private layoutDirty: boolean;
    
    private _state: ViewState;
    get state() { return this._state; }

    private _scene: Scene;
    get scene(): Scene { return this._scene };

    constructor() {
        this._state = "idle";
        this.margin = { left: 0, right: 0, top: 0, bottom: 0 };
        this._scene = new Scene();
        this.layoutDirty = true;
    }

    async init(): Promise<void> {
        this.setup();
        this._state = "loading";
        await this.loadAssets();
        this.onComplete();
        this._state = "complete";
    }

    resize(width: number, height: number): void {
        this.width = width;
        this.height = height;
        this.updateLayout(width, height);
    }

    update(dt: number): void {
        this.tick(dt);

        if (this.layoutDirty) {
            this.updateLayout(this.width, this.height);
            this.layoutDirty = false;
        }
    }

    protected requestLayout(): void {
        this.layoutDirty = true;
    }

    protected abstract setup(): void;
    protected abstract loadAssets(): Promise<void>;
    protected abstract onComplete(): Promise<void>;
    protected abstract tick(dt: number): void;
    protected abstract updateLayout(width: number, height: number): void;

    onMouseClick?(raycaster: Raycaster): void;
    onMouseMove?(raycaster: Raycaster): void;
}  
