/*
 * View.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { Scene } from "three";
import type { AppContext } from "../AppContext";

export abstract class View {
    protected ctx: AppContext;
    protected margin: { right: number, top: number, left: number, bottom: number};

    private width!: number;
    private height!: number;
    private layoutDirty: boolean;

    private _scene: Scene;
    get scene(): Scene { return this._scene };

    constructor(ctx: AppContext) {
        this.ctx = ctx;
        this.margin = { left: 0, right: 0, top: 0, bottom: 0 };
        this._scene = new Scene();
        this.layoutDirty = true;
    }

    async init(): Promise<void> {
        this.setup();
        await this.loadAssets();
        this.onComplete();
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
}  
