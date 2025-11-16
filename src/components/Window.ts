/*
 * Window.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { CanvasTexture, DoubleSide, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { Utils } from "../Utils";

export interface WindowOptions {
    src?: string;
    title?: string;
    width?: number;
    height?: number;
}

export class Window {
    private _mesh!: Mesh;
    get mesh() { return this._mesh; }
    private _src: string | undefined;
    private _title!: string;
    private _width!: number;
    private _height!: number;
    private _img!: HTMLImageElement | null;

    private constructor() {
    }

    static async create(options: WindowOptions): Promise<Window> {
        const instance = new Window();
        instance._src = options.src;
        instance._title = options.title ?? instance._src ?? "";
        instance._width = options.width ?? 1;
        instance._height = options.height ?? instance._width;

        const geometry = new PlaneGeometry();
        geometry.rotateY(Math.PI);
        geometry.rotateZ(Math.PI);
        geometry.translate(0.5, 0.5, 0);

        const material = Window.createCanvasMaterial(null, instance._title);
        const mesh = new Mesh(geometry, material);
        mesh.scale.set(instance._width, instance._width, 1);

        instance._mesh = mesh;

        if (options.src) await instance.setSrc(options.src);

        return instance;
    }

    get src() { return this._src; }
    async setSrc(value: string) {
        try {
            let img: HTMLImageElement | null = null;
            img = await Utils.loadImage(value);
            if (!img) throw Error();
            this._img = img;
            this._height *= img.height / img.width;
            this.mesh.material = Window.createCanvasMaterial(img, this._title);
            this.mesh.scale.set(this._width, this._height, 1);
        } catch (err) {
            console.warn("Failed to load image:", err);
        }

        this._src = value;
    }

    get width() { return this._width; }
    set width(value: number) {
        this._width = value;
        this._height = value;
        if (this._img) this._height *= this._img.height / this._img.width;
        this._mesh.scale.set(this._width, this._height, 1);
    }

    get height() { return this._height; }
    set height(value: number) {
        this._height = value;
        this._width = value;
        if (this._img) this._width *= this._img.width / this._img.height;
        this._mesh.scale.set(this._width, this._height, 1);
    }

    private static createCanvasMaterial(img: HTMLImageElement | null = null, title: string): MeshBasicMaterial {
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = 1024;
        const ctx = canvas.getContext("2d")!;

        const TITLE_BAR_HEIGHT = 100;
        const TITLE_FONT_SIZE = TITLE_BAR_HEIGHT * 0.7;
        const TITLE_FONT_FAMILY = 'monospace';
        const TITLE_TEXT_COLOR = '#ffffff';
        const BUTTON_RADIUS = (TITLE_BAR_HEIGHT / 2) * 0.5;
        const BUTTON_COLOR = '#ff0000';
        const BUTTON_MARGIN = BUTTON_RADIUS * 2;
        const WINDOW_BG_COLOR = '#ffffff';
        const TITLE_BAR_COLOR = '#000080';
        const PADDING = 10;

        // Draw window background
        ctx.fillStyle = WINDOW_BG_COLOR;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw title bar
        ctx.fillStyle = TITLE_BAR_COLOR;
        ctx.fillRect(0, 0, canvas.width, TITLE_BAR_HEIGHT);

        // Draw title text
        ctx.fillStyle = TITLE_TEXT_COLOR;
        ctx.font = `${TITLE_FONT_SIZE}px ${TITLE_FONT_FAMILY}`;
        ctx.fillText(title, PADDING, TITLE_BAR_HEIGHT / 2 + TITLE_FONT_SIZE / 3);

        // Draw close button
        ctx.fillStyle = BUTTON_COLOR;
        ctx.beginPath();
        ctx.arc(canvas.width - BUTTON_MARGIN, TITLE_BAR_HEIGHT / 2, BUTTON_RADIUS, 0, 2 * Math.PI);

        ctx.fill();

        // Draw the image if it loaded
        if (img) {
            const targetWidth = canvas.height - PADDING * 2;
            const targetHeight = canvas.height - TITLE_BAR_HEIGHT - PADDING * 2;
            const targetX = PADDING;
            const targetY = TITLE_BAR_HEIGHT + PADDING;

            ctx.drawImage(img, 0, 0, img.width, img.height, targetX, targetY, targetWidth, targetHeight);
        }

        // Create texture
        const texture = new CanvasTexture(canvas);
        texture.minFilter = LinearFilter;
        texture.magFilter = LinearFilter;
        texture.generateMipmaps = false;
        texture.colorSpace = SRGBColorSpace;

        const material = new MeshBasicMaterial({ map: texture, transparent: true });
        material.side = DoubleSide;

        return material;
    }
}  
