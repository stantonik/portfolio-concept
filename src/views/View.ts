/*
 * View.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { Object3D, Raycaster, Scene } from "three";

export type ViewState = "idle" | "loading" | "complete"

export abstract class View {
    protected margin: { right: number, top: number, left: number, bottom: number};

    protected world: Object3D;

    private _width!: number;
    protected get lastWidth() {
        if (this._state === 'idle') throw Error("View has not size yet!");
        return this._width;
    }
    protected get lastHeight() {
        if (this._state === 'idle') throw Error("View has not size yet!");
        return this._height;
    }
    private _height!: number;
    private layoutDirty: boolean;
    
    private _state: ViewState;
    get state() { return this._state; }

    private _scene: Scene;
    get scene(): Scene { return this._scene };

    constructor() {
        this._state = "idle";
        this.margin = { left: 0, right: 0, top: 0, bottom: 0 };
        this.world = new Object3D();
        this._scene = new Scene();
        this._scene.add(this.world);
        this.layoutDirty = false;
    }

    async init(): Promise<void> {
        this.setup();
        this._state = "loading";
        await this.loadAssets();
        this.onComplete();
        this._state = "complete";
    }

    resize(width: number, height: number): void {
        this._width = width;
        this._height = height;
        this.updateLayout(width, height);
    }

    update(dt: number): void {
        this.tick(dt);

        if (this.layoutDirty) {
            this.updateLayout(this._width, this._height);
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

    onMouseUp?(x: number, y: number, raycaster: Raycaster): void;
    onMouseDown?(x: number, y: number, raycaster: Raycaster): void;
    onMouseMove?(x: number, y: number, raycaster: Raycaster): void;
    onScroll?(dx: number, dy: number): void;
}  
