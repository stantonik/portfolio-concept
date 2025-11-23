/*
 * Project.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { CanvasTexture, Color, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, Raycaster } from "three";
import { View } from "./View";
import { Text } from "../components/Text";
import { Utils } from "../Utils";
import { Window } from "../components/Window";

import MarkdownIt from 'markdown-it';
import markdownItContainer from "markdown-it-container"
import matter from 'front-matter';

type ContainerType = "inline" | "gallery" | "";

export default class Project extends View {
    // private cube!: Mesh;
    private text!: Text;
    private vimbar!: Mesh;

    private imageMaxHeight!: number;
    private imageMargin!: number;
    private containerMedias: { type: ContainerType, medias: Window[] }[] = [];
    private medias: Window[] = [];
    private bottom!: number;

    private markdownTokens: any;
    private markdownData: any;

    private keyName!: string;

    private dragMesh!: Mesh | null;

    setup() {
        const params = new URLSearchParams(window.location.search);
        this.keyName = params.get('name') ?? "not found";

        this.scene.background = new Color(0x2F2F2F);
        this.imageMaxHeight = 300;
        this.imageMargin = 10;
        this.bottom = 0;
        this.margin.bottom = 100;

        // this.cube = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ wireframe: true }));
        // this.world.add(this.cube);

        this.text = new Text(`Project: ${this.keyName}\nLoading...\n`, { wordWrap: true });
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
        const { body, attributes } = matter(raw);

        const md = MarkdownIt();
        md.use(markdownItContainer, 'inline');
        md.use(markdownItContainer, 'gallery');

        this.markdownTokens = md.parse(body, {});
        this.markdownData = attributes;

        console.log(this.markdownTokens);

        for (let i = 0; i < this.markdownTokens.length; ++i) {
            const token = this.markdownTokens[i];

            if (token.type.startsWith("container_") && token.type.endsWith("_open")) {
                const containerFlag = token.info.trim();
                const medias: Window[] = [];

                const closeType = `container_${containerFlag}_close`;

                let countInline = 0;

                // Scan until matching close token
                i++;
                let searchedToken = this.markdownTokens[i];

                while (searchedToken && searchedToken.type !== closeType) {
                    if (searchedToken.type === "inline" && searchedToken.children) {
                        countInline++;
                        for (const child of searchedToken.children) {
                            if (searchedToken.children.length == 1
                                && child.type === "text") {
                                // const text = searchedToken.content;
                            } else if (child.type === "image") {
                                const url = child.attrGet('src') ?? "";
                                const fullUrl = url.startsWith("http") ? url : Utils.getAssetUrl(`${projectDir}/${url}`);
                                const image = await Window.create({ src: fullUrl, title: url })
                                medias.push(image);
                                this.medias.push(image);
                                this.world.add(image.mesh);
                            }
                        }
                    }
                    i++;
                    searchedToken = this.markdownTokens[i];
                }

                this.containerMedias.push({ type: containerFlag, medias: medias });
            }
            else if (token.type === 'paragraph_open') {
                const inlineToken = this.markdownTokens[i + 1];
                if (inlineToken.type === 'inline' && inlineToken.children) {
                    for (const child of inlineToken.children) {
                        if (child.type === "image") {
                            const url = child.attrGet('src') ?? "";
                            const fullUrl = url.startsWith("http") ? url : Utils.getAssetUrl(`${projectDir}/${url}`);
                            const image = await Window.create({ src: fullUrl, title: url })
                            // this.containerMedias.push({ type: '', medias: [image] });
                            this.medias.push(image);
                            this.world.add(image.mesh);
                        }
                    }
                    i++; // skip the inline token (already processed)
                    // **No need to process paragraph_close**
                }
            }
        }

        this.requestLayout();
    }

    private updateMarkdownLayout(): void {
        let containerIndex = 0;
        this.text.text = `Project: ${this.keyName}\n`;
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
                        }
                    }
                }
                i++; // skip the inline token (already processed)
                // **No need to process paragraph_close**
            } else if (token.type.startsWith("container_") && token.type.endsWith("_open")) {
                const container = this.containerMedias[containerIndex++];
                // const totalWidth = container.medias.reduce((sum, media) => sum + media.width, 0);

                let containerMediaOffset = this.margin.left;
                let totalHeight = this.imageMaxHeight;
                for (const image of container.medias) {
                    const imgAspect = image.width / image.height;
                    if (this.imageMaxHeight * imgAspect > this.lastWidth - this.margin.left - this.margin.right) {
                        image.width = this.lastWidth - this.margin.left - this.margin.right;
                    } else {
                        image.height = this.imageMaxHeight;
                    }
                    let xPos = (this.lastWidth - image.width) / 2;
                    // let xPos = 0;
                    let yPos = this.text.mesh.position.y + this.text.height + this.imageMargin;
                    if (container.type === '') {
                    } else {
                        xPos = containerMediaOffset;
                        containerMediaOffset += image.width + this.imageMargin;
                    }
                    image.mesh.position.set(xPos, yPos, 1);
                }

                this.text.text += '\n'.repeat(Math.ceil((totalHeight + this.imageMargin * 2) / this.text.fontSize));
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

    onScroll(_dx: number, dy: number): void {
        const speed = 0.5;

        this.world.position.y -= dy * speed;

        if (this.world.position.y > 0) this.world.position.y = 0;
        else if (this.world.position.y < -this.bottom + this.lastHeight - this.margin.bottom) this.world.position.y = -this.bottom + this.lastHeight - this.margin.bottom;
    }

    private dragCursorDistanceX!: number;
    private dragCursorDistanceY!: number;
    onMouseDown(x: number, y: number, raycaster: Raycaster): void {
        const intersects = raycaster.intersectObjects(this.medias.map(img => img.mesh));

        if (intersects.length > 0) {
            const img = intersects[0].object.userData.windowRef as Window;
            this.dragMesh = img.mesh;
            x = (x + 1) / 2 * this.lastWidth;
            y = this.lastHeight - (y + 1) / 2 * this.lastHeight;
            this.dragCursorDistanceX = x - img.mesh.position.x;
            this.dragCursorDistanceY = y - img.mesh.position.y;
        }
    }

    onMouseUp(_x: number, _y: number, _raycaster: Raycaster): void {
        this.dragMesh = null;
    }

    onMouseMove(x: number, y: number, _: Raycaster): void {
        if (this.dragMesh) {
            x = (x + 1) / 2 * this.lastWidth;
            y = this.lastHeight - (y + 1) / 2 * this.lastHeight;
            this.dragMesh.position.x = x - this.dragCursorDistanceX;
            this.dragMesh.position.y = y - this.dragCursorDistanceY;
        }
    }

    async onComplete() {
    }

    tick(_dt: number) {
        // this.cube.rotation.x += 0.5 * dt;
        // this.cube.rotation.y += 0.2 * dt;
    }

    updateLayout(width: number, height: number) {
        const aspect = width / height;
        this.margin.left = this.margin.right = Utils.map(aspect, 0.5, 1.7, 0.01 * width, 0.15 * width);

        this.text.mesh.position.set(this.margin.left, 100, 0);
        this.text.width = width - this.margin.right - this.margin.left;
        this.text.fontSize = this.text.width * 0.035;
        this.text.refresh();

        // this.cube.position.set(width / 2, height / 2, 0);
        // this.cube.scale.set(width * 0.1, width * 0.1, width * 0.1);

        if (this.medias.length > 0) this.updateMarkdownLayout();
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
