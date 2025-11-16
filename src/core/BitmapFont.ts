/*
 * BitmapFont.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { LinearMipmapLinearFilter, NearestFilter, TextureLoader, type Texture } from "three";

export interface CharDescriptor {
    x: number;
    y: number;
    width: number;
    height: number;
    xoffset: number;
    yoffset: number;
    xadvance: number;
}

export interface FontDescriptor {
    chars: Record<number, CharDescriptor>;
    textureWidth: number;
    textureHeight: number;
    lineHeight: number;
}

export interface BitmapFontOptions {
    bitmapUrl: string;
    charWidth?: number;
    charHeight?: number;
    charPadding?: number;
    startCharCode?: number,
    endCharCode?: number,
    xmlFontDescriptorRaw?: string;
}

export class BitmapFont {
    private _descriptor: FontDescriptor;
    private _texture: Texture;

    get descriptor() { return this._descriptor; }
    get texture() { return this._texture; }

    private constructor(fontDescriptor: FontDescriptor, texture: Texture) {
        this._descriptor = fontDescriptor;
        this._texture = texture;
    }

    static async create({
        bitmapUrl,
        charWidth,
        charHeight,
        charPadding,
        startCharCode,
        endCharCode,
        xmlFontDescriptorRaw
    }: BitmapFontOptions): Promise<BitmapFont> {
        // Load texture asynchronously
        const texture = await new Promise<Texture>((resolve, reject) => {
            const loader = new TextureLoader();
            loader.load(
                bitmapUrl,
                (tex) => resolve(tex),
                undefined,
                () => reject(new Error(`Failed to load texture: ${bitmapUrl}`))
            );
        });

        texture.magFilter = NearestFilter;
        texture.minFilter = LinearMipmapLinearFilter;
        texture.generateMipmaps = true;
        texture.needsUpdate = true;

        let fontDescriptor: FontDescriptor;
        if (xmlFontDescriptorRaw) {
            const parser = new DOMParser();
            const xml = parser.parseFromString(xmlFontDescriptorRaw, "application/xml");
            fontDescriptor = BitmapFont.parseXMLFontDescriptor(xml);
        } else {
            fontDescriptor = this.createSimpleFontDescriptor(charWidth!, charHeight!, charPadding!, startCharCode!, endCharCode!, texture.width, texture.height);
        }

        return new BitmapFont(fontDescriptor, texture);
    }

    private static createSimpleFontDescriptor(
        charWidth: number,
        charHeight: number,
        charPadding: number,
        startCharCode: number,
        endCharCode: number,
        texWidth: number,
        texHeight: number,
    ): FontDescriptor {
        charWidth += 2 * charPadding;
        charHeight += + 2 * charPadding;

        const chars: Record<number, CharDescriptor> = {};
        let x = 0;
        let y = 0;

        for (let i = startCharCode; i <= endCharCode; i++) {
            chars[i] = {
                x: x,
                y: y,
                width: charWidth,
                height: charHeight,
                xoffset: 0,
                yoffset: 0,
                xadvance: charWidth
            };

            x += charWidth;
            if (x + charWidth > texWidth) {
                x = 0;
                y += charHeight;
            }
        }

        return {
            chars,
            textureWidth: texWidth,
            textureHeight: texHeight,
            lineHeight: charHeight
        };
    }

    private static parseXMLFontDescriptor(xml: XMLDocument): FontDescriptor {
        const chars: Record<number, CharDescriptor> = {};
        const charNodes = xml.getElementsByTagName("char");

        for (let i = 0; i < charNodes.length; i++) {
            const node = charNodes[i];
            const id = parseInt(node.getAttribute("id")!);
            chars[id] = {
                x: parseInt(node.getAttribute("x")!),
                y: parseInt(node.getAttribute("y")!),
                width: parseInt(node.getAttribute("width")!),
                height: parseInt(node.getAttribute("height")!),
                xoffset: parseInt(node.getAttribute("xoffset")!),
                yoffset: parseInt(node.getAttribute("yoffset")!),
                xadvance: parseInt(node.getAttribute("xadvance")!)
            };
        }
        const infoNode = xml.getElementsByTagName("common")[0];
        const textureWidth = parseInt(infoNode.getAttribute("scaleW")!);
        const textureHeight = parseInt(infoNode.getAttribute("scaleH")!);
        const lineHeight = parseInt(infoNode.getAttribute("lineHeight")!);

        return { chars, textureWidth, textureHeight, lineHeight };
    }
} 
