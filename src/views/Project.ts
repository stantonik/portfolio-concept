/*
 * Project.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { BoxGeometry, Color, Mesh, MeshBasicMaterial } from "three";
import { View } from "./View";
import { Text } from "../components/Text";
import { Utils } from "../Utils";

export default class Project extends View {
    cube!: Mesh;
    text!: Text;

    keyName!: string;

    setup() {
        const params = new URLSearchParams(window.location.search);
        this.keyName = params.get('name') ?? "not found";

        this.scene.background = new Color(0x2F2F2F);

        this.cube = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ wireframe: true }));   
        this.scene.add(this.cube);

        this.text = new Text(`Project: ${this.keyName}`);
        this.scene.add(this.text.mesh);
    }

    async loadAssets() {

    }

    async onComplete() {

    }

    tick(dt: number) {
        this.cube.rotation.x += 0.5 * dt;
        this.cube.rotation.y += 0.2 * dt;
    }

    updateLayout(width: number, height: number) {
        this.margin.left = this.margin.right = Utils.map(width / height, 0.5, 1.7, 0.01 * width, 0.15 * width);

        this.text.mesh.position.set(this.margin.left, 100, 0);
        this.text.width = width - this.margin.right - this.margin.left;
        this.text.fontSize = this.text.width * 0.015;
        this.text.refresh();

        this.cube.position.set(width / 2, height / 2, 0);
        this.cube.scale.set(width * 0.1, width * 0.1, width * 0.1);

        this
    }
}  
