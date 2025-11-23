/*
 * Home.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { Color, Raycaster, Vector3 } from "three";
import { View } from "./View";
import { Text } from "../components/Text";
import { Window } from "../components/Window";
import { Utils } from "../Utils";
import { Collider } from "../components/Collider";
import { Router } from "../core/Router";


export default class Home extends View {
    private text!: Text;
    private textLinks!: Text;
    private windows: Window[] = [];
    private links: Collider[] = [];
    private json!: Record<string, any> | null;

    setup() {
        this.scene.background = new Color(0x2F2F2F);

        this.text = new Text("", { fontSize: 50 });
        this.scene.add(this.text.mesh);
    }

    async loadAssets() {
        // const win1 = await Window.create({ src: "/gate-signal.webp", title: "caca" });
        // this.windows.push(win1);
        // this.scene.add(win1.mesh);
        // this.requestLayout();
    }

    async onComplete() {
        // Animation
        this.text.text = ".";
        await Utils.sleep(500);
        this.text.text += ".";
        await Utils.sleep(500);
        this.text.text += ".";
        await Utils.sleep(500);
        this.text.text = "Connected\n";
        await Utils.sleep(100);
        const asciiArt = `
   .-'''-. ,---------.    ____    ,---.   .--.  .---.       .-''-.     ____     __  
  / _     \\\\          \\ .'  __ \`. |    \\  |  |  | ,_|     .'_ _   \\    \\   \\   /  / 
 (\`' )/\\\`--' \`--.  ,---'/   '  \\  \\|  ,  \\ |  |,-./  )    / ( \` )   '    \\  _. /  '  
(_ o _).       |   \\   |___|  /  ||  |\\_ \\|  |\\  '_ '\`) . (_ o _)  |     _( )_ .'   
 (_,_). '.     :_ _:      _.-\`   ||  _( )_\\  | > (_)  ) |  (_,_)___| ___(_ o _)'    
.---.  \\  :    (_I_)   .'   _    || (_ o _)  |(  .  .-' '  \\   .---.|   |(_,_)'     
\\    \`-'  |   (_(=)_)  |  _( )_  ||  (_,_)\  | \`-'\`-'|___\\  \`-'    /|   \`-'  /      
 \\       /     (_I_)   \\ (_ o _) /|  |    |  |  |        \\\\       /  \\      /       
  \`-...-'      '---'    '.(_,_).' '--'    '--'  \`--------\` \`'-..-'    \`-..-'        
`;
        this.text.text += asciiArt;

        this.text.text += "\n\n$ ";
        await Utils.sleep(1000);
        await this.text.appendHumain("tree -L1 projects\n");

        this.textLinks = new Text("", { fontSize: 50 });
        this.scene.add(this.textLinks.mesh);
        this.textLinks.mesh.position.y = this.text.mesh.position.y + this.text.height;

        try {
            const res = await fetch(Utils.getAssetUrl("projects/projects.json"));
            this.json = await res.json();
        } catch (err) {
            console.error("Failed to load projects.json:", err);
        }
        this.requestLayout();
    }

    onMouseDown(_x: number, _y: number, raycaster: Raycaster): void {
        this.links.forEach((link) => {
            if (link.check(raycaster)) {
                document.body.style.cursor = "default";
                link.action();
            }
        });
    }

    onMouseMove(_x: number, _y: number, raycaster: Raycaster): void {
        for (const link of this.links) {
            if (link.check(raycaster)) {
                document.body.style.cursor = "pointer";
                return;
            }
        }

        document.body.style.cursor = "default";
    }

    tick(_dt: number) {
    }

    updateLayout(width: number, height: number) {
        this.margin.left = this.margin.right = Utils.map(width / height, 0.5, 1.7, 0.01 * width, 0.15 * width);

        this.text.mesh.position.set(this.margin.left, 100, 0);
        this.text.width = width - this.margin.right - this.margin.left;
        this.text.fontSize = this.text.width * 0.015;
        this.text.refresh();

        if (this.textLinks) {
            this.textLinks.mesh.position.set(this.text.mesh.position.x, this.text.mesh.position.y + this.text.height, 0);
            this.textLinks.width = this.text.width;
            this.textLinks.fontSize = this.text.fontSize;
            this.makeLinks(this.json);
        }

        this.windows.forEach((win) => {
            win.height = width * 0.5;
        });
    }

    private makeLinks(json: Record<string, any> | null): void {
        this.links.forEach((col) => {
            col.dispose();
        })
        this.links.length = 0;
        this.textLinks.text = "";
        if (!json) {
            this.text.text += "void";
            return;
        }

        this.textLinks.text += "projects\n";
        const keys = Object.keys(json);

        for (let i = 0; i < keys.length; i++) {
            const name = keys[i];
            const data = json[name];
            if (data.title == null) {
                continue;
            }
            const projectUrl = "/project?name=" + name;

            const lastHeight = this.textLinks.height;
            const collider = new Collider(async () => {
                await Utils.sleep(100);
                history.pushState(null, "", projectUrl);
                Router.handleRoute(projectUrl);
            });
            collider.mesh.position.copy(this.textLinks.mesh.position.clone().add(new Vector3(0, this.textLinks.height, 0)));
            const last = i < keys.length - 1;
            this.textLinks.text += `|\n${last ? '+' : '\\'}-- ${data.title.replace(/ /g, '_')}.md\n`;
            collider.mesh.scale.set(this.textLinks.lastLineWidth, this.textLinks.height - lastHeight, 1);
            this.links.push(collider);
            this.scene.add(collider.mesh);
            collider.boxHelper.update();
            // this.scene.add(collider.boxHelper);
        }
    }
}  
