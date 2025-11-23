/*
 * Text.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { DoubleSide, InstancedBufferAttribute, Mesh, PlaneGeometry, ShaderMaterial } from "three";
import type { BitmapFont } from "../core/BitmapFont";
import glyphsVert from "../assets/shaders/glyphs.vertex.glsl?raw"
import glyphsFrag from "../assets/shaders/glyphs.fragment.glsl?raw"
import { InstancedMesh } from "three";
import { Utils } from "../Utils";

export interface TextOptions {
    fontSize?: number;
    width?: number;
    color?: number;
    font?: BitmapFont;
    wordWrap?: boolean;
}

export class Text {
    static defaultFont: BitmapFont;

    private _mesh: Mesh;
    get mesh() { return this._mesh; }

    private _color!: number;
    private _width!: number;
    private _height!: number;
    private _fontSize: number;
    private _lastLineWidth: number;
    private wordWrap: boolean;
    private material: ShaderMaterial;

    private _text: string;
    private font: BitmapFont;
    private vColor!: { r: number, g: number, b: number };
    private limitedWidth: boolean;

    constructor(text: string, options?: TextOptions) {
        this._text = text;
        this._color = options?.color ?? 0xffffff;
        this.vColor = Utils.intToRGBf(this._color);
        this._fontSize = options?.fontSize ?? 12;
        this.wordWrap = options?.wordWrap ?? false;
        this._lastLineWidth = 0;
        this.font = options?.font ?? Text.defaultFont;
        if (!this.font) throw new Error("Text instancied with no font");
        if (options?.width) this._width = options?.width;
        this.limitedWidth = !!options?.width;

        this.material = new ShaderMaterial({
            uniforms: {
                map: { value: this.font.texture },
            },
            vertexShader: glyphsVert,
            fragmentShader: glyphsFrag,
            transparent: true,
            side: DoubleSide,
        });

        const charCount = text.replace(/\n/g, '').length;
        this._mesh = new InstancedMesh(this.getGeometry(charCount), this.material, charCount);
        this._mesh.frustumCulled = false;
        this.refresh();
    }

    refresh(): void {
        this._height = 0;
        this._mesh.scale.set(1, 1, 1);
        const offsets = this._mesh.geometry.getAttribute("instanceOffset") as InstancedBufferAttribute;
        const scales = this._mesh.geometry.getAttribute("instanceScale") as InstancedBufferAttribute;
        const uvOffsets = this._mesh.geometry.getAttribute("instanceUvOffset") as InstancedBufferAttribute;
        const uvScales = this._mesh.geometry.getAttribute("instanceUvScale") as InstancedBufferAttribute;
        const colors = this._mesh.geometry.getAttribute("instanceColor") as InstancedBufferAttribute;

        const calculateWordWidth = (word: string): number => {
            let width = 0;
            for (const char of word) {
                const glyph = this.font.descriptor.chars[char.charCodeAt(0)]
                    ?? this.font.descriptor.chars['?'.charCodeAt(0)]
                width += glyph.width;
            }
            return width;
        }

        const words = this._text.split(/\s+/).filter(Boolean);
        let wordIndex = 0;
        let lastCharWasInWord = true;

        let cursorX = 0;
        let cursorY = 0;
        let lineWidthMax = 0;
        let currentLineWidth = 0;
        let currentCharCount = 0;
        for (let i = 0; i < this._text.length; i++) {
            const char = this._text.charAt(i);
            const glyph = this.font.descriptor.chars[char.charCodeAt(0)]
                ?? this.font.descriptor.chars['?'.charCodeAt(0)];
            const glyphWidthLocal = this._fontSize * glyph.width / glyph.height;

            // if (char === '\n' || (this.limitedWidth
            //     && currentLineWidth + glyphWidthLocal > this._width)) {
            //     cursorX = 0;
            //     cursorY++;
            //     this._height += this.fontSize;
            //     this._lastLineWidth = currentLineWidth;
            //     if (currentLineWidth > lineWidthMax) lineWidthMax = currentLineWidth;
            //     currentLineWidth = 0;
            //     if (char === '\n') {
            //         wordIndex++;
            //         continue;
            //     }
            // }
            if (char === '\n') {
                cursorX = 0;
                cursorY++;
                if (lastCharWasInWord) {
lastCharWasInWord = false;
                wordIndex++;
                }
                this._height += this.fontSize;
                this._lastLineWidth = currentLineWidth;
                if (currentLineWidth > lineWidthMax) lineWidthMax = currentLineWidth;
                currentLineWidth = 0;
                continue;
            }

            lastCharWasInWord = true;

            // Handle spaces: decide if next word fits
            if (char === ' ' && this.wordWrap) {
                wordIndex++;
                const nextWord = words[wordIndex];
                const nextWordWidth = calculateWordWidth(nextWord) * this._fontSize / glyph.height;

                if (this.limitedWidth && currentLineWidth + nextWordWidth + glyphWidthLocal > this._width) {
                    cursorX = 0;
                    cursorY++;
                    this._height += this._fontSize;
                    currentLineWidth = 0;
                    continue;
                }
            }

            // UVs
            uvOffsets.setXY(currentCharCount,
                glyph.x / this.font.descriptor.textureWidth,
                1.0 - (glyph.y + glyph.height) / this.font.descriptor.textureHeight
            );
            uvScales.setXY(currentCharCount,
                glyph.width / this.font.descriptor.textureWidth,
                glyph.height / this.font.descriptor.textureHeight
            );

            // Positions
            offsets.setXY(currentCharCount,
                cursorX * glyph.width / glyph.height,
                cursorY
            );
            scales.setXY(currentCharCount,
                glyph.width / glyph.height,
                1
            );

            // Colors
            colors.setXYZW(currentCharCount, this.vColor.r, this.vColor.g, this.vColor.b, 1.0);

            cursorX++;
            currentCharCount++;
            currentLineWidth += glyphWidthLocal;
        }
        if (!this.limitedWidth) this._width = lineWidthMax;

        this._mesh.geometry.attributes.instanceOffset.needsUpdate = true;
        this._mesh.geometry.attributes.instanceScale.needsUpdate = true;
        this._mesh.geometry.attributes.instanceColor.needsUpdate = true;
        this._mesh.geometry.attributes.instanceUvOffset.needsUpdate = true;
        this._mesh.geometry.attributes.instanceUvScale.needsUpdate = true;
        this._mesh.scale.set(this._fontSize, this._fontSize, 1);
    }

    // TODO: not efficient at all
    async appendHumain(text: string, minDelay: number = 50, maxDelay: number = 200) {
        for (const char of text) {
            this.text += char;
            const delay = Math.random() * (maxDelay - minDelay) + minDelay;
            await Utils.sleep(delay);
        }
    }

    dispose() {
        this._mesh.geometry.dispose();
        if (Array.isArray(this._mesh.material)) {
            this._mesh.material.forEach(mat => mat.dispose());
        } else {
            this._mesh.material.dispose();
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

        return geometry;
    }

    get text() { return this._text; }
    set text(value: string) {
        this._text = value
        const charCount = value.replace(/\n/g, '').length;
        this._mesh.scale.set(1, 1, 1);
        this._mesh.geometry?.dispose();
        this._mesh.geometry = this.getGeometry(charCount);
        this._mesh.count = charCount;
        this.refresh();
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
    }

    get height() { return this._height; }
    get lastLineWidth() { return this._lastLineWidth; }
}  
