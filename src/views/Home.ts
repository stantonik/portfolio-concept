/*
 * Home.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { BoxGeometry, Mesh, MeshBasicMaterial, Color } from "three";
import { View } from "./View";
import { Utils } from "../Utils";
import { Text } from "../components/Text";


export default class Home extends View {
    cube!: Mesh;
    text!: Text;

    setup() {
        this.scene.background = new Color(0x00ff00);
        this.cube = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ color: 0x0000ff, wireframe: true }));
        this.scene.add(this.cube);

        this.text = new Text("Hello\nworlddkajzddkjazhdljahzlkdjazd\nazd\n\ndazd", { fontSize: 50 });
        this.scene.add(this.text.mesh);
    }

    async loadAssets() {
        await Utils.sleep(5000);
    }

    async onComplete() {
        console.log("finish");
    }

    tick(dt: number) {
        this.cube.rotation.x += dt * 0.5;
        this.cube.rotation.z += dt * 0.2;
    }

    updateLayout(width: number, height: number) {
        this.margin.left = this.margin.right = width * 0.1;
        const cubeSize = width * 0.2;
        this.cube.scale.set(cubeSize, cubeSize, cubeSize);
        this.cube.position.set(width / 2, height / 2, 0);

        this.text.mesh.position.set(this.margin.left, 100, 0);
        this.text.text = "calkdajzk";
        this.text.color = 0xff0000;
        this.text.fontSize = 90;
        this.text.width = width - this.margin.right - this.margin.left;
        this.text.refresh();
    }
}  
