/*
 * Project.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { BoxGeometry, CanvasTexture, Color, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { View } from "./View";
import { Text } from "../components/Text";
import { Utils } from "../Utils";

import MarkdownIt from 'markdown-it';
import matter from 'gray-matter';
import { Window } from "../components/Window";

export default class Project extends View {
    private cube!: Mesh;
    private text!: Text;
    private vimbar!: Mesh;

    private imageMaxHeight!: number;
    private imageMargin!: number;
    private images: Window[] = [];
    private bottom!: number;

    private markdownTokens: any;
    private markdownData: any;

    private keyName!: string;

    setup() {
        const params = new URLSearchParams(window.location.search);
        this.keyName = params.get('name') ?? "not found";

        this.scene.background = new Color(0x2F2F2F);
        this.imageMaxHeight = 300;
        this.imageMargin = 10;
        this.bottom = 0;
        this.margin.bottom = 100;

        this.cube = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ wireframe: true }));
        this.world.add(this.cube);

        this.text = new Text(`Project: ${this.keyName}\n`, { wordWrap: true });
        this.world.add(this.text.mesh);
    }

    async loadAssets() {
        const projectDir = "projects/" + this.keyName;
        const projectMarkdownPath = `${projectDir}/${this.keyName}.md`;

        // Fetch and parse Markdown
        const url = Utils.getAssetUrl(projectMarkdownPath);
        const res = await fetch(url);
        if (!res.ok || !res.headers.get("Content-Type")?.includes("text/markdown")) {
            history.replaceState(null, "", "/");
            throw new Error(`Asset not found: ${url}`);
        }
        const raw = await res.text();
        const { content, data } = matter(raw) as any;

        const md = MarkdownIt();
        this.markdownTokens = md.parse(content, {});
        this.markdownData = data;

        for (let i = 0; i < this.markdownTokens.length; ++i) {
            const token = this.markdownTokens[i];
            if (token.type === 'paragraph_open') {
                const inlineToken = this.markdownTokens[i + 1];
                if (inlineToken.type === 'inline' && inlineToken.children) {
                    for (const child of inlineToken.children) {
                        if (inlineToken.children.length == 1
                            && child.type === "text") {
                            const text = inlineToken.content;

                            this.text.text += `${text}\n`;
                        } else if (child.type === "image") {
                            const url = child.attrGet('src') ?? "";
                            const fullUrl = url.startsWith("http") ? url : Utils.getAssetUrl(`${projectDir}/${url}`);
                            const image = await Window.create({ src: fullUrl, title: url })
                            const imgAspect = image.width / image.height;
                            if (this.imageMaxHeight * imgAspect > this.lastWidth - this.margin.left - this.margin.right) {
                                image.width = this.lastWidth - this.margin.left - this.margin.right;
                            } else {
                                image.height = this.imageMaxHeight;
                            }
                            const xOffset = (Math.random() - 0.5) * this.lastWidth / 3;
                            const yOffset = 0;
                            image.mesh.position.set((this.lastWidth - image.width + xOffset) / 2, this.text.mesh.position.y + this.text.height + this.imageMargin + yOffset, 1);
                            this.images.push(image);
                            this.text.text += '\n'.repeat(Math.ceil((image.height + this.imageMargin * 2) / this.text.fontSize));
                            this.world.add(image.mesh);
                        }
                    }
                }
                i++; // skip the inline token (already processed)
                // **No need to process paragraph_close**
            }
        }

        this.requestLayout();
    }

    private updateMarkdownLayout(): void {
        this.text.text = "Project: sstc\n";
        let imageIndex = 0;
        for (let i = 0; i < this.markdownTokens.length; ++i) {
            const token = this.markdownTokens[i];
            if (token.type === 'paragraph_open') {
                const inlineToken = this.markdownTokens[i + 1];
                if (inlineToken.type === 'inline' && inlineToken.children) {
                    for (const child of inlineToken.children) {
                        if (inlineToken.children.length == 1
                            && child.type === "text") {
                            const text = inlineToken.content;

                            this.text.text += `${text}\n`;
                        } else if (child.type === "image") {
                            const image = this.images[imageIndex];
                            const imgAspect = image.width / image.height;
                            if (this.imageMaxHeight * imgAspect > this.lastWidth - this.margin.left - this.margin.right) {
                                image.width = this.lastWidth - this.margin.left - this.margin.right;
                            } else {
                                image.height = this.imageMaxHeight;
                            }
                            const xOffset = (Math.random() - 0.5) * this.lastWidth / 3;
                            const yOffset = 0;
                            image.mesh.position.set((this.lastWidth - image.width + xOffset) / 2, this.text.mesh.position.y + this.text.height + this.imageMargin + yOffset, 1);
                            this.text.text += '\n'.repeat(Math.ceil((image.height + this.imageMargin * 2) / this.text.fontSize));
                            imageIndex++;
                        }
                    }
                }
                i++; // skip the inline token (already processed)
                // **No need to process paragraph_close**
            }
        }
    }

    private createVimBarMesh(
        width: number,
        height: number,
        leftText: string,
        centerText: string,
        rightText: string
    ): Mesh {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d")!;

        // Colors
        const bgColor = "#3c3836";       // Vim bar background
        const leftBg = "#98971a";        // green
        const textColor = "#ebdbb2";     // fg1
        const borderColor = "#282828";   // border top

        // Draw full background
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, width, height);

        // Draw top border
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 0.5);
        ctx.lineTo(width, 0.5);
        ctx.stroke();

        // Set text style
        ctx.fillStyle = textColor;
        ctx.font = `${Math.floor(height * 0.6)}px monospace`;
        ctx.textBaseline = "middle";

        // Draw left section background
        ctx.fillStyle = leftBg;
        const leftWidth = ctx.measureText(leftText).width + 16; // padding 8px each side
        ctx.fillRect(0, 0, leftWidth, height);

        // Draw left text
        ctx.fillStyle = "#282828"; // text on green background
        ctx.fillText(leftText, 8, height / 2);

        // Draw center text
        ctx.fillStyle = textColor;
        const centerX = width / 2;
        const centerWidth = ctx.measureText(centerText).width;
        ctx.fillText(centerText, centerX - centerWidth / 2, height / 2);

        // Draw right text
        ctx.fillText(rightText, width - ctx.measureText(rightText).width - 8, height / 2);

        const texture = new CanvasTexture(canvas);
        texture.minFilter = LinearFilter;
        texture.magFilter = LinearFilter;
        texture.needsUpdate = true;

        const geometry = new PlaneGeometry();
        geometry.rotateY(Math.PI);
        geometry.rotateZ(Math.PI);
        geometry.translate(0, -0.5, 0);
        geometry.scale(width, height, 1);

        const mesh = new Mesh(geometry, new MeshBasicMaterial({ map: texture, transparent: true }));

        return mesh;
    }

    onScroll(dx: number, dy: number): void {
        console.log(dx, dy);
        const speed = 0.5;

        this.world.position.y -= dy * speed;

        if (this.world.position.y > 0) this.world.position.y = 0;
        if (this.world.position.y < -this.bottom + this.lastHeight - this.margin.bottom) this.world.position.y = -this.bottom + this.lastHeight - this.margin.bottom;
    }

    async onComplete() {

    }

    tick(dt: number) {
        this.cube.rotation.x += 0.5 * dt;
        this.cube.rotation.y += 0.2 * dt;
    }

    updateLayout(width: number, height: number) {
        const aspect = width / height;
        this.margin.left = this.margin.right = Utils.map(aspect, 0.5, 1.7, 0.01 * width, 0.15 * width);

        this.text.mesh.position.set(this.margin.left, 100, 0);
        this.text.width = width - this.margin.right - this.margin.left;
        this.text.fontSize = this.text.width * 0.035;
        this.text.refresh();

        this.cube.position.set(width / 2, height / 2, 0);
        this.cube.scale.set(width * 0.1, width * 0.1, width * 0.1);

        if (this.images.length > 0) this.updateMarkdownLayout();
        this.bottom = this.text.mesh.position.y + this.text.height;

        if (this.vimbar) {
            this.scene.remove(this.vimbar)
            this.vimbar.geometry.dispose();
        }

        let barTitle = (this.markdownData?.title ?? "noname");
        barTitle = Utils.truncateText(barTitle.replace(/ /g, '_'), Utils.map(aspect, 0.6, 1.7, 5, 100)) + ".md";
        this.vimbar = this.createVimBarMesh(
            width, 40,
            "NORMAL",
            barTitle,
            aspect > 1.2 ? "unix utf-8 100% 1:1" : ""
        )
        this.vimbar.position.set(width / 2, height, 1);
        this.scene.add(this.vimbar);
    }
}  
