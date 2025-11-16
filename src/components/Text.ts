/*
 * Text.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { InstancedBufferAttribute, Mesh, PlaneGeometry, ShaderMaterial } from "three";
import type { BitmapFont } from "../core/BitmapFont";
import glyphsVert from "../assets/shaders/glyphs.vertex.glsl?raw"
import glyphsFrag from "../assets/shaders/glyphs.fragment.glsl?raw"
import { InstancedMesh } from "three";
import { Utils } from "../Utils";

export interface TextOptions {
    fontSize: number;
    width?: number;
    color?: number;
    font?: BitmapFont;
}

export class Text {
    static defaultFont: BitmapFont;

    readonly mesh: Mesh;

    private _color!: number;
    private _width!: number;
    private _fontSize: number;

    private _text: string;
    private font: BitmapFont;
    private vColor!: { r: number, g: number, b: number };
    private limitedWidth: boolean;

    constructor(text: string, options: TextOptions) {
        this._text = text;
        this._color = options.color ?? 0xffffff;
        this.vColor = Utils.intToRGBf(this._color);
        this._fontSize = options.fontSize ?? 12;
        this.font = options.font ?? Text.defaultFont;
        if (!this.font) throw new Error("Text instancied with no font");
        if (options.width) this._width = options.width;
        this.limitedWidth = !!options.width;

        const material = new ShaderMaterial({
            uniforms: {
                map: { value: this.font.texture },
            },
            vertexShader: glyphsVert,
            fragmentShader: glyphsFrag,
            transparent: true
        });

        const charCount = text.replace(/\n/g, '').length;
        this.mesh = new InstancedMesh(this.getGeometry(charCount), material, charCount);
        this.refresh();

        this.mesh.scale.set(this._fontSize, this._fontSize, 1);
    }

    refresh(): void {
        this.mesh.scale.set(1, 1, 1);
        const offsets = this.mesh.geometry.getAttribute("instanceOffset") as InstancedBufferAttribute;
        const scales = this.mesh.geometry.getAttribute("instanceScale") as InstancedBufferAttribute;
        const uvOffsets = this.mesh.geometry.getAttribute("instanceUvOffset") as InstancedBufferAttribute;
        const uvScales = this.mesh.geometry.getAttribute("instanceUvScale") as InstancedBufferAttribute;
        const colors = this.mesh.geometry.getAttribute("instanceColor") as InstancedBufferAttribute;

        let cursorX = 0;
        let cursorY = 0;
        let lineWidthMax = 0;
        let currentLineWidth = 0;
        let i = 0;
        for (const char of this._text) {
            const glyph = this.font.descriptor.chars[char.charCodeAt(0)];
            const glyphWidthLocal = this._fontSize * glyph?.width / glyph?.height;

            if (char === '\n' || (this.limitedWidth
                && currentLineWidth + glyphWidthLocal > this._width)) {
                cursorX = 0;
                cursorY++;
                if (currentLineWidth > lineWidthMax) lineWidthMax = currentLineWidth;
                currentLineWidth = 0;
                if (char === '\n') continue;
            }

            // UVs
            uvOffsets.setXY(i,
                glyph.x / this.font.descriptor.textureWidth,
                1.0 - (glyph.y + glyph.height) / this.font.descriptor.textureHeight
            );
            uvScales.setXY(i,
                glyph.width / this.font.descriptor.textureWidth,
                glyph.height / this.font.descriptor.textureHeight
            );

            // Positions
            offsets.setXY(i,
                cursorX * glyph.width / glyph.height,
                cursorY
            );
            scales.setXY(i,
                glyph.width / glyph.height,
                1
            );

            // Colors
            colors.setXYZW(i, this.vColor.r, this.vColor.g, this.vColor.b, 1.0);

            cursorX++;
            i++;
            currentLineWidth += glyphWidthLocal;
        }
        this._width = lineWidthMax;
        this.mesh.scale.set(this._fontSize, this._fontSize, 1);
    }

    dispose() {
        this.mesh.geometry.dispose();
        if (Array.isArray(this.mesh.material)) {
            this.mesh.material.forEach(mat => mat.dispose());
        } else {
            this.mesh.material.dispose();
        }
    }

    private getGeometry(charCount: number): PlaneGeometry {
        const geometry = new PlaneGeometry();
        geometry.rotateY(Math.PI);
        geometry.translate(0.5, 0.5, 0);

        const offsets = new InstancedBufferAttribute(new Float32Array(charCount * 2), 2);
        const scales = new InstancedBufferAttribute(new Float32Array(charCount * 2), 2);
        const colors = new InstancedBufferAttribute(new Float32Array(charCount * 4), 4);
        const uvOffsets = new InstancedBufferAttribute(new Float32Array(charCount * 2), 2);
        const uvScales = new InstancedBufferAttribute(new Float32Array(charCount * 2), 2);

        geometry.setAttribute("instanceOffset", offsets);
        geometry.setAttribute("instanceScale", scales);
        geometry.setAttribute("instanceColor", colors);
        geometry.setAttribute("instanceUvOffset", uvOffsets);
        geometry.setAttribute("instanceUvScale", uvScales);

        geometry.attributes.instanceOffset.needsUpdate = true;
        geometry.attributes.instanceColor.needsUpdate = true;
        geometry.attributes.instanceUvOffset.needsUpdate = true;
        geometry.attributes.instanceUvScale.needsUpdate = true;

        return geometry;
    }

    get text() { return this._text; }
    set text(value: string) {
        this._text = value
        const charCount = value.replace(/\n/g, '').length;
        this.mesh.scale.set(1, 1, 1);
        this.mesh.geometry?.dispose();
        this.mesh.geometry = this.getGeometry(charCount);
        this.mesh.count = charCount;
        this.refresh();
        this.mesh.scale.set(this._fontSize, this._fontSize, 1);
    }

    get color() { return this._color; }
    set color(value: number) {
        this._color = value;
        this.vColor = Utils.intToRGBf(this._color);
    }

    get width() { return this._width; }
    set width(value: number) {
        this._width = value;
        this.limitedWidth = true;
    }

    get fontSize() { return this._fontSize; }
    set fontSize(value: number) {
        this._fontSize = value;
        this.mesh.scale.set(this.fontSize, this.fontSize, 1);
    }
}  
