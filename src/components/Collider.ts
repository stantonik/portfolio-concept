/*
 * Collider.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { BoxHelper, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, Raycaster } from "three";

type ColliderCallback = (col: Collider) => void | Promise<void>;

export class Collider {
    private _mesh: Mesh
    get mesh() { return this._mesh; }

    private _boxHelper: BoxHelper;
    get boxHelper() { return this._boxHelper; }

    private _cb: ColliderCallback | undefined;

    constructor(callback?: ColliderCallback) {
        this._cb = callback;

        const geometry = new PlaneGeometry();
        geometry.rotateY(Math.PI);
        geometry.translate(0.5, 0.5, 0);

        this._mesh = new Mesh(geometry, new MeshBasicMaterial({ visible: false, side: DoubleSide }));
        this._boxHelper = new BoxHelper(this._mesh, 0xff0000);
    }

    check(raycaster: Raycaster): boolean {
        const intersects = raycaster.intersectObject(this._mesh);

        return intersects.length > 0;
    }

    action() { this._cb?.(this); }

    dispose() {
        this._mesh.removeFromParent();
        this.boxHelper.removeFromParent();
    }
}  
