/*
 * main.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import { Clock, OrthographicCamera, Scene, Vector2, WebGLRenderer } from "three";
import { EffectComposer, RenderPass, ShaderPass, UnrealBloomPass } from "three/examples/jsm/Addons.js";
import type { View } from "./views/View";
import type { AppContext } from "./AppContext";
import { BitmapFont } from "./core/BitmapFont";
import Home from "./views/Home";

import "./style.css"
import { Text } from "./components/Text";

// --- ThreeJS ---
let width: number = window.innerWidth;
let height: number = window.innerHeight;

const renderer: WebGLRenderer = new WebGLRenderer({ antialias: false });
const camera = new OrthographicCamera(0, width, 0, height, 0.1, 4000);
const clock: Clock = new Clock();

const composer = new EffectComposer(renderer);
const bloomPassConfig = { strength: 0.7, radius: 0.7, threshold: 0.85 };
const bloomPass: UnrealBloomPass = new UnrealBloomPass(new Vector2(width, height),
    bloomPassConfig.strength, bloomPassConfig.radius, bloomPassConfig.threshold);

let renderPass: RenderPass = new RenderPass(new Scene(), camera);
// const postShaderPass = new ShaderPass({
//     uniforms: {
//         tDiffuse: { value: null },
//         iResolution: { value: null },
//         time: { value: 0 },
//     },
//     vertexShader: await import("./assets/shaders/postprocess.vertex.glsl?raw"),
//     fragmentShader: await import("./assets/shaders/postprocess.fragment.glsl?raw"),
// });

const bmFont = await BitmapFont.create({
    bitmapUrl: (await import("./assets/fonts/default_10x14.png")).default,
    charHeight: 14,
    charWidth: 10,
    charPadding: 2,
    startCharCode: ' '.charCodeAt(0),
    endCharCode: '~'.charCodeAt(0)
});
Text.defaultFont = bmFont;

const ctx: AppContext = {
    bmFont: bmFont,
    vecFontName: "monospace"
};

let currentView: View | null = null;

// --- Functions ---
const onInit = (): void => {
    document.getElementById("app")!.appendChild(renderer.domElement);

    composer.addPass(renderPass);
    // composer.addPass(bloomPass);
    // composer.addPass(postShaderPass);

    camera.position.set(0, 0, camera.far / 2);
}

const onResize = (): void => {
    width = window.innerWidth;
    height = window.innerHeight;

    camera.left = 0;
    camera.right = width;
    camera.top = 0;
    camera.bottom = height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
    composer.setSize(width, height);
    bloomPass.setSize(width, height);
    // postShaderPass.uniforms.iResolution.value = new Vector2(width, height);

    currentView?.resize(width, height);
}

const switchView = (view: View): void => {
    view.init();
    view.resize(width, height);
    renderPass.scene = view.scene;
    currentView = view;
}

// --- Router ---
const handleRoute = (path: string) => {
    switch (path) {
        // case "/project":
        //     switchView()
        //     break;
        case "/":
        default:
            switchView(homeView);
            break;
    }
}

// --- Entry Point ---
const homeView = new Home(ctx);

onInit();
onResize();
handleRoute("/");

// --- Running Loop ---
renderer.setAnimationLoop((time: number): void => {
    const delta = clock.getDelta();

    // postShaderPass.uniforms.time.value = time * 0.001;
    bloomPass.strength = bloomPassConfig.strength + Math.sin(time * 10.0) * 0.1;
    bloomPass.radius = bloomPassConfig.threshold + Math.sin(time * 10.0) * 0.2;

    currentView?.update(delta);

    if (currentView) composer.render();
});

// --- Event Listeners ---  
window.addEventListener("popstate", () => handleRoute(location.pathname));

window.addEventListener("resize", onResize, false);
window.addEventListener('wheel', e => e.preventDefault(), { passive: false });
window.addEventListener('touch', e => e.preventDefault(), { passive: false });

window.addEventListener('touchmove', (e) => {
    e.preventDefault();
}, { passive: false });
